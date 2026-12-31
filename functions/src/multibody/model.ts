import {
  quaternionConjugate,
  quaternionFromAxisAngle,
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import {
  JOINT_TYPES,
  type JointTypeName,
  type PlanetaryRecord,
  type ClutchRecord,
  type ShaftGearboxRecord,
  type ShaftEngineRecord,
  type TorqueConverterRecord,
  type NumericInput,
} from '@danielsimonjr/physjs-core';
import {
  compileShaftEngine,
  adjustShaftEngine,
  engineState,
  type ShaftEngineDescriptor,
  type ShaftEngineCommand,
} from '../joints/shaft-engine';
import {
  compileShaftGearbox,
  adjustGearbox,
  gearboxState,
  type ShaftGearboxDescriptor,
  type ShaftGearSelector,
} from '../joints/shaft-gearbox';
import { unit } from '../collision/vector';
import { fields, gravity, scalar, vector } from '../continuum/common';
import { readValue } from '../world/validate';
import {
  compileClutch,
  adjustClutch,
  clutchState,
  type ClutchDescriptor,
  type ClutchSettings,
} from '../joints/clutch';
import {
  compileTorqueConverter,
  converterState,
  type TorqueConverterDescriptor,
} from '../joints/torque-converter';
import { compilePlanetary, type PlanetaryDescriptor } from '../joints/planetary';
import { mimicGraph, type JointMimic } from '../joints/mimic';
import { swingTwist } from './spherical';

/** Joint-space PD servo. Target and speed use radians or metres. */
export interface MultibodyDrive {
  readonly target: number;
  readonly speed?: number;
  readonly stiffness: number;
  readonly damping: number;
  /** Absolute torque (N m) or force (N) bound. */
  readonly maxEffort: number;
}

/** Quaternion PD drive with independent torque bounds along the parent axes. */
export interface MultibodySphericalDrive {
  /** Target joint rotation, [w,x,y,z], relative to the rest pose. */
  readonly target: NumericInput;
  /** Relative angular velocity in parent axes, in rad/s. */
  readonly speed?: NumericInput;
  readonly stiffness: number;
  readonly damping: number;
  /** Torque bound per component, N m. */
  readonly maxEffort: number;
}

/** A principal-axis rigid body and its joint to an earlier link or the fixed base. */
export interface MultibodyLink {
  readonly id: string;
  readonly parent?: string;
  readonly type: Extract<JointTypeName, 'fixed' | 'revolute' | 'hinge' | 'prismatic' | 'spherical'>;
  /** Position of the joint at zero displacement, in the parent's COM frame. */
  readonly origin?: NumericInput;
  /** Orientation of this body's principal axes in the parent frame at zero. */
  readonly rotation?: NumericInput;
  /** Direction in the parent frame. A planar revolute joint always uses +Z. */
  readonly axis?: NumericInput;
  /** Joint to COM, expressed in the child principal axes. */
  readonly center?: NumericInput;
  readonly mass: number;
  readonly inertia: NumericInput;
  readonly limits?: NumericInput;
  /** Source is the link ID of another scalar joint on this mechanism. */
  readonly mimic?: JointMimic;
  readonly coordinate?: number;
  readonly speed?: number;
  readonly drive?: MultibodyDrive;
  /** Spherical only. Relative rotation from the rest orientation, [w,x,y,z]. */
  readonly orientation?: NumericInput;
  /** Spherical only. Relative angular velocity resolved in the parent axes. */
  readonly angularVelocity?: NumericInput;
  /** Spherical swing half-angle in radians, about the given axis (default +X). */
  readonly coneAngle?: number;
  /** Spherical signed twist interval in radians about the same axis. */
  readonly twistLimits?: NumericInput;
  readonly sphericalDrive?: MultibodySphericalDrive;
}

/** An optional unconstrained root. All velocities are world-frame vectors. */
export interface MultibodyBase {
  readonly id: string;
  readonly mass: number;
  readonly inertia: NumericInput;
  readonly position?: NumericInput;
  readonly rotation?: NumericInput;
  readonly linearVelocity?: NumericInput;
  readonly angularVelocity?: NumericInput;
}

/** A bilateral constraint between two links or a link and the world. */
export interface MultibodyLoop {
  readonly id: string;
  readonly type:
    'point' | 'distance' | 'angular' | 'fixed' | 'revolute' | 'prismatic' | 'cylindrical';
  readonly linkA: string;
  /** Leave out to constrain against the world frame. */
  readonly linkB?: string;
  /** Offsets in each link's COM frame, defaulting to the origin. Disallowed for angular loops. */
  readonly anchorA?: NumericInput;
  readonly anchorB?: NumericInput;
  /** Positive separation in metres, required only for distance loops. */
  readonly length?: number;
  /** Axis in link A's local frame (+Z for revolute, +X for prismatic and cylindrical). */
  readonly axis?: NumericInput;
  /** Zero-displacement orientation of B in A's local frame, [w,x,y,z]. Captured by default. */
  readonly referenceRotation?: NumericInput;
  /** Fraction of closure error to remove per substep, in [0,1]. Defaults to 0.25. */
  readonly stabilization?: number;
}

/** Compiled loop and the last step's world reactions on endpoint B. */
export interface MultibodyClosure {
  readonly id: string;
  readonly type: MultibodyLoop['type'];
  readonly a: number;
  readonly b: number;
  readonly anchorA: number[];
  readonly anchorB: number[];
  readonly length: number;
  readonly axis?: number[] | undefined;
  readonly reference?: number[] | undefined;
  readonly stabilization: number;
  readonly impulse: Float64Array;
  readonly force: Float64Array;
  readonly angularImpulse: Float64Array;
  readonly torque: Float64Array;
}

/** Description of a linked multibody system. */
export interface MultibodyDescriptor {
  readonly gravity?: NumericInput;
  readonly floatingBase?: MultibodyBase;
  readonly links: readonly MultibodyLink[];
  readonly loops?: readonly MultibodyLoop[];
  /** Three rotary link IDs, with at most one grounded port. */
  readonly planetaries?: readonly PlanetaryDescriptor[];
  readonly clutches?: readonly ClutchDescriptor[];
  readonly torqueConverters?: readonly TorqueConverterDescriptor[];
  readonly shaftEngines?: readonly ShaftEngineDescriptor[];
  readonly shaftGearboxes?: readonly ShaftGearboxDescriptor[];
}

/** Node in the multibody topology. */
export interface MultibodyNode {
  readonly id: string;
  /** Parent link index, or -1 for the base. */
  readonly parent: number;
  /** Generalized velocity index, or -1 for a fixed link. */
  readonly dof: number;
  /** Generalized position index. A floating root has seven positions and six speeds. */
  readonly qIndex: number;
  readonly floating: boolean;
  readonly rotary: boolean;
  /** Present on three-degree-of-freedom spherical joints. */
  readonly spherical?: {
    readonly coneAngle: number | undefined;
    readonly twistLimits: number[] | undefined;
    drive: MultibodySphericalDrive | undefined;
  };
  readonly origin: number[];
  readonly rotation: number[];
  readonly axis: number[];
  readonly center: number[];
  readonly mass: number;
  readonly inertia: number[];
  readonly limits: number[] | undefined;
  drive: MultibodyDrive | undefined;
}

/** Scalar coupling with optional backlash. A is the source link and B the follower.
 * The one-element reaction arrays refer to the follower's coordinate. */
export interface MultibodyMimic {
  readonly a: number;
  readonly b: number;
  readonly multiplier: number;
  readonly offset: number;
  readonly backlash?: number;
  readonly stabilization: number;
  readonly impulse: Float64Array;
  readonly force: Float64Array;
}

/** Topology and dynamic state of a linked system. */
export interface Multibody {
  readonly mimics?: readonly MultibodyMimic[];
  readonly planetaries?: readonly PlanetaryRecord<number>[];
  readonly clutches?: readonly ClutchRecord<number>[];
  readonly torqueConverters?: readonly TorqueConverterRecord<number>[];
  readonly shaftEngines?: readonly ShaftEngineRecord<number>[];
  readonly shaftGearboxes?: readonly ShaftGearboxRecord<number>[];
  readonly links: readonly MultibodyNode[];
  readonly loops?: readonly MultibodyClosure[];
  readonly gravity: number[];
  /** A quaternion per spherical joint and one value per scalar joint, preceded by [x,y,z,w,qx,qy,qz] for a floating base. */
  readonly position: Float64Array;
  /** Movable joint speeds, preceded by base linear and angular velocity when floating. */
  readonly velocity: Float64Array;
  /** Motor and stop reactions over the last step. */
  readonly motorEffort: Float64Array;
  readonly limitImpulse: Float64Array;
  time: number;
}

/** Check and normalize the multibody drive settings. */
export function driveParameters(drive: MultibodyDrive): MultibodyDrive {
  fields('drive', drive, ['target', 'speed', 'stiffness', 'damping', 'maxEffort']);
  const stiffness = scalar('stiffness', drive.stiffness, 'nonNegative');
  const damping = scalar('damping', drive.damping, 'nonNegative');
  if (stiffness === 0 && damping === 0) throw new RangeError('drive needs stiffness or damping');
  return {
    stiffness,
    damping,
    target: scalar('target', drive.target, 'finite'),
    speed: drive.speed === undefined ? 0 : scalar('speed', drive.speed, 'finite'),
    maxEffort: scalar('maxEffort', drive.maxEffort, 'nonNegative'),
  };
}

const zero = [0, 0, 0];

/** Validate and normalize a rotation input. */
export function checkedRotation(value: NumericInput) {
  const rotation = unit(readValue('rotation', value, { components: 4, rule: 'finite' }));
  if (!rotation?.every(Number.isFinite) || !rotation.some((x) => x !== 0))
    throw new RangeError('invalid rotation');
  return rotation;
}

function principalFrame(body: MultibodyBase | MultibodyLink) {
  const inertia = readValue('inertia', body.inertia, { components: 3, rule: 'positive' });
  const [a, b, c] = inertia.slice().sort((x, y) => x - y);
  if (c! > (a! + b!) * (1 + 1e-12)) throw new RangeError('inertia violates triangle inequality');
  const rotation = body.rotation === undefined ? [1, 0, 0, 0] : checkedRotation(body.rotation);
  return { inertia, rotation, mass: scalar('mass', body.mass) };
}

const optionalVector = (name: string, value: NumericInput | undefined) =>
  value === undefined ? zero.slice() : vector(name, value);

export function sphereDrive(drive: MultibodySphericalDrive): MultibodySphericalDrive {
  fields('sphericalDrive', drive, ['target', 'speed', 'stiffness', 'damping', 'maxEffort']);
  const stiffness = scalar('stiffness', drive.stiffness, 'nonNegative');
  const damping = scalar('damping', drive.damping, 'nonNegative');
  if (stiffness === 0 && damping === 0) throw new RangeError('drive needs stiffness or damping');
  return {
    stiffness,
    damping,
    target: checkedRotation(drive.target),
    speed: optionalVector('speed', drive.speed),
    maxEffort: scalar('maxEffort', drive.maxEffort, 'nonNegative'),
  };
}

function sphericalState(link: MultibodyLink, axis: number[], q: number[]) {
  const coneAngle =
    link.coneAngle === undefined ? undefined : scalar('coneAngle', link.coneAngle, 'nonNegative');
  if (coneAngle !== undefined && coneAngle > Math.PI)
    throw new RangeError('expected coneAngle in [0, pi]');
  const twistLimits =
    link.twistLimits === undefined
      ? undefined
      : readValue('twistLimits', link.twistLimits, { components: 2, rule: 'finite' });
  if (
    twistLimits &&
    (twistLimits[0]! > twistLimits[1]! || twistLimits[0]! <= -Math.PI || twistLimits[1]! >= Math.PI)
  )
    throw new RangeError('expected ordered twist limits strictly inside (-pi, pi)');
  const { swing, angle } = swingTwist(q, axis);
  if (
    (coneAngle !== undefined && swing > coneAngle + 1e-12) ||
    (twistLimits && (angle < twistLimits[0]! - 1e-12 || angle > twistLimits[1]! + 1e-12))
  )
    throw new RangeError('initial orientation outside spherical limits');
  return {
    coneAngle,
    twistLimits,
    drive: link.sphericalDrive === undefined ? undefined : sphereDrive(link.sphericalDrive),
  };
}

const LOOP_TYPES = new Set<MultibodyLoop['type']>([
  'point',
  'distance',
  'angular',
  'fixed',
  'revolute',
  'prismatic',
  'cylindrical',
]);
const ORIENTED_LOOPS = new Set<MultibodyLoop['type']>([
  'angular',
  'fixed',
  'revolute',
  'prismatic',
  'cylindrical',
]);
const AXIAL_LOOPS = new Set<MultibodyLoop['type']>(['revolute', 'prismatic', 'cylindrical']);

function initialRotations(
  links: readonly MultibodyNode[],
  position: readonly number[]
): number[][] {
  const rotations: number[][] = [];
  for (const link of links) {
    if (link.floating) {
      rotations.push(checkedRotation(position.slice(link.qIndex + 3, link.qIndex + 7)));
      continue;
    }
    const parentRot = link.parent < 0 ? [1, 0, 0, 0] : rotations[link.parent]!;
    const rest = quaternionMultiply(parentRot, link.rotation);
    if (link.spherical) {
      const q = checkedRotation(position.slice(link.qIndex, link.qIndex + 4));
      rotations.push(
        quaternionNormalize(quaternionMultiply(parentRot, quaternionMultiply(q, link.rotation)))
      );
    } else if (link.rotary) {
      const axis = quaternionRotate(parentRot, link.axis);
      rotations.push(
        quaternionNormalize(
          quaternionMultiply(quaternionFromAxisAngle(axis, position[link.qIndex]!), rest)
        )
      );
    } else {
      rotations.push(quaternionNormalize(rest));
    }
  }
  return rotations;
}

function compileLoops(
  input: readonly MultibodyLoop[],
  ids: ReadonlyMap<string, number>,
  rotations: readonly number[][]
): MultibodyClosure[] {
  if (!Array.isArray(input)) throw new TypeError('expected an array of loops');
  const names = new Set<string>();
  return Array.from(input as readonly MultibodyLoop[], (loop) => {
    fields('loop', loop, [
      'id',
      'type',
      'linkA',
      'linkB',
      'anchorA',
      'anchorB',
      'length',
      'axis',
      'referenceRotation',
      'stabilization',
    ]);
    if (typeof loop.id !== 'string' || !loop.id.trim() || names.has(loop.id))
      throw new TypeError('expected a unique nonempty loop id');
    names.add(loop.id);
    const a = ids.get(loop.linkA),
      b = loop.linkB === undefined ? -1 : ids.get(loop.linkB);
    if (a === undefined || b === undefined || a === b)
      throw new RangeError('expected distinct existing loop endpoints');
    return compileClosure(loop, a, b, false, rotations[a], b < 0 ? [1, 0, 0, 0] : rotations[b]);
  });
}

/** Endpoint indices can refer to different trees for shared scene joints. */
export function compileClosure(
  loop: MultibodyLoop,
  a: number,
  b: number,
  allowZeroLength = false,
  rotationA?: readonly number[],
  rotationB?: readonly number[]
): MultibodyClosure {
  if (!LOOP_TYPES.has(loop.type))
    throw new TypeError(
      'expected a point, distance, angular, fixed, revolute, prismatic or cylindrical loop'
    );
  const oriented = ORIENTED_LOOPS.has(loop.type);
  const axial = AXIAL_LOOPS.has(loop.type);
  if (loop.type !== 'distance' && loop.length !== undefined)
    throw new TypeError('only distance loops accept length');
  if (!oriented && loop.referenceRotation !== undefined)
    throw new TypeError('unexpected referenceRotation on ' + loop.type + ' loop');
  if (!axial && loop.axis !== undefined)
    throw new TypeError('unexpected axis on ' + loop.type + ' loop');
  if (loop.type === 'angular' && (loop.anchorA !== undefined || loop.anchorB !== undefined))
    throw new TypeError('angular loops have no anchors');
  let axis: number[] | undefined;
  if (axial) {
    axis =
      loop.axis === undefined
        ? loop.type === 'revolute'
          ? [0, 0, 1]
          : [1, 0, 0]
        : unit(vector('axis', loop.axis));
    if (!axis || !axis.every(Number.isFinite) || !axis.some((x) => x !== 0))
      throw new RangeError('invalid loop axis');
  }
  let reference: number[] | undefined;
  if (oriented) {
    reference =
      loop.referenceRotation !== undefined
        ? checkedRotation(loop.referenceRotation)
        : checkedRotation(
            quaternionMultiply(
              quaternionConjugate((rotationA ?? [1, 0, 0, 0]) as number[]),
              (rotationB ?? [1, 0, 0, 0]) as number[]
            )
          );
  }
  return {
    id: loop.id,
    type: loop.type,
    a,
    b,
    anchorA: optionalVector('anchorA', loop.anchorA),
    anchorB: optionalVector('anchorB', loop.anchorB),
    length:
      loop.type === 'distance'
        ? scalar('length', loop.length, allowZeroLength ? 'nonNegative' : 'positive')
        : 0,
    ...(axis !== undefined && { axis }),
    ...(reference !== undefined && { reference }),
    stabilization:
      loop.stabilization === undefined
        ? 0.25
        : scalar('stabilization', loop.stabilization, 'unitInterval'),
    impulse: new Float64Array(3),
    force: new Float64Array(3),
    angularImpulse: new Float64Array(3),
    torque: new Float64Array(3),
  };
}

/** Compile a parent-before-child tree and copy all inputs. */
export function createMultibody(descriptor: MultibodyDescriptor): Multibody {
  fields('multibody', descriptor, [
    'links',
    'gravity',
    'floatingBase',
    'loops',
    'planetaries',
    'clutches',
    'torqueConverters',
    'shaftEngines',
    'shaftGearboxes',
  ]);
  const root = descriptor.floatingBase;
  if (!Array.isArray(descriptor.links) || (!descriptor.links.length && root === undefined))
    throw new TypeError('expected a links array and at least one body');
  const indices = new Map<string, number>();
  const position: number[] = [],
    velocity: number[] = [];
  const links: MultibodyNode[] = [];
  if (root !== undefined) {
    fields('floatingBase', root, [
      'id',
      'mass',
      'inertia',
      'position',
      'rotation',
      'linearVelocity',
      'angularVelocity',
    ]);
    if (typeof root.id !== 'string' || !root.id.trim())
      throw new TypeError('expected nonempty floating base id');
    indices.set(root.id, 0);
    const principal = principalFrame(root);
    const origin = optionalVector('position', root.position);
    position.push(...origin, ...principal.rotation);
    velocity.push(
      ...optionalVector('linearVelocity', root.linearVelocity),
      ...optionalVector('angularVelocity', root.angularVelocity)
    );
    links.push({
      id: root.id,
      parent: -1,
      dof: 0,
      qIndex: 0,
      floating: true,
      rotary: false,
      origin,
      axis: zero.slice(),
      center: zero.slice(),
      ...principal,
      limits: undefined,
      drive: undefined,
    });
  }
  const inputs = new Map((descriptor.links as readonly MultibodyLink[]).map((l) => [l.id, l]));
  const { home, edges, bounds: feasible } = mimicGraph(inputs);
  for (const link of descriptor.links as readonly MultibodyLink[]) {
    fields('link', link, [
      'id',
      'parent',
      'type',
      'origin',
      'rotation',
      'center',
      'mass',
      'inertia',
      'axis',
      'limits',
      'mimic',
      'coordinate',
      'speed',
      'drive',
      'orientation',
      'angularVelocity',
      'coneAngle',
      'twistLimits',
      'sphericalDrive',
    ]);
    if (typeof link.id !== 'string' || !link.id.trim() || indices.has(link.id))
      throw new TypeError('expected a unique nonempty link id');
    const parent = link.parent === undefined ? (root ? 0 : -1) : indices.get(link.parent);
    if (parent === undefined) throw new RangeError('expected an earlier parent for ' + link.id);
    indices.set(link.id, links.length);
    const joint = JOINT_TYPES.find((row) => row.name === link.type);
    if (!joint || !['fixed', 'hinge', 'revolute', 'prismatic', 'spherical'].includes(joint.name))
      throw new TypeError('expected a fixed, hinge, revolute, prismatic or spherical joint');
    const fixed = joint.name === 'fixed';
    const spherical = joint.name === 'spherical';
    if (
      spherical &&
      [link.limits, link.coordinate, link.speed, link.drive].some((v) => v !== undefined)
    )
      throw new TypeError(
        'use orientation, angularVelocity, coneAngle, twistLimits or sphericalDrive for a spherical joint'
      );
    if (
      !spherical &&
      [
        link.orientation,
        link.angularVelocity,
        link.coneAngle,
        link.twistLimits,
        link.sphericalDrive,
      ].some((v) => v !== undefined)
    )
      throw new TypeError('expected a spherical joint for spherical parameters');
    if (
      fixed &&
      [link.limits, link.coordinate, link.speed, link.drive].some((v) => v !== undefined)
    )
      throw new TypeError('a fixed link has no coordinate');
    if ((fixed || link.type === 'revolute') && link.axis !== undefined)
      throw new TypeError(link.type + ' has no configurable axis');
    const axis = fixed
      ? zero.slice()
      : link.type === 'revolute'
        ? [0, 0, 1]
        : spherical && link.axis === undefined
          ? [1, 0, 0]
          : unit(vector('axis', link.axis));
    if (!axis || !axis.every(Number.isFinite) || (!fixed && !axis.some((x) => x !== 0)))
      throw new RangeError('invalid joint axis');
    const limits =
      link.limits === undefined
        ? undefined
        : readValue('limits', link.limits, { components: 2, rule: 'finite' });
    const dof = fixed ? -1 : velocity.length;
    const qIndex = fixed ? -1 : position.length;
    let sphere: MultibodyNode['spherical'];
    if (spherical) {
      const q = link.orientation === undefined ? [1, 0, 0, 0] : checkedRotation(link.orientation);
      sphere = sphericalState(link, axis, q);
      position.push(...q);
      velocity.push(...optionalVector('angularVelocity', link.angularVelocity));
    } else if (!fixed) {
      const q =
        link.coordinate === undefined
          ? (home.get(link.id) ?? 0)
          : scalar('coordinate', link.coordinate, 'finite');
      if (limits && (q < limits[0]! || q > limits[1]!))
        throw new RangeError('coordinate outside joint limits');
      position.push(q);
      velocity.push(link.speed === undefined ? 0 : scalar('speed', link.speed, 'finite'));
    }
    links.push({
      id: link.id,
      parent,
      dof,
      qIndex,
      floating: false,
      rotary: spherical || joint.angular === 'hinge',
      ...(sphere && { spherical: sphere }),
      axis,
      origin: optionalVector('origin', link.origin),
      center: optionalVector('center', link.center),
      ...principalFrame(link),
      limits,
      drive: link.drive === undefined ? undefined : driveParameters(link.drive),
    });
  }
  const mimics: MultibodyMimic[] = [];
  // Home is in dependency order, independent of the tree traversal.
  for (const id of home.keys()) {
    const edge = edges.get(id);
    if (!edge) continue;
    const { multiplier, offset, backlash = 0 } = edge;
    const a = indices.get(edge.joint)!,
      b = indices.get(id)!;
    const source = links[a]!,
      follower = links[b]!;
    const initial = inputs.get(id)!;
    const nominal = scalar(
      'mimic coordinate',
      multiplier * position[source.qIndex]! + offset,
      'finite'
    );
    // The follower can start anywhere in the gap with independent speed.
    // Its default placement must leave room for all downstream stops.
    const { lo, hi } = feasible.get(id)!;
    const q =
      backlash && initial.coordinate !== undefined
        ? initial.coordinate
        : Math.max(lo, Math.min(hi, nominal));
    const v = backlash
      ? velocity[follower.dof]!
      : scalar('mimic speed', multiplier * velocity[source.dof]!, 'finite');
    if (
      Math.abs(q - nominal) > backlash + 1e-12 ||
      (initial.coordinate !== undefined && Math.abs(q - initial.coordinate) > 1e-12) ||
      (initial.speed !== undefined && Math.abs(v - initial.speed) > 1e-12)
    )
      throw new RangeError('inconsistent initial mimic state');
    position[follower.qIndex] = q;
    velocity[follower.dof] = v;
    mimics.push({
      a,
      b,
      multiplier,
      offset,
      ...(backlash > 0 && { backlash }),
      stabilization: 1,
      impulse: new Float64Array(1),
      force: new Float64Array(1),
    });
  }
  function resolveShaft(id: string) {
    const port = indices.get(id);
    const link = port === undefined ? undefined : links[port];
    if (port === undefined || !link?.rotary || link.spherical || link.floating)
      throw new RangeError('shaft requires rotary link ports');
    return { port, position: position[link.qIndex]! };
  }
  const {
    planetaries,
    clutches,
    torqueConverters: converters,
    shaftEngines,
    shaftGearboxes,
  } = compileShafts(descriptor, resolveShaft);
  const loops =
    descriptor.loops === undefined
      ? []
      : compileLoops(descriptor.loops, indices, initialRotations(links, position));
  return {
    links,
    ...(loops.length > 0 && { loops }),
    ...(mimics.length > 0 && { mimics }),
    ...(planetaries.length > 0 && { planetaries }),
    ...(clutches.length > 0 && { clutches }),
    ...(shaftGearboxes.length > 0 && { shaftGearboxes }),
    ...(shaftEngines.length > 0 && { shaftEngines }),
    ...(converters.length > 0 && { torqueConverters: converters }),
    gravity: gravity(descriptor.gravity),
    position: Float64Array.from(position),
    velocity: Float64Array.from(velocity),
    motorEffort: new Float64Array(velocity.length),
    limitImpulse: new Float64Array(velocity.length),
    time: 0,
  };
}

/** Replace a joint's controller, or omit the drive to switch it off. */
export function setMultibodyDrive(m: Multibody, id: string, drive?: MultibodyDrive): void {
  const node = m.links.find((link) => link.id === id);
  if (!node) throw new RangeError('unknown link ' + id);
  if (node.dof < 0 || node.floating || node.spherical)
    throw new RangeError('expected a movable scalar joint');
  node.drive = drive === undefined ? undefined : driveParameters(drive);
}

/** Replace a spherical servo, or omit the last argument to disable it. */
export function setMultibodySphericalDrive(
  m: Multibody,
  id: string,
  drive?: MultibodySphericalDrive
): void {
  const joint = m.links.find((link) => link.id === id)?.spherical;
  if (!joint) throw new RangeError('expected a spherical joint');
  joint.drive = drive === undefined ? undefined : sphereDrive(drive);
}

function findClutch(m: Multibody, id: string) {
  const c = m.clutches?.find((c) => c.id === id);
  if (!c) throw new RangeError('unknown clutch ' + id);
  return c;
}

/** Change clutch capacity for subsequent steps without changing shaft angles or rates. */
export function setMultibodyClutch(m: Multibody, id: string, settings: ClutchSettings): void {
  adjustClutch(findClutch(m, id), settings);
}

/** Read port motion and reactions over the most recent accepted step. */
export function multibodyClutchState(m: Multibody, id: string) {
  return clutchState(findClutch(m, id), (port) => {
    const link = m.links[port]!;
    return { position: m.position[link.qIndex]!, speed: m.velocity[link.dof]! };
  });
}

/** Current fluid map and signed torques from the last accepted step. */
export function multibodyTorqueConverterState(m: Multibody, id: string) {
  const converter = m.torqueConverters?.find((c) => c.id === id);
  if (!converter) throw new RangeError('unknown torque converter ' + id);
  return converterState(converter, (port) => {
    const link = m.links[port]!;
    return { position: m.position[link.qIndex]!, speed: m.velocity[link.dof]! };
  });
}

function findEngine(m: Multibody, id: string) {
  const engine = m.shaftEngines?.find((e) => e.id === id);
  if (!engine) throw new RangeError('unknown shaft engine ' + id);
  return engine;
}
export function setMultibodyShaftEngine(m: Multibody, id: string, command: ShaftEngineCommand) {
  adjustShaftEngine(findEngine(m, id), command);
}
export function multibodyShaftEngineState(m: Multibody, id: string) {
  return engineState(findEngine(m, id), (port) => {
    const link = m.links[port]!;
    return { position: m.position[link.qIndex]!, speed: m.velocity[link.dof]! };
  });
}
function findGearbox(m: Multibody, id: string) {
  const b = m.shaftGearboxes?.find((c) => c.id === id);
  if (!b) throw new RangeError('unknown shaft gearbox ' + id);
  return b;
}
export function setMultibodyShaftGearbox(m: Multibody, id: string, selector: ShaftGearSelector) {
  adjustGearbox(findGearbox(m, id), selector);
}
export function multibodyShaftGearboxState(m: Multibody, id: string) {
  return gearboxState(findGearbox(m, id), (port) => {
    const link = m.links[port]!;
    return { position: m.position[link.qIndex]!, speed: m.velocity[link.dof]! };
  });
}
/** Named shaft devices shared by local models and multi-tree transmissions. */
export type MultibodyShaftDevices = Pick<
  MultibodyDescriptor,
  'planetaries' | 'clutches' | 'torqueConverters' | 'shaftEngines' | 'shaftGearboxes'
>;
export function compileShafts(
  descriptor: MultibodyShaftDevices,
  resolveShaft: (id: string) => { port: number; position: number }
) {
  const shaftGearboxes: ShaftGearboxRecord<number>[] = [];
  if (descriptor.shaftGearboxes !== undefined) {
    if (!Array.isArray(descriptor.shaftGearboxes))
      throw new TypeError('expected an array of shaft gearboxes');
    const known = new Set<string>();
    for (const spec of descriptor.shaftGearboxes as readonly ShaftGearboxDescriptor[]) {
      const c = compileShaftGearbox(spec, resolveShaft);
      if (known.has(c.id)) throw new RangeError('duplicate shaft gearbox id');
      known.add(c.id);
      shaftGearboxes.push(c);
    }
  }
  const shaftEngines: ShaftEngineRecord<number>[] = [];
  if (descriptor.shaftEngines !== undefined) {
    if (!Array.isArray(descriptor.shaftEngines))
      throw new TypeError('expected an array of shaft engines');
    const known = new Set<string>();
    for (const spec of descriptor.shaftEngines as readonly ShaftEngineDescriptor[]) {
      const c = compileShaftEngine(spec, resolveShaft);
      if (known.has(c.id)) throw new RangeError('duplicate shaft engine id');
      known.add(c.id);
      shaftEngines.push(c);
    }
  }
  const converters: TorqueConverterRecord<number>[] = [];
  if (descriptor.torqueConverters !== undefined) {
    if (!Array.isArray(descriptor.torqueConverters))
      throw new TypeError('expected an array of torque converters');
    const known = new Set<string>();
    for (const spec of descriptor.torqueConverters as readonly TorqueConverterDescriptor[]) {
      const c = compileTorqueConverter(spec, resolveShaft);
      if (known.has(c.id)) throw new RangeError('duplicate torque converter id');
      known.add(c.id);
      converters.push(c);
    }
  }
  const clutches: ClutchRecord<number>[] = [];
  if (descriptor.clutches !== undefined) {
    if (!Array.isArray(descriptor.clutches)) throw new TypeError('expected an array of clutches');
    const known = new Set<string>();
    for (const spec of descriptor.clutches as readonly ClutchDescriptor[]) {
      const c = compileClutch(spec, resolveShaft);
      if (known.has(c.id)) throw new RangeError('duplicate clutch id');
      known.add(c.id);
      clutches.push(c);
    }
  }
  const planetaries: PlanetaryRecord<number>[] = [];
  if (descriptor.planetaries !== undefined) {
    if (!Array.isArray(descriptor.planetaries))
      throw new TypeError('expected an array of planetaries');
    const known = new Set<string>();
    for (const spec of descriptor.planetaries as readonly PlanetaryDescriptor[]) {
      const p = compilePlanetary(spec, resolveShaft);
      if (known.has(p.id)) throw new RangeError('duplicate planetary id');
      known.add(p.id);
      planetaries.push(p);
    }
  }
  return { planetaries, clutches, torqueConverters: converters, shaftEngines, shaftGearboxes };
}
