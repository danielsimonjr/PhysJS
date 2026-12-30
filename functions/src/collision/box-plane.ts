/** Optional box support against a half-space with a per-body contact envelope. */
import type { ColliderRecord } from '@danielsimonjr/physjs-core';
import type { ContactPair } from './contacts';
import { planeAt } from './half-space';
import { directionToLocal } from './pose';
import type { Proxy } from './proxy';
import { add, scale } from './vector';

export function boxPlanePair(a: ColliderRecord, b: ColliderRecord) {
  return (
    !a.sensor &&
    !b.sensor &&
    !a.fixInternalEdges &&
    !b.fixInternalEdges &&
    ((a.shape.type === 'box' && b.shape.type === 'halfSpace') ||
      (b.shape.type === 'box' && a.shape.type === 'halfSpace'))
  );
}

/** Grow each box half-axis by e, then retract its witness by e along
 * the plane normal. The closest gap changes by at most (sqrt(3)-1)e.
 * For e <= margin/2 the existing two-sided broadphase padding suffices.
 * Make a pair-local shape so worker bounds and the narrowphase see the
 * same effective geometry. All other incident pairs use the real shape. */
export function envelopeBox(
  box: ContactPair[number],
  plane: ContactPair[number],
  e: number
): ContactPair[number] {
  const shape = box.record.shape;
  const floor = plane.record.shape;
  if (shape.type !== 'box' || floor.type !== 'halfSpace') return box;
  const halfExtents = Array.from(shape.halfExtents, (x) => x + e);
  const normal = planeAt(floor, plane.pose).normal;
  const position = add(box.pose.position, scale(normal, e));
  if (!halfExtents.every(Number.isFinite) || !position.every(Number.isFinite))
    throw new RangeError('boxPlaneEnvelope exceeds the finite geometry range');
  return {
    ...box,
    envelopeFace: true,
    pose: { ...box.pose, position },
    record: { ...box.record, shape: { ...shape, halfExtents } },
  };
}

/** Start at the negative corner in both transverse coordinates. Visit
 * the higher axis first, as observed on each of the six box faces.
 * Ordering before clipping preserves the same sequence on tilted faces. */
export function envelopeFeature(proxy: Proxy) {
  const corners = proxy.feature;
  proxy.feature = (d) => {
    const p = corners(d);
    const [x, y, z] = directionToLocal(proxy.pose!, d).map(Math.abs);
    // The box kernel stores cyclic transverse axes. On the Y face this
    // puts Z before X, so the traversal is reversed.
    return y! > x! && y! >= z! ? [p[2]!, p[3]!, p[0]!, p[1]!] : [p[2]!, p[1]!, p[0]!, p[3]!];
  };
}
