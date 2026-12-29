/** Raycast a convex core expanded by a sphere. */
import { BOX_KERNEL, type LocalHit } from './kernels';
import { add, dot, length, neg, scale, unit, type Vec } from './vector';

/**
 * The residual is the ray sample minus its projection onto the closed
 * core. Its length is convex along the ray, so a tangent to this distance
 * supplies a lower bound on travel to the first root. Start at the enclosing
 * box to preserve local precision for distant origins.
 */
export function offsetRay(
  o: Vec,
  d: Vec,
  halfExtents: Vec,
  radius: number,
  residual: (p: Vec) => Vec
): LocalHit | undefined {
  const bound = BOX_KERNEL.raycast({ type: 'box', halfExtents }, o, d);
  if (!bound) return;
  const start = add(o, scale(d, bound.t));
  let travel = 0;
  const tolerance = 16 * Number.EPSILON * Math.max(...halfExtents);
  for (let i = 0; i < 64; i++) {
    const delta = residual(add(start, scale(d, travel)));
    const distance = length(delta);
    const gap = distance - radius;
    if (gap <= tolerance) {
      const t = bound.t + travel;
      return { t, normal: t === 0 ? neg(d) : (unit(delta) ?? neg(d)) };
    }
    const closing = -dot(delta, d) / distance;
    if (closing <= 0) return;
    travel += gap / closing;
  }
  return;
}
