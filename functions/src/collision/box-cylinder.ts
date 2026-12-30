/** Optional inward corner rounding for a box and a finite cylindrical roller. */
import type { ColliderRecord, ShapeDescriptor } from '@danielsimonjr/physjs-core';
import type { ContactPair } from './contacts';
import type { GjkSampling } from './gjk';
import type { Proxy } from './proxy';
import { directionToLocal, pointToWorld } from './pose';
import { roundSupport } from './round';
import { neg, type Vec } from './vector';

export function rollerSeedValid(seed: Vec) {
  return (
    Array.isArray(seed) &&
    seed.length === 3 &&
    Array.from(seed).every(Number.isFinite) &&
    Math.abs(Math.hypot(...seed) - 1) <= 1e-9
  );
}

/** Fixed order avoids runtime-specific rounding of Math.hypot(x,z). A
 * single ulp can decide the next feature of a nearly degenerate simplex. */
function radial(d: Vec) {
  const x = d[0]!,
    z = d[2]!;
  const m = Math.max(Math.abs(x), Math.abs(z));
  if (!m) return 0;
  const u = x / m,
    v = z / m;
  return m * Math.sqrt(u * u + v * v);
}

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
  pointContact: 'closest' | 'chrono10',
  seed?: Vec
): ContactPair[number] {
  return {
    ...part,
    pointContact,
    ...(seed && { seed }),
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
  const start = roller.seed ?? [0, 1, 0];
  const inward = roller.seed ? neg(start) : [0, -1, 0];
  const seed = first ? inward : start;
  if (roller.seed) {
    const core = { type: 'cylinder' as const, radius: wheel.radius, halfHeight: wheel.halfHeight };
    proxy.support = (d) => {
      const direction = directionToLocal(roller.pose, d);
      return pointToWorld(roller.pose, roundSupport(core, direction, radial(direction)));
    };
  }
  const local = directionToLocal(roller.pose, inward);
  if (Math.hypot(local[0]!, local[2]!) <= 16 * Number.EPSILON) {
    const support = proxy.support;
    const edge = pointToWorld(roller.pose, [
      wheel.radius,
      Math.sign(local[1]!) * wheel.halfHeight,
      0,
    ]);
    proxy.support = (d) =>
      d[0] === inward[0] && d[1] === inward[1] && d[2] === inward[2] ? edge : support(d);
  }
  return {
    seed,
    minDeterminant: 1e-4,
    maxDistance: limit + A.radius + B.radius,
    maxError: Math.min(margin, wheel.radius, wheel.halfHeight, ...Array.from(box.halfExtents)),
  };
}
