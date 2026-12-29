import { COLLISION_DEFAULTS, type ShapeDescriptor } from '@danielsimonjr/physjs-core';
import type { Pose } from './pose';
import { shapeProxy, type Proxy } from './proxy';
import { proximity } from './narrowphase';
import { add, dot, scale } from './vector';

/** Conservative advancement of a fixed-orientation convex shape relative to a stationary target. */
export function sweep(
  shape: ShapeDescriptor,
  pose: Pose,
  v: number[],
  target: Proxy,
  skin = 0,
  limit = 1
) {
  let fraction = 0;
  const { maxIterations, tolerance } = COLLISION_DEFAULTS;
  for (let i = 0; i < maxIterations; i++) {
    const probe = shapeProxy(shape, { ...pose, position: add(pose.position, scale(v, fraction)) });
    const near = proximity(probe, target);
    const closing = dot(v, near.normal);
    const gap = near.separation - skin;
    if (gap <= tolerance) return { fraction, closing, near, proxyA: probe, proxyB: target };
    if (closing <= 0) return undefined;
    fraction += gap / closing;
    if (fraction > limit) return undefined;
  }
  throw new RangeError('convex sweep failed to converge');
}
