/** Load-dependent combined-slip curve with a low-speed elastic tread state. */
import { fields, scalar } from './continuum/common';
import { readValue } from './world/validate';
import type { TireForces, TireInput } from './tires';

type Pair = readonly [number, number];

/** Each pair is measured at nominal load and twice nominal load, respectively. */
export interface TMeasyCurve {
  /** N per unit of normalized slip. */
  readonly stiffness: Pair;
  readonly peakSlip: Pair;
  readonly peakForce: Pair;
  readonly slidingSlip: Pair;
  readonly slidingForce: Pair;
}

/** Parameters for the TMeasy tire force model. */
export interface TMeasyModel {
  readonly model: 'tmeasy';
  /** Reference and maximum handling loads, N. */
  readonly nominalLoad: number;
  readonly maxLoad: number;
  /** Road friction coefficient at which the force curves were measured. */
  readonly referenceFriction: number;
  /** Vertical rate in N/m for estimating contact length and rolling radius from load. */
  readonly radialStiffness: number;
  /** Optional quadratic vertical coefficient, N/m². Defaults to zero. */
  readonly radialQuadratic?: number;
  /** Extra vertical stiffness (N/m) when loaded radius falls below this radius (m). */
  readonly bottoming?: { readonly radius: number; readonly stiffness: number };
  /** Tread width (m). Enables the camber-dependent overturning couple. */
  readonly width?: number;
  /** Optional smooth launch of handling forces and contact moments, in seconds. */
  readonly startup?: { readonly begin: number; readonly end: number };
  readonly longitudinal: TMeasyCurve;
  readonly lateral: TMeasyCurve;
  /** Trail as a fraction of contact length, its first zero and end of reversal. */
  readonly trail?: { readonly fraction: Pair; readonly zeroSlip: Pair; readonly endSlip: Pair };
  readonly rollingResistance?: number;
  /** Addition to absolute circumferential speed in m/s. Defaults to 0.01. */
  readonly slipSpeed?: number;
  /** Tread stiffness in N/m and damping in N s/m. */
  readonly bristleStiffness?: number;
  readonly bristleDamping?: number;
}

// Slip coordinates are affine in normalized load. Force per unit load is
// also affine, so that the force itself passes through zero at zero load.
function coordinate([a, b]: Pair, q: number) {
  return a + (q - 1) * (b - a);
}
function perLoad([a, b]: Pair, q: number) {
  return a + (q - 1) * (0.5 * b - a);
}

/** Validate the tire parameters and return the checked model. */
export function checkedTMeasy(m: TMeasyModel): TMeasyModel {
  fields('TMeasy tire', m, [
    'model',
    'nominalLoad',
    'maxLoad',
    'referenceFriction',
    'radialStiffness',
    'radialQuadratic',
    'bottoming',
    'width',
    'startup',
    'longitudinal',
    'lateral',
    'trail',
    'rollingResistance',
    'slipSpeed',
    'bristleStiffness',
    'bristleDamping',
  ]);
  if (m.model !== 'tmeasy') throw new RangeError('expected a TMeasy tire');
  for (const key of ['nominalLoad', 'maxLoad', 'referenceFriction', 'radialStiffness'] as const)
    scalar(key, m[key]);
  for (const key of ['rollingResistance', 'bristleDamping', 'radialQuadratic'] as const)
    if (m[key] !== undefined) scalar(key, m[key], 'nonNegative');
  for (const key of ['slipSpeed', 'bristleStiffness', 'width'] as const)
    if (m[key] !== undefined) scalar(key, m[key]);
  const qMax = scalar('maximum normalized tire load', m.maxLoad / m.nominalLoad);
  if (qMax < 1) throw new RangeError('tire maxLoad below nominalLoad');
  const pair = (name: string, value: unknown) =>
    Object.freeze(readValue(name, value, { components: 2, rule: 'positive' })) as Pair;
  const curve = (c: TMeasyCurve) => {
    fields('TMeasy curve', c, [
      'stiffness',
      'peakSlip',
      'peakForce',
      'slidingSlip',
      'slidingForce',
    ]);
    const data = {
      stiffness: pair('stiffness', c.stiffness),
      peakSlip: pair('peakSlip', c.peakSlip),
      peakForce: pair('peakForce', c.peakForce),
      slidingSlip: pair('slidingSlip', c.slidingSlip),
      slidingForce: pair('slidingForce', c.slidingForce),
    };
    for (const q of [0, 1, 2, qMax]) {
      const peak = coordinate(data.peakSlip, q),
        saturation = coordinate(data.slidingSlip, q);
      const strength = perLoad(data.peakForce, q),
        residual = perLoad(data.slidingForce, q),
        slope = perLoad(data.stiffness, q);
      if (
        ![peak, saturation, strength, residual, slope].every((v) => v > 0 && Number.isFinite(v)) ||
        peak >= saturation ||
        strength < residual
      )
        throw new RangeError('invalid TMeasy curve over the load range');
    }
    return Object.freeze(data);
  };
  const model = { ...m, longitudinal: curve(m.longitudinal), lateral: curve(m.lateral) };
  if (m.startup !== undefined) {
    fields('TMeasy startup', m.startup, ['begin', 'end']);
    const begin = scalar('startup begin', m.startup.begin, 'nonNegative');
    const end = scalar('startup end', m.startup.end);
    if (end <= begin) throw new RangeError('startup times must increase');
    model.startup = Object.freeze({ begin, end });
  }
  if (m.bottoming !== undefined) {
    fields('TMeasy bottoming', m.bottoming, ['radius', 'stiffness']);
    model.bottoming = Object.freeze({
      radius: scalar('bottoming radius', m.bottoming.radius),
      stiffness: scalar('bottoming stiffness', m.bottoming.stiffness),
    });
  }
  if (m.trail !== undefined) {
    fields('TMeasy trail', m.trail, ['fraction', 'zeroSlip', 'endSlip']);
    const trail = {
      fraction: pair('trail fraction', m.trail.fraction),
      zeroSlip: pair('trail zero', m.trail.zeroSlip),
      endSlip: pair('trail end', m.trail.endSlip),
    };
    for (const q of [0, 1, 2, qMax]) {
      const f = coordinate(trail.fraction, q),
        s = coordinate(trail.zeroSlip, q),
        end = coordinate(trail.endSlip, q);
      if (!(f > 0 && f <= 1 && s > 0 && s <= end && Number.isFinite(end)))
        throw new RangeError('invalid TMeasy trail over the load range');
    }
    model.trail = Object.freeze(trail);
  }
  return Object.freeze(model);
}

function atLoad(c: TMeasyCurve, q: number, scale: number) {
  return {
    stiffness: q * perLoad(c.stiffness, q),
    peak: scale * q * perLoad(c.peakForce, q),
    slide: scale * q * perLoad(c.slidingForce, q),
    peakSlip: scale * coordinate(c.peakSlip, q),
    slideSlip: scale * coordinate(c.slidingSlip, q),
  };
}

// The adhesion curve reaches its peak with zero slope. The
// post-peak blend matches its curvature when two tangent arcs fit.
function magnitude(
  s: number,
  peak: number,
  slide: number,
  start: number,
  end: number,
  stiffness: number
) {
  if (s >= end) return slide;
  const slope = Math.max(stiffness, (2 * peak) / start);
  if (s < start) {
    const t = s / start;
    return (slope * s) / ((1 - t) ** 2 + (slope * s) / peak);
  }
  const width = end - start,
    u = (s - start) / width;
  const drop = peak - slide;
  if (!drop) return peak;
  const curvature = (width ** 2 * (peak / start) ** 2) / (slope * start);
  const join = drop / curvature;
  if (join > 1) return peak - drop * u * u * (3 - 2 * u);
  return u <= join ? peak - curvature * u * u : slide + (drop * (1 - u) ** 2) / (1 - join);
}

function trailFraction(t: NonNullable<TMeasyModel['trail']>, q: number, slip: number) {
  const s0 = coordinate(t.zeroSlip, q),
    s1 = coordinate(t.endSlip, q);
  if (slip >= s1) return 0;
  const initial = coordinate(t.fraction, q),
    x = slip / s0,
    weight = s0 / s1;
  if (x <= 1) return initial * ((1 - weight) * (1 - x) + weight * (1 - x) ** 2 * (1 + 2 * x));
  return initial * (1 - weight) * (1 - x) * ((s1 - slip) / (s1 - s0)) ** 2;
}

/** Validate the relationship when attaching a tire to a particular rim. */
export function checkTireRadius(m: TMeasyModel, radius: number) {
  if (m.bottoming && m.bottoming.radius >= radius)
    throw new RangeError('bottoming radius must be less than tire radius');
}

/** Static tire force at a known radial compression. */
export function radialForce(m: TMeasyModel, radius: number, depth: number) {
  const stop = m.bottoming;
  const rim = stop ? stop.stiffness * Math.max(0, depth - (radius - stop.radius)) : 0;
  return depth * (m.radialStiffness + (m.radialQuadratic ?? 0) * depth) + rim;
}

/** Evaluate the TMeasy static vertical law in N, without suspension or damping. */
export function tmeasyNormalForce(model: TMeasyModel, radius: number, deflection: number) {
  const m = checkedTMeasy(model);
  scalar('radius', radius);
  checkTireRadius(m, radius);
  if (scalar('deflection', deflection, 'nonNegative') > radius)
    throw new RangeError('deflection exceeds radius');
  return scalar('normal force', radialForce(m, radius, deflection), 'nonNegative');
}

function compression(m: TMeasyModel, radius: number, load: number) {
  if (!m.radialQuadratic && !m.bottoming) return Math.min(radius, load / m.radialStiffness);
  if (!load) return 0;
  if (load >= radialForce(m, radius, radius)) return radius;
  let lo = 0,
    hi = radius;
  for (let i = 0; i < 52; i++) {
    const mid = (lo + hi) / 2;
    if (radialForce(m, radius, mid) < load) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Integrated raised cosine with zero slope at either endpoint. */
function sineStep(t: number) {
  return t <= 0 ? 0 : t >= 1 ? 1 : t - Math.sin(2 * Math.PI * t) / (2 * Math.PI);
}

/** Cache the load-dependent terms through the wheel's implicit speed search. */
export function prepareTMeasy(m: TMeasyModel, input: TireInput, bristles: Pair = [0, 0]) {
  const { radius, normalLoad, friction } = input;
  const load = Math.min(normalLoad, m.maxLoad);
  const startup = m.startup
    ? sineStep(((input.time ?? 0) - m.startup.begin) / (m.startup.end - m.startup.begin))
    : 1;
  // The native terrain coefficient is a float in [0.1,1]. Preserve a
  // deliberate frictionless PhysJS surface as a separate zero-grip case.
  const road = friction === 0 ? 0 : Math.fround(Math.max(0.1, Math.min(1, friction)));
  const q = load / m.nominalLoad,
    scale = road / m.referenceFriction;
  const capacity = load * scale;
  const x = atLoad(m.longitudinal, q, scale),
    y = atLoad(m.lateral, q, scale);
  const bound = scalar('tire capacity', Math.max(x.peak, y.peak, capacity), 'nonNegative');
  const depth = input.deflection ?? compression(m, radius, normalLoad);
  const camber = input.camber ?? 0;
  // The rim stop adds normal load, but contributes no tread roll stiffness.
  const overturningMoment =
    normalLoad && m.width
      ? (-camber * m.width ** 2 * (m.radialStiffness + 2 * (m.radialQuadratic ?? 0) * depth)) / 12
      : 0;
  const effectiveRadius = radius - depth / 3;
  const patchLength = 2 * Math.sqrt(radius * depth);
  const k = m.bristleStiffness ?? 1e5,
    d = m.bristleDamping ?? 5e3;
  const rate = (z: number, v: number) => v - (k * z * Math.abs(v)) / capacity;
  function evaluate({
    longitudinalSpeed: u,
    lateralSpeed: v,
    angularSpeed: w,
  }: TireInput): TireForces {
    const rolling = effectiveRadius * w,
      denominator = Math.abs(rolling) + (m.slipSpeed ?? 0.01);
    const sx = (rolling - u) / denominator,
      sy = -v / denominator;
    const s = Math.hypot(sx, sy);
    let fx = 0,
      fy = 0,
      aligningMoment = 0;
    if (capacity > 0) {
      // Chrono's transition from Dahl friction uses signed forward speed.
      const blend = sineStep((u - 1) / 2);
      if (blend < 1) {
        const bx = -k * bristles[0] - d * rate(bristles[0], u - rolling);
        const by = -k * bristles[1] - d * rate(bristles[1], v);
        const weight = ((1 - blend) * capacity) / Math.max(capacity, Math.hypot(bx, by));
        fx = weight * bx;
        fy = weight * by;
      }
      if (blend > 0 && s > 0) {
        const a = sx / s,
          b = sy / s;
        const along = (key: keyof typeof x) => Math.hypot(a * x[key], b * y[key]);
        const force =
          blend *
          magnitude(
            s,
            along('peak'),
            along('slide'),
            along('peakSlip'),
            along('slideSlip'),
            along('stiffness')
          );
        fx += a * force;
        fy += b * force;
      }
      if (m.trail && u >= 1)
        aligningMoment = -fy * patchLength * trailFraction(m.trail, q, Math.abs(sy));
    }
    // Launch ramps the output wrench while the tread continues to deform.
    fx *= startup;
    fy *= startup;
    return {
      slipRatio: sx,
      slipAngle: Math.atan(-sy),
      longitudinalForce: fx,
      lateralForce: fy,
      aligningMoment: startup * aligningMoment,
      effectiveRadius,
      ...((input.deflection !== undefined ||
        m.width !== undefined ||
        m.radialQuadratic !== undefined ||
        m.bottoming !== undefined) && { deflection: depth }),
      ...(m.width !== undefined && { camber, overturningMoment: startup * overturningMoment }),
      utilization: bound ? Math.min(1, Math.hypot(fx, fy) / bound) : 0,
    };
  }
  function advance(
    { longitudinalSpeed: u, lateralSpeed: v, angularSpeed: w }: TireInput,
    dt: number
  ): Pair {
    const move = (z: number, v: number) =>
      capacity > 0 ? z + (dt * rate(z, v)) / (1 + (0.5 * dt * k * Math.abs(v)) / capacity) : 0;
    return [move(bristles[0], u - effectiveRadius * w), move(bristles[1], v)];
  }
  return { evaluate, advance, effectiveRadius, bound: startup * bound, startup };
}
