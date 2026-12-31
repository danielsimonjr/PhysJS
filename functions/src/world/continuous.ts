import { quaternionLog, quaternionMultiply, quaternionExp } from '@danielsimonjr/mathts-functions';
import {
  BODY_TYPES,
  COLLISION_DEFAULTS,
  SOLVER_DEFAULTS,
  type BodyHandle,
  SolverFlags,
  type ColliderHandle,
  type ColliderRecord,
  type ContactManifold,
  type World,
} from '@danielsimonjr/physjs-core';
import { hullInnerRadius } from '../collision/hull';
import { isHalfSpace } from '../collision/half-space';
import { createDynamicTree } from '../collision/dynamic-tree';
import { groupsMatch, aabbOverlap, treeMask } from '../collision/broadphase';
import { targetRotationAt } from './targets';
import { bodyPose, colliderPose, makePose, pointToWorld, type Pose } from '../collision/pose';
import { colliderProxy } from '../collision/contacts';
import { shapeProxy } from '../collision/proxy';
import { add, length, scale, sub, neg, cross } from '../collision/vector';
import { trackPair } from '../collision/pocket';
import { hasVoxelLinks } from '../collision/voxel-contact';
import { contactFaces, acceptSurfaceContact } from '../collision/surface-contact';
import type { TriangleEdgePass } from '../collision/triangle-edges';
import { contactPadding, pairSkin } from '../collision/skin';
import { proximity, type Proximity } from '../collision/narrowphase';
import { sweepPass, type SweepPass, type ContactSimplexCache } from '../collision/contact-simplex';
import { sweep } from '../collision/sweep';
import {
  rigidMotion,
  motionBounds,
  rigidSweep,
  sample,
  type Motion,
} from '../collision/rigid-sweep';
import { pairKey, recoveryPeriod } from '../dynamics/solver';
import { worldInverseInertia } from '../dynamics/sample';
import { positionModel } from '../dynamics/integrators';
import {
  acceptsBodyTypes,
  filterPair,
  wantsTransitions,
  type PairHooks,
} from '../collision/interaction';
import { jointExcludes } from '../joints/joints';
import { deferredSweeps } from '../box-continuous';
import { emit } from './events';
import { requireSlot, activeCollider } from './handles';
import { step } from './step';
import { restore, snapshot } from './snapshot';
import { captureLiveUserData, reattachLiveUserData } from './user-data';

/** Contact manifold with the time of first contact in the interval. */
export interface ContinuousImpact extends ContactManifold {
  /** Fraction of this attempted interval at first touch, before numerical padding. */
  readonly fraction: number;
  /** Duration of the attempted interval, in seconds. */
  readonly duration: number;
}

/** Controls for continuous collision detection. */
export interface ContinuousOptions extends PairHooks {
  /** Reuse verified separating features during advancement, retry and later steps. */
  readonly simplexCache?: ContactSimplexCache;
  /** False ignores this sweep candidate. Keep pure because refinements can repeat the call. */
  readonly preContinuous?: (impact: ContinuousImpact) => boolean;
  /** Hard limit on collision splits. The step rolls back if exceeded. */
  readonly maxSubsteps?: number;
  /** Optional minimum number of regular substeps for angular and accelerated motion. */
  readonly substeps?: number;
  /** Only split on pairs involving at least one body with ccdEnabled. Defaults to all pairs. */
  readonly onlyEnabled?: boolean;
  /** Reference or WASM stepper. */
  readonly advance?: typeof step;
  /**
   * CCD strategy:
   * - `'adaptive'` (default): TOI substepping via conservative advancement.
   * - `'deferred'`: Box2D/Box3D frame-end clipping via `deferredSweeps` after `advance()`.
   */
  readonly mode?: 'adaptive' | 'deferred';
  /**
   * TOI refinement used with `mode: 'deferred'`:
   * - `'exact'` (default): conservative PhysJS sweep TOI.
   * - `'box'`: Box2D/Box3D tolerance-band refinement (`BOX_LINEAR_SLOP`).
   */
  readonly toiRefinement?: 'exact' | 'box';
  /** Sweep thin sensors against moving bodies so fast pass-through crossings emit events. Defaults to false. */
  readonly sweepSensors?: boolean;
  /**
   * Event timing for transient pass-through sensor crossings when `sweepSensors` is true:
   * - `'immediate'` (default): emits `sensorBegin` followed by `sensorEnd` in the same step when exited.
   * - `'frame-end'`: Box2D/Box3D semantics — latches transient crossings as active at frame end so
   *   `sensorBegin` fires on frame N and `sensorEnd` fires on frame N+1.
   */
  readonly sensorCrossingMode?: 'immediate' | 'frame-end';
  /** Optional per-body safety factor overrides for `mode: 'deferred'` (default 0.5). */
  readonly safetyFactors?: ReadonlyMap<BodyHandle, number>;
}

/** Recover the actual integrated turn. End orientations alone lose whole turns. */
function rotationStep(
  trial: World,
  slot: number,
  start: Pose,
  end: Pose,
  seconds: number,
  boxTurn: boolean
) {
  const type = BODY_TYPES[trial.bodies.typeIndex[slot]!]!;
  if (boxTurn || type.name === 'kinematic-position') {
    const q = quaternionMultiply([...end.rotation], [...start.inverse]);
    return scale(quaternionLog(q[0]! < 0 ? neg(q) : q).slice(1), 2);
  }
  const fields = trial.bodies.fields;
  if (!type.integrates || fields.asleep[slot]) return [0, 0, 0];
  const triple = (field: Float64Array) => Array.from(field.subarray(3 * slot, 3 * slot + 3));
  const w = triple(fields.angularVelocity);
  // A gyroscopic Euler trial damped the velocity only after the full turn.
  if (trial.integrator === 'gyroscopic-euler' && type.dynamic) {
    const factor = 1 + seconds * fields.angularDamping[slot]!;
    if (Number.isFinite(factor)) return scale(scale(w, factor), seconds);
    const q = quaternionMultiply([...end.rotation], [...start.inverse]);
    return scale(quaternionLog(q[0]! < 0 ? neg(q) : q).slice(1), 2);
  }
  if (positionModel(trial, slot) === 'angular-momentum') {
    const inertia = triple(fields.inertia);
    if (inertia.every(Number.isFinite) && inertia.some((x) => x !== inertia[0])) {
      // Recover the conserved momentum and the midpoint velocity used in turn().
      const inverse = triple(fields.inverseInertia);
      const L = worldInverseInertia(end.rotation, inertia, w);
      const initial = worldInverseInertia(start.rotation, inverse, L);
      const half = quaternionExp([0, ...scale(initial, seconds / 4)]);
      const midpoint = quaternionMultiply(half, [...start.rotation]);
      return scale(worldInverseInertia(midpoint, inverse, L), seconds);
    }
  }
  return scale(w, seconds);
}

/** Express a sweep witness in the same handle order as discrete contacts. */
export function continuousImpact(
  world: World,
  a: ColliderHandle,
  b: ColliderHandle,
  hit: { fraction: number; near: Proximity },
  duration: number,
  skin: number,
  relativeFrameMove?: number[]
): ContinuousImpact {
  const { fraction, near } = hit;
  const [colliderA, colliderB] = a < b ? [a, b] : [b, a];
  const n = a < b ? near.normal : neg(near.normal);
  const midpoint = scale(add(near.pointA, near.pointB), 0.5);
  // Translational sweeps freeze B. Rigid sweeps already report world witnesses.
  const p = relativeFrameMove ? add(midpoint, scale(relativeFrameMove, fraction)) : midpoint;
  return {
    fraction,
    duration,
    colliderA,
    colliderB,
    bodyA: world.colliders.byHandle.get(colliderA)!.body,
    bodyB: world.colliders.byHandle.get(colliderB)!.body,
    normal: [n[0]!, n[1]!, n[2]!],
    points: [{ position: [p[0]!, p[1]!, p[2]!], depth: skin - near.separation }],
  };
}

type SweepFilter = (
  a: BodyHandle,
  b: BodyHandle,
  motionA: Motion,
  motionB: Motion,
  colliderA: ColliderHandle,
  colliderB: ColliderHandle
) => boolean;
/** A conservative thickness scale for terminating an already constrained
 * sweep. Unknown shapes and zero-thickness surfaces require full refinement. */
function contactRadius(shape: ColliderRecord['shape']): number {
  switch (shape.type) {
    case 'box':
    case 'rectangle':
      return Math.min(...Array.from(shape.halfExtents));
    case 'convexPolyhedron':
      return hullInnerRadius(shape);
    case 'polygon': {
      // The mean of the vertices is interior. Use the nearest supporting line.
      const points = shape.vertices;
      const x = points.reduce((s, p) => s + p[0]!, 0) / points.length;
      const y = points.reduce((s, p) => s + p[1]!, 0) / points.length;
      let radius = Infinity,
        a = points.at(-1)!;
      for (const b of points) {
        const dx = b[0]! - a[0]!,
          dy = b[1]! - a[1]!;
        radius = Math.min(
          radius,
          Math.abs(dx * (y - a[1]!) - dy * (x - a[0]!)) / Math.hypot(dx, dy)
        );
        a = b;
      }
      return radius;
    }
    case 'circle':
    case 'sphere':
    case 'capsule':
    case 'capsule2d':
      return shape.radius;
    default:
      return 0;
  }
}

// A triangular surface has no thickness. For a contact already carrying a
// normal impulse, bound the possible advance both by the solid's inner
// radius (crossing the plane) and the facet's inradius (sliding off an
// edge). A pair of surfaces still requires full refinement.
function pairRadius(a: ColliderRecord['shape'], b: ColliderRecord['shape']) {
  const face = a.type === 'triangle' ? a : b.type === 'triangle' ? b : undefined;
  if (!face) return Math.min(contactRadius(a), contactRadius(b));
  const solid = contactRadius(face === a ? b : a);
  if (!solid) return 0;
  const x = Array.from(face.vertices[0]),
    y = Array.from(face.vertices[1]),
    z = Array.from(face.vertices[2]);
  const u = sub(y, x),
    v = sub(z, x);
  const perimeter = length(u) + length(v) + length(sub(z, y));
  return Math.min(solid, length(cross(u, v)) / perimeter);
}

/** Sweep actual solved displacements, including any rebound or joint impulse. */
export function firstImpact(
  world: World,
  trial: World,
  seconds: number,
  onlyEnabled: boolean,
  scene?: {
    motion(c: ColliderRecord): Motion | undefined;
    accepts(a: BodyHandle, b: BodyHandle): boolean;
  },
  filter?: SweepFilter,
  preContinuous?: ContinuousOptions['preContinuous'],
  hints?: SweepPass,
  boxTurn = false,
  retry = false
) {
  const { typeIndex } = world.bodies;
  // A linked owner may move independently, including a whole revolution
  // in a single trial. Infer its body pose from an axis-aligned voxel block
  // at the actual TOI, including motion about an articulated pivot.
  let linked:
    Map<BodyHandle, { motion: Motion; offset: readonly number[] | undefined }> | undefined;
  const poseAt =
    (fraction: number) =>
    (body: BodyHandle): Pose | undefined => {
      const record = linked?.get(body);
      if (!record) return undefined;
      const pose = sample(record.motion, fraction).proxy.pose!;
      return record.offset ? { ...pose, position: pointToWorld(pose, neg(record.offset)) } : pose;
    };
  const proxies = [...world.colliders.byHandle]
    .filter(([, c]) => activeCollider(world, c) && !c.sensor)
    .map(([handle, c]) => {
      const slot = requireSlot(world.bodies, c.body);
      const start = bodyPose(world, c.body),
        end = bodyPose(trial, c.body);
      const link = scene?.motion(c);
      const motion: Motion =
        link ??
        rigidMotion(
          c.shape,
          colliderPose(world, c),
          sub(end.position, start.position),
          rotationStep(trial, slot, start, end, seconds, boxTurn),
          start.position
        );
      if (hasVoxelLinks(world, c) && !linked?.has(c.body))
        (linked ??= new Map()).set(c.body, {
          motion,
          offset: c.authoredPose?.position ?? c.offset,
        });
      return {
        c,
        handle,
        motion,
        box: motionBounds(motion, contactPadding(c)),
        link: !!link,
        dynamic: !!link || BODY_TYPES[typeIndex[slot]!]!.dynamic,
        selected: !onlyEnabled || world.solver.bodyOptions?.get(c.body)?.ccdEnabled,
      };
    });
  // Rebuild from swept bounds, which include the full angular trajectory.
  const tree = world.solver.options?.broadphase === 'tree' ? createDynamicTree() : undefined;
  const planes: number[] = [];
  if (tree)
    proxies.forEach((p, i) => {
      if (isHalfSpace(p.c.shape)) planes.push(i);
      else tree.upsert(i, p.box, treeMask(p.c.collisionGroups, 'membership'));
    });
  const pass: TriangleEdgePass = new Set();
  let fraction = 1;
  for (let i = 0; i < proxies.length; i++) {
    const a = proxies[i]!;
    const hits = isHalfSpace(a.c.shape)
      ? undefined
      : tree?.query(a.box, treeMask(a.c.collisionGroups, 'filter'));
    if (hits && planes.length) {
      for (const j of planes) hits.push(j);
      hits.sort((x, y) => x - y);
    }
    for (let k = hits ? 0 : i + 1; k < (hits?.length ?? proxies.length); k++) {
      const j = hits ? hits[k]! : k;
      if (j <= i) continue;
      const b = proxies[j]!;
      if (
        (!a.selected && !b.selected) ||
        a.c.body === b.c.body ||
        (!a.dynamic && !b.dynamic) ||
        (scene && ((!a.link && !b.link) || !scene.accepts(a.c.body, b.c.body))) ||
        !acceptsBodyTypes(world, a.c, b.c) ||
        // A convex cylinder sweep would fill the tooth recess or expose a hidden roller.
        // The exact sections participate in every discrete slice instead.
        trackPair(a.c, b.c) !== 'ordinary' ||
        !groupsMatch(a.c.collisionGroups, b.c.collisionGroups) ||
        !groupsMatch(a.c.solverGroups, b.c.solverGroups)
      )
        continue;
      if (!aabbOverlap(a.box, b.box) || jointExcludes(world, a.c.body, b.c.body)) continue;
      if (filter && !filter(a.c.body, b.c.body, a.motion, b.motion, a.handle, b.handle)) continue;
      const delta = sub(a.motion.move, b.motion.move);
      const distance = length(delta) + (a.motion.curve?.speed ?? 0) + (b.motion.curve?.speed ?? 0);
      const turning = a.motion.angle + b.motion.angle;
      if (!turning && !distance) continue;
      const skin = pairSkin(a.c, b.c);
      const work = hints?.search(a.handle, b.handle, a.c.shape, b.c.shape);
      const hit =
        turning || a.motion.curve || b.motion.curve
          ? rigidSweep(a.motion, b.motion, skin, fraction, false, undefined, work)
          : sweep(a.c.shape, a.motion.pose, delta, colliderProxy(world, b.c), skin, fraction, work);
      if (!hit) continue;
      const atImpact =
        hasVoxelLinks(world, a.c) || hasVoxelLinks(world, b.c) ? poseAt(hit.fraction) : undefined;
      if (
        !acceptSurfaceContact(
          contactFaces(world, a.c, b.c, atImpact, undefined, pass),
          hit.proxyA,
          hit.near,
          true
        ) ||
        !acceptSurfaceContact(
          contactFaces(world, b.c, a.c, atImpact, undefined, pass),
          hit.proxyB,
          hit.near,
          false
        )
      )
        continue;
      // With a zero detection margin a small, strictly positive gap has
      // no contact row yet. A sweep can still round its TOI to zero.
      if (
        hit.fraction > 0 ||
        (hit.near.separation > skin && hit.closing > COLLISION_DEFAULTS.tolerance)
      ) {
        if (preContinuous && hit.fraction > 0 && hit.fraction < fraction) {
          const frozen = turning || a.motion.curve || b.motion.curve ? undefined : b.motion.move;
          const accept = preContinuous(
            continuousImpact(world, a.handle, b.handle, hit, seconds, skin, frozen)
          );
          if (typeof accept !== 'boolean')
            throw new TypeError('preContinuous must return a boolean');
          if (!accept) continue;
        }
        // Cross the numerical tolerance so restitution sees a touching pair.
        // Near a grazing impact the centres can move much faster than
        // the gap closes. Use the witness velocity along the separating
        // normal, retaining a finite bound at an exact tangency.
        let travel = distance + a.motion.angle * a.motion.radius + b.motion.angle * b.motion.radius;
        // The relevant plane rotation is measured at the finite partner,
        // which can be arbitrarily far from the plane's local origin.
        if (turning && (isHalfSpace(a.c.shape) || isHalfSpace(b.c.shape))) {
          const [plane, solid] = isHalfSpace(a.c.shape)
            ? [a.motion, b.motion]
            : [b.motion, a.motion];
          travel +=
            plane.angle * (length(sub(a.motion.pivot, b.motion.pivot)) + distance + solid.radius);
        }
        // A speculative normal impulse can make the predicted rotation
        // depend on the retry duration. If we keep chasing an endpoint,
        // accept the already constrained contact only when all remaining
        // travel, including angular travel, fits in a fraction of slop.
        if (
          retry &&
          turning &&
          !a.motion.curve &&
          !b.motion.curve &&
          (fraction - hit.fraction) * travel <=
            (trial.solver.options?.slop ?? SOLVER_DEFAULTS.slop) / 4
        ) {
          const key = a.handle < b.handle ? a.handle + ':' + b.handle : b.handle + ':' + a.handle;
          const remainingTravel = (fraction - hit.fraction) * travel;
          if (
            trial.solver.cache.get(key)?.some((p) => p.normal > 0) &&
            remainingTravel < pairRadius(a.c.shape, b.c.shape) / 16
          )
            continue;
        }
        const tolerance = COLLISION_DEFAULTS.tolerance;
        const rate = Math.max(hit.closing, Math.sqrt(tolerance * travel));
        const candidate = hit.fraction + (2 * tolerance) / rate;
        // Repeated sweeps can return the same near-end fraction due to TOI
        // rounding. Only retry if the bound on extra travel exceeds tolerance.
        if (candidate < 1 - 8 * Number.EPSILON && (fraction - candidate) * travel > tolerance)
          fraction = candidate;
      } else if (turning > Math.PI / 2) {
        // Revisit existing contacts before the bodies can turn a full revolution.
        fraction = Math.min(fraction, Math.PI / (2 * turning));
      }
    }
  }
  return fraction;
}

function validateContinuousMode(options: ContinuousOptions) {
  const mode = options.mode ?? 'adaptive';
  if (mode !== 'adaptive' && mode !== 'deferred')
    throw new RangeError("mode must be 'adaptive' or 'deferred'");
  const toiRefinement = options.toiRefinement ?? 'exact';
  if (toiRefinement !== 'exact' && toiRefinement !== 'box')
    throw new RangeError("toiRefinement must be 'exact' or 'box'");
  if (toiRefinement === 'box' && mode !== 'deferred')
    throw new RangeError("toiRefinement 'box' requires mode 'deferred'");
  const sweepSensors = options.sweepSensors ?? false;
  if (typeof sweepSensors !== 'boolean') throw new TypeError('sweepSensors must be boolean');
  const sensorCrossingMode = options.sensorCrossingMode ?? 'immediate';
  if (sensorCrossingMode !== 'immediate' && sensorCrossingMode !== 'frame-end')
    throw new RangeError("sensorCrossingMode must be 'immediate' or 'frame-end'");
  if (options.safetyFactors !== undefined) {
    if (!(options.safetyFactors instanceof Map)) throw new TypeError('safetyFactors must be a Map');
    for (const factor of options.safetyFactors.values()) {
      if (!Number.isFinite(factor) || factor <= 0)
        throw new RangeError('safetyFactors must contain positive finite numbers');
    }
  }
  return { mode, toiRefinement, sweepSensors, sensorCrossingMode };
}

function sensorPairAllowed(
  world: World,
  options: ContinuousOptions,
  ha: ColliderHandle,
  ca: ColliderRecord,
  hb: ColliderHandle,
  cb: ColliderRecord
): boolean {
  if (!ca.sensor && !cb.sensor) return false;
  if (ca.body === cb.body) return false;
  if (!acceptsBodyTypes(world, ca, cb)) return false;
  if (!groupsMatch(ca.collisionGroups, cb.collisionGroups)) return false;
  if (jointExcludes(world, ca.body, cb.body)) return false;
  return filterPair(world, options, ha, hb) !== null;
}

function captureBodyPoses(world: World): Map<BodyHandle, Pose> {
  const poses = new Map<BodyHandle, Pose>();
  for (const c of world.colliders.byHandle.values()) {
    if (!activeCollider(world, c) || poses.has(c.body)) continue;
    poses.set(c.body, bodyPose(world, c.body));
  }
  return poses;
}

function sweepSliceSensors(
  world: World,
  startPoses: ReadonlyMap<BodyHandle, Pose>,
  slice: number,
  options: ContinuousOptions,
  onlyEnabled: boolean,
  boxTurn: boolean,
  crossed: Map<string, readonly [ColliderHandle, ColliderHandle]>
): void {
  const active: {
    handle: ColliderHandle;
    c: ColliderRecord;
    motion: Motion;
    box: ReturnType<typeof motionBounds>;
    selected: boolean;
  }[] = [];
  let hasSensor = false;
  for (const [handle, c] of world.colliders.byHandle) {
    if (!activeCollider(world, c)) continue;
    if (c.sensor) hasSensor = true;
    const start = startPoses.get(c.body) ?? bodyPose(world, c.body);
    const end = bodyPose(world, c.body);
    const slot = requireSlot(world.bodies, c.body);
    const startColPose = makePose(
      pointToWorld(start, c.offset ?? [0, 0, 0]),
      c.rotation ? quaternionMultiply([...start.rotation], [...c.rotation]) : [...start.rotation]
    );
    const motion = rigidMotion(
      c.shape,
      startColPose,
      sub(end.position, start.position),
      rotationStep(world, slot, start, end, slice, boxTurn),
      start.position
    );
    active.push({
      handle,
      c,
      motion,
      box: motionBounds(motion, 0),
      selected: !onlyEnabled || Boolean(world.solver.bodyOptions?.get(c.body)?.ccdEnabled),
    });
  }
  if (!hasSensor) return;

  for (let i = 0; i < active.length; i++) {
    const a = active[i]!;
    for (let j = i + 1; j < active.length; j++) {
      const b = active[j]!;
      if (!a.c.sensor && !b.c.sensor) continue;
      if (!a.selected && !b.selected) continue;
      if (!aabbOverlap(a.box, b.box)) continue;
      if (!sensorPairAllowed(world, options, a.handle, a.c, b.handle, b.c)) continue;
      const delta = sub(a.motion.move, b.motion.move);
      const distance = length(delta);
      const turning = a.motion.angle + b.motion.angle;
      if (!distance && !turning) continue;
      const hit = turning
        ? rigidSweep(a.motion, b.motion, 0, 1)
        : sweep(a.c.shape, a.motion.pose, delta, shapeProxy(b.c.shape, b.motion.pose), 0, 1);
      if (!hit) continue;
      const { proxyA: pA, proxyB: pB, near } = hit;
      if (
        !acceptSurfaceContact(contactFaces(world, a.c, b.c), pA, near, true, b.c, pB) ||
        !acceptSurfaceContact(contactFaces(world, b.c, a.c), pB, near, false, a.c, pA)
      )
        continue;
      const [ha, hb] = a.handle < b.handle ? [a.handle, b.handle] : [b.handle, a.handle];
      const key = 'sensor:' + pairKey({ colliderA: ha, colliderB: hb });
      crossed.set(key, [ha, hb]);
    }
  }
}

function endSensorOverlaps(
  world: World,
  options: ContinuousOptions
): Map<string, readonly [ColliderHandle, ColliderHandle]> {
  const result = new Map<string, readonly [ColliderHandle, ColliderHandle]>();
  const active: [ColliderHandle, ColliderRecord][] = [];
  let hasSensor = false;
  for (const entry of world.colliders.byHandle) {
    if (!activeCollider(world, entry[1])) continue;
    if (entry[1].sensor) hasSensor = true;
    active.push(entry);
  }
  if (!hasSensor) return result;
  for (let i = 0; i < active.length; i++) {
    const [ha, ca] = active[i]!;
    for (let j = i + 1; j < active.length; j++) {
      const [hb, cb] = active[j]!;
      if (!sensorPairAllowed(world, options, ha, ca, hb, cb)) continue;
      const pA = colliderProxy(world, ca);
      const pB = colliderProxy(world, cb);
      const near = proximity(pA, pB);
      if (near.separation > 0) continue;
      if (
        !acceptSurfaceContact(contactFaces(world, ca, cb), pA, near, true, cb, pB) ||
        !acceptSurfaceContact(contactFaces(world, cb, ca), pB, near, false, ca, pA)
      )
        continue;
      const [lo, hi] = ha < hb ? [ha, hb] : [hb, ha];
      result.set('sensor:' + pairKey({ colliderA: lo, colliderB: hi }), [lo, hi]);
    }
  }
  return result;
}

function reconcileSweptSensors(
  world: World,
  options: ContinuousOptions,
  crossed: Map<string, readonly [ColliderHandle, ColliderHandle]>,
  crossingMode: 'immediate' | 'frame-end',
  priorSensors: ReadonlyMap<
    string,
    {
      readonly colliderA: ColliderHandle;
      readonly colliderB: ColliderHandle;
      readonly bodyA: BodyHandle;
      readonly bodyB: BodyHandle;
      readonly silentStart?: true;
    }
  >,
  eventBaseline: number
): void {
  const byHandle = world.colliders.byHandle;
  const endOverlaps = endSensorOverlaps(world, options);
  // Strip start-of-step sensor transitions emitted by advance() during this step,
  // preserving any discrete substep crossings in `crossed` before emitting the
  // single authoritative reconciled sensor sequence below.
  if (world.events.length > eventBaseline) {
    let write = eventBaseline;
    for (let i = eventBaseline; i < world.events.length; i++) {
      const ev = world.events[i]!;
      if (ev.type === 'sensorBegin' || ev.type === 'sensorEnd') {
        if (ev.type === 'sensorBegin') {
          const [lo, hi] =
            ev.colliderA < ev.colliderB
              ? [ev.colliderA, ev.colliderB]
              : [ev.colliderB, ev.colliderA];
          if (byHandle.has(lo) && byHandle.has(hi))
            crossed.set('sensor:' + pairKey({ colliderA: lo, colliderB: hi }), [lo, hi]);
        }
        continue;
      }
      world.events[write++] = ev;
    }
    world.events.length = write;
  }

  // Remove all current sensor entries from world.solver.touching and rebuild cleanly.
  for (const key of [...world.solver.touching.keys()]) {
    if (key.startsWith('sensor:')) world.solver.touching.delete(key);
  }

  if (crossingMode === 'frame-end') {
    const nowPairs = new Map(endOverlaps);
    for (const [k, pair] of crossed) if (!nowPairs.has(k)) nowPairs.set(k, pair);

    for (const [key, prior] of priorSensors) {
      if (nowPairs.has(key)) continue;
      const a = byHandle.get(prior.colliderA);
      const b = byHandle.get(prior.colliderB);
      const active = a && b && activeCollider(world, a) && activeCollider(world, b);
      if (active ? wantsTransitions(a, b) : !prior.silentStart)
        emit(world, {
          type: 'sensorEnd',
          colliderA: prior.colliderA,
          colliderB: prior.colliderB,
          bodyA: prior.bodyA,
          bodyB: prior.bodyB,
        });
    }
    for (const [key, [colliderA, colliderB]] of nowPairs) {
      const a = byHandle.get(colliderA)!;
      const b = byHandle.get(colliderB)!;
      const prior = priorSensors.get(key);
      const silent = prior ? prior.silentStart : !wantsTransitions(a, b);
      world.solver.touching.set(key, {
        colliderA,
        colliderB,
        bodyA: a.body,
        bodyB: b.body,
        ...(silent && { silentStart: true as const }),
      });
      if (!prior && !silent)
        emit(world, {
          type: 'sensorBegin',
          colliderA,
          colliderB,
          bodyA: a.body,
          bodyB: b.body,
        });
    }
    return;
  }

  // Immediate mode:
  // 1. Pairs that were touching before and are no longer touching at end -> sensorEnd.
  for (const [key, prior] of priorSensors) {
    if (endOverlaps.has(key)) continue;
    const a = byHandle.get(prior.colliderA);
    const b = byHandle.get(prior.colliderB);
    const active = a && b && activeCollider(world, a) && activeCollider(world, b);
    if (active ? wantsTransitions(a, b) : !prior.silentStart)
      emit(world, {
        type: 'sensorEnd',
        colliderA: prior.colliderA,
        colliderB: prior.colliderB,
        bodyA: prior.bodyA,
        bodyB: prior.bodyB,
      });
  }
  // 2. Pairs that are touching at end -> keep in touching, emit sensorBegin if new.
  for (const [key, [colliderA, colliderB]] of endOverlaps) {
    const a = byHandle.get(colliderA)!;
    const b = byHandle.get(colliderB)!;
    const prior = priorSensors.get(key);
    const silent = prior ? prior.silentStart : !wantsTransitions(a, b);
    world.solver.touching.set(key, {
      colliderA,
      colliderB,
      bodyA: a.body,
      bodyB: b.body,
      ...(silent && { silentStart: true as const }),
    });
    if (!prior && !silent)
      emit(world, {
        type: 'sensorBegin',
        colliderA,
        colliderB,
        bodyA: a.body,
        bodyB: b.body,
      });
  }
  // 3. Transient pass-through crossings (neither before nor at end) -> sensorBegin then sensorEnd.
  for (const [key, [colliderA, colliderB]] of crossed) {
    if (priorSensors.has(key) || endOverlaps.has(key)) continue;
    const a = byHandle.get(colliderA)!;
    const b = byHandle.get(colliderB)!;
    if (!wantsTransitions(a, b)) continue;
    emit(world, {
      type: 'sensorBegin',
      colliderA,
      colliderB,
      bodyA: a.body,
      bodyB: b.body,
    });
    emit(world, {
      type: 'sensorEnd',
      colliderA,
      colliderB,
      bodyA: a.body,
      bodyB: b.body,
    });
  }
}

function snapshotSensors(world: World) {
  const out = new Map<
    string,
    {
      readonly colliderA: ColliderHandle;
      readonly colliderB: ColliderHandle;
      readonly bodyA: BodyHandle;
      readonly bodyB: BodyHandle;
      readonly silentStart?: true;
    }
  >();
  for (const [k, v] of world.solver.touching) if (k.startsWith('sensor:')) out.set(k, v);
  return out;
}

function interpolateTargets(
  world: World,
  targets: World['targets'],
  remaining: number,
  seconds: number,
  dt: number
): void {
  if (!targets) return;
  world.targets = new Map();
  for (const [h, target] of targets) {
    const pose = bodyPose(world, h);
    if (world.bodies.disabled?.has(h)) {
      world.targets.set(h, target);
      continue;
    }
    const t = Math.min(1, seconds / remaining);
    const cap =
      target.angularStepLimit === undefined
        ? {}
        : { angularStepLimit: target.angularStepLimit * (seconds / dt) };
    world.targets.set(
      h,
      t === 1
        ? { ...target, ...cap }
        : {
            ...cap,
            position: add(pose.position, scale(sub(target.position, pose.position), t)),
            rotation: targetRotationAt(world, pose.rotation, target, t),
          }
    );
  }
}

function stepDeferred(
  world: World,
  dt: number,
  options: ContinuousOptions,
  toiRefinement: 'exact' | 'box',
  sweepSensors: boolean,
  sensorCrossingMode: 'immediate' | 'frame-end'
): number {
  const { advance = step, onlyEnabled = false, substeps = 1 } = options;
  if (
    !(dt > 0 && Number.isFinite(dt)) ||
    !Number.isSafeInteger(substeps) ||
    substeps < 1 ||
    typeof onlyEnabled !== 'boolean'
  )
    throw new RangeError('invalid continuous step parameters');
  if (options.preContinuous !== undefined && typeof options.preContinuous !== 'function')
    throw new TypeError('expected preContinuous callback');

  const initial = snapshot(world);
  const forces = world.bodies.fields.force.slice();
  const torques = world.bodies.fields.torque.slice();
  const targets = world.targets;
  const startTime = world.time;
  const factors = options.safetyFactors ?? new Map<BodyHandle, number>();
  const hints = sweepPass(options.simplexCache, world.dims === 2);
  const priorSensors = sweepSensors ? snapshotSensors(world) : undefined;
  const eventBaseline = world.events.length;
  const crossed = new Map<string, readonly [ColliderHandle, ColliderHandle]>();
  const hasFilters = Boolean(options.filterContactPair || options.filterIntersectionPair);

  const accepts = ({
    colliderA,
    colliderB,
  }: {
    colliderA: ColliderHandle;
    colliderB: ColliderHandle;
  }) => {
    const ca = world.colliders.byHandle.get(colliderA);
    const cb = world.colliders.byHandle.get(colliderB);
    if (!ca || !cb) return false;
    const decision = filterPair(world, options, colliderA, colliderB);
    return ca.sensor || cb.sensor ? decision !== null : decision === SolverFlags.COMPUTE_IMPULSE;
  };
  const sensors = sweepSensors
    ? {
        wantsSensor(a: ColliderHandle, b: ColliderHandle) {
          const ca = world.colliders.byHandle.get(a);
          const cb = world.colliders.byHandle.get(b);
          return Boolean(ca && cb && sensorPairAllowed(world, options, a, ca, b, cb));
        },
      }
    : undefined;

  let remaining = dt;
  try {
    for (let s = 1; s <= substeps; s++) {
      const boundary = dt * ((substeps - s) / substeps);
      const slice = remaining - boundary;
      world.bodies.fields.force.set(forces);
      world.bodies.fields.torque.set(torques);
      interpolateTargets(world, targets, remaining, slice, dt);
      const clip = deferredSweeps(
        world,
        slice,
        factors,
        accepts,
        options.preContinuous,
        sensors,
        undefined,
        hints,
        undefined,
        toiRefinement === 'box',
        undefined,
        onlyEnabled
      );
      const hooks = hasFilters
        ? { ...options, ...(substeps > 1 ? { [recoveryPeriod]: slice } : {}) }
        : substeps > 1
          ? { [recoveryPeriod]: slice }
          : undefined;
      advance(world, slice, hooks);
      const hits = clip();
      if (sweepSensors) {
        for (const [ha, hb] of hits) {
          const [lo, hi] = ha < hb ? [ha, hb] : [hb, ha];
          crossed.set('sensor:' + pairKey({ colliderA: lo, colliderB: hi }), [lo, hi]);
        }
        for (const [k, v] of world.solver.touching) {
          if (!k.startsWith('sensor:') || priorSensors!.has(k)) continue;
          const [lo, hi] =
            v.colliderA < v.colliderB ? [v.colliderA, v.colliderB] : [v.colliderB, v.colliderA];
          crossed.set(k, [lo, hi]);
        }
      }
      remaining = boundary;
    }
    world.time = startTime + dt;
    if (sweepSensors)
      reconcileSweptSensors(
        world,
        options,
        crossed,
        sensorCrossingMode,
        priorSensors!,
        eventBaseline
      );
    hints?.finish();
    return substeps;
  } catch (error) {
    restore(world, initial);
    throw error;
  }
}

/** Adaptive translational and rotational CCD with deterministic substeps. Each accepted substep counts in world.steps. */
export function stepContinuous(world: World, dt: number, options: ContinuousOptions = {}): number {
  const { mode, toiRefinement, sweepSensors, sensorCrossingMode } = validateContinuousMode(options);
  if (mode === 'deferred')
    return stepDeferred(world, dt, options, toiRefinement, sweepSensors, sensorCrossingMode);
  if (!options.filterContactPair && !options.filterIntersectionPair)
    return stepSelected(world, dt, options);
  // A sweep is only needed for pairs allowed to receive an impulse.
  // Retries and the discrete detection passes use the same pure predicates.
  const { advance = step } = options;
  return stepSelected(
    world,
    dt,
    {
      ...options,
      advance: (w, h, timing) => advance(w, h, { ...options, ...timing }),
    },
    (_a, _b, _ma, _mb, ha, hb) => filterPair(world, options, ha, hb) === SolverFlags.COMPUTE_IMPULSE
  );
}

/** Internal pair policy applied after motion prediction and broadphase, before a sweep. */
export function stepSelected(
  world: World,
  dt: number,
  options: ContinuousOptions,
  filter?: SweepFilter,
  recording?: SweepPass,
  boxTurn = false
) {
  const { advance = step, onlyEnabled = false, sweepSensors = false } = options;
  const sensorCrossingMode = options.sensorCrossingMode ?? 'immediate';
  if (options.preContinuous !== undefined && typeof options.preContinuous !== 'function')
    throw new TypeError('expected preContinuous callback');
  if (typeof onlyEnabled !== 'boolean') throw new RangeError('invalid continuous step parameters');
  const sweepPairs =
    !onlyEnabled || [...(world.solver.bodyOptions?.values() ?? [])].some((o) => o.ccdEnabled);
  const hints = recording ?? sweepPass(options.simplexCache, world.dims === 2);
  const period = dt / (options.substeps ?? 1);
  const priorSensors = sweepSensors ? snapshotSensors(world) : undefined;
  const eventBaseline = world.events.length;
  const crossed = sweepSensors
    ? new Map<string, readonly [ColliderHandle, ColliderHandle]>()
    : undefined;
  const count = continuousSlices(world, dt, options, (slice, _offset, _final, retry) => {
    const timing = slice < period ? { [recoveryPeriod]: period } : undefined;
    if (sweepPairs && world.colliders.byHandle.size > 1) {
      const trial = structuredClone(world);
      advance(trial, slice, timing);
      const fraction = firstImpact(
        world,
        trial,
        slice,
        onlyEnabled,
        undefined,
        filter,
        options.preContinuous,
        hints,
        boxTurn,
        retry >= 2
      );
      if (fraction < 1) return fraction;
    }
    const startPoses = sweepSensors ? captureBodyPoses(world) : undefined;
    advance(world, slice, timing);
    if (sweepSensors)
      sweepSliceSensors(world, startPoses!, slice, options, onlyEnabled, boxTurn, crossed!);
    return 1;
  });
  if (sweepSensors)
    reconcileSweptSensors(
      world,
      options,
      crossed!,
      sensorCrossingMode,
      priorSensors!,
      eventBaseline
    );
  if (!recording) hints?.finish();
  return count;
}

/** The callback commits a slice and returns 1 or requests a shorter retry
 * without publishing any change. The same loads and target velocities
 * apply across all retries and accepted intervals. */
export function continuousSlices(
  world: World,
  dt: number,
  {
    substeps = 1,
    maxSubsteps = substeps + 32,
  }: Pick<ContinuousOptions, 'substeps' | 'maxSubsteps'>,
  attempt: (slice: number, offset: number, final: boolean, retry: number) => number
) {
  if (
    !(dt > 0 && Number.isFinite(dt)) ||
    !Number.isSafeInteger(substeps) ||
    substeps < 1 ||
    !Number.isSafeInteger(maxSubsteps) ||
    maxSubsteps < substeps
  )
    throw new RangeError('invalid continuous step parameters');
  const initial = snapshot(world);
  const liveUserData = captureLiveUserData(world);
  const forces = world.bodies.fields.force.slice(),
    torques = world.bodies.fields.torque.slice();
  const targets = world.targets;
  const startTime = world.time;
  let count = 0,
    remaining = dt;
  try {
    for (let index = 1; index <= substeps; index++) {
      const boundary = dt * ((substeps - index) / substeps);
      while (remaining > boundary) {
        if (++count > maxSubsteps) throw new RangeError('CCD substep budget exhausted');
        const window = remaining - boundary;
        let slice = window;
        for (let retry = 0; ; retry++) {
          if (retry >= COLLISION_DEFAULTS.maxIterations)
            throw new RangeError('CCD impact refinement failed');
          if (slice <= 0 || remaining - slice === remaining)
            throw new RangeError('CCD step too small');
          world.bodies.fields.force.set(forces);
          world.bodies.fields.torque.set(torques);
          interpolateTargets(world, targets, remaining, slice, dt);
          const fraction = attempt(slice, dt - remaining, slice === remaining, retry);
          if (fraction === 1) break;
          // A speculative solve can make the TOI approach the end of
          // each shorter trial asymptotically. Bisect a stalled retry
          // and sweep it again, retaining the same convergence threshold.
          slice *= retry >= 6 && fraction > 0.95 ? 0.5 : fraction;
        }
        remaining = slice === window ? boundary : remaining - slice;
      }
    }
    world.time = startTime + dt;
    return count;
  } catch (error) {
    restore(world, initial);
    reattachLiveUserData(world, liveUserData);
    throw error;
  }
}
