import { COLLISION_DEFAULTS, type ShapeDescriptor } from '@danielsimonjr/physjs-core';
import type { Pose } from './pose';
import { shapeProxy, type Proxy } from './proxy';
import { proximity } from './narrowphase';
import type { SimplexWork } from './simplex-cache';
import { add, dot, scale } from './vector';

/** Conservative advancement of a fixed-orientation convex shape relative to a stationary target. */
export function sweep(
  shape: ShapeDescriptor,
  pose: Pose,
  v: number[],
  target: Proxy,
  skin = 0,
  limit = 1,
  work?: SimplexWork
) {
  return sweepProxy(
    (fraction) => shapeProxy(shape, { ...pose, position: add(pose.position, scale(v, fraction)) }),
    v,
    target,
    skin,
    limit,
    work
  );
}

/** The same translational sweep for query point clouds without mass or a solid shape. */
export function sweepProxy(
  probeAt: (fraction: number) => Proxy,
  v: number[],
  target: Proxy,
  skin = 0,
  limit = 1,
  work?: SimplexWork
) {
  let fraction = 0;
  const { maxIterations, tolerance } = COLLISION_DEFAULTS;
  for (let i = 0; i < maxIterations; i++) {
    const probe = probeAt(fraction);
    const near = proximity(probe, target, work);
    const closing = dot(v, near.normal);
    const gap = near.separation - skin;
    if (gap <= tolerance) return { fraction, closing, near, proxyA: probe, proxyB: target };
    if (closing <= 0 || fraction >= limit) return undefined;
    // A hit exactly at the endpoint may round just beyond it. If the
    // separating plane can close to within tolerance, test the endpoint.
    const next = fraction + gap / closing;
    if (next > limit && gap - closing * (limit - fraction) > tolerance) return undefined;
    fraction = Math.min(limit, next);
  }
  throw new RangeError('convex sweep failed to converge');
}
