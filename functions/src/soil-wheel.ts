/** Finite-width rigid wheel treads on the +Y-up soil grid. */
import { fields, scalar, vector } from './continuum/common';

/** Alternate shear law over the specified fraction of the contact area. */
export interface SoilContactShear {
  /** Fraction of soil touching the solid tread, from zero to one. */
  readonly areaRatio: number;
  /** Interface cohesion in Pa. */
  readonly cohesion: number;
  /** Interface friction angle in radians. */
  readonly frictionAngle: number;
  /** Janosi displacement scale in m. */
  readonly shearLength: number;
}

/** World-space cylinder with prescribed velocity and rotation. */
export interface SoilWheel {
  /** World hub and axle direction. */
  readonly center: readonly number[];
  readonly axis: readonly number[];
  /** Outside radius and full tread width, in m. */
  readonly radius: number;
  readonly width: number;
  /** World hub velocity in m/s. */
  readonly velocity?: readonly number[];
  /** Total world angular velocity in rad/s, including spindle spin. */
  readonly angularVelocity?: readonly number[];
  readonly shear?: SoilContactShear;
  /** Return true at a world X,Z sample covered by another support. Must be read-only. */
  readonly covered?: (x: number, z: number) => boolean;
}

/** Check contactable material properties before sampling the soil. */
export function checkedShear(input: SoilContactShear): SoilContactShear {
  fields('contact shear', input, ['areaRatio', 'cohesion', 'frictionAngle', 'shearLength']);
  const { areaRatio, cohesion, frictionAngle, shearLength } = input;
  scalar('areaRatio', areaRatio, 'unitInterval');
  scalar('cohesion', cohesion, 'nonNegative');
  scalar('frictionAngle', frictionAngle, 'nonNegative');
  if (frictionAngle >= Math.PI / 2) throw new RangeError('Friction angle must be below π/2');
  scalar('shearLength', shearLength);
  return Object.freeze({ areaRatio, cohesion, frictionAngle, shearLength });
}

/** Project an oriented closed cylinder onto the vertical probe grid. */
export function wheelPad(input: SoilWheel) {
  fields('soil wheel', input, [
    'center',
    'axis',
    'radius',
    'width',
    'velocity',
    'angularVelocity',
    'shear',
    'covered',
  ]);
  const { covered } = input;
  if (covered !== undefined && typeof covered !== 'function')
    throw new TypeError('expected a wheel coverage function');
  const center = vector('center', input.center);
  const a = vector('axis', input.axis);
  const size = scalar('axis length', Math.hypot(...a));
  const axis = a.map((x) => x / size);
  const r = scalar('wheel radius', input.radius),
    half = scalar('wheel width', input.width) / 2;
  const radius2 = scalar('squared wheel radius', r * r);
  const extent = axis.map(
    (u, i) => r * Math.hypot(axis[(i + 1) % 3]!, axis[(i + 2) % 3]!) + half * Math.abs(u)
  );
  const min = center.map((v, i) => v - extent[i]!),
    max = center.map((v, i) => v + extent[i]!);
  const [ax, ay, az] = axis as [number, number, number];
  const k = ax * ax + az * az;
  // Bound the vertical line by both end disks and the infinite cylinder.
  const height = (x: number, z: number) => {
    const dx = x - center[0]!,
      dz = z - center[2]!;
    const q = ax * dx + az * dz;
    let lo = -Infinity,
      hi = Infinity;
    if (ay === 0) {
      if (Math.abs(q) > half) return;
    } else {
      const h1 = (-half - q) / ay,
        h2 = (half - q) / ay;
      lo = Math.min(h1, h2);
      hi = Math.max(h1, h2);
    }
    if (k < Number.EPSILON ** 2) {
      if (dx * dx + dz * dz > radius2) return;
    } else {
      const transverse = az * dx - ax * dz;
      const disc = k * radius2 - transverse * transverse;
      if (disc < 0) return;
      const t = Math.sqrt(disc);
      lo = Math.max(lo, (q * ay - t) / k);
      hi = Math.min(hi, (q * ay + t) / k);
    }
    if (lo <= hi) {
      if (covered) {
        const skip = covered(x, z);
        if (typeof skip !== 'boolean') throw new TypeError('wheel coverage must be boolean');
        if (skip) return;
      }
      return center[1]! + lo;
    }
    return;
  };
  return {
    center,
    anchor: center,
    velocity: input.velocity === undefined ? [0, 0, 0] : vector('velocity', input.velocity),
    spin:
      input.angularVelocity === undefined
        ? [0, 0, 0]
        : vector('angularVelocity', input.angularVelocity),
    ...(input.shear !== undefined && { shear: checkedShear(input.shear) }),
    wheel: { min, max, height },
  };
}
