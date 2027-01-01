/**
 * Hybrid event-bearing rigid-body constraints, contacts, Coulomb friction,
 * joint limits/stops, and axis locks for FMI 3.0 Model Exchange export.
 */
import {
  SOLVER_DEFAULTS,
  type BodyHandle,
  type ColliderHandle,
  type ColliderRecord,
  type JointHandle,
  type JointRecord,
  type World,
} from '@danielsimonjr/physjs-core';
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import { groupsMatch } from '../collision/broadphase';
import { isHalfSpace } from '../collision/half-space';
import { acceptsBodyTypes } from '../collision/interaction';
import { manifoldPoints, proximity, witnessPoint } from '../collision/narrowphase';
import { planarFeature } from '../collision/planar';
import {
  bodyPose,
  colliderPose,
  directionToWorld,
  pointToWorld,
  type Pose,
} from '../collision/pose';
import { shapeProxy, type Proxy } from '../collision/proxy';
import {
  AXES,
  add,
  cross,
  dot,
  length,
  neg,
  scale,
  sub,
  unit,
  type Vec,
} from '../collision/vector';
import { applyForceAtPoint } from '../dynamics/actions';
import { applyTorque } from '../dynamics/loads';
import { worldInverseInertia } from '../dynamics/sample';
import { material } from '../dynamics/solver';
import { rotationError, twist } from '../joints/coordinates';
import { pseudoSolve } from '../multibody/loops';
import type { LoadedScenario } from '../scenario';
import {
  getBodyType,
  isBodyEnabled,
  setAngularVelocity,
  setLinearVelocity,
  setPosition,
  setRotation,
} from '../world/bodies';

type BodyLocks = NonNullable<World['locks']> extends Map<BodyHandle, infer L> ? L : never;

export interface RigidBodyEntry {
  readonly body: BodyHandle;
  readonly slot: number;
  readonly offset: number;
  readonly dynamic: boolean;
  readonly lock?: BodyLocks | undefined;
}

interface ContactPairSpec {
  readonly index: number;
  readonly handleA: ColliderHandle;
  readonly handleB: ColliderHandle;
  readonly colliderA: ColliderRecord;
  readonly colliderB: ColliderRecord;
  readonly entryA?: RigidBodyEntry | undefined;
  readonly entryB?: RigidBodyEntry | undefined;
  readonly friction: number;
  readonly restitution: number;
  readonly polyhedral: boolean;
  readonly normalIndicator: number;
  readonly frictionIndicator: number; // -1 when friction === 0
}

/** Direction of the relative sliding motion of a contact patch: the velocity of the
 * patch center, then the spin about the normal. The four numbers have unit length. */
type Slip = [number, number, number, number];

interface ContactMode {
  active: boolean;
  sticking: boolean;
  slip: Slip;
}

interface StopSpec {
  readonly joint: JointRecord;
  readonly entryA?: RigidBodyEntry | undefined;
  readonly entryB?: RigidBodyEntry | undefined;
  readonly kind: 'angle' | 'slide' | 'distance';
  readonly side: -1 | 1; // -1 lower (q >= lo), +1 upper (q <= hi)
  readonly limit: number;
  readonly indicator: number;
}

interface RopeSpec {
  readonly joint: JointRecord;
  readonly entryA?: RigidBodyEntry | undefined;
  readonly entryB?: RigidBodyEntry | undefined;
  readonly maxLength: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly indicator: number;
}

interface ConstraintRow {
  readonly a?: RigidBodyEntry | undefined;
  readonly b?: RigidBodyEntry | undefined;
  readonly lin: [number, number, number];
  readonly angA: [number, number, number];
  readonly angB: [number, number, number];
  readonly bias: number;
  readonly kind: 'bilateral' | 'normal' | 'stick' | 'stop' | 'rope';
  readonly group: number; // pair/stop/rope index for reaction readback
  readonly point?: number | undefined; // contact point within the pair
  readonly mu?: number | undefined;
  readonly slipDir?: [number, number, number] | undefined;
  readonly rSurfA?: [number, number, number] | undefined;
  readonly rSurfB?: [number, number, number] | undefined;
  readonly gap?: number | undefined;
  readonly restitution?: number | undefined;
}

const SUPPORTED_JOINTS = new Set([
  'fixed',
  'revolute',
  'hinge',
  'prismatic',
  'cylindrical',
  'spherical',
  'distance',
  'rope',
  'spring',
  'planar',
  'pointOnLine',
  'pointOnPlane',
  'universal',
  'screw',
  'filter',
]);

const POS_CLEAR = 1e-11;
const VEL_EPS = 1e-9;
const TOUCH_EPS = 1e-9;
/** Height above the lowest point of a patch at which a corner still takes an impulse, m. */
const CORNER_EPS = 1e-6;
/** Largest position correction of bodies with joints, in metres or radians. */
const MAX_JOINED_NUDGE = 1e-4;
const POLY_SHAPES = new Set([
  'box',
  'rectangle',
  'polygon',
  'roundedRectangle',
  'roundedPolygon',
  'convexPolyhedron',
  'roundedConvexPolyhedron',
  'roundedBox',
  'triangle',
  'roundedTriangle',
  'cylinder',
  'cone',
  'roundedCylinder',
  'roundedCone',
]);

/** Joint state that this export models or that carries no force. Anything else is refused,
 * so an option added to the engine cannot be dropped from an exported model without notice. */
const MODELED_JOINT_FIELDS: ReadonlySet<string> = new Set<keyof JointRecord>([
  'type',
  'bodyA',
  'bodyB',
  'localAnchorA',
  'localAnchorB',
  'localAxisA',
  'localAxisB',
  'reference',
  'collideConnected',
  'enabled',
  'springModel',
  'stiffness',
  'damping',
  'restLength',
  'pitch',
  'rotary',
  'unwrappedAngle',
  'servo',
  'limits',
  'reaction',
]);
const SERVO_JOINTS = new Set(['revolute', 'hinge', 'prismatic', 'cylindrical']);
const LIMITED_JOINTS = new Set([...SERVO_JOINTS, 'distance', 'pointOnLine']);

function checkJointOptions(j: JointRecord) {
  const refuse = (option: string): never => {
    throw new TypeError(`model exchange does not support ${option} on ${j.type} joints`);
  };
  for (const [key, value] of Object.entries(j))
    if (value !== undefined && !MODELED_JOINT_FIELDS.has(key)) refuse(key);
  for (const [key, value] of Object.entries(j.rotary ?? {}))
    if (value !== undefined && key !== 'limits') refuse('rotary.' + key);
  // An acceleration spring scales with the effective mass. The export applies a force law.
  if (j.springModel === 'acceleration') refuse('springModel acceleration');
  if (j.servo && (j.servo.sampled || !SERVO_JOINTS.has(j.type))) refuse('servo');
  if (j.limits && !LIMITED_JOINTS.has(j.type)) refuse('limits');
  // The state holds orientations, which do not record full turns.
  if (j.unwrappedAngle !== undefined && (j.limits || j.servo || j.rotary?.limits))
    refuse('continuousAngle with limits or a servo');
}

function checkColliderOptions(c: ColliderRecord) {
  const refuse = (option: string): never => {
    throw new TypeError(`model exchange does not support collider ${option}`);
  };
  if (c.surfaceVelocity?.some((v) => v !== 0)) refuse('surfaceVelocity');
  for (const key of [
    'rollingResistance',
    'rollingFriction',
    'spinningFriction',
    'contactSkin',
    'oneSided',
  ] as const)
    if (c[key]) refuse(key);
}

function perpBasis(axis: Vec): [[number, number, number], [number, number, number]] {
  const ref = AXES.reduce((best, cur) =>
    Math.abs(dot(axis, cur)) < Math.abs(dot(axis, best)) ? cur : best
  );
  const t1 = unit(cross(axis, ref))!;
  const t2 = cross(axis, t1);
  return [
    [t1[0]!, t1[1]!, t1[2]!],
    [t2[0]!, t2[1]!, t2[2]!],
  ];
}

function vec3(v: readonly number[]): [number, number, number] {
  return [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0];
}

/** Relative angle about the joint axis, as the solver measures it. */
function jointAngle(joint: JointRecord, poseA: Pose, poseB: Pose, worldAxis: number[]): number {
  return twist(rotationError(joint, poseA, poseB), worldAxis);
}

/** Distance that a `distance` joint holds, or undefined when its limits leave a range. */
function heldDistance(j: JointRecord): number | undefined {
  if (!j.limits) return j.restLength;
  return j.limits[0] === j.limits[1] ? j.limits[0] : undefined;
}

/** Whether a joint keeps its two anchors at one point, as the solver does for a zero length. */
function pinsAnchors(j: JointRecord): boolean {
  return j.type === 'rope' ? j.restLength === 0 && !(j.stiffness > 0) : heldDistance(j) === 0;
}

/**
 * Impulse of two friction rows after one block step. `mobility` is their inverse mass matrix and
 * `drive` the slip speed that the whole impulse must remove. Inside the Coulomb disk the slip ends.
 * On its edge the impulse is (mobility + s I)^-1 drive with s >= 0, so it opposes the slip that stays.
 */
function diskImpulse(
  mobility: readonly [number, number, number],
  drive: readonly [number, number],
  cap: number
): [number, number] {
  if (!(cap > 0)) return [0, 0];
  const [a, b, d] = mobility;
  const mean = 0.5 * (a + d),
    spread = Math.hypot(0.5 * (a - d), b);
  const turn = 0.5 * Math.atan2(2 * b, a - d);
  const c = Math.cos(turn),
    k = Math.sin(turn);
  const gains = [mean + spread, Math.max(0, mean - spread)];
  const parts = [c * drive[0] + k * drive[1], c * drive[1] - k * drive[0]];
  // A direction that cannot move needs no impulse.
  const free = gains.map((g) => g > 1e-12 * gains[0]!);
  const at = (s: number) => parts.map((x, i) => (free[i] ? x / (gains[i]! + s) : 0));
  let local = at(0);
  if (Math.hypot(...local) > cap) {
    const size = Math.hypot(...parts.filter((_, i) => free[i]));
    let low = Math.max(0, size / cap - gains[0]!),
      high = size / cap;
    for (let n = 0; n < 100; n++) {
      const middle = 0.5 * (low + high);
      if (middle <= low || middle >= high) break;
      if (Math.hypot(...at(middle)) > cap) low = middle;
      else high = middle;
    }
    local = at(high);
  }
  return [c * local[0]! - k * local[1]!, k * local[0]! + c * local[1]!];
}

/** Whether the outward normal `n` of a contact turns with this solid: a half-space or a flat face. */
function ownsNormal(solid: Proxy, n: Vec): boolean {
  if (solid.halfSpace) return true;
  const aligned = 1 - 1e-9;
  if (solid.planar)
    return solid.planar.length > 1 && planarFeature(solid.planar, n).alignment > aligned;
  const [a, b, c] = solid.feature(n);
  const face = a && b && c && unit(cross(sub(b, a), sub(c, a)));
  return !!face && Math.abs(dot(face, n)) > aligned;
}

export interface RigidEventRuntime {
  readonly indicatorCount: number;
  readonly needsCompletedStep: boolean;
  readonly hasConstraints: boolean;
  readonly modeByteLength: number;
  createModes(): RigidEventModes;
  resetModes(modes: RigidEventModes): void;
  serializeModes(modes: RigidEventModes): Uint8Array;
  deserializeModes(bytes: Uint8Array): RigidEventModes;
  applySmoothJointLoads(world: World): void;
  solveContinuous(
    world: World,
    x: Float64Array,
    freeAccel: Float64Array,
    modes: RigidEventModes,
    indicatorsOut: Float64Array
  ): void;
  updateDiscreteStates(
    world: World,
    x: Float64Array,
    inputs: Float64Array,
    modes: RigidEventModes,
    computeFreeAccel: (w: World, state: Float64Array) => Float64Array
  ): boolean;
  needsSecondaryEvent(world: World, x: Float64Array, modes: RigidEventModes): boolean;
  projectLockedVelocities(x: Float64Array): boolean;
}

export interface RigidEventModes {
  readonly contacts: ContactMode[];
  readonly stops: boolean[];
  readonly ropes: boolean[];
}

export function prepareRigidEvents(
  scene: LoadedScenario,
  base: World,
  entries: readonly RigidBodyEntry[],
  addIndicator: (name: string) => number
): RigidEventRuntime {
  const dims = base.dims;
  const flat = dims === 2;
  const poseWidth = flat ? 3 : 7;
  const stateStride = flat ? 6 : 13;
  const entryByBody = new Map<BodyHandle, RigidBodyEntry>(entries.map((e) => [e.body, e]));

  if (base.solver.options?.contactForceModel !== undefined)
    throw new TypeError('model exchange does not support compliant SMC contactForceModel');

  // Collect joints and validate compatibility
  const joints: JointRecord[] = [];
  const excludedPairs = new Set<string>();
  const pairKey = (a: BodyHandle, b: BodyHandle) => (a < b ? `${a}:${b}` : `${b}:${a}`);

  for (const [, handle] of scene.joints as ReadonlyMap<string, JointHandle>) {
    const j = base.joints.byHandle.get(handle);
    if (!j || j.enabled === false) continue;
    // Like the solver, ignore a joint to a disabled body.
    if (!isBodyEnabled(base, j.bodyA) || !isBodyEnabled(base, j.bodyB)) continue;
    if (!SUPPORTED_JOINTS.has(j.type))
      throw new TypeError(`model exchange does not support ${j.type} joints`);
    checkJointOptions(j);
    if (!j.collideConnected) excludedPairs.add(pairKey(j.bodyA, j.bodyB));
    joints.push(j);
  }

  // No position projection corrects a bilateral joint, so refuse one that starts apart. A large
  // correction of a stop or rope would pull the joints of its bodies apart, so refuse that too.
  for (const j of joints) {
    if (!entryByBody.get(j.bodyA)?.dynamic && !entryByBody.get(j.bodyB)?.dynamic) continue;
    if (initialError(j) > 1e-6)
      throw new RangeError(
        `inconsistent initial ${j.type} joint${j.type === 'distance' ? ' restLength' : ''}`
      );
  }

  /** Largest position error of the equality constraints, in metres or radians. */
  function initialError(j: JointRecord): number {
    const poseA = bodyPose(base, j.bodyA);
    const poseB = bodyPose(base, j.bodyB);
    const sep = sub(pointToWorld(poseB, j.localAnchorB), pointToWorld(poseA, j.localAnchorA));
    const axis = directionToWorld(poseA, j.localAxisA);
    const axisB = directionToWorld(poseB, j.localAxisB);
    const along = dot(axis, sep);
    const off = length(sub(sep, scale(axis, along)));
    const tilt = flat ? 0 : Math.atan2(length(cross(axis, axisB)), dot(axis, axisB));
    const turn = 2 * length(rotationError(j, poseA, poseB).slice(1));
    const angle = jointAngle(j, poseA, poseB, axis);
    const outside = (limits: ArrayLike<number> | undefined, value: number) =>
      limits ? Math.max(0, limits[0]! - value, value - limits[1]!) : 0;
    switch (j.type) {
      case 'fixed':
        return Math.max(length(sep), turn);
      case 'revolute':
      case 'hinge':
        return Math.max(length(sep), tilt, outside(j.limits, angle));
      case 'spherical':
        return length(sep);
      case 'universal':
        return Math.max(length(sep), flat ? 0 : Math.abs(dot(axis, axisB)));
      case 'distance':
        return outside(j.limits ?? [j.restLength, j.restLength], length(sep));
      case 'rope':
        return j.stiffness > 0 ? 0 : outside([0, j.restLength], length(sep));
      case 'prismatic':
        return Math.max(off, turn, outside(j.limits, along));
      case 'cylindrical':
        return Math.max(off, tilt, outside(j.limits, along), outside(j.rotary?.limits, angle));
      case 'pointOnLine':
        return Math.max(off, outside(j.limits, along));
      case 'screw':
        return Math.max(
          off,
          tilt,
          Math.abs(along - j.restLength - ((j.pitch ?? 1) / (2 * Math.PI)) * angle)
        );
      case 'planar':
        return Math.max(Math.abs(along), tilt);
      case 'pointOnPlane':
        return Math.abs(along);
      default:
        return 0;
    }
  }

  // Enumerate eligible collider pairs
  const colliders = Array.from(base.colliders.byHandle.entries()).filter(
    ([, c]) => c.enabled !== false && !c.sensor && isBodyEnabled(base, c.body)
  );
  // FMI fixes the number of indicators, and each one needs its gap at every evaluation.
  // So each eligible pair stays in the list. Collision groups remove pairs.
  const contactPairs: ContactPairSpec[] = [];
  let polyhedralFound = false;
  for (let i = 0; i < colliders.length; i++) {
    const [hA, cA] = colliders[i]!;
    for (let j = i + 1; j < colliders.length; j++) {
      const [hB, cB] = colliders[j]!;
      if (cA.body === cB.body) continue;
      if (excludedPairs.has(pairKey(cA.body, cB.body))) continue;
      if (isHalfSpace(cA.shape) && isHalfSpace(cB.shape)) continue;
      if (getBodyType(base, cA.body) === 'static' && getBodyType(base, cB.body) === 'static')
        continue;
      if (!groupsMatch(cA.collisionGroups, cB.collisionGroups)) continue;
      if (!groupsMatch(cA.solverGroups, cB.solverGroups)) continue;
      if (!acceptsBodyTypes(base, cA, cB)) continue;
      const dominance = (body: BodyHandle) =>
        base.solver.bodyOptions?.get(body)?.dominanceGroup ?? 0;
      if (
        getBodyType(base, cA.body) === 'dynamic' &&
        getBodyType(base, cB.body) === 'dynamic' &&
        dominance(cA.body) !== dominance(cB.body)
      )
        throw new TypeError('model exchange does not support contacts of different dominanceGroup');
      checkColliderOptions(cA);
      checkColliderOptions(cB);
      const pair = { colliderA: hA, colliderB: hB };
      const friction = material(base, pair, 'friction');
      const frictionModel = base.solver.options?.frictionModel ?? 'coulomb';
      if (frictionModel === 'compression' || (friction > 0 && frictionModel !== 'coulomb'))
        throw new TypeError(`model exchange does not support frictionModel '${frictionModel}'`);
      const restitution = material(base, pair, 'restitution');
      const polyhedral = POLY_SHAPES.has(cA.shape.type) || POLY_SHAPES.has(cB.shape.type);
      if (polyhedral) polyhedralFound = true;
      const idx = contactPairs.length + 1;
      const normalIndicator = addIndicator(`event.contact${idx}.normal`);
      const frictionIndicator = friction > 0 ? addIndicator(`event.contact${idx}.friction`) : -1;
      contactPairs.push({
        index: contactPairs.length,
        handleA: hA,
        handleB: hB,
        colliderA: cA,
        colliderB: cB,
        entryA: entryByBody.get(cA.body),
        entryB: entryByBody.get(cB.body),
        friction,
        restitution,
        polyhedral,
        normalIndicator,
        frictionIndicator,
      });
    }
  }

  // Enumerate joint stops & ropes
  const stops: StopSpec[] = [];
  const ropes: RopeSpec[] = [];
  // Equal limits leave no travel. Such a stop is an equality without events.
  const heldStops: StopSpec[] = [];
  let jIdx = 0;
  for (const j of joints) {
    jIdx++;
    const entryA = entryByBody.get(j.bodyA);
    const entryB = entryByBody.get(j.bodyB);
    if (j.type === 'rope') {
      if (pinsAnchors(j)) continue;
      const ind = addIndicator(`event.joint${jIdx}.rope`);
      ropes.push({
        joint: j,
        entryA,
        entryB,
        maxLength: j.restLength,
        stiffness: j.stiffness,
        damping: j.damping,
        indicator: ind,
      });
      continue;
    }
    const addStops = (
      kind: StopSpec['kind'],
      limits: ArrayLike<number>,
      names: readonly [string, string]
    ) => {
      const spec = { joint: j, entryA, entryB, kind };
      const [lower, upper] = Array.from(limits);
      if (lower === upper) {
        heldStops.push({ ...spec, side: -1, limit: lower!, indicator: -1 });
        return;
      }
      const event = (name: string) => addIndicator(`event.joint${jIdx}.${name}`);
      stops.push({ ...spec, side: -1, limit: lower!, indicator: event(names[0]) });
      stops.push({ ...spec, side: 1, limit: upper!, indicator: event(names[1]) });
    };
    // A distance joint with equal limits is a rod, see buildBilateralRows.
    if (j.limits && !(j.type === 'distance' && heldDistance(j) !== undefined)) {
      const angular = j.type === 'revolute' || j.type === 'hinge';
      addStops(angular ? 'angle' : j.type === 'distance' ? 'distance' : 'slide', j.limits, [
        'lower',
        'upper',
      ]);
    }
    if (j.type === 'cylindrical' && j.rotary?.limits)
      addStops('angle', j.rotary.limits, ['rotLower', 'rotUpper']);
  }

  const indicatorCount =
    contactPairs.reduce((s, p) => s + (p.frictionIndicator >= 0 ? 2 : 1), 0) +
    stops.length +
    ropes.length;
  const hasLocks = entries.some((e) => e.lock !== undefined);
  const hasConstraints =
    hasLocks ||
    joints.length > 0 ||
    contactPairs.length > 0 ||
    stops.length > 0 ||
    ropes.length > 0;
  const restThreshold = Math.max(
    1e-4,
    base.solver.options?.restitutionThreshold ?? SOLVER_DEFAULTS.restitutionThreshold
  );

  // Mode byte layout: per contact (1 flag byte + 32 bytes slip), per stop (1 byte), per rope (1 byte)
  const modeByteLength = contactPairs.length * 33 + stops.length + ropes.length;

  function createModes(): RigidEventModes {
    return {
      contacts: contactPairs.map(() => ({ active: false, sticking: false, slip: [1, 0, 0, 0] })),
      stops: stops.map(() => false),
      ropes: ropes.map(() => false),
    };
  }

  function resetModes(modes: RigidEventModes) {
    for (const c of modes.contacts) {
      c.active = false;
      c.sticking = false;
      c.slip = [1, 0, 0, 0];
    }
    modes.stops.fill(false);
    modes.ropes.fill(false);
  }

  function serializeModes(modes: RigidEventModes): Uint8Array {
    const out = new Uint8Array(modeByteLength);
    const view = new DataView(out.buffer);
    let pos = 0;
    for (const c of modes.contacts) {
      out[pos++] = (c.active ? 1 : 0) | (c.sticking ? 2 : 0);
      c.slip.forEach((v, k) => view.setFloat64(pos + 8 * k, v, true));
      pos += 32;
    }
    for (const s of modes.stops) out[pos++] = s ? 1 : 0;
    for (const r of modes.ropes) out[pos++] = r ? 1 : 0;
    return out;
  }

  function deserializeModes(bytes: Uint8Array): RigidEventModes {
    if (bytes.length !== modeByteLength) throw new RangeError('incompatible event mode buffer');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let pos = 0;
    const contacts: ContactMode[] = [];
    for (let i = 0; i < contactPairs.length; i++) {
      const flag = bytes[pos++]!;
      if (flag > 3 || (!((flag & 1) !== 0) && (flag & 2) !== 0))
        throw new RangeError('invalid contact discrete mode byte');
      const start = pos;
      const slip = [0, 1, 2, 3].map((k) => view.getFloat64(start + 8 * k, true)) as Slip;
      pos += 32;
      if (!(Math.abs(Math.hypot(...slip) - 1) <= 1e-9))
        throw new RangeError('slip direction must have unit length');
      contacts.push({
        active: (flag & 1) !== 0,
        sticking: (flag & 2) !== 0,
        slip,
      });
    }
    const nextStops: boolean[] = [];
    for (let i = 0; i < stops.length; i++) {
      const b = bytes[pos++]!;
      if (b !== 0 && b !== 1) throw new RangeError('invalid stop discrete mode byte');
      nextStops.push(b === 1);
    }
    const nextRopes: boolean[] = [];
    for (let i = 0; i < ropes.length; i++) {
      const b = bytes[pos++]!;
      if (b !== 0 && b !== 1) throw new RangeError('invalid rope discrete mode byte');
      nextRopes.push(b === 1);
    }
    return { contacts, stops: nextStops, ropes: nextRopes };
  }

  // Body velocity/inertia readers from state x and world
  function linVel(e: RigidBodyEntry | undefined, x: Float64Array): [number, number, number] {
    if (!e) return [0, 0, 0];
    const i = e.offset + poseWidth;
    return flat ? [x[i]!, x[i + 1]!, 0] : [x[i]!, x[i + 1]!, x[i + 2]!];
  }

  function angVel(e: RigidBodyEntry | undefined, x: Float64Array): [number, number, number] {
    if (!e) return [0, 0, 0];
    const i = e.offset + poseWidth + dims;
    return flat ? [0, 0, x[i]!] : [x[i]!, x[i + 1]!, x[i + 2]!];
  }

  function linInvMass(e: RigidBodyEntry | undefined): [number, number, number] {
    if (!e || !e.dynamic) return [0, 0, 0];
    const im = base.bodies.fields.inverseMass[e.slot]!;
    const lk = e.lock?.translation;
    return [lk?.[0] ? 0 : im, lk?.[1] ? 0 : im, flat || lk?.[2] ? 0 : im];
  }

  function invInertiaMul(
    world: World,
    e: RigidBodyEntry | undefined,
    v: readonly number[]
  ): [number, number, number] {
    if (!e || !e.dynamic) return [0, 0, 0];
    const invI = base.bodies.fields.inverseInertia.subarray(e.slot * 3, e.slot * 3 + 3);
    if (flat) {
      const locked =
        e.lock?.rotation === true || (Array.isArray(e.lock?.rotation) && e.lock.rotation[2]);
      return [0, 0, locked ? 0 : invI[2]! * v[2]!];
    }
    const pose = bodyPose(world, e.body);
    const out = worldInverseInertia(pose.rotation, Array.from(invI), v, e.lock?.rotation);
    return [out[0]!, out[1]!, out[2]!];
  }

  function rowVel(row: ConstraintRow, x: Float64Array): number {
    const vA = linVel(row.a, x);
    const vB = linVel(row.b, x);
    const wA = angVel(row.a, x);
    const wB = angVel(row.b, x);
    return dot(row.lin, sub(vB, vA)) + dot(row.angB, wB) - dot(row.angA, wA);
  }

  function rowAcc(row: ConstraintRow, accel: Float64Array): number {
    let sum = 0;
    if (row.b) {
      const i = row.b.offset + poseWidth;
      sum += row.lin[0] * accel[i]! + row.lin[1] * accel[i + 1]!;
      if (!flat) {
        sum += row.lin[2] * accel[i + 2]!;
        sum +=
          row.angB[0] * accel[i + 3]! + row.angB[1] * accel[i + 4]! + row.angB[2] * accel[i + 5]!;
      } else {
        sum += row.angB[2] * accel[i + 2]!;
      }
    }
    if (row.a) {
      const i = row.a.offset + poseWidth;
      sum -= row.lin[0] * accel[i]! + row.lin[1] * accel[i + 1]!;
      if (!flat) {
        sum -= row.lin[2] * accel[i + 2]!;
        sum -=
          row.angA[0] * accel[i + 3]! + row.angA[1] * accel[i + 4]! + row.angA[2] * accel[i + 5]!;
      } else {
        sum -= row.angA[2] * accel[i + 2]!;
      }
    }
    return sum;
  }

  function projectLockedVelocities(x: Float64Array): boolean {
    let changed = false;
    for (const e of entries) {
      if (!e.lock) continue;
      const vOff = e.offset + poseWidth;
      if (e.lock.translation) {
        for (let k = 0; k < dims; k++) {
          if (e.lock.translation[k] && x[vOff + k] !== 0) {
            x[vOff + k] = 0;
            changed = true;
          }
        }
      }
      if (e.lock.rotation) {
        const wOff = vOff + dims;
        if (flat) {
          const lk =
            e.lock.rotation === true || (Array.isArray(e.lock.rotation) && e.lock.rotation[2]);
          if (lk && x[wOff] !== 0) {
            x[wOff] = 0;
            changed = true;
          }
        } else {
          for (let k = 0; k < 3; k++) {
            const lk =
              e.lock.rotation === true || (Array.isArray(e.lock.rotation) && e.lock.rotation[k]);
            if (lk && x[wOff + k] !== 0) {
              x[wOff + k] = 0;
              changed = true;
            }
          }
        }
      }
    }
    return changed;
  }

  function syncWorldFromState(world: World, x: Float64Array) {
    for (const e of entries) {
      const i = e.offset;
      setPosition(world, e.body, x.subarray(i, i + dims));
      setRotation(world, e.body, x.subarray(i + dims, i + poseWidth));
      setLinearVelocity(world, e.body, x.subarray(i + poseWidth, i + poseWidth + dims));
      setAngularVelocity(world, e.body, x.subarray(i + poseWidth + dims, i + stateStride));
    }
  }

  function applySmoothJointLoads(world: World) {
    for (const j of joints) {
      if (j.type === 'spring' || (j.type === 'rope' && j.stiffness > 0)) {
        const poseA = bodyPose(world, j.bodyA);
        const poseB = bodyPose(world, j.bodyB);
        const pA = pointToWorld(poseA, j.localAnchorA);
        const pB = pointToWorld(poseB, j.localAnchorB);
        const dVec = sub(pB, pA);
        const dist = length(dVec);
        if (dist <= 1e-12) continue;
        const ext = dist - j.restLength;
        if (j.type === 'rope' && ext <= 0) continue;
        const dir = scale(dVec, 1 / dist);
        const eA = entryByBody.get(j.bodyA);
        const eB = entryByBody.get(j.bodyB);
        const rA = sub(pA, poseA.position);
        const rB = sub(pB, poseB.position);
        const vA = eA
          ? add(
              Array.from(base.bodies.fields.linearVelocity.subarray(0, 3)).map((_, k) =>
                k < dims ? world.bodies.fields.linearVelocity[eA.slot * 3 + k]! : 0
              ),
              cross(
                Array.from(
                  world.bodies.fields.angularVelocity.subarray(eA.slot * 3, eA.slot * 3 + 3)
                ),
                rA
              )
            )
          : [0, 0, 0];
        const vB = eB
          ? add(
              Array.from(base.bodies.fields.linearVelocity.subarray(0, 3)).map((_, k) =>
                k < dims ? world.bodies.fields.linearVelocity[eB.slot * 3 + k]! : 0
              ),
              cross(
                Array.from(
                  world.bodies.fields.angularVelocity.subarray(eB.slot * 3, eB.slot * 3 + 3)
                ),
                rB
              )
            )
          : [0, 0, 0];
        const vRel = dot(dir, sub(vB, vA));
        let forceMag = j.stiffness * ext + j.damping * vRel;
        if (j.type === 'rope' && forceMag < 0) forceMag = 0;
        const fOnA = scale(dir, forceMag);
        const fOnB = scale(dir, -forceMag);
        if (eA?.dynamic) applyForceAtPoint(world, j.bodyA, fOnA.slice(0, dims), pA.slice(0, dims));
        if (eB?.dynamic) applyForceAtPoint(world, j.bodyB, fOnB.slice(0, dims), pB.slice(0, dims));
      } else if (j.servo) {
        const poseA = bodyPose(world, j.bodyA);
        const poseB = bodyPose(world, j.bodyB);
        const axis = directionToWorld(poseA, j.localAxisA);
        const eA = entryByBody.get(j.bodyA);
        const eB = entryByBody.get(j.bodyB);
        if (j.type === 'revolute' || j.type === 'hinge') {
          const q = jointAngle(j, poseA, poseB, axis);
          const wA = eA
            ? Array.from(world.bodies.fields.angularVelocity.subarray(eA.slot * 3, eA.slot * 3 + 3))
            : [0, 0, 0];
          const wB = eB
            ? Array.from(world.bodies.fields.angularVelocity.subarray(eB.slot * 3, eB.slot * 3 + 3))
            : [0, 0, 0];
          const speed = dot(axis, sub(wB, wA));
          const u = Math.max(
            -j.servo.maxEffort,
            Math.min(
              j.servo.maxEffort,
              j.servo.stiffness * (j.servo.target - q) - j.servo.damping * speed
            )
          );
          const tau = scale(axis, u);
          if (eA?.dynamic) applyTorque(world, j.bodyA, flat ? [-tau[2]!] : neg(tau));
          if (eB?.dynamic) applyTorque(world, j.bodyB, flat ? [tau[2]!] : tau);
        } else if (j.type === 'prismatic' || j.type === 'cylindrical') {
          const pA = pointToWorld(poseA, j.localAnchorA);
          const pB = pointToWorld(poseB, j.localAnchorB);
          const d = sub(pB, pA);
          const s = dot(axis, d);
          const rA = sub(pA, poseA.position);
          const rB = sub(pB, poseB.position);
          const vA = eA
            ? add(
                Array.from(
                  world.bodies.fields.linearVelocity.subarray(eA.slot * 3, eA.slot * 3 + 3)
                ),
                cross(
                  Array.from(
                    world.bodies.fields.angularVelocity.subarray(eA.slot * 3, eA.slot * 3 + 3)
                  ),
                  rA
                )
              )
            : [0, 0, 0];
          const vB = eB
            ? add(
                Array.from(
                  world.bodies.fields.linearVelocity.subarray(eB.slot * 3, eB.slot * 3 + 3)
                ),
                cross(
                  Array.from(
                    world.bodies.fields.angularVelocity.subarray(eB.slot * 3, eB.slot * 3 + 3)
                  ),
                  rB
                )
              )
            : [0, 0, 0];
          const speed = dot(axis, sub(vB, vA));
          const u = Math.max(
            -j.servo.maxEffort,
            Math.min(
              j.servo.maxEffort,
              j.servo.stiffness * (j.servo.target - s) - j.servo.damping * speed
            )
          );
          const f = scale(axis, u);
          if (eA?.dynamic)
            applyForceAtPoint(world, j.bodyA, neg(f).slice(0, dims), pA.slice(0, dims));
          if (eB?.dynamic) applyForceAtPoint(world, j.bodyB, f.slice(0, dims), pB.slice(0, dims));
        }
      }
    }
  }

  function buildBilateralRows(world: World, x: Float64Array): ConstraintRow[] {
    const rows: ConstraintRow[] = [];
    for (const j of joints) {
      // A filter joint carries no force. It only removes its pair from the contacts.
      if (j.type === 'filter' || j.type === 'spring') continue;
      if (j.type === 'rope' && !pinsAnchors(j)) continue;
      const eA = entryByBody.get(j.bodyA);
      const eB = entryByBody.get(j.bodyB);
      const poseA = bodyPose(world, j.bodyA);
      const poseB = bodyPose(world, j.bodyB);
      const wA = angVel(eA, x);
      const wB = angVel(eB, x);
      const vA = linVel(eA, x);
      const vB = linVel(eB, x);
      const pA = pointToWorld(poseA, j.localAnchorA);
      const pB = pointToWorld(poseB, j.localAnchorB);
      const rA = vec3(sub(pA, poseA.position));
      const rB = vec3(sub(pB, poseB.position));
      const cA = cross(wA, cross(wA, rA));
      const cB = cross(wB, cross(wB, rB));
      const anchorBias = sub(cB, cA);

      const pushAnchor = (dir: Vec, extraBias = 0) => {
        const d3 = vec3(dir);
        rows.push({
          a: eA,
          b: eB,
          lin: d3,
          angA: vec3(cross(rA, d3)),
          angB: vec3(cross(rB, d3)),
          bias: dot(d3, anchorBias) + extraBias,
          kind: 'bilateral',
          group: -1,
        });
      };

      const pushAngular = (dir: Vec, bias = 0) => {
        const d3 = vec3(dir);
        rows.push({
          a: eA,
          b: eB,
          lin: [0, 0, 0],
          angA: d3,
          angB: d3,
          bias,
          kind: 'bilateral',
          group: -1,
        });
      };

      if (j.type === 'fixed') {
        for (let k = 0; k < dims; k++) pushAnchor(AXES[k]!);
        if (flat) pushAngular([0, 0, 1]);
        else for (let k = 0; k < 3; k++) pushAngular(AXES[k]!);
      } else if (j.type === 'revolute' || j.type === 'hinge') {
        for (let k = 0; k < dims; k++) pushAnchor(AXES[k]!);
        if (!flat) {
          const axA = directionToWorld(poseA, j.localAxisA);
          const axB = directionToWorld(poseB, j.localAxisB);
          const [t1, t2] = perpBasis(axA);
          for (const tk of [t1, t2]) {
            const c = cross(axB, tk);
            const bias = dot(
              add(cross(cross(wB, axB), tk), cross(axB, cross(wA, tk))),
              sub(wB, wA)
            );
            pushAngular(c, bias);
          }
        }
      } else if (j.type === 'spherical') {
        for (let k = 0; k < dims; k++) pushAnchor(AXES[k]!);
      } else if ((j.type === 'distance' || j.type === 'rope') && pinsAnchors(j)) {
        for (let k = 0; k < dims; k++) pushAnchor(AXES[k]!);
      } else if (j.type === 'distance' && heldDistance(j) !== undefined) {
        const sep = sub(pB, pA);
        const dist = length(sep);
        if (dist > 1e-12) {
          const n = scale(sep, 1 / dist);
          const relV = sub(add(vB, cross(wB, rB)), add(vA, cross(wA, rA)));
          const vn = dot(n, relV);
          const vPerp = sub(relV, scale(n, vn));
          pushAnchor(n, dot(vPerp, vPerp) / dist);
        }
      } else if (
        j.type === 'prismatic' ||
        j.type === 'cylindrical' ||
        j.type === 'pointOnLine' ||
        j.type === 'screw'
      ) {
        const axA = directionToWorld(poseA, j.localAxisA);
        const sep = sub(pB, pA);
        const relV = sub(add(vB, cross(wB, rB)), add(vA, cross(wA, rA)));
        const perp = flat ? [vec3([-axA[1]!, axA[0]!, 0])] : perpBasis(axA);
        for (const tk of perp) {
          const wCrossT = cross(wA, tk);
          const extra = 2 * dot(wCrossT, relV) + dot(cross(wA, wCrossT), sep);
          // Account for moving-frame rotation of tk on body A: J_angA = (rA + sep) x tk
          const rAPlus = vec3(add(rA, sep));
          rows.push({
            a: eA,
            b: eB,
            lin: tk,
            angA: vec3(cross(rAPlus, tk)),
            angB: vec3(cross(rB, tk)),
            bias: dot(tk, anchorBias) + extra,
            kind: 'bilateral',
            group: -1,
          });
        }
        if (j.type === 'prismatic') {
          if (flat) pushAngular([0, 0, 1]);
          else for (let k = 0; k < 3; k++) pushAngular(AXES[k]!);
        } else if ((j.type === 'cylindrical' || j.type === 'screw') && !flat) {
          const axB = directionToWorld(poseB, j.localAxisB);
          const [t1, t2] = perpBasis(axA);
          for (const tk of [t1, t2]) {
            const c = cross(axB, tk);
            const bias = dot(
              add(cross(cross(wB, axB), tk), cross(axB, cross(wA, tk))),
              sub(wB, wA)
            );
            pushAngular(c, bias);
          }
        }
        if (j.type === 'screw') {
          const lead = (j.pitch ?? 1) / (2 * Math.PI);
          const wCrossA = cross(wA, axA);
          const extra = 2 * dot(wCrossA, relV) + dot(cross(wA, wCrossA), sep);
          const rAPlus = vec3(add(rA, sep));
          rows.push({
            a: eA,
            b: eB,
            lin: vec3(axA),
            angA: vec3(sub(cross(rAPlus, axA), scale(axA, lead))),
            angB: vec3(sub(cross(rB, axA), scale(axA, lead))),
            bias: dot(axA, anchorBias) + extra,
            kind: 'bilateral',
            group: -1,
          });
        }
      } else if (j.type === 'planar' || j.type === 'pointOnPlane') {
        const nA = directionToWorld(poseA, j.localAxisA);
        const sep = sub(pB, pA);
        const relV = sub(add(vB, cross(wB, rB)), add(vA, cross(wA, rA)));
        const wCrossN = cross(wA, nA);
        const extra = 2 * dot(wCrossN, relV) + dot(cross(wA, wCrossN), sep);
        const rAPlus = vec3(add(rA, sep));
        rows.push({
          a: eA,
          b: eB,
          lin: vec3(nA),
          angA: vec3(cross(rAPlus, nA)),
          angB: vec3(cross(rB, nA)),
          bias: dot(nA, anchorBias) + extra,
          kind: 'bilateral',
          group: -1,
        });
        if (j.type === 'planar' && !flat) {
          const nB = directionToWorld(poseB, j.localAxisB);
          const [t1, t2] = perpBasis(nA);
          for (const tk of [t1, t2]) {
            const c = cross(nB, tk);
            const bias = dot(add(cross(cross(wB, nB), tk), cross(nB, cross(wA, tk))), sub(wB, wA));
            pushAngular(c, bias);
          }
        }
      } else if (j.type === 'universal' && !flat) {
        for (let k = 0; k < 3; k++) pushAnchor(AXES[k]!);
        const axA = directionToWorld(poseA, j.localAxisA);
        const axB = directionToWorld(poseB, j.localAxisB);
        const c = cross(axA, axB);
        const bias = dot(add(cross(cross(wA, axA), axB), cross(axA, cross(wB, axB))), sub(wB, wA));
        pushAngular(c, bias);
      }
    }
    for (const s of heldStops) rows.push({ ...evaluateStop(world, s, x).row, kind: 'bilateral' });
    return rows;
  }

  function evaluateContactPair(world: World, pair: ContactPairSpec, x: Float64Array) {
    const poseA = colliderPose(world, pair.colliderA);
    const poseB = colliderPose(world, pair.colliderB);
    const pA = shapeProxy(pair.colliderA.shape, poseA);
    const pB = shapeProxy(pair.colliderB.shape, poseB);
    const near = proximity(pA, pB);
    const pts =
      pair.polyhedral && near.separation <= 1e-4
        ? manifoldPoints(pA, pB, near, 1e-4)
        : [witnessPoint(near)];
    const bPoseA = bodyPose(world, pair.colliderA.body);
    const bPoseB = bodyPose(world, pair.colliderB.body);
    const vA = linVel(pair.entryA, x);
    const vB = linVel(pair.entryB, x);
    const wA = angVel(pair.entryA, x);
    const wB = angVel(pair.entryB, x);
    const n = vec3(near.normal);
    const curvedBoth = !pA.halfSpace && !pB.halfSpace && pA.radius > 0 && pB.radius > 0;
    const faceA = ownsNormal(pA, n);
    const faceB = !faceA && ownsNormal(pB, neg(n));
    const contactPoints = pts.map((pt) => {
      const rSurfA = vec3(sub(pt.position, bPoseA.position));
      const rSurfB = vec3(sub(pt.position, bPoseB.position));
      const rCoreA = vec3(sub(rSurfA, scale(n, pA.radius)));
      const rCoreB = vec3(add(rSurfB, scale(n, pB.radius)));
      const vCoreA = add(vA, cross(wA, rCoreA));
      const vCoreB = add(vB, cross(wB, rCoreB));
      const vCore = sub(vCoreB, vCoreA);
      const aCoreA = cross(wA, cross(wA, rCoreA));
      const aCoreB = cross(wB, cross(wB, rCoreB));
      // Rate of the contact normal: it turns with a face, or follows two round cores.
      let nRate: Vec = [0, 0, 0];
      let normalBias: number;
      if (faceA || faceB) {
        // Gap = m . (core point of the other body - point of the face), with m fixed in the face.
        const w = faceA ? wA : wB;
        const m = faceA ? n : neg(n);
        const mRate = cross(w, m);
        nRate = faceA ? mRate : neg(mRate);
        const slide = faceA
          ? sub(vCoreB, add(vA, cross(wA, rSurfA)))
          : sub(vCoreA, add(vB, cross(wB, rSurfB)));
        const aFace = cross(w, cross(w, faceA ? rSurfA : rSurfB));
        normalBias =
          dot(m, sub(faceA ? aCoreB : aCoreA, aFace)) +
          2 * dot(mRate, slide) +
          dot(cross(w, mRate), scale(m, faceA ? pB.radius : pA.radius));
      } else {
        normalBias = dot(n, sub(aCoreB, aCoreA));
        if (curvedBoth && near.coreGap > 1e-9) {
          const across = sub(vCore, scale(n, dot(n, vCore)));
          normalBias += dot(across, across) / near.coreGap;
          nRate = scale(across, 1 / near.coreGap);
        }
      }
      // Velocity-dependent part of the relative acceleration at the moving contact point.
      // The point follows the round side, so the spin of a ball about the normal adds nothing.
      const pointRate = faceB
        ? add(vCoreA, scale(nRate, pA.radius))
        : sub(vCoreB, scale(nRate, pB.radius));
      const stickA = faceA
        ? cross(wA, sub(pointRate, vA))
        : add(aCoreA, scale(cross(wA, nRate), pA.radius));
      const stickB = faceB
        ? cross(wB, sub(pointRate, vB))
        : sub(aCoreB, scale(cross(wB, nRate), pB.radius));
      const relVel = sub(add(vB, cross(wB, rSurfB)), add(vA, cross(wA, rSurfA)));
      const vn = dot(n, relVel);
      const vt = vec3(sub(relVel, scale(n, vn)));
      return {
        position: pt.position,
        gap: -pt.depth,
        rSurfA,
        rSurfB,
        normalBias,
        stickBias: sub(stickB, stickA),
        vn,
        vt,
        vtSpeed: length(vt),
      };
    });
    const center = scale(
      contactPoints.reduce<number[]>((sum, p) => add(sum, p.position), [0, 0, 0]),
      1 / contactPoints.length
    );
    return {
      near,
      n,
      points: contactPoints,
      center,
      spin: flat || contactPoints.length < 2 ? 0 : dot(n, sub(wB, wA)),
      /** Fastest sliding speed of the patch. */
      speed: Math.max(...contactPoints.map((p) => p.vtSpeed)),
    };
  }
  type ContactEval = ReturnType<typeof evaluateContactPair>;

  const slipOf = (velocity: Vec, spin: number): Slip | undefined => {
    const size = Math.hypot(...velocity, spin);
    return size > 0 ? ([...vec3(velocity), spin].map((v) => v / size) as Slip) : undefined;
  };

  /** Slip of the patch from the present velocities. */
  function liveSlip(ev: ContactEval): Slip | undefined {
    const sum = ev.points.reduce<number[]>((s, p) => add(s, p.vt), [0, 0, 0]);
    return slipOf(scale(sum, 1 / ev.points.length), ev.spin);
  }

  /** Sliding direction of a patch point for a given slip, not normalized. */
  const slipAt = (ev: ContactEval, slip: Slip, position: Vec) =>
    add(slip.slice(0, 3), scale(cross(ev.n, sub(position, ev.center)), slip[3]));

  /** Mean of `values` along the slip, per unit of its RMS size over the patch. */
  function alongSlip(ev: ContactEval, slip: Slip, values: (p: number) => Vec): number {
    let sum = 0;
    let square = 0;
    ev.points.forEach((pt, p) => {
      const d = slipAt(ev, slip, pt.position);
      sum += dot(d, values(p));
      square += dot(d, d);
    });
    return square > 0 ? sum / Math.sqrt(square * ev.points.length) : 0;
  }
  const slipSpeed = (ev: ContactEval, slip: Slip) => alongSlip(ev, slip, (p) => ev.points[p]!.vt);

  /**
   * Friction reserve of a sticking patch, and the slip that starts when it is negative.
   * The normal forces share the friction force and its moment about the normal as
   * f = n (a + b x r), which a rigid patch slides along. The reserve compares the work of
   * this load on that slip with the work of the Coulomb limit. With no moment it is mu N - |F|.
   */
  function stickReserve(
    ev: ContactEval,
    mu: number,
    normals: readonly number[],
    forces: readonly Vec[]
  ): { reserve: number; slip: Slip | undefined } {
    const weights = normals.map((v) => Math.max(0, v));
    const total = weights.reduce((s, v) => s + v, 0);
    const force = forces.reduce<number[]>((s, f) => add(s, f), [0, 0, 0]);
    if (total <= 0) return { reserve: -length(force), slip: slipOf(neg(force), 0) };
    const center = scale(
      ev.points.reduce<number[]>((s, pt, p) => add(s, scale(pt.position, weights[p]!)), [0, 0, 0]),
      1 / total
    );
    let moment = 0;
    let polar = 0;
    let size = 0;
    ev.points.forEach((pt, p) => {
      const r = sub(pt.position, center);
      moment += dot(ev.n, cross(r, forces[p]!));
      polar += weights[p]! * dot(r, r);
      size = Math.max(size, dot(r, r));
    });
    const a = scale(force, 1 / total);
    const b = !flat && polar > 1e-12 * total * size ? moment / polar : 0;
    const at = (position: Vec) => add(a, scale(cross(ev.n, sub(position, center)), b));
    let work = 0;
    let limit = 0;
    ev.points.forEach((pt, p) => {
      const share = length(at(pt.position));
      work += weights[p]! * share * share;
      limit += weights[p]! * share;
    });
    return {
      reserve: mu * total - (limit > 0 ? (total * work) / limit : 0),
      slip: slipOf(neg(at(ev.center)), -b),
    };
  }

  function evaluateStop(world: World, stop: StopSpec, x: Float64Array) {
    const j = stop.joint;
    const poseA = bodyPose(world, j.bodyA);
    const poseB = bodyPose(world, j.bodyB);
    const wA = angVel(stop.entryA, x);
    const wB = angVel(stop.entryB, x);
    const vA = linVel(stop.entryA, x);
    const vB = linVel(stop.entryB, x);
    const sgn = stop.side === -1 ? 1 : -1; // gap = sgn * (q - limit) >= 0

    if (stop.kind === 'angle') {
      const axis = directionToWorld(poseA, j.localAxisA);
      const q = jointAngle(j, poseA, poseB, axis);
      const dir = vec3(scale(axis, sgn));
      const speed = dot(dir, sub(wB, wA));
      return {
        gap: sgn * (q - stop.limit),
        speed,
        row: {
          a: stop.entryA,
          b: stop.entryB,
          lin: [0, 0, 0] as [number, number, number],
          angA: dir,
          angB: dir,
          bias: 0,
          kind: 'stop' as const,
          group: -1,
        },
      };
    }

    const pA = pointToWorld(poseA, j.localAnchorA);
    const pB = pointToWorld(poseB, j.localAnchorB);
    const rA = vec3(sub(pA, poseA.position));
    const rB = vec3(sub(pB, poseB.position));
    const sep = sub(pB, pA);
    const relV = sub(add(vB, cross(wB, rB)), add(vA, cross(wA, rA)));
    const anchorBias = sub(cross(wB, cross(wB, rB)), cross(wA, cross(wA, rA)));

    if (stop.kind === 'distance') {
      const dist = length(sep);
      const n = dist > 1e-12 ? scale(sep, 1 / dist) : [1, 0, 0];
      const dir = vec3(scale(n, sgn));
      const vn = dot(n, relV);
      const vPerp = sub(relV, scale(n, vn));
      const curv = dist > 1e-12 ? (sgn * dot(vPerp, vPerp)) / dist : 0;
      return {
        gap: sgn * (dist - stop.limit),
        speed: sgn * vn,
        row: {
          a: stop.entryA,
          b: stop.entryB,
          lin: dir,
          angA: vec3(cross(rA, dir)),
          angB: vec3(cross(rB, dir)),
          bias: dot(dir, anchorBias) + curv,
          kind: 'stop' as const,
          group: -1,
        },
      };
    }

    const axA = directionToWorld(poseA, j.localAxisA);
    const coord = dot(axA, sep);
    const dir = vec3(scale(axA, sgn));
    const wCrossD = cross(wA, dir);
    const extra = 2 * dot(wCrossD, relV) + dot(cross(wA, wCrossD), sep);
    const rAPlus = vec3(add(rA, sep));
    return {
      gap: sgn * (coord - stop.limit),
      speed: dot(dir, relV) + dot(wCrossD, sep),
      row: {
        a: stop.entryA,
        b: stop.entryB,
        lin: dir,
        angA: vec3(cross(rAPlus, dir)),
        angB: vec3(cross(rB, dir)),
        bias: dot(dir, anchorBias) + extra,
        kind: 'stop' as const,
        group: -1,
      },
    };
  }

  function evaluateRope(world: World, rope: RopeSpec, x: Float64Array) {
    const j = rope.joint;
    const poseA = bodyPose(world, j.bodyA);
    const poseB = bodyPose(world, j.bodyB);
    const pA = pointToWorld(poseA, j.localAnchorA);
    const pB = pointToWorld(poseB, j.localAnchorB);
    const sep = sub(pB, pA);
    const dist = length(sep);
    const n = dist > 1e-12 ? scale(sep, 1 / dist) : [0, -1, 0];
    // gap = maxLength - dist >= 0 -> dir = -n so d(gap)/dt = dot(-n, relV)
    const dir = vec3(neg(n));
    const rA = vec3(sub(pA, poseA.position));
    const rB = vec3(sub(pB, poseB.position));
    const vA = linVel(rope.entryA, x);
    const vB = linVel(rope.entryB, x);
    const wA = angVel(rope.entryA, x);
    const wB = angVel(rope.entryB, x);
    const relV = sub(add(vB, cross(wB, rB)), add(vA, cross(wA, rA)));
    const vn = dot(n, relV);
    const vPerp = sub(relV, scale(n, vn));
    const anchorBias = sub(cross(wB, cross(wB, rB)), cross(wA, cross(wA, rA)));
    const curv = dist > 1e-12 ? -dot(vPerp, vPerp) / dist : 0;
    return {
      gap: rope.maxLength - dist,
      speed: -vn,
      row: {
        a: rope.entryA,
        b: rope.entryB,
        lin: dir,
        angA: vec3(cross(rA, dir)),
        angB: vec3(cross(rB, dir)),
        bias: dot(dir, anchorBias) + curv,
        kind: 'rope' as const,
        group: -1,
      },
    };
  }

  // Solve A * lambda = rhs where column k uses force direction (J_k^T - mu_k J_slip_k^T) for sliding normal rows
  function solveAccelSystem(world: World, rows: readonly ConstraintRow[], freeAccel: Float64Array) {
    const m = rows.length;
    if (m === 0) return { lambdas: [] as number[], deltaAccel: new Float64Array(freeAccel.length) };
    // Precompute M^{-1} F_k for each column k
    const colA = rows.map((row) => {
      const fLin = row.mu && row.slipDir ? vec3(sub(row.lin, scale(row.slipDir, row.mu))) : row.lin;
      const fAngA =
        row.mu && row.slipDir && row.rSurfA
          ? vec3(sub(row.angA, scale(cross(row.rSurfA, row.slipDir), row.mu)))
          : row.angA;
      const fAngB =
        row.mu && row.slipDir && row.rSurfB
          ? vec3(sub(row.angB, scale(cross(row.rSurfB, row.slipDir), row.mu)))
          : row.angB;
      const imA = linInvMass(row.a);
      const imB = linInvMass(row.b);
      return {
        aLin: [-imA[0] * fLin[0], -imA[1] * fLin[1], -imA[2] * fLin[2]] as [number, number, number],
        bLin: [imB[0] * fLin[0], imB[1] * fLin[1], imB[2] * fLin[2]] as [number, number, number],
        aAng: invInertiaMul(world, row.a, neg(fAngA)),
        bAng: invInertiaMul(world, row.b, fAngB),
      };
    });

    const A = Array.from({ length: m }, (_, i) => {
      const ri = rows[i]!;
      return Array.from({ length: m }, (_, j) => {
        const rj = rows[j]!;
        const cj = colA[j]!;
        let val = 0;
        if (ri.a && rj.a && ri.a.body === rj.a.body)
          val -= dot(ri.lin, cj.aLin) + dot(ri.angA, cj.aAng);
        if (ri.a && rj.b && ri.a.body === rj.b.body)
          val -= dot(ri.lin, cj.bLin) + dot(ri.angA, cj.bAng);
        if (ri.b && rj.a && ri.b.body === rj.a.body)
          val += dot(ri.lin, cj.aLin) + dot(ri.angB, cj.aAng);
        if (ri.b && rj.b && ri.b.body === rj.b.body)
          val += dot(ri.lin, cj.bLin) + dot(ri.angB, cj.bAng);
        return val;
      });
    });

    const rhs = rows.map((r) => -(rowAcc(r, freeAccel) + r.bias));
    const lambdas = pseudoSolve(A)(rhs);
    const deltaAccel = new Float64Array(freeAccel.length);
    for (let j = 0; j < m; j++) {
      const lam = lambdas[j]!;
      if (lam === 0) continue;
      const rj = rows[j]!;
      const cj = colA[j]!;
      if (rj.a?.dynamic) {
        const o = rj.a.offset + poseWidth;
        deltaAccel[o]! += lam * cj.aLin[0];
        deltaAccel[o + 1]! += lam * cj.aLin[1];
        if (!flat) {
          deltaAccel[o + 2]! += lam * cj.aLin[2];
          deltaAccel[o + 3]! += lam * cj.aAng[0];
          deltaAccel[o + 4]! += lam * cj.aAng[1];
          deltaAccel[o + 5]! += lam * cj.aAng[2];
        } else {
          deltaAccel[o + 2]! += lam * cj.aAng[2];
        }
      }
      if (rj.b?.dynamic) {
        const o = rj.b.offset + poseWidth;
        deltaAccel[o]! += lam * cj.bLin[0];
        deltaAccel[o + 1]! += lam * cj.bLin[1];
        if (!flat) {
          deltaAccel[o + 2]! += lam * cj.bLin[2];
          deltaAccel[o + 3]! += lam * cj.bAng[0];
          deltaAccel[o + 4]! += lam * cj.bAng[1];
          deltaAccel[o + 5]! += lam * cj.bAng[2];
        } else {
          deltaAccel[o + 2]! += lam * cj.bAng[2];
        }
      }
    }
    return { lambdas, deltaAccel };
  }

  function assembleAndSolveContinuous(
    world: World,
    x: Float64Array,
    freeAccel: Float64Array,
    modes: RigidEventModes
  ) {
    const bilateral = buildBilateralRows(world, x);
    const pairEvals = contactPairs.map((p) => evaluateContactPair(world, p, x));
    const stopEvals = stops.map((s) => evaluateStop(world, s, x));
    const ropeEvals = ropes.map((r) => evaluateRope(world, r, x));

    // Track per-point active mask for multi-point polyhedral contacts
    const pointMasks = contactPairs.map((_, idx) =>
      pairEvals[idx]!.points.map(() => modes.contacts[idx]!.active)
    );

    let rows: ConstraintRow[] = [];
    let lambdas: number[] = [];
    let deltaAccel = new Float64Array(freeAccel.length);

    for (let pass = 0; pass < 4; pass++) {
      rows = [...bilateral];
      for (let i = 0; i < contactPairs.length; i++) {
        const pair = contactPairs[i]!;
        const mode = modes.contacts[i]!;
        if (!mode.active) continue;
        const ev = pairEvals[i]!;
        const mask = pointMasks[i]!;
        const forward = slipSpeed(ev, mode.slip) > 1e-12;
        const [t1, t2] = flat ? [vec3([-ev.n[1], ev.n[0], 0]), vec3([0, 0, 1])] : perpBasis(ev.n);
        for (let p = 0; p < ev.points.length; p++) {
          if (!mask[p]) continue;
          const pt = ev.points[p]!;
          let slipDir: [number, number, number] | undefined;
          let mu = 0;
          if (pair.friction > 0 && !mode.sticking) {
            // While the patch moves on along its slip, each point uses its own velocity.
            // At a reversal the direction stays on the slip until the event.
            const live = forward && pt.vtSpeed > 1e-12;
            const dir = unit(live ? pt.vt : slipAt(ev, mode.slip, pt.position), 1e-12);
            if (dir) {
              mu = pair.friction;
              slipDir = vec3(dir);
            }
          }
          rows.push({
            a: pair.entryA,
            b: pair.entryB,
            lin: ev.n,
            angA: vec3(cross(pt.rSurfA, ev.n)),
            angB: vec3(cross(pt.rSurfB, ev.n)),
            bias: pt.normalBias,
            kind: 'normal',
            group: i,
            point: p,
            mu,
            slipDir,
            rSurfA: pt.rSurfA,
            rSurfB: pt.rSurfB,
          });
          if (pair.friction > 0 && mode.sticking) {
            const tangents = flat ? [t1] : [t1, t2];
            for (const tk of tangents) {
              rows.push({
                a: pair.entryA,
                b: pair.entryB,
                lin: tk,
                angA: vec3(cross(pt.rSurfA, tk)),
                angB: vec3(cross(pt.rSurfB, tk)),
                bias: dot(tk, pt.stickBias),
                kind: 'stick',
                group: i,
                point: p,
              });
            }
          }
        }
      }
      for (let i = 0; i < stops.length; i++) {
        if (!modes.stops[i]) continue;
        rows.push({ ...stopEvals[i]!.row, group: i });
      }
      for (let i = 0; i < ropes.length; i++) {
        if (ropes[i]!.stiffness > 0 || !modes.ropes[i]) continue;
        rows.push({ ...ropeEvals[i]!.row, group: i });
      }

      const solved = solveAccelSystem(world, rows, freeAccel);
      lambdas = solved.lambdas;
      deltaAccel = solved.deltaAccel;

      // Multi-point polyhedral active-set check: drop any tensile corner while another corner is compressed
      let dropped = false;
      for (let i = 0; i < contactPairs.length; i++) {
        if (!modes.contacts[i]!.active || pairEvals[i]!.points.length <= 1) continue;
        const normals: { ptIdx: number; lam: number }[] = [];
        let pCursor = 0;
        for (let r = 0; r < rows.length; r++) {
          if (rows[r]!.kind === 'normal' && rows[r]!.group === i) {
            while (!pointMasks[i]![pCursor]) pCursor++;
            normals.push({ ptIdx: pCursor++, lam: lambdas[r]! });
          }
        }
        const hasPos = normals.some((e) => e.lam > 0);
        if (hasPos) {
          for (const e of normals) {
            if (e.lam < -1e-12) {
              pointMasks[i]![e.ptIdx] = false;
              dropped = true;
            }
          }
        }
      }
      if (!dropped) break;
    }

    // Aggregate reactions per contact point, stop, and rope
    const contactNormals = pairEvals.map((ev) => ev.points.map(() => 0));
    const contactStick = pairEvals.map((ev) => ev.points.map((): number[] => [0, 0, 0]));
    const stopReaction = new Float64Array(stops.length);
    const ropeReaction = new Float64Array(ropes.length);
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r]!;
      const lam = lambdas[r]!;
      if (row.kind === 'normal') contactNormals[row.group]![row.point!]! += lam;
      else if (row.kind === 'stick') {
        const forces = contactStick[row.group]!;
        forces[row.point!] = add(forces[row.point!]!, scale(row.lin, lam));
      } else if (row.kind === 'stop') stopReaction[row.group]! += lam;
      else if (row.kind === 'rope') ropeReaction[row.group]! += lam;
    }
    const contactNormalSum = contactNormals.map((list) => list.reduce((s, v) => s + v, 0));
    const reserveOf = (i: number) =>
      stickReserve(pairEvals[i]!, contactPairs[i]!.friction, contactNormals[i]!, contactStick[i]!);

    return {
      pairEvals,
      stopEvals,
      ropeEvals,
      deltaAccel,
      contactNormalSum,
      reserveOf,
      stopReaction,
      ropeReaction,
    };
  }

  function solveContinuous(
    world: World,
    x: Float64Array,
    freeAccel: Float64Array,
    modes: RigidEventModes,
    indicatorsOut: Float64Array
  ) {
    const res = assembleAndSolveContinuous(world, x, freeAccel, modes);
    for (let i = 0; i < freeAccel.length; i++) freeAccel[i]! += res.deltaAccel[i]!;

    // Populate event indicators
    for (let i = 0; i < contactPairs.length; i++) {
      const pair = contactPairs[i]!;
      const mode = modes.contacts[i]!;
      const ev = res.pairEvals[i]!;
      indicatorsOut[pair.normalIndicator] = mode.active
        ? res.contactNormalSum[i]!
        : ev.near.separation;
      if (pair.frictionIndicator >= 0) {
        if (!mode.active) {
          indicatorsOut[pair.frictionIndicator] = 1;
        } else if (mode.sticking) {
          indicatorsOut[pair.frictionIndicator] = res.reserveOf(i).reserve;
        } else {
          // Offset by 1e-15 so breakaway from exact rest (v_t = 0, a_t > 0) stays strictly positive
          indicatorsOut[pair.frictionIndicator] = slipSpeed(ev, mode.slip) + 1e-15;
        }
      }
    }
    for (let i = 0; i < stops.length; i++) {
      indicatorsOut[stops[i]!.indicator] = modes.stops[i]
        ? res.stopReaction[i]!
        : res.stopEvals[i]!.gap;
    }
    for (let i = 0; i < ropes.length; i++) {
      const rope = ropes[i]!;
      indicatorsOut[rope.indicator] =
        rope.stiffness > 0
          ? res.ropeEvals[i]!.gap
          : modes.ropes[i]
            ? res.ropeReaction[i]!
            : res.ropeEvals[i]!.gap;
    }
  }

  function applyBodyDeltaVel(
    world: World,
    x: Float64Array,
    e: RigidBodyEntry | undefined,
    linImp: Vec,
    angImp: Vec
  ) {
    if (!e || !e.dynamic) return;
    const im = linInvMass(e);
    const o = e.offset + poseWidth;
    x[o]! += im[0] * linImp[0]!;
    x[o + 1]! += im[1] * linImp[1]!;
    if (!flat) {
      x[o + 2]! += im[2] * linImp[2]!;
      const dw = invInertiaMul(world, e, angImp);
      x[o + 3]! += dw[0];
      x[o + 4]! += dw[1];
      x[o + 5]! += dw[2];
    } else {
      const dw = invInertiaMul(world, e, angImp);
      x[o + 2]! += dw[2];
    }
  }

  function turnBody(x: Float64Array, o: number, angle: ArrayLike<number>) {
    const q = Array.from(x.subarray(o + 3, o + 7));
    const dq = scale(quaternionMultiply([0, ...Array.from(angle)], q), 0.5);
    const next = q.map((v, k) => v + dq[k]!);
    const size = Math.hypot(...next);
    if (size > 0) for (let k = 0; k < 4; k++) x[o + 3 + k] = next[k]! / size;
  }

  /** Open a gap by `deltaGap`. Joints of the model move along, so their anchors stay together. */
  function applyPositionNudge(world: World, x: Float64Array, row: ConstraintRow, deltaGap: number) {
    if (Math.abs(deltaGap) <= 0) return;
    const joined = buildBilateralRows(world, x);
    const touches = (r: ConstraintRow) =>
      [r.a, r.b].some((e) => e?.dynamic && (e === row.a || e === row.b));
    if (joined.some(touches)) {
      // The linear projection leaves a joint error of the order of deltaGap squared.
      if (Math.abs(deltaGap) > MAX_JOINED_NUDGE) return;
      const target: ConstraintRow = { ...row, bias: -deltaGap };
      const rows = [...joined.map((r) => ({ ...r, bias: 0 })), target];
      const { deltaAccel: shift } = solveAccelSystem(world, rows, new Float64Array(x.length));
      // The joints can hold the gap. Then there is nothing to move.
      if (Math.abs(rowAcc(target, shift) - deltaGap) > 1e-6 * Math.abs(deltaGap)) return;
      for (const { dynamic, offset: o } of entries) {
        if (!dynamic) continue;
        const d = shift.subarray(o + poseWidth, o + stateStride);
        for (let k = 0; k < dims; k++) x[o + k]! += d[k]!;
        if (flat) x[o + 2]! += d[2]!;
        else turnBody(x, o, d.subarray(3, 6));
      }
      return;
    }
    const imA = linInvMass(row.a);
    const imB = linInvMass(row.b);
    const wLinA =
      imA[0] * row.lin[0] * row.lin[0] +
      imA[1] * row.lin[1] * row.lin[1] +
      imA[2] * row.lin[2] * row.lin[2];
    const wLinB =
      imB[0] * row.lin[0] * row.lin[0] +
      imB[1] * row.lin[1] * row.lin[1] +
      imB[2] * row.lin[2] * row.lin[2];
    const wAngA = dot(row.angA, invInertiaMul(world, row.a, row.angA));
    const wAngB = dot(row.angB, invInertiaMul(world, row.b, row.angB));
    const denom = wLinA + wLinB + wAngA + wAngB;
    if (denom <= 1e-18) return;
    const imp = deltaGap / denom;
    if (row.a?.dynamic) {
      const o = row.a.offset;
      x[o]! -= imp * imA[0] * row.lin[0];
      x[o + 1]! -= imp * imA[1] * row.lin[1];
      if (!flat) {
        x[o + 2]! -= imp * imA[2] * row.lin[2];
        turnBody(x, o, invInertiaMul(world, row.a, scale(row.angA, -imp)));
      } else {
        const dth = invInertiaMul(world, row.a, scale(row.angA, -imp));
        x[o + 2]! += dth[2];
      }
    }
    if (row.b?.dynamic) {
      const o = row.b.offset;
      x[o]! += imp * imB[0] * row.lin[0];
      x[o + 1]! += imp * imB[1] * row.lin[1];
      if (!flat) {
        x[o + 2]! += imp * imB[2] * row.lin[2];
        turnBody(x, o, invInertiaMul(world, row.b, scale(row.angB, imp)));
      } else {
        const dth = invInertiaMul(world, row.b, scale(row.angB, imp));
        x[o + 2]! += dth[2];
      }
    }
  }

  function updateDiscreteStates(
    world: World,
    x: Float64Array,
    _inputs: Float64Array,
    modes: RigidEventModes,
    computeFreeAccel: (w: World, state: Float64Array) => Float64Array
  ): boolean {
    const xBefore = x.slice();
    projectLockedVelocities(x);
    syncWorldFromState(world, x);

    // 1. Gather all touching unilateral rows + bilateral rows for simultaneous PGS velocity impulse solve
    interface ImpulseRow {
      row: ConstraintRow;
      target: number;
      min: number;
      max: number;
      impulse: number;
      effMass: number;
      frictionOf?: number; // index into impulseRows of parent normal row
      mu?: number;
      pairIdx?: number;
      stopIdx?: number;
      ropeIdx?: number;
    }

    const bilateral = buildBilateralRows(world, x);
    const pairEvals = contactPairs.map((p) => evaluateContactPair(world, p, x));
    const stopEvals = stops.map((s) => evaluateStop(world, s, x));
    const ropeEvals = ropes.map((r) => evaluateRope(world, r, x));

    const effMassOf = (row: ConstraintRow) => {
      const imA = linInvMass(row.a);
      const imB = linInvMass(row.b);
      const d =
        imA[0] * row.lin[0] * row.lin[0] +
        imA[1] * row.lin[1] * row.lin[1] +
        imA[2] * row.lin[2] * row.lin[2] +
        imB[0] * row.lin[0] * row.lin[0] +
        imB[1] * row.lin[1] * row.lin[1] +
        imB[2] * row.lin[2] * row.lin[2] +
        dot(row.angA, invInertiaMul(world, row.a, row.angA)) +
        dot(row.angB, invInertiaMul(world, row.b, row.angB));
      return d > 1e-18 ? 1 / d : 0;
    };

    /** Velocity of row `i` per unit impulse on row `j`. Both act on the same two bodies. */
    const mobility = (i: ConstraintRow, j: ConstraintRow) =>
      dot(
        i.lin,
        linInvMass(i.a).map((m, k) => m * j.lin[k]!)
      ) +
      dot(
        i.lin,
        linInvMass(i.b).map((m, k) => m * j.lin[k]!)
      ) +
      dot(i.angA, invInertiaMul(world, i.a, j.angA)) +
      dot(i.angB, invInertiaMul(world, i.b, j.angB));

    const impRows: ImpulseRow[] = [];
    for (const row of bilateral) {
      impRows.push({
        row,
        target: 0,
        min: -Infinity,
        max: Infinity,
        impulse: 0,
        effMass: effMassOf(row),
      });
    }

    const touchingPairs = new Set<number>();
    for (let i = 0; i < contactPairs.length; i++) {
      const pair = contactPairs[i]!;
      const ev = pairEvals[i]!;
      if (ev.near.separation > TOUCH_EPS && !modes.contacts[i]!.active) continue;
      if (ev.near.separation <= TOUCH_EPS) touchingPairs.add(i);
      const [t1, t2] = flat ? [vec3([-ev.n[1], ev.n[0], 0]), vec3([0, 0, 1])] : perpBasis(ev.n);
      for (const pt of ev.points) {
        // A raised corner has not landed, also when another corner of its patch touches.
        const floor = modes.contacts[i]!.active ? Math.max(0, ev.near.separation) + CORNER_EPS : 0;
        if (pt.gap > TOUCH_EPS + floor) continue;
        const vn = pt.vn;
        const bounce = pair.restitution > 0 && -vn > restThreshold ? -pair.restitution * vn : 0;
        const nRow: ConstraintRow = {
          a: pair.entryA,
          b: pair.entryB,
          lin: ev.n,
          angA: vec3(cross(pt.rSurfA, ev.n)),
          angB: vec3(cross(pt.rSurfB, ev.n)),
          bias: 0,
          kind: 'normal',
          group: i,
          gap: pt.gap,
        };
        const nIdx = impRows.length;
        impRows.push({
          row: nRow,
          target: bounce,
          min: 0,
          max: Infinity,
          impulse: 0,
          effMass: effMassOf(nRow),
          pairIdx: i,
        });
        if (pair.friction > 0) {
          const tangents = flat ? [t1] : [t1, t2];
          for (const tk of tangents) {
            const fRow: ConstraintRow = {
              a: pair.entryA,
              b: pair.entryB,
              lin: tk,
              angA: vec3(cross(pt.rSurfA, tk)),
              angB: vec3(cross(pt.rSurfB, tk)),
              bias: 0,
              kind: 'stick',
              group: i,
            };
            impRows.push({
              row: fRow,
              target: 0,
              min: 0,
              max: 0,
              impulse: 0,
              effMass: effMassOf(fRow),
              frictionOf: nIdx,
              mu: pair.friction,
              pairIdx: i,
            });
          }
        }
      }
    }

    for (let i = 0; i < stops.length; i++) {
      const ev = stopEvals[i]!;
      if (ev.gap > TOUCH_EPS && !modes.stops[i]) continue;
      impRows.push({
        row: { ...ev.row, group: i },
        target: 0,
        min: 0,
        max: Infinity,
        impulse: 0,
        effMass: effMassOf(ev.row),
        stopIdx: i,
      });
    }

    for (let i = 0; i < ropes.length; i++) {
      if (ropes[i]!.stiffness > 0) continue;
      const ev = ropeEvals[i]!;
      if (ev.gap > TOUCH_EPS && !modes.ropes[i]) continue;
      impRows.push({
        row: { ...ev.row, group: i },
        target: 0,
        min: 0,
        max: Infinity,
        impulse: 0,
        effMass: effMassOf(ev.row),
        ropeIdx: i,
      });
    }

    // Run simultaneous PGS sweeps
    if (impRows.length > 0) {
      for (let sweep = 0; sweep < 60; sweep++) {
        let maxDelta = 0;
        for (let r = 0; r < impRows.length; r++) {
          const item = impRows[r]!;
          const block = [item];
          if (item.frictionOf !== undefined && impRows[r + 1]?.frictionOf === item.frictionOf)
            block.push(impRows[++r]!);
          const second = block[1];
          const cap =
            item.frictionOf === undefined
              ? undefined
              : (item.mu ?? 0) * impRows[item.frictionOf]!.impulse;
          let next: number[];
          if (second) {
            const k11 = mobility(item.row, item.row),
              k12 = mobility(item.row, second.row),
              k22 = mobility(second.row, second.row);
            next = diskImpulse(
              [k11, k12, k22],
              [
                k11 * item.impulse + k12 * second.impulse - rowVel(item.row, x),
                k12 * item.impulse + k22 * second.impulse - rowVel(second.row, x),
              ],
              cap!
            );
          } else {
            const step = item.effMass && item.effMass * (item.target - rowVel(item.row, x));
            const low = cap === undefined ? item.min : -cap,
              high = cap ?? item.max;
            next = [Math.max(low, Math.min(high, item.impulse + step))];
          }
          for (const [k, { row, impulse }] of block.entries()) {
            const applied = next[k]! - impulse;
            if (applied === 0) continue;
            block[k]!.impulse = next[k]!;
            maxDelta = Math.max(maxDelta, Math.abs(applied));
            applyBodyDeltaVel(world, x, row.a, scale(row.lin, -applied), scale(row.angA, -applied));
            applyBodyDeltaVel(world, x, row.b, scale(row.lin, applied), scale(row.angB, applied));
          }
        }
        if (maxDelta < 1e-13) break;
      }
      projectLockedVelocities(x);
      syncWorldFromState(world, x);
    }

    // 2. Minimal position projection & provisional mode update
    for (let i = 0; i < contactPairs.length; i++) {
      const pair = contactPairs[i]!;
      const mode = modes.contacts[i]!;
      const ev = evaluateContactPair(world, pair, x);
      const minGap = ev.near.separation;
      const pt0 = ev.points[0]!;
      const minVn = Math.min(...ev.points.map((p) => p.vn));
      if (minGap > TOUCH_EPS) {
        mode.active = false;
        mode.sticking = false;
      } else if (minVn > VEL_EPS) {
        // Bouncing / separating: stay inactive and nudge strictly clear so next continuous step starts > 0
        mode.active = false;
        mode.sticking = false;
        if (minGap <= POS_CLEAR) {
          applyPositionNudge(
            world,
            x,
            {
              a: pair.entryA,
              b: pair.entryB,
              lin: ev.n,
              angA: vec3(cross(pt0.rSurfA, ev.n)),
              angB: vec3(cross(pt0.rSurfB, ev.n)),
              bias: 0,
              kind: 'normal',
              group: i,
            },
            POS_CLEAR - minGap
          );
          syncWorldFromState(world, x);
        }
      } else {
        // Arrested at contact
        if (minGap < 0) {
          applyPositionNudge(
            world,
            x,
            {
              a: pair.entryA,
              b: pair.entryB,
              lin: ev.n,
              angA: vec3(cross(pt0.rSurfA, ev.n)),
              angB: vec3(cross(pt0.rSurfB, ev.n)),
              bias: 0,
              kind: 'normal',
              group: i,
            },
            -minGap
          );
          syncWorldFromState(world, x);
        }
        mode.active = true;
        if (pair.friction > 0) {
          const crossedSlip = !mode.sticking && slipSpeed(ev, mode.slip) <= VEL_EPS;
          if (ev.speed <= VEL_EPS || (crossedSlip && ev.speed <= 1e-5)) {
            if (ev.speed > 0) {
              // Snap tiny residual tangential crossing velocity to exact rest
              const [t1, t2] = flat
                ? [vec3([-ev.n[1], ev.n[0], 0]), vec3([0, 0, 1])]
                : perpBasis(ev.n);
              const tangentRows = ev.points.flatMap((pt) =>
                (flat ? [t1] : [t1, t2]).map((tk): ConstraintRow => ({
                  a: pair.entryA,
                  b: pair.entryB,
                  lin: tk,
                  angA: vec3(cross(pt.rSurfA, tk)),
                  angB: vec3(cross(pt.rSurfB, tk)),
                  bias: 0,
                  kind: 'stick',
                  group: i,
                }))
              );
              for (let sweep = 0; sweep < 20; sweep++) {
                let largest = 0;
                for (const fRow of tangentRows) {
                  const residual = rowVel(fRow, x);
                  const imp = -effMassOf(fRow) * residual;
                  if (imp === 0) continue;
                  largest = Math.max(largest, Math.abs(residual));
                  const { lin, angA, angB } = fRow;
                  applyBodyDeltaVel(world, x, fRow.a, scale(lin, -imp), scale(angA, -imp));
                  applyBodyDeltaVel(world, x, fRow.b, scale(lin, imp), scale(angB, imp));
                }
                if (largest < 1e-14) break;
              }
              projectLockedVelocities(x);
              syncWorldFromState(world, x);
            }
            mode.sticking = true;
          } else {
            mode.sticking = false;
            mode.slip = liveSlip(ev) ?? mode.slip;
          }
        } else {
          mode.sticking = false;
        }
      }
    }

    for (let i = 0; i < stops.length; i++) {
      const ev = evaluateStop(world, stops[i]!, x);
      if (ev.gap > TOUCH_EPS) {
        modes.stops[i] = false;
      } else if (ev.speed > VEL_EPS) {
        modes.stops[i] = false;
        if (ev.gap <= POS_CLEAR) {
          applyPositionNudge(world, x, ev.row, POS_CLEAR - ev.gap);
          syncWorldFromState(world, x);
        }
      } else {
        if (ev.gap < 0) {
          applyPositionNudge(world, x, ev.row, -ev.gap);
          syncWorldFromState(world, x);
        }
        modes.stops[i] = true;
      }
    }

    for (let i = 0; i < ropes.length; i++) {
      if (ropes[i]!.stiffness > 0) continue;
      const ev = evaluateRope(world, ropes[i]!, x);
      if (ev.gap > TOUCH_EPS) {
        modes.ropes[i] = false;
      } else if (ev.speed > VEL_EPS) {
        modes.ropes[i] = false;
        if (ev.gap <= POS_CLEAR) {
          applyPositionNudge(world, x, ev.row, POS_CLEAR - ev.gap);
          syncWorldFromState(world, x);
        }
      } else {
        if (ev.gap < 0) {
          applyPositionNudge(world, x, ev.row, -ev.gap);
          syncWorldFromState(world, x);
        }
        modes.ropes[i] = true;
      }
    }

    // 3. Bounded acceleration-level active-set consistency loop
    const maxLoops = 2 * (contactPairs.length + stops.length + ropes.length) + 4;
    for (let iter = 0; iter < maxLoops; iter++) {
      const freeAccel = computeFreeAccel(world, x);
      const res = assembleAndSolveContinuous(world, x, freeAccel, modes);
      let modeChanged = false;

      for (let i = 0; i < contactPairs.length; i++) {
        const pair = contactPairs[i]!;
        const mode = modes.contacts[i]!;
        const ev = res.pairEvals[i]!;
        const pt0 = ev.points[0]!;
        if (mode.active) {
          if (res.contactNormalSum[i]! <= 1e-12) {
            mode.active = false;
            mode.sticking = false;
            modeChanged = true;
            if (ev.near.separation <= POS_CLEAR) {
              applyPositionNudge(
                world,
                x,
                {
                  a: pair.entryA,
                  b: pair.entryB,
                  lin: ev.n,
                  angA: vec3(cross(pt0.rSurfA, ev.n)),
                  angB: vec3(cross(pt0.rSurfB, ev.n)),
                  bias: 0,
                  kind: 'normal',
                  group: i,
                },
                POS_CLEAR - ev.near.separation
              );
              syncWorldFromState(world, x);
            }
          } else if (pair.friction > 0) {
            if (mode.sticking) {
              const { reserve, slip } = res.reserveOf(i);
              if (reserve < -1e-12) {
                mode.sticking = false;
                mode.slip = slip ?? mode.slip;
                modeChanged = true;
              }
            } else {
              if (ev.speed <= VEL_EPS) {
                // Only arrest back to sticking if sliding does not accelerate forward along the slip
                const totalAccel = freeAccel.map((v, k) => v + res.deltaAccel[k]!);
                const accelAt = (p: number) => {
                  const pt = ev.points[p]!;
                  const d = vec3(unit(slipAt(ev, mode.slip, pt.position)) ?? [0, 0, 0]);
                  const tRow: ConstraintRow = {
                    a: pair.entryA,
                    b: pair.entryB,
                    lin: d,
                    angA: vec3(cross(pt.rSurfA, d)),
                    angB: vec3(cross(pt.rSurfB, d)),
                    bias: dot(d, pt.stickBias),
                    kind: 'stick',
                    group: i,
                  };
                  return scale(d, rowAcc(tRow, totalAccel) + tRow.bias);
                };
                if (alongSlip(ev, mode.slip, accelAt) <= 1e-12) {
                  mode.sticking = true;
                  modeChanged = true;
                }
              } else if (slipSpeed(ev, mode.slip) <= 0) {
                mode.slip = liveSlip(ev) ?? mode.slip;
                modeChanged = true;
              }
            }
          }
        } else if (ev.near.separation <= TOUCH_EPS && Math.abs(pt0.vn) <= VEL_EPS) {
          const totalAccel = freeAccel.map((v, k) => v + res.deltaAccel[k]!);
          const nRow: ConstraintRow = {
            a: pair.entryA,
            b: pair.entryB,
            lin: ev.n,
            angA: vec3(cross(pt0.rSurfA, ev.n)),
            angB: vec3(cross(pt0.rSurfB, ev.n)),
            bias: pt0.normalBias,
            kind: 'normal',
            group: i,
          };
          if (rowAcc(nRow, totalAccel) + nRow.bias < -1e-9) {
            mode.active = true;
            mode.sticking = pair.friction > 0 && ev.speed <= VEL_EPS;
            if (pair.friction > 0 && !mode.sticking) mode.slip = liveSlip(ev) ?? mode.slip;
            modeChanged = true;
          }
        }
      }

      for (let i = 0; i < stops.length; i++) {
        const ev = res.stopEvals[i]!;
        if (modes.stops[i]) {
          if (res.stopReaction[i]! <= 1e-12) {
            modes.stops[i] = false;
            modeChanged = true;
            if (ev.gap <= POS_CLEAR) {
              applyPositionNudge(world, x, ev.row, POS_CLEAR - ev.gap);
              syncWorldFromState(world, x);
            }
          }
        } else if (ev.gap <= TOUCH_EPS && Math.abs(ev.speed) <= VEL_EPS) {
          const totalAccel = freeAccel.map((v, k) => v + res.deltaAccel[k]!);
          if (rowAcc(ev.row, totalAccel) + ev.row.bias < -1e-9) {
            modes.stops[i] = true;
            modeChanged = true;
          }
        }
      }

      for (let i = 0; i < ropes.length; i++) {
        if (ropes[i]!.stiffness > 0) continue;
        const ev = res.ropeEvals[i]!;
        if (modes.ropes[i]) {
          if (res.ropeReaction[i]! <= 1e-12) {
            modes.ropes[i] = false;
            modeChanged = true;
            if (ev.gap <= POS_CLEAR) {
              applyPositionNudge(world, x, ev.row, POS_CLEAR - ev.gap);
              syncWorldFromState(world, x);
            }
          }
        } else if (ev.gap <= TOUCH_EPS && Math.abs(ev.speed) <= VEL_EPS) {
          const totalAccel = freeAccel.map((v, k) => v + res.deltaAccel[k]!);
          if (rowAcc(ev.row, totalAccel) + ev.row.bias < -1e-9) {
            modes.ropes[i] = true;
            modeChanged = true;
          }
        }
      }

      if (!modeChanged) break;
    }

    // Check if continuous state x changed
    for (let i = 0; i < x.length; i++) {
      if (x[i] !== xBefore[i]) return true;
    }
    return false;
  }

  function needsSecondaryEvent(world: World, x: Float64Array, modes: RigidEventModes): boolean {
    if (!polyhedralFound) return false;
    syncWorldFromState(world, x);
    for (let i = 0; i < contactPairs.length; i++) {
      const pair = contactPairs[i]!;
      if (!pair.polyhedral || !modes.contacts[i]!.active) continue;
      const ev = evaluateContactPair(world, pair, x);
      for (const pt of ev.points) {
        if (pt.gap <= TOUCH_EPS && pt.vn < -1e-7) return true;
      }
    }
    return false;
  }

  return {
    indicatorCount,
    needsCompletedStep: polyhedralFound,
    hasConstraints,
    modeByteLength,
    createModes,
    resetModes,
    serializeModes,
    deserializeModes,
    applySmoothJointLoads,
    solveContinuous,
    updateDiscreteStates,
    needsSecondaryEvent,
    projectLockedVelocities,
  };
}
