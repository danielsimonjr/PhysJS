import { COLLISION_DEFAULTS, type ShapeDescriptor } from '@danielsimonjr/physjs-core';
import type { Pose } from './pose';
import { shapeProxy, type Proxy } from './proxy';
import { proximity } from './narrowphase';
import type { SimplexWork } from './simplex-cache';
import { add, dot, scale } from './vector';

/** Box shape casts use a core-gap target with a band and an open end. */
export interface CastTarget {
  readonly linearSlop: number;
  readonly canEncroach: boolean;
}

/** Conservative advancement of a fixed-orientation convex shape relative to a stationary target. */
export function sweep(
  shape: ShapeDescriptor,
  pose: Pose,
  v: number[],
  target: Proxy,
  skin = 0,
  limit = 1,
  work?: SimplexWork,
  cast?: CastTarget
) {
  return sweepProxy(
    (fraction) => shapeProxy(shape, { ...pose, position: add(pose.position, scale(v, fraction)) }),
    v,
    target,
    skin,
    limit,
    work,
    cast
  );
}

/** The same translational sweep for query point clouds without mass or a solid shape. */
export function sweepProxy(
  probeAt: (fraction: number) => Proxy,
  v: number[],
  target: Proxy,
  skin = 0,
  limit = 1,
  work?: SimplexWork,
  cast?: CastTarget
) {
  let fraction = 0;
  const { maxIterations, tolerance } = COLLISION_DEFAULTS;
  for (let i = 0; i < maxIterations; i++) {
    const probe = probeAt(fraction);
    const near = proximity(probe, target, work);
    const closing = dot(v, near.normal);
    let gap = near.separation - skin;
    if (cast ? gap < cast.linearSlop * 0.25 : gap <= tolerance) {
      if (cast?.canEncroach && i === 0 && near.coreGap > 2 * cast.linearSlop) {
        // Permit a touching mover to slide or advance one more slop.
        skin = near.separation - cast.linearSlop;
        gap = cast.linearSlop;
      } else return { fraction, closing, near, proxyA: probe, proxyB: target };
    }
    if (closing <= 0 || fraction >= limit) return undefined;
    // A hit exactly at the endpoint may round just beyond it. If the
    // separating plane can close to within tolerance, test the endpoint.
    const next = fraction + gap / closing;
    if (cast && next >= 1) return undefined;
    if (next > limit && gap - closing * (limit - fraction) > tolerance) return undefined;
    fraction = Math.min(limit, next);
  }
  throw new RangeError('convex sweep failed to converge');
}
