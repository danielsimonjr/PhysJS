/** Load-dependent combined-slip curve with a low-speed elastic tread state. */
import {
  checkedChronoFiala,
  fialaLoad,
  fialaDepth,
  prepareChronoFiala,
  type ChronoFialaModel,
} from './chrono-fiala';
import { fields, scalar } from './continuum/common';
import {
  type Pac02Transport,
  checkedPac02,
  preparePac02,
  bottomingLoad,
  type Pac02Model,
} from './pac02';
import { checkedPac89, preparePac89, type Pac89Model } from './pac89';
import { prepareBristles, sineStep } from './tread-state';
import { readValue } from './world/validate';
import type { TireForces, TireInput, TireModel } from './tires';

type Pair = readonly [number, number];

/** Each pair is measured at nominal load and twice nominal load, respectively. */
export interface TMsimpleCurve {
  /** N per unit of normalized slip. */
  readonly stiffness: Pair;
  readonly peakForce: Pair;
  readonly slidingForce: Pair;
}

export interface TMeasyCurve extends TMsimpleCurve {
  readonly peakSlip: Pair;
  readonly slidingSlip: Pair;
}

interface TreadParameters {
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
  readonly rollingResistance?: number;
  /** Addition to absolute circumferential speed in m/s. Defaults to 0.01. */
  readonly slipSpeed?: number;
  /** Tread stiffness in N/m and damping in N s/m. */
  readonly bristleStiffness?: number;
  readonly bristleDamping?: number;
}

/** TMeasy uses specified slip locations for peak and full sliding. */
export interface TMeasyModel extends TreadParameters {
  readonly model: 'tmeasy';
  readonly longitudinal: TMeasyCurve;
  readonly lateral: TMeasyCurve;
  /** Trail as a fraction of contact length, its first zero and end of reversal. */
  readonly trail?: { readonly fraction: Pair; readonly zeroSlip: Pair; readonly endSlip: Pair };
}

/** TMsimple derives the peak location from the initial slope and sliding limit. */
export interface TMsimpleModel extends TreadParameters {
  readonly model: 'tmsimple';
  readonly longitudinal: TMsimpleCurve;
  readonly lateral: TMsimpleCurve;
}

export type TreadModel = TMeasyModel | TMsimpleModel | Pac89Model | Pac02Model | ChronoFialaModel;
export function hasTread(tire?: TireModel): tire is TreadModel {
  return (
    tire?.model === 'tmeasy' ||
    tire?.model === 'tmsimple' ||
    tire?.model === 'pac89' ||
    tire?.model === 'pac02' ||
    tire?.model === 'chronoFiala'
  );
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
export function checkedTread(m: TMsimpleModel): TMsimpleModel;
export function checkedTread(m: TreadModel): TreadModel;
export function checkedTread(m: TreadModel): TreadModel {
  if (!hasTread(m))
    throw new RangeError('expected a TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala tire');
  if (m.model === 'chronoFiala') return checkedChronoFiala(m);
  if (m.model === 'pac89') return checkedPac89(m);
  if (m.model === 'pac02') return checkedPac02(m);
  fields(m.model + ' tire', m, [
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
    ...(m.model === 'tmeasy' ? ['trail'] : []),
    'rollingResistance',
    'slipSpeed',
    'bristleStiffness',
    'bristleDamping',
  ]);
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
  const strengths = (c: TMsimpleCurve) => {
    const data = {
      stiffness: pair('stiffness', c.stiffness),
      peakForce: pair('peakForce', c.peakForce),
      slidingForce: pair('slidingForce', c.slidingForce),
    };
    for (const q of [0, 1, 2, qMax]) {
      const strength = perLoad(data.peakForce, q),
        residual = perLoad(data.slidingForce, q),
        slope = perLoad(data.stiffness, q);
      if (
        ![strength, residual, slope].every((v) => v > 0 && Number.isFinite(v)) ||
        strength < residual
      )
        throw new RangeError('invalid ' + m.model + ' curve over the load range');
    }
    return data;
  };
  const model = { ...m };
  if (m.startup !== undefined) {
    fields(m.model + ' startup', m.startup, ['begin', 'end']);
    const begin = scalar('startup begin', m.startup.begin, 'nonNegative');
    const end = scalar('startup end', m.startup.end);
    if (end <= begin) throw new RangeError('startup times must increase');
    model.startup = Object.freeze({ begin, end });
  }
  if (m.bottoming !== undefined) {
    fields(m.model + ' bottoming', m.bottoming, ['radius', 'stiffness']);
    model.bottoming = Object.freeze({
      radius: scalar('bottoming radius', m.bottoming.radius),
      stiffness: scalar('bottoming stiffness', m.bottoming.stiffness),
    });
  }
  if (model.model === 'tmsimple') {
    const simple = (c: TMsimpleCurve) => {
      fields('TMsimple curve', c, ['stiffness', 'peakForce', 'slidingForce']);
      return Object.freeze(strengths(c));
    };
    return Object.freeze({
      ...model,
      rollingResistance: model.rollingResistance ?? 0.01,
      longitudinal: simple(model.longitudinal),
      lateral: simple(model.lateral),
    });
  }
  const curve = (c: TMeasyCurve) => {
    fields('TMeasy curve', c, [
      'stiffness',
      'peakSlip',
      'peakForce',
      'slidingSlip',
      'slidingForce',
    ]);
    const { stiffness, peakForce, slidingForce } = strengths(c);
    const data = {
      stiffness,
      peakSlip: pair('peakSlip', c.peakSlip),
      peakForce,
      slidingSlip: pair('slidingSlip', c.slidingSlip),
      slidingForce,
    };
    for (const q of [0, 1, 2, qMax]) {
      const peak = coordinate(data.peakSlip, q),
        saturation = coordinate(data.slidingSlip, q);
      if (!(peak > 0 && peak < saturation && Number.isFinite(saturation)))
        throw new RangeError('invalid TMeasy curve over the load range');
    }
    return Object.freeze(data);
  };
  if (model.trail !== undefined) {
    fields('TMeasy trail', model.trail, ['fraction', 'zeroSlip', 'endSlip']);
    const trail = {
      fraction: pair('trail fraction', model.trail.fraction),
      zeroSlip: pair('trail zero', model.trail.zeroSlip),
      endSlip: pair('trail end', model.trail.endSlip),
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
  return Object.freeze({
    ...model,
    longitudinal: curve(model.longitudinal),
    lateral: curve(model.lateral),
  });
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
export function checkTireRadius(m: TreadModel, radius: number) {
  if (m.model === 'chronoFiala') return;
  if (m.bottoming && m.bottoming.radius >= radius)
    throw new RangeError('bottoming radius must be less than tire radius');
}

/** Static tire force at a known radial compression. */
export function radialForce(m: TreadModel, radius: number, depth: number) {
  if (m.model === 'chronoFiala') return fialaLoad(m, depth);
  const stop = m.bottoming;
  const rim = stop
    ? stop.stiffness * Math.max(0, depth - (radius - stop.radius))
    : m.model === 'pac02'
      ? bottomingLoad(m, depth)
      : 0;
  const scale = m.model === 'pac02' ? (m.coefficients.LCZ ?? 1) : 1;
  return depth * (m.radialStiffness + (m.radialQuadratic ?? 0) * depth) * scale + rim;
}

/** Evaluate the TMeasy static vertical law in N, without suspension or damping. */
export function tmeasyNormalForce(model: TMeasyModel, radius: number, deflection: number) {
  if (model.model !== 'tmeasy') throw new RangeError('expected a TMeasy tire');
  return normalForce(model, radius, deflection);
}

/** Evaluate the TMsimple static vertical law in N at a given deflection in m. */
export function tmsimpleNormalForce(model: TMsimpleModel, radius: number, deflection: number) {
  if (model.model !== 'tmsimple') throw new RangeError('expected a TMsimple tire');
  return normalForce(model, radius, deflection);
}

/** Evaluate the static PAC89 vertical force at a given deflection in metres. */
export function pac89NormalForce(model: Pac89Model, radius: number, deflection: number) {
  if (model.model !== 'pac89') throw new RangeError('expected a PAC89 tire');
  return normalForce(model, radius, deflection);
}

/** Static PAC02 vertical force, including an optional bottoming curve. */
export function pac02NormalForce(model: Pac02Model, radius: number, deflection: number) {
  if (model.model !== 'pac02') throw new RangeError('expected a PAC02 tire');
  return normalForce(model, radius, deflection);
}

function normalForce(model: TreadModel, radius: number, deflection: number) {
  const m = checkedTread(model);
  scalar('radius', radius);
  checkTireRadius(m, radius);
  if (scalar('deflection', deflection, 'nonNegative') > radius)
    throw new RangeError('deflection exceeds radius');
  return scalar('normal force', radialForce(m, radius, deflection), 'nonNegative');
}

function compression(m: TreadModel, radius: number, load: number) {
  if (m.model === 'chronoFiala') return Math.min(radius, fialaDepth(m, load));
  if (!m.radialQuadratic && !m.bottoming && !(m.model === 'pac02' && m.bottomingCurve))
    return Math.min(
      radius,
      load / (m.radialStiffness * (m.model === 'pac02' ? (m.coefficients.LCZ ?? 1) : 1))
    );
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

// Interpolate the two measured load points before resolving the force
// in the slip direction. TMsimple has no prescribed slip coordinates.
function handling(m: TMeasyModel | TMsimpleModel, q: number, scale: number) {
  if (m.model === 'tmsimple') {
    const axis = (curve: TMsimpleCurve) => ({
      peak: q * perLoad(curve.peakForce, q),
      slide: q * perLoad(curve.slidingForce, q),
      slope: q * perLoad(curve.stiffness, q),
    });
    const x = axis(m.longitudinal),
      y = axis(m.lateral);
    return {
      peak: scale * Math.max(x.peak, y.peak),
      force(s: number, a: number, b: number) {
        const peak = Math.hypot(a * x.peak, b * y.peak);
        if (!peak) return 0;
        const slide = Math.hypot(a * x.slide, b * y.slide);
        const slope = Math.hypot(a * x.slope, b * y.slope);
        // The limiting phase matches the sliding force. Its exponential
        // rate sets the zero-slip derivative. expm1 preserves tiny slips.
        const angle = Math.PI - Math.asin(Math.min(1, slide / peak));
        const progress = -Math.expm1((-s * (slope / peak)) / angle);
        return scale * peak * Math.sin(angle * progress);
      },
    };
  }
  const x = atLoad(m.longitudinal, q, scale),
    y = atLoad(m.lateral, q, scale);
  return {
    peak: Math.max(x.peak, y.peak),
    force(s: number, a: number, b: number) {
      const along = (key: keyof typeof x) => Math.hypot(a * x[key], b * y[key]);
      return magnitude(
        s,
        along('peak'),
        along('slide'),
        along('peakSlip'),
        along('slideSlip'),
        along('stiffness')
      );
    },
  };
}

/** Cache the load-dependent terms through the wheel's implicit speed search. */
export function prepareTread(
  m: TreadModel,
  input: TireInput,
  bristles: Pair = [0, 0],
  transport?: Pac02Transport
) {
  const { radius, normalLoad, friction } = input;
  // The native terrain coefficient is a float in [0.1,1]. Preserve a
  // deliberate frictionless PhysJS surface as a separate zero-grip case.
  const road = friction === 0 ? 0 : Math.fround(Math.max(0.1, Math.min(1, friction)));
  const depth = input.deflection ?? compression(m, radius, normalLoad);
  if (m.model === 'chronoFiala') return prepareChronoFiala(m, input, depth, road);
  if (m.model === 'pac02') return preparePac02(m, input, bristles, depth, road, transport);
  if (m.model === 'pac89') return preparePac89(m, input, bristles, depth, road);
  const load = Math.min(normalLoad, m.maxLoad);
  const startup = m.startup
    ? sineStep(((input.time ?? 0) - m.startup.begin) / (m.startup.end - m.startup.begin))
    : 1;
  const q = load / m.nominalLoad,
    scale = road / m.referenceFriction;
  const capacity = load * scale;
  const curve = handling(m, q, scale);
  const bound = scalar('tire capacity', Math.max(curve.peak, capacity), 'nonNegative');
  const trail = m.model === 'tmeasy' ? m.trail : undefined;
  const camber = input.camber ?? 0;
  // The rim stop adds normal load, but contributes no tread roll stiffness.
  const overturningMoment =
    normalLoad && m.width
      ? (-camber * m.width ** 2 * (m.radialStiffness + 2 * (m.radialQuadratic ?? 0) * depth)) / 12
      : 0;
  const effectiveRadius = radius - depth / 3;
  const patchLength = 2 * Math.sqrt(radius * depth);
  const slipSpeed = m.slipSpeed ?? 0.01;
  const reportDepth =
    input.deflection !== undefined ||
    m.width !== undefined ||
    m.radialQuadratic !== undefined ||
    m.bottoming !== undefined;
  const tread = prepareBristles(m, bristles, capacity, effectiveRadius, 'trapezoidal');
  function evaluate({
    longitudinalSpeed: u,
    lateralSpeed: v,
    angularSpeed: w,
  }: TireInput): TireForces {
    const rolling = effectiveRadius * w,
      denominator = Math.abs(rolling) + slipSpeed;
    const sx = (rolling - u) / denominator,
      sy = -v / denominator;
    const s = Math.hypot(sx, sy);
    let fx = 0,
      fy = 0,
      aligningMoment = 0;
    if (capacity > 0) {
      // Chrono's transition from Dahl friction uses signed forward speed.
      const blend = sineStep((u - 1) / 2);
      if (blend < 1) [fx, fy] = tread.force(u - rolling, v, blend);
      if (blend > 0 && s > 0) {
        const a = sx / s,
          b = sy / s;
        const force = blend * curve.force(s, a, b);
        fx += a * force;
        fy += b * force;
      }
      if (trail && u >= 1)
        aligningMoment = -fy * patchLength * trailFraction(trail, q, Math.abs(sy));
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
      ...(reportDepth && { deflection: depth }),
      ...(m.width !== undefined && { camber, overturningMoment: startup * overturningMoment }),
      utilization: bound ? Math.min(1, Math.hypot(fx, fy) / bound) : 0,
    };
  }
  return { evaluate, advance: tread.advance, effectiveRadius, bound: startup * bound, startup };
}
