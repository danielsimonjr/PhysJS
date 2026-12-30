/** Optional inward corner rounding for a box and a finite cylindrical roller. */
import type { ColliderRecord, ShapeDescriptor } from '@danielsimonjr/physjs-core';
import type { ContactPair } from './contacts';
import type { GjkSampling } from './gjk';
import type { Proxy } from './proxy';
import { directionToLocal, pointToWorld } from './pose';

export function boxCylinderPair(a: ColliderRecord, b: ColliderRecord) {
  return (
    !a.sensor &&
    !b.sensor &&
    !a.fixInternalEdges &&
    !b.fixInternalEdges &&
    ((a.shape.type === 'box' && b.shape.type === 'cylinder') ||
      (b.shape.type === 'box' && a.shape.type === 'cylinder'))
  );
}

/** Keep the six box support planes, the cylindrical side wall and both
 * end planes fixed. Only the edges recede. Core separation minus both
 * border radii then gives the physical gap with no envelope inflation. */
function roundedCore(shape: ShapeDescriptor, m: number): ShapeDescriptor {
  switch (shape.type) {
    case 'box': {
      const halfExtents = Array.from(shape.halfExtents, (x) => x - m);
      if (halfExtents.every((x) => x > 0))
        return { type: 'roundedBox', halfExtents, borderRadius: m };
      break;
    }
    case 'cylinder':
      if (shape.radius > m && shape.halfHeight > m)
        return {
          type: 'roundedCylinder',
          radius: shape.radius - m,
          halfHeight: shape.halfHeight - m,
          borderRadius: m,
        };
  }
  throw new RangeError(
    'boxCylinderMargin must be smaller than each box half extent and both cylinder dimensions'
  );
}

/** Pair-local geometry also supplies collision workers with the right
 * bounds. It never changes the collider, body inertia or adjacent pairs. */
export function rollerContactShape(
  part: ContactPair[number],
  m: number,
  pointContact: 'closest' | 'chrono10'
): ContactPair[number] {
  return {
    ...part,
    pointContact,
    record: { ...part.record, shape: roundedCore(part.record.shape, m) },
  };
}

/** The single-precision Chrono 10 collision build treats tetrahedra below
 * a dimensional volume as flat. Seed in world Y, with a stable point on
 * the rim for an axial tie. Shape order only changes the seed sign. */
export function rollerSampling(
  [a, b]: ContactPair,
  A: Proxy,
  B: Proxy,
  margin: number,
  limit: number
): GjkSampling | undefined {
  const first = a.record.shape.type === 'roundedCylinder';
  const roller = first ? a : b;
  const wheel = roller.record.shape;
  const box = (first ? b : a).record.shape;
  if (wheel.type !== 'roundedCylinder' || box.type !== 'roundedBox') return;
  const proxy = first ? A : B;
  const seed = [0, first ? -1 : 1, 0];
  const local = directionToLocal(roller.pose, [0, -1, 0]);
  if (Math.hypot(local[0]!, local[2]!) <= 16 * Number.EPSILON) {
    const support = proxy.support;
    const edge = pointToWorld(roller.pose, [
      wheel.radius,
      Math.sign(local[1]!) * wheel.halfHeight,
      0,
    ]);
    proxy.support = (d) => (d[0] === 0 && d[1] === -1 && d[2] === 0 ? edge : support(d));
  }
  return {
    seed,
    minDeterminant: 1e-4,
    maxDistance: limit + A.radius + B.radius,
    maxError: Math.min(margin, wheel.radius, wheel.halfHeight, ...Array.from(box.halfExtents)),
  };
}
