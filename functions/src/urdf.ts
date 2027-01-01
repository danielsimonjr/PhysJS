/** Read a parsed URDF tree using the structural subset of XML DOM needed here. */
import {
  eigSym3,
  gravity as standardGravity,
  mat3ToQuat,
  quaternionConjugate,
  quaternionFromEuler,
  quaternionFromAxisAngle,
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import {
  JointAxesMask,
  type Aabb,
  type MaterialFieldName,
  type ColliderDescriptor,
  type NumericInput,
  type ShapeDescriptor,
} from '@danielsimonjr/physjs-core';
import { mimicGraph, type JointMimic, type ResolvedMimic } from './joints/mimic';
import { colliderAabb } from './collision/broadphase';
import { readMaterial } from './world/colliders';
import { meshParts, type UrdfMesh } from './urdf-mesh';
import { frustumHull } from './collision/hull';
import { add, cross, neg, scale, unit } from './collision/vector';
import {
  createScenario,
  type LoadedScenario,
  type ScenarioAsset,
  type ScenarioJoint,
} from './scenario';
import { getPosition, getRotation } from './world/bodies';
import { readValue, rejectUnknownKeys } from './world/validate';

import type { UrdfTransmission } from './urdf-transmission';
import type { UrdfCoupledTransmission } from './urdf-coupled';
export * from './urdf-coupled';
export * from './urdf-network';
export * from './urdf-transmission';
export { commandUrdfMotor, type UrdfMotorCommand } from './urdf-motor';
export { parseUrdfObj, parseUrdfStl, type UrdfMesh } from './urdf-mesh';

/** Node in the parsed robot description. */
export interface UrdfNode {
  readonly nodeName: string;
  readonly nodeType: number;
  /** Required on leaf elements carrying transmission text. */
  readonly textContent?: string | null;
  readonly childNodes: ArrayLike<UrdfNode>;
  getAttribute?(name: string): string | null;
}

/** Coefficients use PhysJS units. Supplied friction and restitution use minimum mixing. */
export type UrdfContactMaterial = Readonly<Partial<Record<MaterialFieldName, number>>>;

/** Controls for loading a robot description. */
export interface UrdfOptions {
  /** Material for physical bodies with no explicit override. */
  readonly defaultContactMaterial?: UrdfContactMaterial;
  /** Overrides keyed by physical link name. Welded shapes take their owner's material. */
  readonly bodyContactMaterials?: ReadonlyMap<string, UrdfContactMaterial>;
  /** Root is static by default. A floating base must supply an inertial element. */
  readonly fixedBase?: boolean;
  /** Initial pose of the authored root link in world axes, with a wxyz quaternion. */
  readonly rootPose?: UrdfPose;
  /** Resolve a mesh URI to in-memory geometry. PhysJS never fetches it. */
  readonly resolveMesh?: (filename: string, link: string) => UrdfMesh;
  /** Apply URDF transforms (default) or the placement conventions of ChParserURDF 10. */
  readonly meshPlacement?: 'urdf' | 'chrono10';
  /** Plane in the parent with normal spin only (default), or a free point on a child-mounted plane. */
  readonly planarMode?: 'planar' | 'pointPlane';
  /** Select the actuated axes and stop conventions of ChParserURDF 10 for these joints. */
  readonly chronoMotors?: readonly string[];
  /** Optional backlash half-width in follower units, keyed by mimic joint name. */
  readonly mimicBacklash?: ReadonlyMap<string, number>;
  /** Gravity in the authored coordinate frame. Defaults to standard gravity along -Z. */
  readonly gravity?: NumericInput;
  /** Explicitly opt into polygonal cylinders with this many sides. */
  readonly cylinderSides?: number;
}

/** Position and orientation in the robot model. */
export interface UrdfPose {
  readonly position: number[];
  readonly rotation: number[];
}

/** Robot assembled from a URDF description. */
export interface UrdfRobot extends LoadedScenario {
  readonly name: string;
  readonly root: string;
  /** Link frame expressed in the body's principal frame. */
  readonly linkFrames: ReadonlyMap<string, UrdfPose>;
  /** Authored link to the scenario instance carrying its geometry and inertia. */
  readonly linkOwners: ReadonlyMap<string, string>;
  /** Motor names using Chrono 10 axes and stops. */
  readonly chronoMotors: ReadonlySet<string>;
  /** Present for models with mimic constraints, keyed by follower joint name. */
  readonly mimics?: ReadonlyMap<string, ResolvedMimic>;
  /** ROS SimpleTransmission bindings keyed by actuator name. */
  readonly transmissions: ReadonlyMap<string, UrdfTransmission>;
  /** Two-input mappings keyed by transmission name, when present. */
  readonly coupledTransmissions?: ReadonlyMap<string, UrdfCoupledTransmission>;
  /** Actuator ratings, available to controllers. Joint stops are applied separately. */
  readonly ratings: ReadonlyMap<string, { effort?: number; velocity?: number }>;
}

const identity = (): UrdfPose => ({ position: [0, 0, 0], rotation: [1, 0, 0, 0] });
const compose = (a: UrdfPose, b: UrdfPose): UrdfPose => ({
  position: add(a.position, quaternionRotate(a.rotation, b.position)),
  rotation: quaternionNormalize(quaternionMultiply(a.rotation, b.rotation)),
});
function inverse(p: UrdfPose) {
  const rotation = quaternionConjugate(p.rotation);
  return { position: quaternionRotate(rotation, neg(p.position)), rotation };
}

function children(node: UrdfNode, name?: string) {
  return Array.from(node.childNodes).filter(
    (c) => c.nodeType === 1 && (name === undefined || c.nodeName === name)
  );
}
function only(node: UrdfNode, allowed: readonly string[]) {
  for (const child of children(node))
    if (!allowed.includes(child.nodeName))
      throw new TypeError(`unsupported URDF <${child.nodeName}> on <${node.nodeName}>`);
}
function one(node: UrdfNode, name: string) {
  const found = children(node, name);
  if (found.length > 1) throw new TypeError(`duplicate URDF <${name}> on <${node.nodeName}>`);
  return found[0];
}
function required(node: UrdfNode, name: string) {
  const found = one(node, name);
  if (!found) throw new TypeError(`missing URDF <${name}> on <${node.nodeName}>`);
  return found;
}
function attr(node: UrdfNode, name: string) {
  const value = node.getAttribute?.(name)?.trim();
  if (!value) throw new TypeError(`missing ${node.nodeName}.${name}`);
  return value;
}
function decimal(value: string) {
  if (
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value) ||
    !Number.isFinite(Number(value))
  )
    throw new TypeError('invalid URDF number ' + value);
  return Number(value);
}
const scalar = (node: UrdfNode, key: string) => decimal(attr(node, key));
function vector(node: UrdfNode, key: string) {
  const v = attr(node, key).split(/\s+/).map(decimal);
  if (v.length !== 3) throw new RangeError(`expected three values for ${node.nodeName}.${key}`);
  return v;
}
function origin(node: UrdfNode): UrdfPose {
  const o = one(node, 'origin');
  if (!o) return identity();
  return {
    position: o.getAttribute?.('xyz') != null ? vector(o, 'xyz') : [0, 0, 0],
    rotation:
      o.getAttribute?.('rpy') != null ? quaternionFromEuler(vector(o, 'rpy')) : [1, 0, 0, 0],
  };
}

function inertial(node: UrdfNode) {
  only(node, ['origin', 'mass', 'inertia']);
  const mass = scalar(required(node, 'mass'), 'value');
  if (mass <= 0) throw new RangeError('URDF link mass must be positive');
  const tensor = required(node, 'inertia');
  const entry = (i: string, j: string) => scalar(tensor, 'i' + [i, j].sort().join(''));
  const axes = ['x', 'y', 'z'];
  const matrix = axes.flatMap((i) => axes.map((j) => entry(i, j)));
  const moments = new Array<number>(3);
  const basis = new Array<number>(9);
  eigSym3(moments, basis, matrix);
  if (
    !moments.every((x) => Number.isFinite(x) && x > 0) ||
    moments[2]! > (moments[0]! + moments[1]!) * (1 + 1e-12)
  )
    throw new RangeError('invalid URDF inertia tensor');
  const frame = origin(node);
  const rotation = quaternionNormalize(
    quaternionMultiply(frame.rotation, mat3ToQuat(new Array<number>(4), basis))
  );
  return { mass, inertia: moments, frame: { position: frame.position, rotation } };
}

function collision(
  node: UrdfNode,
  frame: UrdfPose,
  options: UrdfOptions,
  link: string
): ColliderDescriptor[] {
  only(node, ['origin', 'geometry']);
  const geometry = children(required(node, 'geometry'));
  if (geometry.length !== 1) throw new TypeError('URDF collision expects one geometry');
  const g = geometry[0]!;
  const local = compose(frame, origin(node));
  let rotation = local.rotation;
  let shape: ShapeDescriptor;
  switch (g.nodeName) {
    case 'mesh': {
      const uri = attr(g, 'filename');
      if (!options.resolveMesh) throw new TypeError('URDF mesh needs a resolver for ' + uri);
      const factors = g.getAttribute?.('scale') == null ? [1, 1, 1] : vector(g, 'scale');
      const mesh = options.resolveMesh(uri, link);
      const legacy = options.meshPlacement === 'chrono10';
      const parts = meshParts(mesh, legacy ? [1, 1, 1] : factors);
      const transform = legacy && mesh.mode === 'points' ? frame : local;
      return parts.map((part) => ({
        ...part,
        offset: add(
          transform.position,
          quaternionRotate(transform.rotation, Array.from(part.offset!))
        ),
        rotation: transform.rotation,
      }));
    }
    case 'sphere':
      shape = { type: 'sphere', radius: scalar(g, 'radius') };
      break;
    case 'box':
      shape = { type: 'box', halfExtents: scale(vector(g, 'size'), 0.5) };
      break;
    case 'capsule':
    case 'cylinder': {
      const radius = scalar(g, 'radius'),
        height = scalar(g, 'length');
      if (g.nodeName === 'capsule') shape = { type: 'capsule', radius, halfHeight: height / 2 };
      else {
        shape =
          options.cylinderSides === undefined
            ? { type: 'cylinder', radius, halfHeight: height / 2 }
            : frustumHull(radius, radius, height, options.cylinderSides);
      }
      rotation = quaternionMultiply(rotation, quaternionFromEuler([Math.PI / 2, 0, 0]));
      break;
    }
    default:
      throw new TypeError('unsupported URDF collision geometry ' + g.nodeName);
  }
  return [{ shape, offset: local.position, rotation, density: 1, contributesMass: false }];
}

function rating(node: UrdfNode | undefined) {
  const result: { velocity?: number; effort?: number } = {};
  for (const key of ['velocity', 'effort'] as const) {
    if (node && node.getAttribute?.(key) != null) {
      const value = scalar(node, key);
      if (value < 0) throw new RangeError('negative joint rating ' + key);
      result[key] = value;
    }
  }
  return result;
}

function rootTransform(pose: UrdfPose | undefined): UrdfPose {
  if (pose === undefined) return identity();
  rejectUnknownKeys('URDF root pose', pose, new Set(['position', 'rotation']));
  const position = readValue('position', pose.position, { components: 3, rule: 'finite' });
  const q = readValue('rotation', pose.rotation, { components: 4, rule: 'finite' });
  const norm = Math.hypot(...q);
  if (!(norm > 0 && Number.isFinite(norm))) throw new RangeError('invalid URDF root orientation');
  return { position, rotation: q.map((x) => x / norm) };
}

// A fixed frame may omit the inertial element or explicitly specify a
// zero spatial inertia. Do not erase small but positive physical masses.
function massless(link: UrdfNode) {
  const node = one(link, 'inertial');
  if (!node) return true;
  if (scalar(required(node, 'mass'), 'value') !== 0) return false;
  only(node, ['origin', 'mass', 'inertia']);
  origin(node);
  const tensor = required(node, 'inertia');
  return ['ixx', 'ixy', 'ixz', 'iyy', 'iyz', 'izz'].every((k) => scalar(tensor, k) === 0);
}

function readTransmissions(
  robot: UrdfNode,
  ratings: UrdfRobot['ratings'],
  chrono: ReadonlySet<string>
) {
  const transmissions = new Map<string, UrdfTransmission>();
  const coupledTransmissions = new Map<string, UrdfCoupledTransmission>();
  const names = new Set<string>(),
    bound = new Set<string>(),
    actuators = new Set<string>();
  function text(node: UrdfNode) {
    only(node, []);
    const value = node.textContent?.trim();
    if (!value) throw new TypeError('missing URDF text in ' + node.nodeName);
    return value;
  }
  function reduction(node: UrdfNode, optional = false) {
    const r = optional ? one(node, 'mechanicalReduction') : required(node, 'mechanicalReduction');
    const value = r ? decimal(text(r)) : 1;
    if (!value) throw new RangeError('zero transmission reduction');
    return value;
  }
  function rolePair(node: UrdfNode, kind: 'joint' | 'actuator') {
    const entries = children(node, kind);
    if (entries.length !== 2) throw new RangeError('expected exactly two ' + kind + ' elements');
    const roles = entries.map((e) => text(required(e, 'role')));
    const i = roles.indexOf(kind + '1'),
      j = roles.indexOf(kind + '2');
    if (i < 0 || j < 0)
      throw new RangeError('expected distinct ' + kind + '1 and ' + kind + '2 roles');
    return [entries[i]!, entries[j]!] as const;
  }
  function ports(j: UrdfNode, a: UrdfNode) {
    const joint = attr(j, 'name'),
      actuator = attr(a, 'name');
    if (bound.has(joint) || actuators.has(actuator))
      throw new RangeError('duplicate URDF transmission binding');
    if (!ratings.has(joint)) throw new RangeError('transmission requires a scalar URDF joint');
    if (chrono.has(joint))
      throw new RangeError('transmission requires the authored URDF motor axis');
    bound.add(joint);
    actuators.add(actuator);
    const offset = one(j, 'offset');
    return {
      joint,
      actuator,
      reduction: reduction(a),
      offset: offset ? decimal(text(offset)) : 0,
      jointInterfaces: children(j, 'hardwareInterface').map(text),
      actuatorInterfaces: children(a, 'hardwareInterface').map(text),
    };
  }
  for (const node of children(robot, 'transmission')) {
    only(node, ['type', 'joint', 'actuator']);
    const name = attr(node, 'name');
    if (names.has(name)) throw new RangeError('duplicate URDF transmission binding');
    names.add(name);
    const kind = text(required(node, 'type'));
    if (kind === 'transmission_interface/SimpleTransmission') {
      const joint = required(node, 'joint'),
        actuator = required(node, 'actuator');
      only(joint, ['hardwareInterface', 'offset']);
      only(actuator, ['hardwareInterface', 'mechanicalReduction']);
      const p = ports(joint, actuator);
      transmissions.set(p.actuator, { name, ...p });
      continue;
    }
    const differential = kind === 'transmission_interface/DifferentialTransmission';
    if (!differential && kind !== 'transmission_interface/FourBarLinkageTransmission')
      throw new TypeError('unsupported URDF transmission ' + kind);
    const joints = rolePair(node, 'joint'),
      motors = rolePair(node, 'actuator');
    for (const j of joints)
      only(j, [
        'hardwareInterface',
        'role',
        'mechanicalReduction',
        'offset',
        ...(differential ? ['ignoreTransmissionAbsoluteEncoder'] : []),
      ]);
    for (const a of motors) only(a, ['hardwareInterface', 'role', 'mechanicalReduction']);
    const l = ports(joints[0], motors[0]),
      r = ports(joints[1], motors[1]);
    const bypass = joints.map((j) => one(j, 'ignoreTransmissionAbsoluteEncoder'));
    for (const tag of bypass) if (tag) only(tag, []);
    coupledTransmissions.set(name, {
      name,
      type: differential ? 'differential' : 'fourBar',
      actuators: [l.actuator, r.actuator],
      joints: [l.joint, r.joint],
      actuatorReduction: [l.reduction, r.reduction],
      jointReduction: [reduction(joints[0], true), reduction(joints[1], true)],
      offsets: [l.offset, r.offset],
      jointInterfaces: [l.jointInterfaces, r.jointInterfaces],
      actuatorInterfaces: [l.actuatorInterfaces, r.actuatorInterfaces],
      ...(bypass.every(Boolean) && { ignoreTransmissionAbsoluteEncoder: true }),
    });
  }
  return { transmissions, ...(coupledTransmissions.size && { coupledTransmissions }) };
}

/** Resolve possible forward references before placing any link frames. */
function readMimics(
  robot: UrdfNode,
  chrono: ReadonlySet<string>,
  backlash?: ReadonlyMap<string, number>
) {
  const input = new Map<
    string,
    { id: string; type: string; mimic?: JointMimic; limits?: number[] }
  >();
  const nodes = children(robot, 'joint');
  if (nodes.some((n) => one(n, 'mimic'))) {
    for (const node of nodes) {
      const id = attr(node, 'name'),
        type = attr(node, 'type');
      const limit =
        (type === 'revolute' || type === 'prismatic') && !chrono.has(id)
          ? required(node, 'limit')
          : undefined;
      const m = one(node, 'mimic');
      if (m) only(m, []);
      input.set(id, {
        id,
        type: type === 'continuous' ? 'hinge' : type,
        ...(limit && { limits: [scalar(limit, 'lower'), scalar(limit, 'upper')] }),
        ...(m && {
          mimic: {
            joint: attr(m, 'joint'),
            ...(m.getAttribute?.('multiplier') != null && { multiplier: scalar(m, 'multiplier') }),
            ...(m.getAttribute?.('offset') != null && { offset: scalar(m, 'offset') }),
          },
        }),
      });
    }
  }
  if (backlash !== undefined)
    for (const [id, gap] of backlash) {
      const binding = input.get(id);
      if (!binding?.mimic || gap === undefined)
        throw new RangeError('expected backlash for a mimic follower');
      binding.mimic = { ...binding.mimic, backlash: gap };
    }
  const graph = mimicGraph(input);
  for (const id of graph.home.keys())
    if (chrono.has(id)) throw new RangeError('mimic requires the authored URDF motor axis');
  return graph;
}

/** Import a single connected rigid-link tree, including any mimic offsets. */
export function importUrdf(
  document: { readonly documentElement: UrdfNode | null },
  options: UrdfOptions = {}
): UrdfRobot {
  const robot = document.documentElement;
  if (!robot || robot.nodeName !== 'robot') throw new TypeError('expected a URDF <robot> document');
  const name = attr(robot, 'name');
  only(robot, ['link', 'joint', 'material', 'transmission']);
  rejectUnknownKeys(
    'URDF options',
    options,
    new Set([
      'fixedBase',
      'gravity',
      'cylinderSides',
      'planarMode',
      'rootPose',
      'resolveMesh',
      'meshPlacement',
      'chronoMotors',
      'mimicBacklash',
      'defaultContactMaterial',
      'bodyContactMaterials',
    ])
  );
  if (options.chronoMotors !== undefined && !Array.isArray(options.chronoMotors))
    throw new TypeError('expected an array of Chrono motor names');
  const motors = new Set(options.chronoMotors);
  if (motors.size !== (options.chronoMotors?.length ?? 0))
    throw new TypeError('duplicate Chrono motor');
  const fixed = options.fixedBase === undefined ? true : options.fixedBase;
  if (typeof fixed !== 'boolean') throw new TypeError('fixedBase must be boolean');
  if (
    options.planarMode !== undefined &&
    options.planarMode !== 'planar' &&
    options.planarMode !== 'pointPlane'
  )
    throw new TypeError('invalid URDF planarMode');
  if (
    options.meshPlacement !== undefined &&
    options.meshPlacement !== 'urdf' &&
    options.meshPlacement !== 'chrono10'
  )
    throw new TypeError('invalid URDF meshPlacement');
  if (options.resolveMesh !== undefined && typeof options.resolveMesh !== 'function')
    throw new TypeError('URDF mesh resolver must be a function');
  const links = new Map<string, UrdfNode>();
  for (const link of children(robot, 'link')) {
    only(link, ['visual', 'collision', 'inertial']);
    const id = attr(link, 'name');
    if (links.has(id)) throw new TypeError('duplicate link ' + id);
    links.set(id, link);
  }
  const fallback =
    options.defaultContactMaterial === undefined
      ? undefined
      : readMaterial(options.defaultContactMaterial);
  const overrides = new Map<string, UrdfContactMaterial>();
  if (options.bodyContactMaterials !== undefined) {
    for (const [id, material] of options.bodyContactMaterials) {
      if (!links.has(id)) throw new RangeError('unknown URDF contact material link ' + id);
      overrides.set(id, readMaterial(material));
    }
  }
  const branches = new Map<string, Array<{ child: string; node: UrdfNode }>>();
  const parented = new Set<string>();
  const jointIds = new Set<string>();
  for (const node of children(robot, 'joint')) {
    only(node, ['origin', 'axis', 'parent', 'child', 'limit', 'mimic']);
    const id = attr(node, 'name');
    if (jointIds.has(id)) throw new TypeError('duplicate joint ' + id);
    jointIds.add(id);
    const parent = attr(required(node, 'parent'), 'link');
    const child = attr(required(node, 'child'), 'link');
    if (!links.has(parent) || !links.has(child)) throw new RangeError('unknown joint link');
    if (parented.has(child)) throw new RangeError('multiple parents for ' + child);
    parented.add(child);
    const edges = branches.get(parent) ?? [];
    edges.push({ child, node });
    branches.set(parent, edges);
  }
  const { home, edges: mimics } = readMimics(robot, motors, options.mimicBacklash);
  const roots = [...links.keys()].filter((k) => !parented.has(k));
  if (roots.length !== 1) throw new RangeError('expected a single URDF root');
  const root = roots[0]!;
  const poses = new Map([[root, rootTransform(options.rootPose)]]);
  const linkOwners = new Map<string, string>();
  const geometry = new Map<string, ColliderDescriptor[]>();
  const assets: ScenarioAsset[] = [];
  const joints: ScenarioJoint[] = [];
  const linkFrames = new Map<string, UrdfPose>();
  const ratings = new Map<string, { velocity?: number; effort?: number }>();
  // Insertion-ordered traversal resolves child transforms independently of file order.
  for (const [id, pose] of poses) {
    const link = links.get(id)!;
    // A collapsed child is placed in its nearest physical ancestor's
    // principal frame. The authored pose remains the parent of its own links.
    const owner = linkOwners.get(id) ?? id;
    if (owner === id) {
      const dynamic = id !== root || !fixed;
      const massNode = one(link, 'inertial');
      if (dynamic && !massNode) throw new TypeError('missing inertial for dynamic link ' + id);
      const mass = massNode ? inertial(massNode) : undefined;
      const principal = dynamic ? mass!.frame : identity();
      linkFrames.set(id, inverse(principal));
      linkOwners.set(id, id);
      const body = compose(pose, principal);
      const colliders: ColliderDescriptor[] = [];
      geometry.set(id, colliders);
      assets.push({
        id,
        colliders,
        body: dynamic
          ? { type: 'dynamic', ...body, mass: mass!.mass, inertia: mass!.inertia }
          : { type: 'static', ...body },
      });
    }
    const frame = linkFrames.get(id)!;
    const material = overrides.get(owner) ?? fallback;
    for (const c of children(link, 'collision')) {
      for (const part of collision(c, frame, options, id)) {
        geometry.get(owner)!.push(
          material
            ? {
                ...part,
                ...material,
                combine: {
                  ...(material.friction !== undefined && { friction: 'min' as const }),
                  ...(material.restitution !== undefined && { restitution: 'min' as const }),
                },
              }
            : part
        );
      }
    }
    for (const { child, node } of branches.get(id) ?? []) {
      const type = attr(node, 'type');
      const joint = attr(node, 'name');
      const mount = origin(node);
      const childPose = compose(pose, mount);
      poses.set(child, childPose);
      const base = { id: joint, bodyA: owner, bodyB: child, anchorA: childPose.position };
      if (type === 'fixed') {
        if (massless(links.get(child)!)) {
          linkOwners.set(child, owner);
          linkFrames.set(child, compose(frame, mount));
        } else joints.push({ ...base, type: 'fixed' });
        continue;
      }
      if (type === 'floating') {
        joints.push({ ...base, type: 'generic', lockedAxes: 0, collideConnected: true });
        continue;
      }
      if (type !== 'planar' && type !== 'revolute' && type !== 'continuous' && type !== 'prismatic')
        throw new TypeError('unsupported URDF joint ' + type);
      const axisNode = one(node, 'axis');
      const axis = unit(axisNode ? vector(axisNode, 'xyz') : [1, 0, 0]);
      if (!axis) throw new RangeError('zero joint axis');
      const worldAxis = quaternionRotate(childPose.rotation, axis);
      if (type === 'planar') {
        const { LinX, AngY, AngZ } = JointAxesMask;
        joints.push(
          options.planarMode === 'pointPlane'
            ? {
                ...base,
                type: 'generic',
                axis: worldAxis,
                bodyA: child,
                bodyB: owner,
                lockedAxes: LinX,
              }
            : {
                ...base,
                type: 'generic',
                axis: worldAxis,
                lockedAxes: LinX | AngY | AngZ,
                continuousAxis: 'AngX',
              }
        );
        continue;
      }
      const limit = type === 'continuous' ? one(node, 'limit') : required(node, 'limit');
      const chrono = motors.delete(joint);
      // Chrono defines motor displacement on the parent relative to the
      // child. Its linear motor acts along the joint basis's third column.
      const motorAxis =
        type === 'prismatic' && chrono
          ? (unit(cross(axis, [0, 1, 0])) ?? unit(cross(axis, [1, 1, 0]))!)
          : axis;
      const q = home.get(joint) ?? 0;
      const mimic = mimics.get(joint);
      const slide = type === 'prismatic';
      if (q !== 0) {
        poses.set(
          child,
          compose(
            childPose,
            slide
              ? { position: scale(axis, q), rotation: [1, 0, 0, 0] }
              : { position: [0, 0, 0], rotation: quaternionFromAxisAngle(axis, q) }
          )
        );
      }
      ratings.set(joint, rating(limit));
      joints.push({
        ...base,
        type: slide ? 'prismatic' : 'hinge',
        ...(mimic && { mimic }),
        ...(q !== 0 && (slide ? { anchorB: poses.get(child)!.position } : { initialAngle: q })),
        axis: chrono ? quaternionRotate(childPose.rotation, neg(motorAxis)) : worldAxis,
        ...(type !== 'prismatic' && { continuousAngle: true }),
        ...(!chrono &&
          type !== 'continuous' && {
            limits: [scalar(limit!, 'lower'), scalar(limit!, 'upper')],
          }),
      });
    }
  }
  if (poses.size !== links.size) throw new RangeError('URDF contains disconnected cycle');
  if (motors.size) throw new RangeError('unknown or non-scalar Chrono motor');
  const g = standardGravity.toNumeric('m/s^2');
  if (typeof g !== 'number') throw new TypeError('invalid gravity conversion');
  const gravity =
    options.gravity === undefined
      ? [0, 0, -g]
      : readValue('gravity', options.gravity, { components: 3, rule: 'finite' });
  const chronoMotors = new Set(options.chronoMotors);
  const transmissions = readTransmissions(robot, ratings, chronoMotors);
  const loaded = createScenario({
    version: 1,
    world: { dims: 3, gravity },
    assets,
    instances: assets.map((a) => ({ id: a.id, asset: a.id })),
    joints,
  });
  return {
    ...loaded,
    name,
    root,
    linkFrames,
    linkOwners,
    ratings,
    ...transmissions,
    ...(mimics.size && { mimics }),
    chronoMotors,
  };
}

/** Resolve the authored link frame from its current centre-of-mass pose. */
export function urdfLinkPose(robot: UrdfRobot, id: string): UrdfPose {
  const handle = robot.bodies.get(robot.linkOwners.get(id) ?? id),
    frame = robot.linkFrames.get(id);
  if (handle === undefined || frame === undefined) throw new RangeError('unknown URDF link ' + id);
  return compose(
    { position: getPosition(robot.world, handle), rotation: getRotation(robot.world, handle) },
    frame
  );
}

/** Union of current collider bounds on the robot or one physical body.
 * Welded names select their owner. Empty geometry has no bounds. */
export function urdfCollisionBounds(robot: UrdfRobot, name?: string): Aabb | undefined {
  const owner = name === undefined ? undefined : robot.linkOwners.get(name);
  if (name !== undefined && owner === undefined) throw new RangeError('unknown URDF link ' + name);
  const bodies =
    owner === undefined ? new Set(robot.bodies.values()) : new Set([robot.bodies.get(owner)!]);
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  let found = false;
  for (const collider of robot.world.colliders.byHandle.values()) {
    if (!bodies.has(collider.body)) continue;
    const box = colliderAabb(robot.world, collider);
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k]!, box.min[k]!);
      max[k] = Math.max(max[k]!, box.max[k]!);
    }
    found = true;
  }
  return found ? { min, max } : undefined;
}
