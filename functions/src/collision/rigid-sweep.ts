import {
  quaternionExp,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import { curvedMotion } from './cubic-motion';
import type { CastOptions } from './queries';
import { copyShape, requireWorldShape } from '../world/colliders';
import { readWorldVector, readWorldValue, readWorldRotation } from '../world/planar';
import { validateShape } from './shapes';
import {
  COLLISION_DEFAULTS,
  BODY_FIELDS,
  type ShapeDescriptor,
  type Aabb,
  type World,
  type NumericInput,
} from '@danielsimonjr/physjs-core';
import { poseAabb } from './broadphase';
import { makePose, type Pose } from './pose';
import { shapeProxy } from './proxy';
import { isHalfSpace, halfSpaceBounds } from './half-space';
import { kernelOf } from './shape-kernels';
import { proximity } from './narrowphase';
import type { SimplexWork } from './simplex-cache';
import { rotationCurve, type RotationCurve } from './rotation-curve';
import { checkLinearSlop } from './sweep-target';
import { add, cross, dot, length, neg, scale, sub, type Vec } from './vector';

/** The pivot translates by move while the shape rotates about it by spin (world radians). */
export function rigidMotion(
  shape: ShapeDescriptor,
  pose: Pose,
  move: number[],
  spin = [0, 0, 0],
  pivot: Vec = pose.position
) {
  const offset = sub(pose.position, pivot);
  const half = kernelOf(shape).halfExtents(shape);
  // A point core's radius is invariant, even when its centre orbits the pivot.
  const plane = isHalfSpace(shape);
  const radius =
    length(offset) +
    (plane || shape.type === 'circle' || shape.type === 'sphere' ? 0 : length(half));
  const angle = radius || plane ? length(spin) : 0;
  if (!Number.isFinite(angle * radius)) throw new RangeError('angular sweep overflow');
  return { shape, pose, move, spin, pivot, offset, half, radius, angle };
}
/** A compound motion supplies a moving pivot and the instantaneous rates per
 * unit sweep fraction. The scalar bounds must hold over the entire path. */
export type Motion = ReturnType<typeof rigidMotion> & {
  curve?: {
    speed: number;
    acceleration: number;
    angularAcceleration: number;
    /** Quadratic Bézier control velocities for a Hermite translation. */
    linearVelocityControls?: readonly [Vec, Vec, Vec];
    rotation?: RotationCurve;
    /** Bounds until the next velocity discontinuity, in global sweep units. */
    interval?(t: number): {
      end: number;
      speed: number;
      angle: number;
      angularAcceleration: number;
    };
    distance?(fraction: number): number;
    at(t: number): { center: number[]; pose: Pose; move: number[]; spin: number[] };
  };
};

/** No core point moves farther under rotation than its arc length or the diameter. */
export function motionBounds(m: Motion, margin = 0): Aabb {
  if (!m.curve?.rotation) margin += m.curve?.speed ?? 0;
  const box = isHalfSpace(m.shape)
    ? halfSpaceBounds(m.shape, m.pose, margin, m.angle !== 0)
    : poseAabb(m.pose, m.half, margin + m.radius * Math.min(m.angle, 2));
  return {
    min: box.min.map((x, i) => x + Math.min(0, m.move[i]!)) as [number, number, number],
    max: box.max.map((x, i) => x + Math.max(0, m.move[i]!)) as [number, number, number],
  };
}

/** Follow a linearly moving pivot with a normalized rotation blend. The
 * relative turn can be shared by all colliders attached to the same body. */
export function blendMotion(m: ReturnType<typeof rigidMotion>, rotation: RotationCurve): Motion {
  const { move, pivot, offset, pose } = m;
  if (!Number.isFinite(rotation.peak * m.radius)) throw new RangeError('angular sweep overflow');
  return {
    ...m,
    angle: rotation.peak,
    curve: {
      speed: length(move),
      acceleration: 0,
      angularAcceleration: rotation.rates(0, 1).acceleration,
      rotation,
      at(t) {
        const turn = rotation.turn(t);
        const center = add(pivot, scale(move, t));
        return {
          center,
          move,
          spin: rotation.spin(t),
          pose: makePose(
            add(center, quaternionRotate(turn, offset)),
            quaternionMultiply(turn, [...pose.rotation])
          ),
        };
      },
    },
  };
}

/** Shared validation and swept bounds for direct and indexed scene queries. */
export function castMotion(
  world: World,
  shape: ShapeDescriptor,
  origin: NumericInput,
  displacement: NumericInput,
  options: CastOptions
) {
  validateShape(shape);
  requireWorldShape(world, shape);
  const local = copyShape(shape);
  const p = readWorldVector(world, 'origin', origin);
  const v = readWorldVector(world, 'displacement', displacement);
  const q =
    options.rotation === undefined
      ? [...BODY_FIELDS.rotation.initial]
      : readWorldRotation(world, 'rotation', options.rotation);
  const pose = makePose(p, q);
  const skin = options.skin ?? 0;
  if (!Number.isFinite(skin) || skin < 0)
    throw new RangeError('skin must be finite and nonnegative');
  const { tolerance } = COLLISION_DEFAULTS;
  const spin =
    options.angularDisplacement === undefined
      ? undefined
      : readWorldValue(
          world,
          'angularDisplacement',
          options.angularDisplacement,
          BODY_FIELDS.angularVelocity,
          'axial'
        );
  const pivot = options.pivot === undefined ? p : readWorldVector(world, 'pivot', options.pivot);
  checkLinearSlop(options.linearSlop, options.skin);
  if (options.canEncroach !== undefined && typeof options.canEncroach !== 'boolean')
    throw new TypeError('canEncroach must be boolean');
  const base = rigidMotion(local, pose, v, spin, pivot);
  if (options.endRotation !== undefined && spin !== undefined)
    throw new RangeError('supply endRotation or angularDisplacement, only one is allowed');
  const curved = options.tangents !== undefined || options.trajectory !== undefined;
  if (curved && options.endRotation !== undefined)
    throw new RangeError('trajectory or tangents cannot be combined with endRotation');
  const motion: Motion = curved
    ? curvedMotion(base, world.dims, options.tangents, options.trajectory)
    : options.endRotation === undefined
      ? base
      : blendMotion(
          base,
          rotationCurve(
            pose,
            readWorldRotation(world, 'endRotation', options.endRotation),
            world.dims === 2
          )
        );
  if (options.canEncroach && (options.linearSlop === undefined || motion.angle || curved))
    throw new RangeError('canEncroach requires a translation with linearSlop');
  const box = motionBounds(motion, skin + tolerance + 1.25 * (options.linearSlop ?? 0));
  return { motion, box, skin };
}

/** Evaluate a moving pose at the requested time. */
export function sample(m: Motion, t: number) {
  if (m.curve) {
    const { center, pose, move, spin } = m.curve.at(t);
    return { center, proxy: shapeProxy(m.shape, pose), move, spin };
  }
  const { move, spin } = m;
  const center = add(m.pivot, scale(m.move, t));
  if (!t || !m.angle)
    return {
      center,
      move,
      spin,
      proxy: shapeProxy(m.shape, { ...m.pose, position: add(center, m.offset) }),
    };
  const turn = quaternionExp([0, ...scale(m.spin, t / 2)]);
  const pose = makePose(
    add(center, quaternionRotate(turn, m.offset)),
    quaternionMultiply(turn, [...m.pose.rotation])
  );
  return { center, move, spin, proxy: shapeProxy(m.shape, pose) };
}

/**
 * Bound the advance of a rotating support plane, including changes of the
 * support vertex. Taylor-expand R(t)^T n. The omitted term in the support
 * function is bounded by |n × ω| |ω| r t² / 2 for every point of the core.
 */
function angularBound(
  m: Motion,
  { proxy, center, spin }: ReturnType<typeof sample>,
  n: number[],
  t: number
) {
  if (!m.angle && !m.curve) return () => 0;
  const rate = cross(n, spin);
  // For a moving pivot include its acceleration as well as tangential and
  // centripetal acceleration of any core point relative to that pivot.
  const curvature = m.curve
    ? m.curve.acceleration + (m.angle ** 2 + m.curve.angularAcceleration) * m.radius
    : length(rate) * m.angle * m.radius;
  const initial = dot(sub(proxy.support(n), center), n);
  return (dt: number) => {
    const rates = m.curve?.rotation?.rates(t, dt);
    const bound = rates ? (rates.speed ** 2 + rates.acceleration) * m.radius : curvature;
    const rel = sub(proxy.support(add(n, scale(rate, dt))), center);
    return dot(rel, n) - initial + dt * dot(rel, rate) + 0.5 * bound * dt * dt;
  };
}

/**
 * When a sphere orbits close to a concentric target, a fixed separating
 * plane loses clearance every time the line of centres turns. Instead,
 * bound the change of squared distance |c + t v + R(t)u|². The |R(t)u|²
 * term is constant. Only the two cross terms need a curvature allowance.
 */
function orbitBound(
  a: Motion,
  b: Motion,
  A: ReturnType<typeof sample>,
  B: ReturnType<typeof sample>,
  v: Vec,
  t: number
) {
  if (
    (a.curve && !a.curve.rotation) ||
    (b.curve && !b.curve.rotation) ||
    A.proxy.core !== 'point' ||
    B.proxy.core !== 'point' ||
    (!a.angle && !b.angle) ||
    (a.angle && b.angle)
  )
    return;
  const motion = a.angle ? a : b;
  const turn = motion.curve?.rotation;
  const spin = a.angle ? A.spin : B.spin;
  const angle = turn ? length(spin) : motion.angle;
  if (!angle) return;
  const r = sub(A.proxy.center, B.proxy.center);
  const offset = a.angle ? sub(A.proxy.center, A.center) : sub(B.center, B.proxy.center);
  const u = sub(offset, scale(spin, dot(offset, spin) / (angle * angle)));
  const c = sub(r, u);
  const velocity = length(v);
  const derivative = 2 * (dot(r, v) + dot(c, cross(spin, u)));
  const radius = length(u),
    offsetLength = length(c);
  const curvature = angle * radius * (angle * offsetLength + 2 * velocity);
  return {
    distance: length(r),
    advance(dt: number) {
      const rates = turn?.rates(t, dt);
      const bound = rates
        ? radius *
          ((rates.speed ** 2 + rates.acceleration) * offsetLength + 2 * rates.speed * velocity)
        : curvature;
      return dt * (dt * bound - derivative);
    },
  };
}

/** A rotating half-space has no finite support radius. In the plane's frame
 * the gap depends on the distance between pivots, the finite body's radius
 * and their relative rotation. The plane's own local offset is constant.
 * Taylor-bound n(t)·(r+t v) and support in direction -R(t)^T n(t). */
function rotatingPlaneBound(
  plane: Motion,
  solid: Motion,
  P: ReturnType<typeof sample>,
  S: ReturnType<typeof sample>,
  t: number,
  n = P.proxy.halfSpace!
) {
  const r = sub(S.center, P.center),
    v = sub(S.move, P.move);
  const rate = cross(P.spin, n);
  const derivative = dot(rate, r) + dot(n, v);
  const speed = length(v),
    distance = length(r);
  const dynamic = (plane.curve || solid.curve) && compoundPlaneCurvature(plane, solid, distance, t);
  const curvature =
    length(rate) * (plane.angle * (distance + speed) + 2 * speed) +
    (plane.angle + solid.angle) ** 2 * solid.radius;
  const d = neg(n);
  const turn = sub(cross(S.spin, n), rate);
  const initial = dot(sub(S.proxy.support(d), S.center), d);
  return (dt: number) => {
    const bound = dynamic?.(dt) ?? curvature;
    const rel = sub(S.proxy.support(add(d, scale(turn, dt))), S.center);
    return dot(rel, d) - initial + dt * (dot(rel, turn) - derivative) + 0.5 * bound * dt * dt;
  };
}

// Bound d²/dt² of n·(solidPoint - planePivot) when either pivot follows
// a joint chain or the angular rate varies. The local plane offset is constant.
function compoundPlaneCurvature(plane: Motion, solid: Motion, distance: number, t: number) {
  const speed =
    (plane.curve?.speed ?? length(plane.move)) + (solid.curve?.speed ?? length(solid.move));
  return (dt: number) => {
    const p = plane.curve?.rotation?.rates(t, dt);
    const s = solid.curve?.rotation?.rates(t, dt);
    const planeAngle = p?.speed ?? plane.angle;
    const solidAngle = s?.speed ?? solid.angle;
    const planeAlpha = p?.acceleration ?? plane.curve?.angularAcceleration ?? 0;
    return (
      (planeAlpha + planeAngle ** 2) * (distance + speed) +
      2 * planeAngle * speed +
      (plane.curve?.acceleration ?? 0) +
      (solid.curve?.acceleration ?? 0) +
      ((planeAngle + solidAngle) ** 2 +
        planeAlpha +
        (s?.acceleration ?? solid.curve?.angularAcceleration ?? 0)) *
        solid.radius
    );
  };
}

// When the closest points travel along two edges the separating normal
// follows neither body. Estimate a useful plane velocity from a second
// distance query. The estimate only chooses the direction to try. Safety
// follows from the support bounds below, even across a change of feature.
function driftingPlaneBound(
  a: Motion,
  b: Motion,
  A: ReturnType<typeof sample>,
  B: ReturnType<typeof sample>,
  t: number,
  limit: number,
  n: number[],
  skin: number,
  gap: number
) {
  if (a.curve || b.curve || A.proxy.halfSpace || B.proxy.halfSpace) return;
  const v = sub(A.move, B.move);
  const speed = length(v) + a.angle * a.radius + b.angle * b.radius;
  const h = Math.min(limit - t, 1e-5 / speed);
  if (!(t + h > t)) return;
  const next = proximity(sample(a, t + h).proxy, sample(b, t + h).proxy);
  const rate = scale(sub(next.normal, scale(n, dot(n, next.normal))), 1 / h);
  const drift = length(rate);
  if (!drift || !Number.isFinite(drift)) return;
  // Project onto n + rate * dt. The support of a rotating core along
  // this line is bounded by the support of its first order expression
  // plus r * (|spin|²/2 + |spin||rate|) * dt². The second term bounds
  // the product of the linear drift and the exact rotational increment.
  const bound = (m: Motion, p: typeof A, d: number[], change: number[]) => {
    const slope = add(change, cross(d, p.spin));
    const height = (axis: Vec) => dot(sub(p.proxy.support(axis), p.center), axis);
    const curvature = m.radius * m.angle * (m.angle / 2 + drift);
    return (dt: number) => height(add(d, scale(slope, dt))) + curvature * dt * dt;
  };
  const left = bound(a, A, n, rate);
  const right = bound(b, B, neg(n), neg(rate));
  const r = sub(B.center, A.center);
  const thickness = skin + A.proxy.radius + B.proxy.radius;
  const clearance = dot(n, r) - thickness;
  const loss = dot(v, n) - dot(r, rate);
  // |n + rate * dt| <= 1 + |rate|² * dt²/2. Keep the upper
  // bound convex so a safe endpoint certifies the entire interval.
  const curvature = Math.max(0, dot(v, rate)) + 0.5 * thickness * drift * drift;
  return (dt: number) => gap - clearance + left(dt) + right(dt) + dt * (loss + curvature * dt);
}

/** Conservative advancement for two convex bodies with independent finite rotations. */
export function rigidSweep(
  a: Motion,
  b: Motion,
  skin = 0,
  limit = 1,
  slide = false,
  // A recorder can classify near-contact at the initial pose using the
  // source engine's tolerance without loosening subsequent advancement.
  initialTolerance: number = COLLISION_DEFAULTS.tolerance,
  work?: SimplexWork
) {
  if (!a.curve?.interval && !b.curve?.interval)
    return sweepInterval(a, b, skin, 0, limit, slide, initialTolerance, work);

  // A separating-plane Taylor bound may only advance to the next velocity
  // jump. Restart there with the outgoing rate and a fresh iteration budget.
  let start = 0;
  for (;;) {
    let end = limit;
    const piece = (m: Motion): Motion => {
      const bounds = m.curve?.interval?.(start);
      if (!bounds || !m.curve) return m;
      end = Math.min(end, bounds.end);
      const { angle, speed, angularAcceleration } = bounds;
      return { ...m, angle, curve: { ...m.curve, speed, angularAcceleration } };
    };
    const left = piece(a),
      right = piece(b);
    const hit = sweepInterval(left, right, skin, start, end, slide, initialTolerance, work);
    if (hit || end === limit) return hit;
    start = end;
  }
}

function staysOnSeparatingPlane(
  a: Motion,
  b: Motion,
  A: ReturnType<typeof sample>,
  B: ReturnType<typeof sample>,
  normal: Vec,
  remaining: number
) {
  const ratesA = a.curve?.linearVelocityControls;
  const ratesB = b.curve?.linearVelocityControls;
  if ((!ratesA && a.curve?.acceleration) || (!ratesB && b.curve?.acceleration)) return false;
  const startRate = sub(ratesA?.[0] ?? A.move, ratesB?.[0] ?? B.move);
  const midRate = sub(ratesA?.[1] ?? A.move, ratesB?.[1] ?? B.move);
  const endRate = sub(ratesA?.[2] ?? A.move, ratesB?.[2] ?? B.move);
  const unitNormal = scale(normal, 1 / length(normal));
  // The normal points from A to B. Positive relative speed reduces the support gap.
  // The Bezier derivative bounds that speed by its largest projected control.
  const closing = Math.max(
    dot(startRate, unitNormal),
    dot(midRate, unitNormal),
    dot(endRate, unitNormal)
  );
  const { tolerance } = COLLISION_DEFAULTS;
  if (!(closing * remaining <= tolerance)) return false;
  if (A.proxy.halfSpace || B.proxy.halfSpace) return true;

  const supportSpan = sub(B.proxy.support(neg(unitNormal)), A.proxy.support(unitNormal));
  const coreGap = dot(supportSpan, unitNormal);
  const pose = A.proxy.pose!;
  // A finite face can lose contact at an edge and recover it with zero normal speed.
  // Check that the affine support gap equals the convex core distance at the controls.
  const onPlane = (offset: Vec) => {
    const gap = coreGap - dot(offset, unitNormal);
    if (gap <= tolerance) return false;
    const proxy = shapeProxy(a.shape, { ...pose, position: add(pose.position, offset) });
    return proximity(proxy, B.proxy).coreGap <= gap + 8 * Number.EPSILON * Math.max(1, gap);
  };
  const midpoint = (left: Vec, right: Vec) => scale(add(left, right), 0.5);
  function checkControls(p0: Vec, p1: Vec, p2: Vec, p3: Vec, depth: number): boolean {
    if (onPlane(p1) && onPlane(p2)) return true;
    if (depth === 0) return false;
    // Subdivide to tighten the hull when a position control extends beyond the face.
    const ab = midpoint(p0, p1);
    const bc = midpoint(p1, p2);
    const cd = midpoint(p2, p3);
    const left = midpoint(ab, bc);
    const right = midpoint(bc, cd);
    const center = midpoint(left, right);
    return (
      onPlane(center) &&
      checkControls(p0, ab, left, center, depth - 1) &&
      checkControls(center, right, cd, p3, depth - 1)
    );
  }

  const start = [0, 0, 0];
  const end = sub(a.move, b.move);
  return (
    onPlane(start) &&
    onPlane(end) &&
    checkControls(start, scale(startRate, 1 / 3), sub(end, scale(endRate, 1 / 3)), end, 4)
  );
}

function sweepInterval(
  a: Motion,
  b: Motion,
  skin: number,
  fraction: number,
  limit: number,
  slide: boolean,
  initialTolerance: number,
  work?: SimplexWork
) {
  const { maxIterations, tolerance } = COLLISION_DEFAULTS;
  let leaving = false;
  let prevDepartingLo = 0;
  let departingSteps = 0;
  for (let i = 0; i < 4 * maxIterations; i++) {
    const A = sample(a, fraction),
      B = sample(b, fraction);
    const near = proximity(A.proxy, B.proxy, work);
    const n = near.normal;
    const gap = near.separation - skin;
    const v = sub(A.move, B.move);
    const speed = dot(v, n);
    let departing = false;
    if (gap <= (fraction === 0 ? initialTolerance : tolerance)) {
      const wa = cross(A.spin, sub(near.pointA, A.center));
      const wb = cross(B.spin, sub(near.pointB, B.center));
      const closing = speed + dot(n, sub(wa, wb));
      // A tangential or penetrating initial overlap may persist through
      // multiple iterations and waypoints while separating. Keep ignoring it
      // until the shapes separate (gap > tolerance) or begin closing again.
      departing = slide && (i === 0 || leaving) && closing <= tolerance;
      if (!departing) return { fraction, near, proxyA: A.proxy, proxyB: B.proxy, closing };
      leaving = true;
      const acceleration = (a.curve?.acceleration ?? 0) + (b.curve?.acceleration ?? 0);
      // A constant linear segment can cross each boundary of a convex pair only once.
      if (
        (a.angle || b.angle || acceleration) &&
        (!a.angle || A.proxy.core === 'point') &&
        (!b.angle || B.proxy.core === 'point')
      ) {
        const remaining = limit - fraction;
        if (remaining === 0) return undefined;
        if (
          fraction === 0 &&
          !a.angle &&
          !b.angle &&
          staysOnSeparatingPlane(a, b, A, B, n, remaining)
        )
          return undefined;
        const translationSpeed = length(v);
        const speed = translationSpeed + a.angle * a.radius + b.angle * b.radius;
        // Bound the relative travel before the next overlap sample. Near the
        // surface, allow a step across the contact tolerance to make progress.
        const travel = Math.max(-gap, 4 * tolerance);
        const rate = speed + Math.hypot(speed, Math.sqrt(2 * acceleration * travel));
        // The gap is the maximum of fixed-direction support gaps. Each can
        // lose separating speed only as fast as the relative acceleration.
        // A rotating point core only translates, so its orbit adds to that bound.
        const normalAcceleration =
          acceleration +
          a.angle * (a.angle * a.radius) +
          b.angle * (b.angle * b.radius) +
          (a.curve?.angularAcceleration ?? 0) * a.radius +
          (b.curve?.angularAcceleration ?? 0) * b.radius;
        const separatingStep = normalAcceleration > 0 ? -closing / normalAcceleration : remaining;
        const next = Math.min(limit, fraction + Math.max((2 * travel) / rate, separatingStep));
        if (next === fraction) return undefined;
        if (fraction === 0 && translationSpeed === 0 && !a.angle && !b.angle) {
          // A curve can close immediately from rest even if its initial rate is zero.
          const probe = Math.min(next, 1e-4 * remaining);
          const probeA = sample(a, probe);
          const probeB = sample(b, probe);
          if (
            dot(sub(probeA.move, probeB.move), n) > tolerance &&
            proximity(probeA.proxy, probeB.proxy, work).separation < near.separation
          ) {
            return { fraction, near, proxyA: A.proxy, proxyB: B.proxy, closing };
          }
        }
        fraction = next;
        continue;
      }
    } else {
      leaving = false;
    }
    // Over many revolutions the instantaneous support speed can be
    // arbitrarily larger than translation. Bound both swept cores by
    // spheres around their pivots and project onto the line joining the
    // pivots. For a segment core the farthest endpoint gives a tight radius.
    if (
      i >= 8 &&
      !a.curve &&
      !b.curve &&
      !A.proxy.halfSpace &&
      !B.proxy.halfSpace &&
      (a.angle + b.angle) * (limit - fraction) > 2 * Math.PI
    ) {
      const offset = sub(B.center, A.center);
      const distance = length(offset);
      const radius = (m: Motion, at: typeof A) =>
        at.proxy.radius +
        (at.proxy.ends
          ? Math.max(...at.proxy.ends.map((p) => length(sub(p, at.center))))
          : m.radius);
      const clear = distance - radius(a, A) - radius(b, B) - skin;
      if (clear > 2 * tolerance) {
        const approach = dot(v, offset) / distance;
        if (approach * (limit - fraction) < clear - tolerance) return undefined;
        const next = fraction + (clear - tolerance) / approach;
        if (next > fraction && next <= limit) {
          fraction = next;
          continue;
        }
      }
    }
    const orbital = orbitBound(a, b, A, B, v, fraction);
    let advance: (dt: number) => number;
    if (A.proxy.halfSpace && (a.angle || a.curve))
      advance = rotatingPlaneBound(a, b, A, B, fraction);
    else if (B.proxy.halfSpace && (b.angle || b.curve))
      advance = rotatingPlaneBound(b, a, B, A, fraction);
    else {
      const boundA = angularBound(a, A, n, fraction);
      const boundB = angularBound(b, B, neg(n), fraction);
      const fixed = (dt: number) => speed * dt + boundA(dt) + boundB(dt);
      advance = orbital?.advance ?? fixed;
      // On a grazing face the fixed plane can move orders of magnitude
      // faster than the witness. Carry the plane on constant-spin bodies
      // too if the cheaper fixed bound has not resolved the sweep.
      const carryA = a.curve?.rotation || (!a.curve && a.angle > 0 && i >= 8);
      const carryB = b.curve?.rotation || (!b.curve && b.angle > 0 && i >= 8);
      if (!orbital && !A.proxy.halfSpace && !B.proxy.halfSpace && (carryA || carryB)) {
        // A supporting plane also remains valid when carried by its body.
        // This avoids limiting a grazing face to the speed of its far end.
        // Each safe interval starts at zero, so their union is an interval.
        const followA = carryA ? rotatingPlaneBound(a, b, A, B, fraction, n) : undefined;
        const followB = carryB ? rotatingPlaneBound(b, a, B, A, fraction, neg(n)) : undefined;
        const edge =
          i >= 16 && gap > 0
            ? driftingPlaneBound(a, b, A, B, fraction, limit, n, skin, gap)
            : undefined;
        advance = (dt) =>
          Math.min(
            fixed(dt),
            followA?.(dt) ?? Infinity,
            followB?.(dt) ?? Infinity,
            edge?.(dt) ?? Infinity
          );
      }
    }
    const factor = orbital ? orbital.distance + A.proxy.radius + B.proxy.radius + skin : 1;
    const target = Math.max(0, gap) * factor;
    // Bisect the safe interval, which starts at dt = 0.
    let hi = limit - fraction;
    if (advance(hi) < target - tolerance * factor) return undefined;
    let lo = 0;
    for (let k = 0; k < maxIterations; k++) {
      const mid = (lo + hi) / 2;
      if (advance(mid) < target) lo = mid;
      else hi = mid;
      if (hi - lo <= 0.001 * lo) break;
    }
    if (departing) {
      if (lo === 0 || fraction + lo <= fraction) return undefined;
      departingSteps++;
      if (gap < -tolerance && !A.proxy.halfSpace && !B.proxy.halfSpace) {
        const maxRate =
          (a.curve?.speed ?? length(a.move)) +
          (b.curve?.speed ?? length(b.move)) +
          a.angle * a.radius +
          b.angle * b.radius;
        const safe = maxRate > 0 ? (-gap - tolerance) / (2 * maxRate) : limit - fraction;
        const ratio = prevDepartingLo > 0 && lo < prevDepartingLo ? lo / prevDepartingLo : 0;
        if (ratio > 0.5 && ratio < 1) {
          // Zeno approach to a turning point while still overlapped: step
          // directly past the geometric limit when overlap cannot clear first.
          const jump = Math.min(limit - fraction, safe, lo / (1 - ratio) + tolerance);
          if (jump > lo) {
            fraction += jump;
            prevDepartingLo = 0;
            continue;
          }
        } else if (departingSteps >= 8 && safe > lo) {
          // Slow pinch valley while deep in overlap: accelerate within the
          // guaranteed-overlapped window so the sweep clears the pinch.
          fraction += Math.min(limit - fraction, safe, 4 * lo);
          prevDepartingLo = lo;
          continue;
        }
      }
      prevDepartingLo = lo;
    } else {
      prevDepartingLo = 0;
      departingSteps = 0;
    }
    if (lo === 0 || fraction + lo <= fraction) break;
    fraction += lo;
  }
  throw new RangeError('rotating sweep failed to converge');
}
