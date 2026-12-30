/** A local Y cone with a spherical border, centred on its finished volume. */
import { gaussQuad } from '@danielsimonjr/mathts-functions';
import { COLLISION_DEFAULTS, type RoundedConeShape } from '@danielsimonjr/physjs-core';
import { ROUND_KERNEL } from './round';
import { offsetRay } from './offset-ray';
import type { ShapeKernel } from './kernels';
import { length } from './vector';

function profile({ radius: a, halfHeight: h, borderRadius: r }: RoundedConeShape) {
  const height = 2 * h;
  const angle = Math.atan2(a, height);
  const start = r * Math.sin(angle),
    outer = r * Math.cos(angle);
  // y is measured from the core base. The circular sections of the rim and
  // tip use polar angle as the parameter to avoid the singular slopes at
  // the end caps. The straight side is polynomial in its axial fraction.
  function integrate(f: (y: number, radius: number) => number) {
    const arc = (base: number, radial: number, lo: number, hi: number) =>
      gaussQuad(
        (t) => f(base + r * Math.sin(t), radial + r * Math.cos(t)) * r * Math.cos(t),
        lo,
        hi,
        24
      );
    return (
      arc(0, a, -Math.PI / 2, angle) +
      height * gaussQuad((t) => f(start + height * t, outer + a * (1 - t)), 0, 1, 5) +
      arc(height, 0, angle, Math.PI / 2)
    );
  }
  const disc = integrate((_, s) => s * s);
  const center = integrate((y, s) => y * s * s) / disc;
  const axial = (Math.PI / 2) * integrate((_, s) => s ** 4);
  const transverse = axial / 2 + Math.PI * integrate((y, s) => (y - center) ** 2 * s * s);
  const volume = Math.PI * disc;
  if (![center, volume, axial, transverse].every((v) => Number.isFinite(v) && v > 0))
    throw new RangeError('invalid rounded cone mass properties');
  return { a, h, r, height, angle, center, axial, transverse, volume };
}

const profiles = new WeakMap<RoundedConeShape, ReturnType<typeof profile>>();
/** Geometry and unit density moments shared by support, rays, debug lines and mass. */
export function coneProfile(s: RoundedConeShape) {
  const cached = profiles.get(s);
  if (cached && cached.a === s.radius && cached.h === s.halfHeight && cached.r === s.borderRadius)
    return cached;
  const result = profile(s);
  profiles.set(s, result);
  return result;
}

/** Compute mass and inertia from the rounded cone profile. */
export function roundedConeMass(s: RoundedConeShape, density: number) {
  const { volume, axial, transverse } = coneProfile(s);
  const x = transverse * density,
    y = axial * density;
  return {
    dims: 3,
    centroid: [0, 0, 0],
    mass: volume * density,
    inertia: [
      [x, 0, 0],
      [0, y, 0],
      [0, 0, x],
    ],
  };
}

const core = (s: RoundedConeShape) =>
  ({ type: 'cone', radius: s.radius, halfHeight: s.halfHeight }) as const;
function shift(s: RoundedConeShape, p: number[]) {
  p[1]! += s.halfHeight / 2 - coneProfile(s).center;
  return p;
}

export const ROUNDED_CONE_KERNEL: ShapeKernel<RoundedConeShape> = {
  /** Validate the rounded cone profile. */
  check(s) {
    coneProfile(s);
  },
  radius: (s) => s.borderRadius,
  support: (s, d) => shift(s, ROUND_KERNEL.support(core(s), d)),
  /** Select the cone feature aligned with the query direction. */
  feature(s, d) {
    const alignment = COLLISION_DEFAULTS.featureAlignment * length(d);
    const face = d[1]! < 0 && Math.hypot(d[0]!, d[2]!) <= alignment ? [0, -1, 0] : d;
    return ROUND_KERNEL.feature(core(s), face).map((p) => shift(s, p));
  },
  /** Compute local half extents from the cone profile. */
  halfExtents(s) {
    const { a, height, r, center } = coneProfile(s);
    return [a + r, Math.max(center, height - center) + r, a + r];
  },
  /** Intersect a local ray with the rounded cone. */
  raycast(s, o, d) {
    const { a, height, r, center } = coneProfile(s);
    return offsetRay(o, d, ROUNDED_CONE_KERNEL.halfExtents(s), r, (p) => {
      const rho = Math.hypot(p[0]!, p[2]!);
      const y = p[1]! + center;
      if (y >= 0 && rho <= a * (1 - y / height)) return [0, 0, 0];
      // Below the base project onto its disc. Else project the meridian
      // onto the side segment, clamped at its base rim and apex.
      const t =
        y < 0
          ? 0
          : Math.max(0, Math.min(1, ((a - rho) * a + y * height) / (a * a + height * height)));
      const radial = y < 0 ? Math.min(rho, a) : a * (1 - t);
      const k = rho ? (rho - radial) / rho : 0;
      return [k * p[0]!, y - t * height, k * p[2]!];
    });
  },
};
