/** Tolerance-band refinement for Box frame-end sweeps against a frozen
 * target. The conservative sweep supplies the fallback decision. */
import { proximity } from './collision/narrowphase';
import {
  directionToLocal,
  directionToWorld,
  pointToLocal,
  pointToWorld,
  type Pose,
} from './collision/pose';
import type { Proxy } from './collision/proxy';
import { sample, type Motion, type rigidSweep } from './collision/rigid-sweep';
import { BOX_LINEAR_SLOP as slop } from './collision/sweep-target';
import { add, cross, dot, length, neg, sub, unit, type Vec } from './collision/vector';

type Impact = NonNullable<ReturnType<typeof rigidSweep>>;
const tolerance = slop / 4;

// The feature proposed for clipping can contain corners behind the
// support plane. Only the extremal vertices classify the witness.
function supportFeature(p: Proxy, n: Vec) {
  const top = p.support(n);
  return (p.planar ?? p.feature(n)).filter((v) => dot(sub(top, v), n) < 1e-8);
}

// Track a local edge normal in the plane or a face normal in space.
// For two spatial edges the normal moves with their cross product.
function separatingAxis(p: Proxy, q: Proxy, n: Vec, end: Pose): (pose: Pose) => Vec {
  const fixed = () => n;
  const a = supportFeature(p, n);
  if (a.length < 2) return fixed;
  if (p.planar || a.length >= 3) {
    const local = directionToLocal(p.pose!, n);
    return (pose) => directionToWorld(pose, local);
  }
  const b = supportFeature(q, neg(n));
  if (b.length !== 2) return fixed;
  const e = unit(sub(a[1]!, a[0]!)),
    f = unit(sub(b[1]!, b[0]!));
  if (!e || !f) return fixed;
  const local = directionToLocal(p.pose!, e);
  const first = cross(e, f);
  const normal = dot(first, n) > 0 ? f : neg(f);
  const axis = (pose: Pose) => cross(directionToWorld(pose, local), normal);
  if (length(first) < 1e-5 || dot(axis(end), n) < 1e-5) return fixed;
  return (pose) => unit(axis(pose), 1e-5) ?? n;
}

/** Try to resolve a single pair of support vertices in the current
 * separating direction. Bisection guarantees progress while the secant
 * estimate is exact for a linear sweep. */
function root(evaluate: (t: number) => number, lo: number, hi: number, below: number) {
  let above = evaluate(lo);
  if (above <= tolerance) return;
  for (let i = 0; i < 50; i++) {
    const t = i % 2 ? lo + (above * (hi - lo)) / (above - below) : (lo + hi) / 2;
    const gap = evaluate(t);
    if (Math.abs(gap) <= tolerance) return t;
    if (gap > 0) {
      lo = t;
      above = gap;
    } else {
      hi = t;
      below = gap;
    }
  }
  return undefined;
}

/** Evaluate a fresh support axis after every projected root. Keep the
 * conservative hit whenever a bound degenerates or the two estimates
 * differ by more than 1 cm of possible core travel. A grazing shot may
 * enter the 1.25 mm band without reaching the conservative target.
 * Accept that extra hit only on a verified approach to the band. */
export function refineBoxImpact(
  m: Motion,
  other: Motion,
  original: Impact | undefined,
  limit: number,
  target: number
): Impact | undefined {
  if (original && (!original.fraction || original.fraction >= limit)) return original;
  const fixed = original?.proxyB ?? sample(other, 0).proxy;
  if (fixed.halfSpace) return original;
  const poseAt = (t: number) => m.curve?.at(t).pose ?? sample(m, t).proxy.pose!;
  const last = poseAt(limit);
  const initial = sample(m, 0);
  const coreTarget = target + fixed.radius + initial.proxy.radius;
  const rate = length(m.move) + m.radius * m.angle;
  let fraction = 0;
  for (let iteration = 0; iteration < 20; iteration++) {
    const at = fraction === 0 ? initial : sample(m, fraction);
    const near = proximity(at.proxy, fixed);
    const n = near.normal;
    if (near.coreGap <= coreTarget + tolerance) {
      // Do not promote a different crossing or a separating witness.
      const velocity = add(at.move, cross(at.spin, sub(near.pointA, at.center)));
      const closing = dot(n, velocity);
      // With pure translation, the distance of two convex shapes is
      // convex in time. A projectile that entered the band from outside
      // can reach a flat minimum. Allow roundoff in the zero normal speed.
      const tangent =
        !original && !m.curve && !m.angle && Math.abs(closing) <= 64 * Number.EPSILON * rate;
      if (
        fraction <= 0 ||
        fraction >= 1 ||
        (!tangent && closing <= 0) ||
        near.coreGap < coreTarget - tolerance ||
        (original &&
          (dot(original.near.normal, n) <= 0 ||
            Math.abs(fraction - original.fraction) * rate > 2 * slop))
      )
        return original;
      return { fraction, near, proxyA: at.proxy, proxyB: fixed, closing: tangent ? 0 : closing };
    }
    const axis = separatingAxis(at.proxy, fixed, n, last);
    let upper = limit;
    for (let push = 0; push < 32; push++) {
      const proxy = sample(m, upper).proxy;
      const direction = axis(proxy.pose!);
      const a = proxy.support(direction);
      const b = fixed.support(neg(direction));
      const gap = dot(sub(b, a), direction) - coreTarget;
      if (gap > tolerance) return original;
      if (gap >= -tolerance) break;
      const local = pointToLocal(proxy.pose!, a);
      const next = root(
        (t) => {
          const pose = poseAt(t);
          return dot(sub(b, pointToWorld(pose, local)), axis(pose)) - coreTarget;
        },
        fraction,
        upper,
        gap
      );
      if (next === undefined || next >= upper) return original;
      upper = next;
    }
    // At a shortened upper bound the first accepted impact owns the tie.
    // Test the complete geometry at that fraction before discarding an
    // earlier conservative estimate in the same tolerance band.
    if (upper <= fraction || upper >= 1) return original;
    fraction = upper;
  }
  return original;
}
