/**
 * The constraint solver: projected Gauss-Seidel over velocity rows. A row is a
 * Jacobian (a linear part shared by both bodies and an angular part per body),
 * a target speed and impulse bounds. Contacts give each point a normal row
 * (impulse >= 0) and two friction rows (|impulse| <= friction x normal);
 * joints add bilateral and bounded rows from their `JOINT_TYPES` modes (`joints/rows.ts`).
 * Contact rows start from the impulses of the matching point of the last step
 * (warm start); then `SOLVER_DEFAULTS.iterations` sweeps project every row.
 * The normal row's target pushes out penetration beyond the slop (Baumgarte),
 * adds restitution above the threshold speed, and lets a gap inside the
 * contact margin close in one step (speculative contact). Materials combine by
 * their `MATERIAL_FIELDS` rule.
 *
 * Repeated sweeps use the MathTS fixed-size kernels to update live velocity
 * vectors without replacing them or allocating per impulse.
 */

import {
  quaternionConjugate,
  quaternionRotate,
  vec3Dot,
  vec3Sub,
  vec3ScaleAndAdd,
  vec3Scale,
  vec3Add,
} from '@danielsimonjr/mathts-functions';
import type { RetainedPairs } from '../collision/broadphase';
import {
  BODY_FIELDS,
  COMBINE_RULES,
  type ColliderRecord,
  BODY_TYPES,
  MATERIAL_FIELDS,
  SOLVER_DEFAULTS,
  type BodyHandle,
  type JointHandle,
  type CachedImpulse,
  type CombineRule,
  type ContactManifold,
  type MaterialFieldName,
  type World,
} from '@danielsimonjr/physjs-core';
import { AXES, add, cross, dot, length, scale, sub, unit, type Vec } from '../collision/vector';
import type { PairHooks } from '../collision/interaction';
import { colliderPose, directionToWorld } from '../collision/pose';
import { locksAt, projectLockedVelocity, type AxisLocks } from '../world/mobility';
import type { JointThresholdSample } from '../world/events';
import { partition, takesImpulse } from './partition';
import { idlerBlock, pinBlock } from './joint-block';
import { webBlock, type WebGeometry } from './web-block';
import { requireSlot, disabledSlot } from '../world/handles';
import { readColumn } from '../world/storage';
import { worldInverseInertia } from './sample';
import {
  incomingSpeed,
  nscBlock,
  nscTarget,
  nscWitness,
  solveNsc,
  type NscState,
  type NscBlock,
  type NscContactOptions,
} from './nsc';
import { projectFrictionCone } from './friction-cone';
import {
  rollingBlock,
  rollingLength,
  pointResistance,
  seedResistance,
  sweepResistance,
  cacheResistance,
  totalResistance,
  contactLoad,
  type RollingBlock,
} from './rolling';
import {
  evaluateSmc,
  projectShear,
  resolveSmcPair,
  updateShearHistory,
  type SmcTangentialModel,
} from './smc';
import { OrderedGraph } from './box-planar';
import { currentFrame, isOrdered, projectAfterSolve } from './box-settings';
import { NormalResponse, type ContactResponse } from './contact-response';

/** One combine function per `CombineRule`. */
export const COMBINERS: Readonly<Record<CombineRule, (a: number, b: number) => number>> =
  Object.freeze({
    geometricMean: (a: number, b: number) =>
      Number.isFinite(a * b) ? Math.sqrt(a * b) : Math.sqrt(a) * Math.sqrt(b),
    average: (a: number, b: number) => a / 2 + b / 2,
    min: (a: number, b: number) => Math.min(a, b),
    multiply: (a: number, b: number) => Math.min(Number.MAX_VALUE, a * b),
    max: (a: number, b: number) => Math.max(a, b),
  });

/** A body's velocities, pose and inverse mass properties during the solve. */
export interface SolverBody {
  readonly slot: number;
  /** Original body when this contact sees a one-way, infinite-mass view. */
  readonly source?: SolverBody;
  readonly extra?: number;
  readonly locked?: boolean[] | undefined;
  readonly angularLocked?: boolean | boolean[] | undefined;
  readonly contactLocks?: Required<AxisLocks>;
  readonly v: number[];
  readonly w: number[];
  readonly position: number[];
  readonly rotation: number[];
  readonly inverseMass: number;
  readonly inverseInertia: number[];
  readonly rotationOnly?: boolean;
  readonly worldTensor?: readonly number[];
}

// A massless world handle may borrow inertia from a coupled particle solve.
export interface ProxyInertia {
  readonly inverseMass: number;
  readonly worldTensor: readonly number[];
}

/** One velocity row: `J v = linear . (vB - vA) + angularB . wB - angularA . wA`. */
export interface Row {
  readonly a: SolverBody;
  readonly b: SolverBody;
  readonly linear: number[];
  readonly angularA: number[];
  readonly angularB: number[];
  /** Inverse inertia times the angular Jacobian at row preparation.
   * Fixed for this solve, including across worker transfers. */
  readonly responseA?: number[];
  readonly responseB?: number[];
  readonly mass: number;
  /** Another (already scaled) Jacobian pair sharing this row's impulse. */
  readonly coupled?: Row;
  /** Symmetric inverse mass (xx, xy, yy) for two adjacent planar rows. */
  planarBlock?: readonly [number, number, number];
  /** Radial impulse cap for a pair of planar motor or spring rows. */
  planarDrive?: { limit: number; gain?: number };
  /** A plain ordinal survives island partitioning and worker cloning. */
  planar?: { order: number; gain?: number; normal?: true; scatter?: true };
  /** First row of three consecutive Cartesian anchor constraints only. */
  block?: AnchorBlock;
  /** Optional radial impulse cap on a spatial drive's Cartesian block. */
  blockDrive?: { limit: number; gain?: number };
  /** First of six soft rows for a segmented track web. */
  web?: WebGeometry;
  /** Common carrier of a contiguous guide, tensioner and wheel bearing. */
  idler?: BodyHandle;
  /** First of the five rows of a pin. Largest hinge-axis component. */
  trackPinAxis?: number;
  readonly target: number;
  /** Implicit spring regularization, inverse mass. */
  readonly softness?: number;
  /** Bounds on the total impulse across all solver sweeps. */
  readonly lower?: number;
  readonly upper?: number;
  /** Adhesion pull included in an SMC normal row's impulse, N s. */
  readonly adhesionImpulse?: number;
  impulse: number;
}

/** The rows of one contact point: normal, then two tangents. */
interface PointRows {
  readonly approachSpeed: number;
  readonly persisted: boolean;
  readonly position: readonly [number, number, number];
  readonly normal: Row;
  readonly tangents: [Row, Row];
  readonly friction: number;
  readonly contact: ContactManifold;
  /** Optional second-stage separating speed, after compression and friction. */
  rebound?: number;
  cone?: ConeMetric;
  nsc?: NscBlock;
  smc?: {
    readonly kt: number;
    readonly tangentialModel: SmcTangentialModel;
    readonly projShear: readonly [number, number, number];
    readonly belt: readonly [number, number];
    readonly impactSpeed: number;
  };
  frictionAfterMotion?: boolean;
  rollingAfterMotion?: boolean;
  centralPatch?: true;
  /** Friction acts at this point instead of the patch centroid. */
  pointFriction?: true;
  arms?: Arms;
  recycled?: true;
  readonly resistance: RollingBlock<Row>[];
  /** One block shared across the manifold, solved after the last point. */
  rolling?: RollingBlock<Row>;
}

const ZERO3 = (): number[] => [0, 0, 0];

/** `R I^-1 R^T x` for a solver body; zero when the body does not respond. */
const applyInverseInertia = (body: SolverBody, x: Vec): number[] =>
  !takesImpulse(body)
    ? ZERO3()
    : worldInverseInertia(
        body.rotation,
        body.inverseInertia,
        x,
        body.angularLocked,
        body.worldTensor
      );

/** Whether a body takes impulses: dynamic and awake. */
export function responds(world: World, slot: number): boolean {
  const { fields, typeIndex } = world.bodies;
  return (
    BODY_TYPES[typeIndex[slot]!]!.dynamic &&
    fields.asleep[slot] === 0 &&
    !disabledSlot(world.bodies, slot)
  );
}

function solverBody(
  world: World,
  slot: number,
  cached?: readonly number[],
  deferLocks = false
): SolverBody {
  const store = world.bodies;
  const read = (
    name: 'linearVelocity' | 'angularVelocity' | 'position' | 'rotation' | 'inverseInertia'
  ) => readColumn(store, name, slot, new Array<number>(BODY_FIELDS[name].components));
  const active = responds(world, slot);
  const inverseMass = active ? store.fields.inverseMass[slot]! : 0;
  const inverseInertia = active ? read('inverseInertia') : ZERO3();
  const rotationOnly = active && !inverseMass && (cached ?? inverseInertia).some(Boolean);
  const lock = locksAt(world, slot);
  return {
    slot,
    v: read('linearVelocity'),
    w: read('angularVelocity'),
    position: read('position'),
    rotation: read('rotation'),
    inverseMass,
    ...(rotationOnly && { rotationOnly }),
    ...(cached && active && { worldTensor: cached }),
    // Box applies partial axis restrictions after the first velocity
    // solve. Full fixed rotation still has zero inverse inertia.
    ...(deferLocks && active && world.dims === 3 && lock && { contactLocks: lock }),
    locked: deferLocks ? undefined : lock?.translation,
    angularLocked: deferLocks && lock?.rotation !== true ? undefined : lock?.rotation,
    inverseInertia,
  };
}

/** A contact-local view retains the live velocity arrays, so impulses from a
 * floor or a joint are still visible to lower groups during the same sweep.
 * Never zero the source inverse mass as it may respond to other constraints. */
export function dominantView(
  source: SolverBody,
  motion: 'moving' | 'stationary' = 'moving'
): SolverBody {
  const fixed = motion === 'stationary';
  return {
    ...source,
    source,
    inverseMass: 0,
    rotationOnly: false,
    v: fixed ? ZERO3() : source.v,
    w: fixed ? ZERO3() : source.w,
  };
}

// One synchronous operation consumes the scratch vector before a coupled
// row or another worker-local update can use it.
const deltaVelocity = ZERO3();

/** Current speed of a row. */
export function rowSpeed(row: Row): number {
  vec3Sub(deltaVelocity, row.b.v, row.a.v);
  return (
    vec3Dot(row.linear, deltaVelocity) +
    vec3Dot(row.angularB, row.b.w) -
    vec3Dot(row.angularA, row.a.w) +
    (row.coupled ? rowSpeed(row.coupled) : 0)
  );
}

function applyVelocity(
  body: SolverBody,
  linear: number[],
  angular: number[],
  response: number[] | undefined,
  amount: number
): void {
  if (!takesImpulse(body)) return;
  const scale = amount * body.inverseMass;
  if (body.locked) {
    vec3Scale(deltaVelocity, linear, scale);
    for (let k = 0; k < 3; k++) if (body.locked[k]) deltaVelocity[k] = 0;
    vec3Add(body.v, body.v, deltaVelocity);
  } else vec3ScaleAndAdd(body.v, body.v, linear, scale);
  vec3ScaleAndAdd(body.w, body.w, response ?? applyInverseInertia(body, angular), amount);
}

/** Apply a constraint impulse to a body. */
export function applyImpulse(row: Row, amount: number): void {
  if (amount === 0) return;
  applyVelocity(row.a, row.linear, row.angularA, row.responseA, -amount);
  applyVelocity(row.b, row.linear, row.angularB, row.responseB, amount);
  if (row.coupled) applyImpulse(row.coupled, amount);
}

/**
 * A row with Jacobian parts `linear`, `angularA`, `angularB`, whose target is
 * `targetOf(speed before solving)`.
 */
export function makeRow(
  a: SolverBody,
  b: SolverBody,
  linear: number[],
  angularA: number[],
  angularB: number[],
  targetOf: (speed: number) => number
): Row {
  const lin = dot(linear, linear);
  const massTerm = (body: SolverBody) =>
    body.inverseMass *
    (body.locked ? linear.reduce((s, x, k) => s + (body.locked![k] ? 0 : x * x), 0) : lin);
  // Reuse the same transforms for the diagonal and every subsequent sweep.
  const responseA = applyInverseInertia(a, angularA);
  const responseB = applyInverseInertia(b, angularB);
  const k = massTerm(a) + massTerm(b) + dot(angularA, responseA) + dot(angularB, responseB);
  const row: Row = {
    a,
    b,
    linear,
    angularA,
    angularB,
    responseA,
    responseB,
    mass: k > 0 ? 1 / k : 0,
    target: 0,
    impulse: 0,
  };
  return { ...row, target: targetOf(rowSpeed(row)) };
}

/**
 * A single scalar constraint on two or three relative coordinates. Sum the Jacobian
 * at a shared parent or child before computing J M^-1 J^T. Adding two
 * isolated inverse masses would omit the cross terms at those bodies.
 */
export function coupledRow(first: Row, second: Row, target: number, third?: Row): Row {
  const parts = new Map<SolverBody, { linear: number[]; angular: number[] }>();
  for (const row of third ? [first, second, third] : [first, second]) {
    for (const [body, sign, angular] of [
      [row.a, -1, row.angularA],
      [row.b, 1, row.angularB],
    ] as const) {
      if (!takesImpulse(body)) continue;
      const part = parts.get(body) ?? { linear: ZERO3(), angular: ZERO3() };
      part.linear = add(part.linear, scale(row.linear, sign));
      part.angular = add(part.angular, scale(angular, sign));
      parts.set(body, part);
    }
  }
  let inverse = 0;
  for (const [body, { linear, angular }] of parts) {
    inverse +=
      body.inverseMass * linear.reduce((sum, x, k) => sum + (body.locked?.[k] ? 0 : x * x), 0) +
      dot(angular, applyInverseInertia(body, angular));
  }
  if (!Number.isFinite(inverse) || !Number.isFinite(target))
    throw new RangeError('invalid coupled joint');
  return {
    ...first,
    coupled: third ? { ...second, coupled: third } : second,
    target,
    mass: inverse > 0 ? 1 / inverse : 0,
  };
}

/** Inverse of the symmetric 3x3 anchor response in packed upper-triangle order. */
type AnchorBlock = [number, number, number, number, number, number];

/** Solve a hard anchor as a unit. Scalar sweeps can converge very slowly for
 * light, small bodies with long moment arms. Linear Jacobians are orthogonal
 * world axes, so only the inverse inertias contribute off the diagonal. */
export function coupleAnchorRows(rows: Row[]): void {
  const [x, y, z] = rows;
  if (!x || !y || !z || !x.mass || !y.mass || !z.mass) return;
  const coupling = (a: Row, b: Row) =>
    dot(a.angularA, applyInverseInertia(a.a, b.angularA)) +
    dot(a.angularB, applyInverseInertia(a.b, b.angularB));
  // Normalize J M^-1 J^T to unit diagonal before computing its cofactors.
  const i = Math.sqrt(x.mass),
    j = Math.sqrt(y.mass),
    k = Math.sqrt(z.mass);
  const a = coupling(x, y) * i * j,
    b = coupling(x, z) * i * k,
    c = coupling(y, z) * j * k;
  if (a === 0 && b === 0 && c === 0) return;
  const det = 1 - a * a - b * b - c * c + 2 * a * b * c;
  // Redundant constraints, including locked axes, retain scalar projection.
  if (!(det > 1e-10)) return;
  const inverse: AnchorBlock = [
    ((1 - c * c) * i * i) / det,
    ((b * c - a) * i * j) / det,
    ((a * c - b) * i * k) / det,
    ((1 - b * b) * j * j) / det,
    ((a * b - c) * j * k) / det,
    ((1 - a * a) * k * k) / det,
  ];
  if (inverse.every(Number.isFinite)) x.block = inverse;
}

function solveAnchor(x: Row, y: Row, z: Row, block: AnchorBlock): void {
  const [xx, xy, xz, yy, yz, zz] = block;
  const rx = x.target - rowSpeed(x),
    ry = y.target - rowSpeed(y),
    rz = z.target - rowSpeed(z);
  if (x.blockDrive) {
    // Sum all three incremental impulses before projecting onto the
    // prescribed force or torque sphere. Scalar clipping changes direction.
    const { limit, gain } = x.blockDrive;
    const candidate = (r: Row, d: number) =>
      r.impulse + (gain === undefined ? d : biasedDelta(d, r.impulse, gain));
    const a = candidate(x, xx * rx + xy * ry + xz * rz);
    const b = candidate(y, xy * rx + yy * ry + yz * rz);
    const c = candidate(z, xz * rx + yz * ry + zz * rz);
    const size = Math.hypot(a, b, c);
    const ratio = size > limit ? limit / size : 1;
    const assign = (r: Row, value: number) => {
      applyImpulse(r, value * ratio - r.impulse);
      r.impulse = value * ratio;
    };
    assign(x, a);
    assign(y, b);
    assign(z, c);
    return;
  }
  const update = (row: Row, delta: number) => {
    if (row.planar?.gain !== undefined) delta = biasedDelta(delta, row.impulse, row.planar.gain);
    row.impulse += delta;
    applyImpulse(row, delta);
  };
  update(x, xx * rx + xy * ry + xz * rz);
  update(y, xy * rx + yy * ry + yz * rz);
  update(z, xz * rx + yz * ry + zz * rz);
}

interface Arms {
  a: Vec;
  b: Vec;
}

// The world offsets of a moving mesh and a sliding solid evolve separately.
// The force pair is equal and opposite, with one moment arm per body.
function patchRow(
  a: SolverBody,
  b: SolverBody,
  direction: number[],
  point: Vec,
  target: (speed: number) => number,
  arms?: Arms
) {
  return arms
    ? makeRow(a, b, direction, cross(arms.a, direction), cross(arms.b, direction), target)
    : pointRow(a, b, direction, point, target);
}

/** A row along `direction` through the world point `point` (contacts, linear joint rows). */
export function pointRow(
  a: SolverBody,
  b: SolverBody,
  direction: number[],
  point: Vec,
  targetOf: (speed: number) => number
): Row {
  const rA = sub(point, a.position);
  const rB = sub(point, b.position);
  return makeRow(a, b, direction, cross(rA, direction), cross(rB, direction), targetOf);
}

/** Two unit tangents perpendicular to `n`, chosen the same way every step. */
export function tangents(n: Vec): [number[], number[]] {
  const least = AXES.reduce((p, q) => (Math.abs(dot(q, n)) < Math.abs(dot(p, n)) ? q : p));
  const t1 = unit(cross(n, least))!;
  return [t1, cross(n, t1)];
}

/** Pair cache key. */
export const pairKey = (m: { colliderA: number; colliderB: number }): string =>
  `${m.colliderA}:${m.colliderB}`;

/** Internal marker for a rolling limit evaluated on the relaxed normal load. */
export const deferRollingResistance = Symbol('defer rolling resistance');

/** Internal marker for an ordered contact footprint. False retires a triangle
 * already represented by the owner of that footprint. */
export const retainedContactPatch = Symbol('retained contact patch');

/** A single round contact retained from an ordered Box recording.
 * Keep both original moment arms even if their endpoints have separated. */
export const retainedContactAnchor = Symbol('retained contact anchor');

/** The one Box2D circle feature survives a fresh clip on the same pair. */
export const sameCircleFeature = Symbol('same circle feature');

/** The material value of a contact, combined from its colliders by the field's rule. */
export type ContactMaterial = Partial<Record<MaterialFieldName, number>> & {
  [deferRollingResistance]?: true;
  [sameCircleFeature]?: true;
  [retainedContactAnchor]?: Arms & {
    readonly localA: Vec;
    readonly localB: Vec;
    readonly meshAnchor: NonNullable<CachedImpulse['meshAnchor']>;
  };
  [retainedContactPatch]?:
    | false
    | {
        readonly contact: ContactManifold;
        readonly graphKey?: string;
        readonly sources: readonly ContactManifold[];
        readonly recycled?: readonly CachedImpulse[];
        readonly features?: readonly (string | undefined)[];
        readonly vertexFrames: readonly ('localA' | 'localB' | undefined)[];
        readonly restOffset: number;
        readonly interleave: boolean;
        readonly moving?: true;
        /** Solve Coulomb friction per point, without a separate twist limit. */
        readonly pointFriction?: true;
      };
  /** Additional world surface velocity of A relative to B, in m/s. Only the
   * tangent component contributes, alongside collider-local conveyor speeds. */
  readonly relativeSurfaceVelocity?: readonly number[];
};

/** Contact data after the constraint solve. */
export interface SolvedContact {
  /** Used the previous contact footprint without refreshing its local anchors. */
  readonly recycled?: true;
  /** Offset and local solve duration in seconds for a substepped island. */
  readonly substep?: { readonly offset: number; readonly dt: number };
  /** Matched a contact from the previous frame. Ordered cold Box3D steps
   * can match a footprint even when all cached impulse values are zero. */
  readonly persisted: boolean;
  readonly contact: ContactManifold;
  readonly position: readonly number[];
  /** NSC surface witnesses in world space. The impulse acts on B at pointB
   * and its opposite on A at pointA. Position remains the manifold midpoint. */
  readonly pointA?: readonly number[];
  readonly pointB?: readonly number[];
  readonly normalImpulse: number;
  /** World impulse applied to body B in N s, including tangential friction. */
  readonly impulse: readonly number[];
  readonly normalForce: number;
  /** World rolling and twisting impulse on B, N m s. Excludes moment from point force. */
  readonly angularImpulse?: readonly number[];
}

/** Optional wall-clock diagnostics. Durations are in milliseconds, outside the snapshot. */
export interface StepProfile {
  readonly candidatePairs: number;
  readonly manifolds: number;
  readonly recycledManifolds: number;
  readonly solvedPoints: number;
  readonly persistedPoints: number;
  readonly islands: number;
  readonly rows: number;
  readonly jobs: number;
  readonly collisionJobs: number;
  readonly collisionMs: number;
  readonly preparationMs: number;
  readonly solveMs: number;
  readonly integrationMs: number;
}
/** Per-step tuning of rigid joint constraints without modifying their drives. */
export interface JointResponse {
  readonly hertz: number;
  readonly dampingRatio: number;
}
export const allocatedContacts = Symbol('Box contact lifetimes');
export const recordBoxImpulses = Symbol('Box contact impulse diagnostics');
export const recoveryPeriod = Symbol('unsplit CCD interval');
export const normalizedRotation = Symbol('normalized Euler rotation');
export const cachedConstraintInertia = Symbol('cached world inverse inertia');
/** Internal contact pass for grouped mesh faces and convex manifolds. */
export const mixContactPatches = Symbol('mix contact patches');
/** Callbacks for the phases of a simulation step. */
export interface StepHooks extends PairHooks {
  /** Duration of the regular substep before impact subdivision. */
  readonly [recoveryPeriod]?: number;
  /** Optional replay readback before and after post-motion relaxation. */
  readonly [recordBoxImpulses]?: (points: SolverBatch['points'], compression: boolean) => void;
  /** Padded pairs present before applying joint exclusions. */
  readonly [allocatedContacts]?: (world: World) => RetainedPairs;
  /** Advance native Box orientations with a normalized Euler increment. */
  readonly [normalizedRotation]?: {
    readonly maxSpeed: number;
    readonly fastRotation: ReadonlySet<BodyHandle>;
  };
  /** Runs on accepted solid contacts after validating per-pair overrides. */
  readonly [mixContactPatches]?: (
    world: World,
    contacts: readonly ContactManifold[],
    overrides: Map<ContactManifold, ContactMaterial>,
    solve?: boolean
  ) => void;
  /** Internal frame-scoped inverse tensors for native replay. */
  readonly [cachedConstraintInertia]?: ReadonlyMap<BodyHandle, readonly number[]>;
  /** Implicit recovery and post-motion velocity relaxation on selected rigid joint axes. */
  readonly jointResponse?: ReadonlyMap<JointHandle, JointResponse>;
  /** Cap linear speed in m/s after the solve and before advancing positions. */
  readonly maxLinearSpeed?: number;
  /** Use a frequency-based normal spring, relax after motion, then apply restitution. */
  readonly contactResponse?: ContactResponse;
  /** Project a 3D non-smooth contact block at both penetrating and speculative contacts. */
  readonly nscContact?: NscContactOptions;
  /** Called once after a committed step, including empty scenes. */
  readonly profile?: (profile: StepProfile) => void;
  /** Exclude a detected pair from both events and solving. */
  readonly filter?: (contact: ContactManifold) => boolean;
  /** Return false to suppress response only, or override combined coefficients for this step. */
  readonly preSolve?: (contact: ContactManifold) => false | ContactMaterial | void;
  /** Called after a completed step, once per solved point. */
  readonly postSolve?: (result: SolvedContact) => void;
}

/** Resolve the material rule and any validated per-contact override. */
export function material(
  world: World,
  m: Pick<ContactManifold, 'colliderA' | 'colliderB'>,
  name: MaterialFieldName,
  overrides?: ContactMaterial
): number {
  const { byHandle } = world.colliders;
  const a = byHandle.get(m.colliderA)!;
  const b = byHandle.get(m.colliderB)!;
  const rank = (c: ColliderRecord) =>
    c.combine?.[name] ? COMBINE_RULES.indexOf(c.combine[name]) : -1;
  const rule = COMBINE_RULES[Math.max(rank(a), rank(b))] ?? MATERIAL_FIELDS[name].combine;
  const fallback = MATERIAL_FIELDS[name].initial;
  return overrides?.[name] ?? COMBINERS[rule](a[name] ?? fallback, b[name] ?? fallback);
}

/** The row speed is B minus A, so the prescribed surface motion enters as A minus B. */
export function conveyor(world: World, contact: ContactManifold) {
  const a = world.colliders.byHandle.get(contact.colliderA)!;
  const b = world.colliders.byHandle.get(contact.colliderB)!;
  if (!a.surfaceVelocity && !b.surfaceVelocity) return undefined;
  const velocity = (c: ColliderRecord) =>
    c.surfaceVelocity ? directionToWorld(colliderPose(world, c), c.surfaceVelocity) : ZERO3();
  return sub(velocity(a), velocity(b));
}

/** Contact points may translate together farther than the matching radius. */
function anchor(body: SolverBody, position: Vec) {
  return quaternionRotate(quaternionConjugate(body.rotation), sub(position, body.position));
}

/** An old contact can seed at most one new point, even on a narrow face. */
export function cachedFor(
  previous: CachedImpulse[],
  current: CachedImpulse,
  radius: number,
  vertex?: 'localA' | 'localB'
) {
  let best = -1;
  // An original hull vertex retains its solid-local position while sliding
  // across a mesh face. The pair key still forbids transfer across a seam.
  let bestDistance = radius;
  for (const [i, c] of previous.entries()) {
    // The same proxy can participate as a reduced link or as a prescribed
    // rigid obstacle. Only transfer impulses between matching roles.
    if (
      c.articulation?.linkA !== current.articulation?.linkA ||
      c.articulation?.linkB !== current.articulation?.linkB
    )
      continue;
    if (c.direction && dot(c.direction, current.direction!) <= 0) continue;
    // A fresh clip can identify the very same corner after sliding past
    // the spatial matching radius. Do not seed a different clipped edge.
    const feature = current.meshAnchor?.feature;
    if (feature && c.meshAnchor?.feature) {
      if (feature === c.meshAnchor.feature) return previous.splice(i, 1)[0];
      continue;
    }
    const d = vertex
      ? c[vertex]
        ? length(sub(c[vertex], current[vertex]!))
        : Infinity
      : c.localA && c.localB
        ? Math.max(length(sub(c.localA, current.localA!)), length(sub(c.localB, current.localB!)))
        : length(sub(c.position, current.position));
    // Imported anchors are single-precision vectors rotated into a local
    // frame. Give them a few ulps while still requiring the same corner.
    if (
      vertex &&
      d > (c.meshAnchor?.imported ? 1e-6 * Math.max(1, length(current[vertex]!)) : 1e-8)
    )
      continue;
    if (d <= bestDistance) [best, bestDistance] = [i, d];
  }
  if (best < 0) return;
  return previous.splice(best, 1)[0];
}

/** Builds joint rows for one step; supplied by `joints/rows.ts`. */
export type JointRowBuilder = (
  world: World,
  bodyOf: (handle: BodyHandle) => SolverBody,
  dt: number,
  response?: StepHooks['jointResponse'],
  deferCorrection?: boolean
) => {
  rows: Row[];
  finish: () => void;
  relax?: () => void;
  readonly thresholdSamples?: readonly JointThresholdSample[];
};

/**
 * Assemble and warm start rows. After solveRows, finish() records velocities,
 * reaction forces, post-solve reports and cached impulses in the original order.
 */
export function prepareConstraints(
  world: World,
  manifolds: readonly ContactManifold[],
  jointRows: JointRowBuilder,
  dt: number,
  overrides: Map<ContactManifold, ContactMaterial>,
  results?: SolvedContact[],
  coupledSlots?: ReadonlySet<number>,
  response?: ContactResponse,
  jointResponse?: StepHooks['jointResponse'],
  deferCorrection = false,
  worldTensors?: StepHooks[typeof cachedConstraintInertia],
  allocated?: NonNullable<World['solver']['box2D']>['allocated'],
  recoveryTime = dt,
  proxies?: ReadonlyMap<BodyHandle, ProxyInertia>,
  nsc?: NscState
) {
  const { iterations, baumgarte, slop, restitutionThreshold, warmStartRadius } =
    world.solver.options ?? SOLVER_DEFAULTS;
  const frame = currentFrame(response);
  const deferLocks = projectAfterSolve(response);
  const warmStart = !!frame || (world.solver.options?.warmStart ?? true);
  const schedule = isOrdered(response)
    ? new OrderedGraph(world, dt, jointResponse, frame)
    : undefined;
  const relaxation = response && new NormalResponse(dt, response, world.dims);
  const bodies = new Map<number, SolverBody>();
  const bodyOf = (handle: BodyHandle) => {
    const slot = requireSlot(world.bodies, handle);
    let body = bodies.get(slot);
    if (body === undefined) {
      body = solverBody(world, slot, worldTensors?.get(handle), deferLocks);
      const proxy = proxies?.get(handle);
      if (proxy) body = { ...body, ...proxy };
      const extra = world.solver.bodyOptions?.get(handle)?.additionalPgsIterations;
      if (extra) body = { ...body, extra };
      bodies.set(slot, body);
    }
    return body;
  };
  const cache = new Map<string, CachedImpulse[]>();
  // Cold starts keep local contact geometry with zero forces. The
  // final pass exports only the original zero-impulse anchor records.
  const cold = !!schedule && world.dims === 3 && world.solver.options?.warmStart === false;
  const coldStart = cold && !frame?.index;
  const footprints =
    cold && (!frame || frame.index + 1 === frame.count)
      ? new Map<string, CachedImpulse[]>()
      : undefined;
  const incoming = coldStart ? world.solver.box3D?.footprints : world.solver.cache;
  const points: PointRows[] = [];
  const cachedPoints: PointRows[] = [];
  const patches: {
    graphKey?: string;
    interleave: boolean;
    start: number;
    rows: PointRows[];
    grouped: PointRows[];
  }[] = [];
  const previous = (source: ContactManifold) => [...(incoming?.get(pairKey(source)) ?? [])];
  const retain = response?.frictionAfterMotion && world.solver.options?.frictionModel !== 'cone';
  // Measure every contact's free approach speed before applying a
  // cached impulse. Otherwise a loaded support can give its stationary
  // neighbour a spurious rebound. Preserve the existing seed order for
  // ordinary points, followed by patches, couples and shared constraints.
  const ordinary: Row[] = [];
  const deferred: Row[] = [];
  for (const manifold of manifolds) {
    const mix = overrides.get(manifold);
    const patch = retain ? mix?.[retainedContactPatch] : undefined;
    if (patch === false) continue;
    const m = patch?.contact ?? manifold;
    const held = mix?.[retainedContactAnchor];
    let a = bodyOf(m.bodyA);
    let b = bodyOf(m.bodyB);
    if (takesImpulse(a) && takesImpulse(b) && world.solver.bodyOptions?.size) {
      const left = world.solver.bodyOptions.get(m.bodyA);
      const right = world.solver.bodyOptions.get(m.bodyB);
      const difference = (left?.dominanceGroup ?? 0) - (right?.dominanceGroup ?? 0);
      if (difference > 0) a = dominantView(a, left?.dominanceMotion);
      if (difference < 0) b = dominantView(b, right?.dominanceMotion);
    }
    if (!takesImpulse(a) && !takesImpulse(b)) continue;
    const friction = material(world, m, 'friction', mix);
    const restitution = material(world, m, 'restitution', mix);
    const rolling = material(world, m, 'rollingFriction', mix);
    const spinning = material(world, m, 'spinningFriction', mix);
    const colA = world.colliders.byHandle.get(m.colliderA)!;
    const colB = world.colliders.byHandle.get(m.colliderB)!;
    const smcPair =
      !nsc && !relaxation
        ? resolveSmcPair(
            world,
            colA,
            colB,
            a.inverseMass,
            b.inverseMass,
            restitution,
            material(world, m, 'adhesion', mix)
          )
        : undefined;
    const primaryNormal = [...m.normal];
    const basis = tangents(primaryNormal);
    const localBelt = conveyor(world, m);
    const extra = mix?.relativeSurfaceVelocity;
    const belt = localBelt && extra ? add(localBelt, extra) : (localBelt ?? extra);
    const prior = (warmStart || smcPair) && !patch ? previous(m) : [];
    const priorByFace =
      (warmStart || coldStart) && patch && !patch.recycled && !(frame?.spatial && frame.index)
        ? new Map(Array.from(new Set(patch.sources), (source) => [source, previous(source)]))
        : undefined;
    const center =
      patch && !patch.pointFriction
        ? scale(
            m.points.reduce((sum, p) => add(sum, p.position), ZERO3()),
            1 / m.points.length
          )
        : undefined;
    const arms =
      patch && frame?.spatial
        ? m.points.map((p) => frame.anchors.get(p.position)!.arms)
        : patch?.moving
          ? patch.recycled?.map((entry) => ({
              a: quaternionRotate([...entry.meshAnchor!.rotationA], [...entry.localA!]),
              b: quaternionRotate([...entry.meshAnchor!.rotationB], [...entry.localB!]),
            }))
          : undefined;
    const meanArm = (side: 'a' | 'b') =>
      scale(
        arms!.reduce((sum, p) => add(sum, p[side]), ZERO3()),
        1 / arms!.length
      );
    const centralArms = arms ? { a: meanArm('a'), b: meanArm('b') } : undefined;
    // Box3D reserves its stiffer contacts for static supports. A prescribed
    // kinematic velocity has zero inverse mass but is not a static surface.
    const fixed =
      patch?.moving || schedule || frame?.spatial
        ? BODY_TYPES[world.bodies.typeIndex[a.slot]!]!.name === 'static' ||
          BODY_TYPES[world.bodies.typeIndex[b.slot]!]!.name === 'static'
        : undefined;
    const entries: CachedImpulse[] = [];
    // A direct rollingFriction override specifies the final length in metres.
    const coefficient =
      mix?.rollingFriction === undefined ? material(world, m, 'rollingResistance', mix) : 0;
    const angular = (axis: number[]) => makeRow(a, b, ZERO3(), axis, axis, () => 0);
    const coupling = (x: Row, y: Row) =>
      dot(x.angularA, applyInverseInertia(a, y.angularA)) +
      dot(x.angularB, applyInverseInertia(b, y.angularB));
    const matched: (CachedImpulse | undefined)[] | undefined =
      warmStart && (rolling || spinning || coefficient || patch) ? [] : undefined;
    const rows = m.points.map((point, index): PointRows => {
      const source = patch?.sources[index] ?? m;
      const roller = nsc && point.roller;
      const normal = roller ? [...roller.normal] : primaryNormal;
      const [t1, t2] = roller ? tangents(normal) : basis;
      const sample = frame?.anchors.get(point.position);
      const travel = sample?.travel ?? 0;
      const penetration = point.depth + (patch?.restOffset ?? 0) - travel;
      const depth = (patch?.moving || frame) && Math.abs(penetration) < 1e-12 ? 0 : penetration;
      const stiffness = world.solver.options?.contactStiffness;
      const damping = world.solver.options?.contactDamping ?? 0;
      const compliance =
        stiffness !== undefined && depth >= 0 ? 1 / (dt * (damping + dt * stiffness)) : 0;
      let rebound: number | undefined;
      let approachSpeed = 0;
      const witnesses = roller
        ? { pointA: [...roller.pointA], pointB: [...roller.pointB] }
        : nsc
          ? nscWitness(point.position, normal, depth)
          : undefined;
      const contactArms = witnesses
        ? { a: sub(witnesses.pointA, a.position), b: sub(witnesses.pointB, b.position) }
        : undefined;
      const normalTarget = (speed: number) => {
        if (nsc?.entering && contactArms)
          speed = incomingSpeed(nsc.entering, a, b, contactArms, normal);
        approachSpeed = Math.max(0, -speed);
        if (nsc) return nscTarget(nsc, depth, dt, speed, restitution, deferCorrection);
        if (relaxation) return Math.min(0, depth / dt);
        if (smcPair) return 0;
        if (stiffness !== undefined && depth >= 0)
          return (stiffness * depth) / (damping + dt * stiffness);
        if (depth < 0) return depth / dt;
        const bounce = speed < -restitutionThreshold ? -restitution * speed : 0;
        // A different pair can shorten the sweep to nanoseconds. Bound
        // depenetration by the regular substep, keeping restitution and
        // speculative approach speeds local to the actual slice.
        const recovery = deferCorrection
          ? 0
          : (baumgarte / recoveryTime) * Math.max(depth - slop, 0);
        if (bounce > recovery && world.solver.options?.frictionModel === 'compression') {
          rebound = bounce;
          return recovery;
        }
        return Math.max(bounce, recovery);
      };
      const unilateral = patchRow(
        a,
        b,
        normal,
        point.position,
        normalTarget,
        contactArms ?? sample?.arms ?? held ?? arms?.[index]
      );
      if (sample) approachSpeed = sample.approachSpeed;
      let warm: CachedImpulse | undefined;
      if (warmStart || smcPair || (footprints && patch)) {
        const recycled = patch?.recycled?.[index];
        const current: CachedImpulse = {
          position: point.position,
          localA: held?.localA ?? recycled?.localA ?? sample?.localA ?? anchor(a, point.position),
          localB: held?.localB ?? recycled?.localB ?? sample?.localB ?? anchor(b, point.position),
          ...(patch &&
            (patch.restOffset !== 0 || patch.moving) && {
              meshAnchor: held?.meshAnchor ??
                sample?.previous?.meshAnchor ??
                recycled?.meshAnchor ?? {
                  index,
                  count: m.points.length,
                  depth: point.depth,
                  ...(patch.features?.[index] && { feature: patch.features[index] }),
                  rotationA: a.rotation,
                  rotationB: b.rotation,
                },
            }),
          direction: normal,
          normal: 0,
          tangent: [0, 0],
        };
        warm =
          sample?.previous ??
          recycled ??
          cachedFor(
            priorByFace?.get(source) ?? prior,
            current,
            mix?.[sameCircleFeature] ? Number.MAX_VALUE : warmStartRadius,
            patch?.vertexFrames[index]
          );
        entries.push(current);
      }
      const warmSmc = warm?.smc;
      const belt1 = belt ? dot(belt, t1) : 0;
      const belt2 = belt ? dot(belt, t2) : 0;
      let compliant: Row;
      let smcInfo: PointRows['smc'];
      let smcSoftT = 0;
      let smcTargetT1 = belt1;
      let smcTargetT2 = belt2;
      if (smcPair) {
        if (depth > 0) {
          const impactSpeed =
            warmSmc && warmSmc.impactSpeed > 0 ? warmSmc.impactSpeed : approachSpeed;
          const ev = evaluateSmc(smcPair, depth, impactSpeed);
          // Symplectic in the resolved regime (O(theta^4) energy error) while
          // smoothly blending to backward-Euler stiffness when sn*dt^2/m >= 1.
          const u = (ev.sn * dt * dt) / smcPair.mEff;
          const alpha = Math.max(1e-6, u / (1 + u));
          const gn = ev.cn + alpha * dt * ev.sn;
          const softN = gn > 0 ? 1 / (dt * gn) : 0;
          const adhesionImpulse = ev.adhesionForce * dt;
          compliant = {
            ...unilateral,
            mass: unilateral.mass > 0 && gn > 0 ? 1 / (1 / unilateral.mass + softN) : 0,
            softness: softN,
            target: gn > 0 ? (ev.fnElastic - ev.adhesionForce) / gn : 0,
            lower: -adhesionImpulse,
            adhesionImpulse,
          };
          const projShear: readonly [number, number, number] =
            smcPair.tangentialModel === 'multiStep' && warmSmc?.shear
              ? projectShear(warmSmc.shear, normal)
              : [0, 0, 0];
          if (smcPair.tangentialModel !== 'none') {
            const gt = ev.ct + dt * ev.kt;
            if (gt > 0) {
              smcSoftT = 1 / (dt * gt);
              smcTargetT1 = belt1 - (ev.kt / gt) * dot(projShear, t1);
              smcTargetT2 = belt2 - (ev.kt / gt) * dot(projShear, t2);
            }
          }
          smcInfo = {
            kt: ev.kt,
            tangentialModel: smcPair.tangentialModel,
            projShear,
            belt: [belt1, belt2],
            impactSpeed,
          };
        } else {
          compliant = { ...unilateral, mass: 0, target: 0, lower: 0 };
        }
      } else {
        compliant = relaxation
          ? relaxation.prepare(
              unilateral,
              depth,
              restitution,
              approachSpeed,
              restitutionThreshold,
              fixed,
              sample?.normal.impulse
            )
          : compliance > 0 && unilateral.mass > 0
            ? { ...unilateral, mass: 1 / (1 / unilateral.mass + compliance), softness: compliance }
            : unilateral;
      }
      const resistance = pointResistance(
        world.dims,
        compliant,
        normal,
        [t1, t2],
        rolling,
        center
          ? Math.min(Number.MAX_VALUE, spinning + friction * length(sub(point.position, center)))
          : spinning,
        angular,
        coupling,
        nsc?.spinProjection === 'chrono10' ? (nsc.omega ?? 1) : undefined
      );
      const persisted = sample?.persisted ?? warm !== undefined;
      // A geometric match carries identity only. Never seed a cold frame
      // or an implicit SMC force law from previous impulses.
      if (coldStart || smcPair) warm = undefined;
      matched?.push(warm);
      const rawT1 = patchRow(
        a,
        b,
        t1,
        center ?? point.position,
        () => smcTargetT1,
        contactArms ?? held ?? (center ? centralArms : arms?.[index]) ?? sample?.arms
      );
      const rawT2 = patchRow(
        a,
        b,
        t2,
        center ?? point.position,
        () => smcTargetT2,
        contactArms ?? held ?? (center ? centralArms : arms?.[index]) ?? sample?.arms
      );
      const finishTangent = (row: Row): Row => {
        if (smcPair && !smcInfo) return { ...row, mass: 0, target: 0 };
        if (smcSoftT > 0 && row.mass > 0)
          return { ...row, mass: 1 / (1 / row.mass + smcSoftT), softness: smcSoftT };
        return row;
      };
      const p: PointRows = {
        approachSpeed,
        persisted,
        ...((held || patch?.recycled) && { recycled: true as const }),
        ...(held ? { arms: held } : arms && { arms: arms[index]! }),
        ...(smcInfo && { smc: smcInfo }),
        contact: roller ? { ...source, normal: roller.normal } : source,
        resistance,
        position: point.position,
        normal: compliant,
        tangents: [finishTangent(rawT1), finishTangent(rawT2)],
        friction,
      };
      if (patch) {
        p.centralPatch = true;
        p.rollingAfterMotion = true;
        if (patch.pointFriction) p.pointFriction = true;
      }
      if (rebound !== undefined) p.rebound = rebound;
      if (nsc && witnesses) p.nsc = nscBlock(nsc, witnesses, p.normal, p.tangents);
      else if (
        world.solver.options?.frictionModel === 'cone' &&
        depth >= 0 &&
        p.friction > 0 &&
        p.normal.mass > 0
      )
        p.cone = coneMetric(p);
      else if (response?.frictionAfterMotion) p.frictionAfterMotion = true;
      if (warm !== undefined) {
        p.normal.impulse = warm.normal;
        // The least-aligned axis (and thus the tangent basis) can switch
        // discontinuously even when the contact normal changes very little.
        if (warm.direction && warm.direction.some((x, k) => x !== normal[k])) {
          const [u, v] = tangents(warm.direction);
          const tangent = add(scale(u, warm.tangent[0]), scale(v, warm.tangent[1]));
          p.tangents[0].impulse = dot(tangent, t1);
          p.tangents[1].impulse = dot(tangent, t2);
        } else {
          p.tangents[0].impulse = warm.tangent[0];
          p.tangents[1].impulse = warm.tangent[1];
        }
        // A newly locked degree of freedom can remove the entire response.
        for (const row of [p.normal, ...p.tangents]) {
          if (row.mass === 0) row.impulse = 0;
          else if (
            patch ||
            schedule ||
            frame ||
            coupledSlots?.has(a.slot) ||
            coupledSlots?.has(b.slot)
          )
            deferred.push(row);
          else ordinary.push(row);
        }
      }
      return p;
    });
    if (priorByFace && !coldStart && !patch?.pointFriction) {
      // Tangent shares describe one central force. Carry the whole impulse
      // while an anchor survives, even if another corner changed triangles.
      const survivor = rows.find((p) => p.persisted);
      if (survivor) {
        for (const remaining of priorByFace.values()) {
          for (const old of remaining) {
            if (!old.direction || dot(old.direction, primaryNormal) < 0.995) continue;
            const [u, v] = tangents(old.direction);
            const force = add(scale(u, old.tangent[0]), scale(v, old.tangent[1]));
            for (const row of survivor.tangents)
              if (row.mass) row.impulse += dot(force, row.linear);
          }
        }
      }
    }
    if (coefficient && rows.length) {
      const length = rollingLength(
        world.colliders.byHandle.get(m.colliderA)!.shape,
        world.colliders.byHandle.get(m.colliderB)!.shape,
        coefficient
      );
      if (length) {
        const block = rollingBlock(
          world.dims,
          length,
          rows.map((p) => p.normal),
          angular,
          coupling
        );
        for (const point of rows) {
          point.rolling = block;
          if (
            mix?.[deferRollingResistance] &&
            point.frictionAfterMotion &&
            !point.resistance.length
          )
            point.rollingAfterMotion = true;
        }
      }
    }
    if (matched) {
      // Defer every couple until all pre-impact speeds have been measured.
      for (const [i, point] of rows.entries()) {
        seedResistance(point, matched[i], dt, (r, amount) => {
          r.impulse += amount;
        });
        for (const block of point.resistance) deferred.push(...block.rows);
      }
      const shared = rows.at(-1)?.rolling;
      if (shared) deferred.push(...shared.rows);
    }
    if (patch) {
      const grouped: PointRows[] = [];
      for (const source of new Set(patch.sources)) {
        const indices = rows
          .map((_, i) => i)
          .filter((i) => patch.sources[i] === source)
          .sort((a, b) => m.points[b]!.depth - m.points[a]!.depth);
        grouped.push(...indices.map((i) => rows[i]!));
        if (footprints && (patch.moving || patch.restOffset))
          footprints.set(
            pairKey(source),
            indices.map((i) => entries[i]!)
          );
        if (warmStart) {
          cache.set(
            pairKey(source),
            indices.map((i) => entries[i]!)
          );
          cachedPoints.push(...indices.map((i) => rows[i]!));
        }
      }
      patches.push({
        ...(patch.graphKey && { graphKey: patch.graphKey }),
        interleave: patch.interleave,
        start: points.length,
        rows,
        grouped,
      });
    } else if (warmStart || smcPair) {
      cache.set(pairKey(m), entries);
      cachedPoints.push(...rows);
    }
    points.push(...rows);
  }
  for (const row of ordinary) applyImpulse(row, row.impulse);
  for (const row of deferred) applyImpulse(row, row.impulse);
  const joints = jointRows(
    world,
    bodyOf,
    dt,
    schedule?.responses ?? jointResponse,
    deferCorrection
  );
  schedule?.prepare(points, patches, allocated);
  if (deferLocks && world.dims === 3)
    for (const p of points) if (p.normal.planar?.scatter) scatterContact(p.normal);
  const orderedPatches =
    schedule && patches.length ? new Map(patches.map((p) => [p.start, p.rows])) : undefined;
  // A persistent joint row may carry an impulse from the previous step.
  for (const row of joints.rows) {
    if (warmStart && row.mass > 0) applyImpulse(row, row.impulse);
    else row.impulse = 0;
  }
  const batch: SolverBatch = {
    iterations: schedule || frame ? 1 : iterations,
    joints: joints.rows,
    points,
  };
  const needsRelaxation = !!schedule || !!joints.relax || (!!relaxation && !!points.length);
  return {
    batch,
    bodies,
    bodyOf,
    finish,
    writeVelocities,
    needsRelaxation,
    jointThresholdSamples: joints.thresholdSamples,
  };

  function writeVelocities() {
    const { linearVelocity, angularVelocity } = world.bodies.fields;
    for (const body of bodies.values()) {
      if (!takesImpulse(body)) continue;
      linearVelocity.set(body.v, body.slot * BODY_FIELDS.linearVelocity.components);
      angularVelocity.set(body.w, body.slot * BODY_FIELDS.angularVelocity.components);
    }
  }

  function finish() {
    if (needsRelaxation) {
      // Integration may have capped the speed or advanced an asymmetric spin.
      const f = world.bodies.fields;
      for (const { slot, v, w } of bodies.values()) {
        v.splice(0, 3, ...f.linearVelocity.subarray(3 * slot, 3 * slot + 3));
        w.splice(0, 3, ...f.angularVelocity.subarray(3 * slot, 3 * slot + 3));
      }
      joints.relax?.();
      // Live Box3D solves the complete manifold before touching the next
      // normal row. Replay keeps its established split-pass ordering.
      let next = 0;
      relaxation?.relax(
        !schedule && response?.frictionAfterMotion
          ? () => {
              for (const p of points) {
                if (p.centralPatch) continue;
                if (p.frictionAfterMotion) solveTangents(p);
                if (p.rollingAfterMotion) sweepResistance(p, rowSpeed, applyResistance);
              }
              for (const patch of patches) if (!patch.interleave) solvePatchFriction(patch.rows);
            }
          : undefined,
        frame || schedule || patches[0]?.interleave
          ? {
              speed(index) {
                const point = points[index]!;
                if (!frame && !schedule && !point.centralPatch) return;
                if (frame) {
                  const sample = frame.anchors.get(point.position)!;
                  return (frame.travel(sample) - sample.travel) / dt;
                }
                // A finite turn changes the contact gap even when the first-order
                // projection of a corner's angular velocity is zero.
                const { a, b, linear } = point.normal;
                function displacement(body: SolverBody) {
                  if (body.source && body.source.v !== body.v) return ZERO3();
                  const slot = body.slot;
                  const q = Array.from(f.rotation.subarray(4 * slot, 4 * slot + 4));
                  const start = point.arms
                    ? add(body.position, body === a ? point.arms.a : point.arms.b)
                    : point.position;
                  const arm = quaternionRotate(q, anchor(body, start));
                  return sub(
                    add(Array.from(f.position.subarray(3 * slot, 3 * slot + 3)), arm),
                    start
                  );
                }
                return dot(linear, sub(displacement(b), displacement(a))) / dt;
              },
              afterNormal(index) {
                if (schedule) return;
                const patch = patches[next];
                if (patch && index + 1 === patch.start + patch.rows.length) {
                  solvePatchFriction(patch.rows);
                  next++;
                }
              },
            }
          : undefined,
        schedule
          ? {
              contactOrder: schedule.contactOrder,
              run(normal) {
                schedule.relax(
                  normal,
                  (start, end) => {
                    const patch = orderedPatches?.get(start);
                    if (patch) {
                      solvePatchFriction(patch);
                      const last = points[end - 1]!.normal;
                      if (last.planar?.scatter) scatterContact(last);
                      return;
                    }
                    for (let i = start; i < end; i++) {
                      const p = points[i]!;
                      if (p.rolling || p.resistance.length)
                        sweepResistance(p, rowSpeed, applyResistance);
                    }
                    for (let i = start; i < end; i++) solveTangents(points[i]!);
                  },
                  solveOrderedRows
                );
              },
            }
          : undefined
      );
      if (relaxation) {
        // Recovery bias may have supported friction during position integration.
        // Remove the excess before publishing velocities, reports or warm impulses.
        // A larger rebound load must not increase the compression-phase friction.
        for (const p of points) {
          if (p.centralPatch) continue;
          limitTangents(p);
          if (p.rolling || p.resistance.length) sweepResistance(p, undefined, applyResistance);
        }
      }
    }
    // Restore contiguous, per-collider point groups for reports and cache
    // readback after the normal and friction solves in footprint order.
    for (const { start, grouped } of patches) points.splice(start, grouped.length, ...grouped);
    // Cache this step's impulses for the next step's warm start, pair by pair.
    let i = 0;
    for (const entries of cache.values()) {
      entries.forEach((entry, k) => {
        const p = cachedPoints[i++]!;
        const angular = cacheResistance(p, dt);
        const smc = p.smc
          ? {
              shear: updateShearHistory(
                p.smc.projShear,
                p.tangents[0].linear,
                p.tangents[1].linear,
                rowSpeed(p.tangents[0]) - p.smc.belt[0],
                rowSpeed(p.tangents[1]) - p.smc.belt[1],
                dt,
                p.smc.kt,
                Math.hypot(p.tangents[0].impulse, p.tangents[1].impulse),
                p.friction * contactLoad(p.normal),
                p.smc.tangentialModel
              ),
              impactSpeed: p.smc.impactSpeed,
            }
          : undefined;
        entries[k] = {
          ...entry,
          ...(angular && { angular }),
          ...(smc && { smc }),
          normal: p.normal.impulse,
          tangent: [p.tangents[0].impulse, p.tangents[1].impulse],
        };
      });
    }
    world.solver.cache = cache;
    if (footprints?.size && world.solver.box3D)
      world.solver.box3D = { ...world.solver.box3D, footprints };
    if (!schedule && world.solver.box2D) delete world.solver.box2D;
    if (!schedule && world.solver.box3D) delete world.solver.box3D;
    writeVelocities();
    joints.finish();
    if (results)
      for (const p of points) {
        const impulse = [p.normal, ...p.tangents].reduce(
          (v, row) => add(v, scale(row.linear, row.impulse)),
          ZERO3()
        );
        results.push({
          persisted: p.persisted,
          ...(p.recycled && { recycled: true }),
          contact: p.contact,
          position: p.position,
          ...(p.nsc && { pointA: p.nsc.pointA, pointB: p.nsc.pointB }),
          normalImpulse: p.normal.impulse,
          normalForce: p.normal.impulse / dt,
          impulse,
          ...((p.rolling || p.resistance.length) && {
            angularImpulse: totalResistance(cacheResistance(p, dt)),
          }),
        });
      }
  }
}

/** Constraints grouped for the solver. */
export interface SolverBatch {
  readonly iterations: number;
  readonly joints: Row[];
  readonly points: PointRows[];
}

interface ConeMetric {
  tangentMass: number;
  relaxation: number;
}

/** A single tangent scale leaves the Coulomb disk circular. Bound the largest
 * eigenvalue of the scaled local response by its maximum absolute row sum. */
function coneMetric(p: PointRows): ConeMetric {
  const [x, y] = p.tangents,
    n = p.normal;
  const tangentMass = x.mass && y.mass ? Math.min(x.mass, y.mass) : x.mass || y.mass;
  function crossTerm(r: Row, s: Row, m1: number, m2: number) {
    const linear = (b: SolverBody) =>
      b.inverseMass *
      r.linear.reduce((sum, v, k) => sum + (b.locked?.[k] ? 0 : v * s.linear[k]!), 0);
    const value =
      linear(r.a) +
      linear(r.b) +
      dot(r.angularA, applyInverseInertia(r.a, s.angularA)) +
      dot(r.angularB, applyInverseInertia(r.b, s.angularB));
    return Math.abs(value) * Math.sqrt(m1) * Math.sqrt(m2);
  }
  const nx = crossTerm(n, x, n.mass, tangentMass),
    ny = crossTerm(n, y, n.mass, tangentMass),
    xy = crossTerm(x, y, tangentMass, tangentMass);
  return { tangentMass, relaxation: 1 / (1 + Math.max(nx + ny, nx + xy, ny + xy)) };
}

/** Associated friction law. Project a simultaneous normal and tangential
 * velocity update onto |jt| <= mu jn in the diagonal effective-mass metric. */
function solveCone(p: PointRows, metric: ConeMetric) {
  const { tangentMass, relaxation } = metric;
  const n = p.normal,
    [x, y] = p.tangents,
    mu = p.friction;
  const next = (row: Row, m: number) =>
    row.mass === 0
      ? 0
      : row.impulse +
        relaxation * m * (row.target - rowSpeed(row) - (row.softness ?? 0) * row.impulse);
  const tx = next(x, tangentMass),
    ty = next(y, tangentMass);
  const adhesion = n.adhesionImpulse ?? 0;
  const { normal, shrink } = projectFrictionCone(
    next(n, n.mass) + adhesion,
    Math.hypot(tx, ty),
    mu,
    n.mass,
    tangentMass
  );
  for (const [row, value] of [
    [n, normal - adhesion],
    [x, tx * shrink],
    [y, ty * shrink],
  ] as const) {
    applyImpulse(row, value - row.impulse);
    row.impulse = value;
  }
}

const project = (row: Row, lo: number, hi: number, target = row.target) => {
  const next = Math.min(
    hi,
    Math.max(
      lo,
      row.impulse + row.mass * (target - rowSpeed(row) - (row.softness ?? 0) * row.impulse)
    )
  );
  applyImpulse(row, next - row.impulse);
  row.impulse = next;
};

/** One central Coulomb disk per retained Box3D manifold. All tangents act
 * through the same centroid. Equal shares at the source points reproduce
 * the same force and torque in reports and warm starts. */
function solvePatchFriction(points: PointRows[]) {
  const first = points[0]!;
  if (first.pointFriction) {
    for (const p of points) {
      sweepResistance(p, rowSpeed, applyResistance);
      solveTangents(p);
    }
    return;
  }
  const [x, y] = first.tangents;
  // Every twist row has the same axis and angular response. Clip warm
  // shares first, then sweep to the total lever-arm-weighted limit.
  for (const p of points) if (p.resistance.length) sweepResistance(p, undefined, applyResistance);
  let u = 0,
    v = 0,
    load = 0;
  for (const p of points) {
    sweepResistance(p, rowSpeed, applyResistance);
    u += p.tangents[0].impulse;
    v += p.tangents[1].impulse;
    load += p.normal.impulse;
  }
  const xx = x.mass ? 1 / x.mass : 0;
  const yy = y.mass ? 1 / y.mass : 0;
  const linear = (body: SolverBody) =>
    body.inverseMass *
    x.linear.reduce((sum, t, k) => sum + (body.locked?.[k] ? 0 : t * y.linear[k]!), 0);
  const xy =
    linear(x.a) +
    linear(x.b) +
    dot(x.angularA, applyInverseInertia(x.a, y.angularA)) +
    dot(x.angularB, applyInverseInertia(x.b, y.angularB));
  const rx = x.target - rowSpeed(x);
  const ry = y.target - rowSpeed(y);
  const det = xx * yy - xy * xy;
  const trace2 = (xx + yy) ** 2;
  let nextU = 0,
    nextV = 0;
  if (det > 1e-12 * trace2) {
    nextU = u + (yy * rx - xy * ry) / det;
    nextV = v + (xx * ry - xy * rx) / det;
  } else if (trace2 > 0) {
    // Only one tangent mode can move. Project even the cached impulse
    // onto that mode so a locked axis cannot use the friction budget.
    const trace = xx + yy;
    nextU = (xx * u + xy * v) / trace + (xx * rx + xy * ry) / trace2;
    nextV = (xy * u + yy * v) / trace + (xy * rx + yy * ry) / trace2;
  }
  const norm = Math.hypot(nextU, nextV);
  const limit = first.friction * load;
  if (norm > limit) {
    nextU *= limit / norm;
    nextV *= limit / norm;
  }
  applyImpulse(x, nextU - u);
  applyImpulse(y, nextV - v);
  for (const p of points) {
    p.tangents[0].impulse = nextU / points.length;
    p.tangents[1].impulse = nextV / points.length;
  }
}

function solveTangents(p: PointRows) {
  for (const t of p.tangents) project(t, -Infinity, Infinity);
  limitTangents(p);
}

/** Keep diagonal sliding inside the Coulomb disk for the current load. */
function limitTangents(p: PointRows) {
  const limit = p.friction * contactLoad(p.normal);
  const norm = Math.hypot(p.tangents[0].impulse, p.tangents[1].impulse);
  if (norm > limit) {
    const scale = limit > 0 ? limit / norm : 0;
    for (const t of p.tangents) {
      const clipped = t.impulse * scale;
      applyImpulse(t, clipped - t.impulse);
      t.impulse = clipped;
    }
  }
}

function applyResistance(row: Row, delta: number) {
  row.impulse += delta;
  applyImpulse(row, delta);
}

// Joint compliance applies to a whole anchor inverse block. Keep the hard
// matrix intact for the bias-free pass instead of softening each diagonal.
function biasedDelta(delta: number, impulse: number, gain: number) {
  return gain === 0 ? 0 : delta - (delta + impulse) / (1 + gain);
}

/** Inverse effective mass for orthogonal planar constraints sharing an
 * anchor. Locked and singular axes keep their individual projections. */
export function planarInverse(x: Row, y: Row): NonNullable<Row['planarBlock']> {
  const k =
    dot(x.angularA, applyInverseInertia(x.a, y.angularA)) +
    dot(x.angularB, applyInverseInertia(x.b, y.angularB));
  const det = 1 - k * k * x.mass * y.mass;
  return det > 1e-10
    ? [x.mass / det, (-k * x.mass * y.mass) / det, y.mass / det]
    : [x.mass, 0, y.mass];
}

/** Couple the transverse rail and spin constraints at the moving anchor. */
export function couplePlanarGuide(transverse: Row, spin: Row) {
  if (!transverse.mass || !spin.mass) return;
  const matrix = planarInverse(transverse, spin);
  if (matrix[1]) transverse.planarBlock = matrix;
}

function solvePlanarBlock(x: Row, y: Row) {
  const [xx, xy, yy] = x.planarBlock!;
  const a = x.target - rowSpeed(x),
    b = y.target - rowSpeed(y);
  const drive = x.planarDrive;
  function increment(row: Row, value: number) {
    const gain = drive?.gain ?? row.planar?.gain;
    return gain === undefined ? value : biasedDelta(value, row.impulse, gain);
  }
  let dx = increment(x, xx * a + xy * b),
    dy = increment(y, xy * a + yy * b);
  if (drive) {
    // Bound the total impulse in the plane after applying both coupled
    // corrections. Each drive has its own budget and accumulated impulse.
    const ux = x.impulse + dx,
      uy = y.impulse + dy;
    const magnitude = Math.hypot(ux, uy);
    if (magnitude > drive.limit) {
      const factor = drive.limit / magnitude;
      dx = ux * factor - x.impulse;
      dy = uy * factor - y.impulse;
    }
  }
  applyImpulse(x, dx);
  x.impulse += dx;
  applyImpulse(y, dy);
  y.impulse += dy;
}

/** Evaluate two independent scalar projections. The host still scatters
 * through the normal inertia and mobility paths. */
export type PairProjector = (left: Row, right: Row, normals: boolean) => void;

function conflict(a: SolverBody, b: SolverBody) {
  // Include read-after-write hazards through one-way dominance views.
  return a.slot === b.slot && (takesImpulse(a) || takesImpulse(b));
}

function independent(a: Row, b: Row) {
  return (
    a.trackPinAxis === undefined &&
    b.trackPinAxis === undefined &&
    a.idler === undefined &&
    b.idler === undefined &&
    !a.web &&
    !b.web &&
    !a.block &&
    !b.block &&
    !a.planarBlock &&
    !b.planarBlock &&
    !a.coupled &&
    !b.coupled &&
    !conflict(a.a, b.a) &&
    !conflict(a.a, b.b) &&
    !conflict(a.b, b.a) &&
    !conflict(a.b, b.b)
  );
}

/** Box3D scatter writes project locked dynamic axes on convex contacts
 * only. Prescribed bodies are read-only until position integration. */
export function scatterContact({ a, b }: Row) {
  if (a.contactLocks) projectLockedVelocity(a.contactLocks, a.v, a.w);
  if (b.contactLocks) projectLockedVelocity(b.contactLocks, b.v, b.w);
}

function solveOrderedRows(rows: Row[], pair?: PairProjector) {
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const next = rows[i + 1];
    if (
      pair &&
      next &&
      row.planar?.gain === undefined &&
      next.planar?.gain === undefined &&
      row.planar?.normal === next.planar?.normal &&
      independent(row, next)
    ) {
      pair(row, next, !!row.planar?.normal);
      if (next.planar?.scatter) scatterContact(next);
      i++;
    } else if (row.planarBlock) {
      solvePlanarBlock(row, rows[++i]!);
    } else if (row.block) {
      solveAnchor(row, rows[i + 1]!, rows[i + 2]!, row.block);
      i += 2;
    } else if (row.planar?.gain !== undefined) {
      const delta = biasedDelta(
        row.mass * (row.target - rowSpeed(row)),
        row.impulse,
        row.planar.gain
      );
      const value = Math.max(
        row.lower ?? -Infinity,
        Math.min(row.upper ?? Infinity, row.impulse + delta)
      );
      applyImpulse(row, value - row.impulse);
      row.impulse = value;
    } else project(row, row.planar?.normal ? 0 : (row.lower ?? -Infinity), row.upper ?? Infinity);
    if (row.planar?.scatter) scatterContact(row);
  }
}

function simplePoint(p: PointRows) {
  return !p.nsc && !p.cone && !p.smc && !p.centralPatch && !p.rolling && !p.resistance.length;
}
function finishPoint(p: PointRows) {
  if (!p.nsc && !p.cone && !p.frictionAfterMotion) solveTangents(p);
  if (!p.rollingAfterMotion && (p.rolling || p.resistance.length))
    sweepResistance(p, rowSpeed, applyResistance);
}

/** One ordinary sweep can also alternate with reduced-coordinate contacts.
 * The same row objects retain their impulses until final readback. */
export function rigidSweeps({ joints, points }: SolverBatch, pair?: PairProjector) {
  let blocks: Map<number, ReturnType<typeof webBlock>> | undefined;
  function solveJoints() {
    for (let i = 0; i < joints.length; i++) {
      const row = joints[i]!;
      const next = joints[i + 1];
      if (row.web || row.idler !== undefined || row.trackPinAxis !== undefined) {
        const collection = (blocks ??= new Map());
        let block = collection.get(i);
        if (!block) {
          block = (row.web ? webBlock : row.trackPinAxis !== undefined ? pinBlock : idlerBlock)(
            joints,
            i,
            applyInverseInertia
          );
          collection.set(i, block);
        }
        if (!block.solve?.(rowSpeed, applyImpulse)) {
          for (let j = i; j < block.end; j++) {
            const r = joints[j]!;
            project(r, r.lower ?? -Infinity, r.upper ?? Infinity);
          }
        }
        i = block.end - 1;
      } else if (pair && next && independent(row, next)) {
        pair(row, next, false);
        i++;
      } else if (row.block) {
        solveAnchor(row, joints[i + 1]!, joints[i + 2]!, row.block);
        i += 2;
      } else project(row, row.lower ?? -Infinity, row.upper ?? Infinity);
    }
  }
  const planar =
    joints[0]?.planar || points[0]?.normal.planar
      ? [...joints, ...points.map((p) => p.normal)].sort(
          (a, b) => a.planar!.order - b.planar!.order
        )
      : undefined;
  // A contact-only island can stop on the largest one-sided violation.
  // Joints may still need sweeps when every normal is separating.
  const tolerance = joints.length ? 0 : (points[0]?.nsc?.tolerance ?? 0);
  let initial = true;
  function sweep() {
    if (planar) {
      if (initial) solveOrderedRows(planar, pair);
      initial = false;
      return;
    }
    solveJoints();
    let violation = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i]!;
      // Box3D executes one soft compression pass per substep, then a hard
      // relaxation after integration. Further passes redistribute the load.
      if (p.centralPatch && !initial) continue;
      const next = points[i + 1];
      // Two independent bodies may share a fixed support. Keep coupled
      // rolling blocks, cone projections and shared patches in scalar order.
      if (
        pair &&
        next &&
        simplePoint(p) &&
        simplePoint(next) &&
        independent(p.normal, next.normal)
      ) {
        pair(p.normal, next.normal, true);
        finishPoint(p);
        finishPoint(next);
        i++;
      } else {
        if (p.nsc)
          violation = Math.max(
            violation,
            solveNsc(p.nsc, p.normal, p.tangents, p.friction, rowSpeed, applyImpulse)
          );
        else if (p.cone) solveCone(p, p.cone);
        else project(p.normal, p.normal.lower ?? 0, Infinity);
        finishPoint(p);
      }
    }
    initial = false;
    return violation < tolerance;
  }
  // Freeze the friction budget at the end of compression. When a link
  // can generate rebound, passive rigid supports must still transmit the
  // added normal load. Never withdraw a point's compression impulse.
  function rebound(coupled = false) {
    let active = false;
    const rows: { normal: Row; compression: number; speed: number }[] = [];
    for (const { normal, rebound } of points) {
      const bounce = rebound !== undefined && normal.impulse > 0;
      if (bounce) active = true;
      if (bounce || coupled)
        rows.push({ normal, compression: normal.impulse, speed: bounce ? rebound : normal.target });
    }
    return {
      active,
      sweep() {
        if (coupled) solveJoints();
        for (const p of rows) project(p.normal, p.compression, Infinity, p.speed);
      },
    };
  }
  return { sweep, rebound };
}

/** The same ordered projected Gauss-Seidel sweeps run in either execution mode. */
export function solveRows(batch: SolverBatch, pair?: PairProjector) {
  // A worker may own several islands with different budgets. Repartition
  // jobs requesting extra sweeps or independent NSC stopping tests.
  const requested = (row: Row): boolean =>
    !!(row.a.extra || row.b.extra || (row.coupled && requested(row.coupled)));
  if (
    batch.points[0]?.nsc?.tolerance ||
    batch.joints.some(requested) ||
    batch.points.some((p) => requested(p.normal))
  ) {
    for (const island of partition(batch))
      solveIsland(island, island.iterations + island.extra, pair);
  } else solveIsland(batch, batch.iterations, pair);
}

function solveIsland(batch: SolverBatch, iterations: number, pair?: PairProjector) {
  const solver = rigidSweeps(batch, pair);
  for (let i = 0; i < iterations; i++) if (solver.sweep()) break;
  const rebound = solver.rebound();
  if (rebound.active) for (let i = 0; i < iterations; i++) rebound.sweep();
}
