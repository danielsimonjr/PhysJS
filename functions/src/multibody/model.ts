import { JOINT_TYPES, type JointTypeName, type NumericInput } from '@danielsimonjr/physjs-core';
import { unit } from '../collision/vector';
import { fields, gravity, scalar, vector } from '../continuum/common';
import { readValue } from '../world/validate';

/** Joint-space PD servo. Target and speed use radians or metres. */
export interface MultibodyDrive {
  readonly target: number;
  readonly speed?: number;
  readonly stiffness: number;
  readonly damping: number;
  /** Absolute torque (N m) or force (N) bound. */
  readonly maxEffort: number;
}

/** A principal-axis rigid body and its joint to an earlier link or the fixed base. */
export interface MultibodyLink {
  readonly id: string;
  readonly parent?: string;
  readonly type: Extract<JointTypeName, 'fixed' | 'revolute' | 'hinge' | 'prismatic'>;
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
  readonly coordinate?: number;
  readonly speed?: number;
  readonly drive?: MultibodyDrive;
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

export interface MultibodyDescriptor {
  readonly gravity?: NumericInput;
  readonly floatingBase?: MultibodyBase;
  readonly links: readonly MultibodyLink[];
}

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
  readonly origin: number[];
  readonly rotation: number[];
  readonly axis: number[];
  readonly center: number[];
  readonly mass: number;
  readonly inertia: number[];
  readonly limits: number[] | undefined;
  drive: MultibodyDrive | undefined;
}

export interface Multibody {
  readonly links: readonly MultibodyNode[];
  readonly gravity: number[];
  /** One entry per movable joint, preceded by [x,y,z,w,qx,qy,qz] for a floating base. */
  readonly position: Float64Array;
  /** Movable joint speeds, preceded by base linear and angular velocity when floating. */
  readonly velocity: Float64Array;
  /** Motor and stop reactions over the last step. */
  readonly motorEffort: Float64Array;
  readonly limitImpulse: Float64Array;
  time: number;
}

function driveParameters(drive: MultibodyDrive): MultibodyDrive {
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

/** Compile a parent-before-child tree and copy all inputs. */
export function createMultibody(descriptor: MultibodyDescriptor): Multibody {
  fields('multibody', descriptor, ['links', 'gravity', 'floatingBase']);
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
      'coordinate',
      'speed',
      'drive',
    ]);
    if (typeof link.id !== 'string' || !link.id.trim() || indices.has(link.id))
      throw new TypeError('expected a unique nonempty link id');
    const parent = link.parent === undefined ? (root ? 0 : -1) : indices.get(link.parent);
    if (parent === undefined) throw new RangeError('expected an earlier parent for ' + link.id);
    indices.set(link.id, links.length);
    const joint = JOINT_TYPES.find((row) => row.name === link.type);
    if (!joint || !['fixed', 'hinge', 'revolute', 'prismatic'].includes(joint.name))
      throw new TypeError('expected a fixed, hinge, revolute or prismatic joint');
    const fixed = joint.name === 'fixed';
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
        : unit(vector('axis', link.axis));
    if (!axis || !axis.every(Number.isFinite) || (!fixed && !axis.some((x) => x !== 0)))
      throw new RangeError('invalid joint axis');
    const limits =
      link.limits === undefined
        ? undefined
        : readValue('limits', link.limits, { components: 2, rule: 'finite' });
    const dof = fixed ? -1 : velocity.length;
    const qIndex = fixed ? -1 : position.length;
    if (!fixed) {
      const q = link.coordinate === undefined ? 0 : scalar('coordinate', link.coordinate, 'finite');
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
      rotary: joint.angular === 'hinge',
      axis,
      origin: optionalVector('origin', link.origin),
      center: optionalVector('center', link.center),
      ...principalFrame(link),
      limits,
      drive: link.drive === undefined ? undefined : driveParameters(link.drive),
    });
  }
  return {
    links,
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
  if (node.dof < 0 || node.floating) throw new RangeError('expected a movable joint');
  node.drive = drive === undefined ? undefined : driveParameters(drive);
}
