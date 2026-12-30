import { cone, cylinder, momentOfInertia } from '@danielsimonjr/mathts-functions';
import type { ConeShape, CylinderShape } from '@danielsimonjr/physjs-core';
import { add, dot, scale, unit, neg, type Vec } from './vector';
import type { ShapeKernel, LocalHit } from './kernels';

type Round = ConeShape | CylinderShape;
function profile(s: Round) {
  const base = s.type === 'cone' ? -s.halfHeight / 2 : -s.halfHeight;
  const top = base + 2 * s.halfHeight;
  const slope = s.type === 'cone' ? -s.radius / (2 * s.halfHeight) : 0;
  return { base, top, slope, radius: (y: number) => s.radius + slope * (y - base) };
}

// Integrate two canonical regions once. A diagonal scaling preserves axis
// symmetry, with the second moment in each coordinate scaling quadratically.
const units = new Map<Round['type'], { volume: number; radial: number; vertical: number }>();
/** Compute mass properties from the round shape and its density. */
export function roundMass(s: Round, density: number) {
  let unit = units.get(s.type);
  if (!unit) {
    const { base, top } = profile({ type: s.type, halfHeight: 1, radius: 1 });
    const region = (s.type === 'cone' ? cone : cylinder)(
      [
        [0, base, 0],
        [0, top, 0],
      ],
      1
    );
    const matrix = momentOfInertia(region);
    const radial = matrix[1]![1]! / 2;
    const vertical = (matrix[0]![0]! + matrix[2]![2]!) / 2 - radial;
    unit = { volume: region.measure(), radial, vertical };
    units.set(s.type, unit);
  }
  const volumeScale = density * s.radius ** 2 * s.halfHeight;
  const radial = unit.radial * s.radius ** 2;
  const transverse = volumeScale * (radial + unit.vertical * s.halfHeight ** 2);
  return {
    dims: 3,
    centroid: [0, 0, 0],
    mass: unit.volume * volumeScale,
    inertia: [
      [transverse, 0, 0],
      [0, 2 * radial * volumeScale, 0],
      [0, 0, transverse],
    ],
  };
}

function ends(s: Round, d: Vec, norm = Math.hypot(d[0]!, d[2]!)) {
  const { base, top } = profile(s);
  const x = norm ? (s.radius * d[0]!) / norm : 0,
    z = norm ? (s.radius * d[2]!) / norm : 0;
  const a = [x, base, z],
    b = s.type === 'cone' ? [0, top, 0] : [x, top, z];
  return { a, b, norm };
}

export function roundSupport(s: Round, d: Vec, radial?: number) {
  const { a, b } = ends(s, d, radial);
  return dot(a, d) >= dot(b, d) ? a : b;
}

/** Intersect the caps and the quadratic x² + z² = r(y)², clipping to finite height. */
function raycast(s: Round, o: Vec, d: Vec): LocalHit | undefined {
  const { base, top, slope, radius } = profile(s);
  const ox = o[0]!,
    oy = o[1]!,
    oz = o[2]!,
    dx = d[0]!,
    dy = d[1]!,
    dz = d[2]!;
  const r = radius(oy);
  if (oy >= base && oy <= top && ox * ox + oz * oz <= r * r) return { t: 0, normal: neg(d) };
  let best: LocalHit | undefined;
  if (dy !== 0) {
    const y = dy > 0 ? base : top;
    const t = (y - oy) / dy;
    if (t >= 0 && Math.hypot(ox + t * dx, oz + t * dz) <= Math.abs(radius(y)))
      best = { t, normal: [0, dy > 0 ? -1 : 1, 0] };
  }
  const a = dx * dx + dz * dz - (slope * dy) ** 2;
  const b = ox * dx + oz * dz - r * slope * dy;
  const c = ox * ox + oz * oz - r * r;
  const disc = b * b - a * c;
  if (disc < 0) return best;
  const q = -b - (b >= 0 ? 1 : -1) * Math.sqrt(disc);
  const roots = a === 0 ? (b === 0 ? [] : [-c / (2 * b)]) : q === 0 ? [-b / a] : [q / a, c / q];
  for (const t of roots) {
    if (t < 0 || !Number.isFinite(t) || (best && best.t <= t)) continue;
    const p = add(o, scale(d, t));
    if (p[1]! < base || p[1]! > top) continue;
    best = { t, normal: unit([p[0]!, -slope * radius(p[1]!), p[2]!]) ?? neg(d) };
  }
  return best;
}

export const ROUND_KERNEL: ShapeKernel<Round> = {
  radius: () => 0,
  support: roundSupport,
  /** Select the support feature that faces the given direction. */
  feature(s, d) {
    const { a, b, norm } = ends(s, d);
    if (norm < 1e-7 && (d[1]! < 0 || s.type === 'cylinder')) {
      const y = d[1]! < 0 ? a[1]! : b[1]!;
      // Clip an inscribed cap polygon for a finite contact patch.
      return Array.from({ length: 16 }, (_, i) => [
        s.radius * Math.cos((i * Math.PI) / 8),
        y,
        s.radius * Math.sin((i * Math.PI) / 8),
      ]);
    }
    if (Math.abs(dot(a, d) - dot(b, d)) < 1e-9) return [a, b];
    return [roundSupport(s, d)];
  },
  halfExtents: (s) => [s.radius, profile(s).top, s.radius],
  raycast,
};
