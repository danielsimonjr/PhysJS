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
import { bodyPose, colliderPose, pointToWorld, type Pose } from '../collision/pose';
import { colliderProxy } from '../collision/contacts';
import { add, length, scale, sub, neg, cross } from '../collision/vector';
import { trackPair } from '../collision/pocket';
import { hasVoxelLinks } from '../collision/voxel-contact';
import { contactFaces, acceptSurfaceContact } from '../collision/surface-contact';
import { contactPadding, pairSkin } from '../collision/skin';
import type { Proximity } from '../collision/narrowphase';
import { sweepPass, type SweepPass, type ContactSimplexCache } from '../collision/contact-simplex';
import { sweep } from '../collision/sweep';
import {
  rigidMotion,
  motionBounds,
  rigidSweep,
  sample,
  type Motion,
} from '../collision/rigid-sweep';
import { recoveryPeriod } from '../dynamics/solver';
import { worldInverseInertia } from '../dynamics/sample';
import { positionModel } from '../dynamics/integrators';
import { acceptsBodyTypes, filterPair, type PairHooks } from '../collision/interaction';
import { jointExcludes } from '../joints/joints';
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
          contactFaces(world, a.c, b.c, atImpact),
          hit.proxyA,
          hit.near,
          true
        ) ||
        !acceptSurfaceContact(contactFaces(world, b.c, a.c, atImpact), hit.proxyB, hit.near, false)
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

/** Adaptive translational and rotational CCD with deterministic substeps. Each accepted substep counts in world.steps. */
export function stepContinuous(world: World, dt: number, options: ContinuousOptions = {}): number {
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
  const { advance = step, onlyEnabled = false } = options;
  if (options.preContinuous !== undefined && typeof options.preContinuous !== 'function')
    throw new TypeError('expected preContinuous callback');
  if (typeof onlyEnabled !== 'boolean') throw new RangeError('invalid continuous step parameters');
  const sweepPairs =
    !onlyEnabled || [...(world.solver.bodyOptions?.values() ?? [])].some((o) => o.ccdEnabled);
  const hints = recording ?? sweepPass(options.simplexCache, world.dims === 2);
  const period = dt / (options.substeps ?? 1);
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
    advance(world, slice, timing);
    return 1;
  });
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
  function interpolate(destination: World, seconds: number) {
    if (!targets) return;
    destination.targets = new Map();
    for (const [h, target] of targets) {
      const pose = bodyPose(world, h);
      if (world.bodies.disabled?.has(h)) {
        destination.targets.set(h, target);
        continue;
      }
      const t = Math.min(1, seconds / remaining);
      const cap =
        target.angularStepLimit === undefined
          ? {}
          : { angularStepLimit: target.angularStepLimit * (seconds / dt) };
      destination.targets.set(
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
          interpolate(world, slice);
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
