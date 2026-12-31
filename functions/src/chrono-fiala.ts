import { fields, scalar } from './continuum/common';
import type { TireForces, TireInput } from './tires';
import { sineStep } from './tread-state';
import { readValue, requireRecord } from './world/validate';

type Pair = readonly [number, number];

/** Steady-state ChFialaTire convention. Keep separate from the regularized
 * 'fiala' law, which has a grip disk and dimensionless rolling resistance. */
export interface ChronoFialaModel {
  readonly model: 'chronoFiala';
  /** Unloaded tread width (m). */
  readonly width: number;
  /** Radial stiffness (N/m) used in the absence of a table. */
  readonly radialStiffness: number;
  /** Deflection (m) and force (N) from zero. The last slope continues above the table. */
  readonly verticalCurve?: readonly Pair[];
  /** Normal force times this length (m) sets the rolling torque magnitude. */
  readonly rollingLever: number;
  /** Initial pure-slip slopes in N and N/rad. */
  readonly longitudinalStiffness: number;
  readonly lateralStiffness: number;
  /** Sliding and peak coefficients at the calibration road friction. */
  readonly minFriction: number;
  readonly maxFriction: number;
  readonly referenceFriction: number;
}

function checkedCurve(input: unknown) {
  if (!Array.isArray(input) || input.length < 2)
    throw new TypeError('expected at least two Fiala curve points');
  let lastDepth = -1,
    lastLoad = -1;
  return Object.freeze(
    Array.from(input, (row, i) => {
      const [d, f] = readValue('Fiala curve point', row, {
        components: 2,
        rule: 'nonNegative',
      }) as [number, number];
      if (i === 0 && (d !== 0 || f !== 0)) throw new RangeError('Fiala curve must start at [0, 0]');
      if (d <= lastDepth || f <= lastLoad)
        throw new RangeError('Fiala curve deflection and force must increase');
      lastDepth = d;
      lastLoad = f;
      return Object.freeze([d, f] as const);
    })
  );
}

export function checkedChronoFiala(model: ChronoFialaModel): ChronoFialaModel {
  const positive = [
    'width',
    'radialStiffness',
    'longitudinalStiffness',
    'lateralStiffness',
    'maxFriction',
    'referenceFriction',
  ] as const;
  fields('Chrono Fiala tire', model, [
    'model',
    ...positive,
    'minFriction',
    'rollingLever',
    'verticalCurve',
  ]);
  if (model.model !== 'chronoFiala') throw new RangeError('expected a Chrono Fiala tire');
  for (const key of positive) scalar(key, model[key]);
  scalar('rollingLever', model.rollingLever, 'nonNegative');
  if (scalar('minFriction', model.minFriction, 'nonNegative') > model.maxFriction)
    throw new RangeError('Fiala sliding friction exceeds peak');
  return Object.freeze({
    ...model,
    ...(model.verticalCurve !== undefined && { verticalCurve: checkedCurve(model.verticalCurve) }),
  });
}

// The force map and its inverse share breakpoints. Extrapolate the last
// secant on both axes so a massless ray recovers its static deflection.
function interpolate(rows: readonly Pair[], value: number, axis: 0 | 1) {
  let a = 0,
    b = rows.length - 1;
  while (a + 1 < b) {
    const m = Math.floor((a + b) / 2);
    if (rows[m]![axis] < value) a = m;
    else b = m;
  }
  const x = rows[a]!,
    y = rows[b]!,
    other = axis === 0 ? 1 : 0;
  return x[other] + (value - x[axis]) * ((y[other] - x[other]) / (y[axis] - x[axis]));
}

export function fialaLoad(model: ChronoFialaModel, depth: number) {
  return model.verticalCurve
    ? interpolate(model.verticalCurve, depth, 0)
    : model.radialStiffness * depth;
}

export function fialaDepth(model: ChronoFialaModel, load: number) {
  return model.verticalCurve
    ? interpolate(model.verticalCurve, load, 1)
    : load / model.radialStiffness;
}

/** Static vertical reaction in N. A carrier adds its tire damper separately. */
export function chronoFialaNormalForce(
  model: ChronoFialaModel,
  radius: number,
  deflection: number
) {
  const fitted = checkedChronoFiala(model);
  if (scalar('deflection', deflection, 'nonNegative') > scalar('radius', radius))
    throw new RangeError('deflection exceeds radius');
  return scalar('normal force', fialaLoad(fitted, deflection), 'nonNegative');
}

/** Force-element brush law. No bristle history or relaxation lengths. */
export function prepareChronoFiala(
  m: ChronoFialaModel,
  input: TireInput,
  depth: number,
  road: number
) {
  const effectiveRadius = input.radius - depth;
  const f = input.normalLoad;
  const maximum = scalar(
    'Fiala capacity',
    m.maxFriction * f * (road / m.referenceFriction),
    'nonNegative'
  );
  function evaluate({
    longitudinalSpeed: u,
    lateralSpeed: v,
    angularSpeed: w,
  }: TireInput): TireForces {
    const speed = Math.abs(u);
    const slipRatio = speed ? (effectiveRadius * w - u) / speed : 0;
    const slipAngle = speed ? Math.atan2(v, speed) : 0;
    const slope = Math.tan(slipAngle);
    const sliding = Math.min(1, Math.hypot(slipRatio, slope));
    // Chrono determines both transition points on the reference surface.
    // Only the sliding force and the cubic adhesion fraction use road grip.
    const coefficient = m.maxFriction - (m.maxFriction - m.minFriction) * sliding;
    const reference = coefficient * f;
    const actual = coefficient * (road / m.referenceFriction) * f;
    let longitudinalForce = 0,
      lateralForce = 0,
      aligningMoment = 0;
    if (actual > 0) {
      const demand = m.longitudinalStiffness * slipRatio;
      longitudinalForce =
        Math.abs(slipRatio) < reference / (2 * m.longitudinalStiffness)
          ? demand
          : Math.sign(demand) * (actual - (actual * actual) / (4 * Math.abs(demand)));
      const sign = Math.sign(slipAngle);
      if (Math.abs(slipAngle) > Math.atan((3 * reference) / m.lateralStiffness)) {
        lateralForce = -sign * actual;
      } else {
        // Keep the signed cubic. At low road grip the native transition
        // can occur after this fraction has crossed zero.
        const h = 1 - (m.lateralStiffness * Math.abs(slope)) / (3 * actual);
        const adhering = sign * actual * h ** 3;
        lateralForce = adhering - sign * actual;
        aligningMoment = m.width * (1 - h) * adhering;
      }
    }
    const rollingTorque = maximum
      ? -Math.sign(w) * sineStep((speed - 0.125) / 0.375) * m.rollingLever * f
      : 0;
    return {
      longitudinalForce,
      lateralForce,
      aligningMoment,
      rollingTorque,
      overturningMoment: 0,
      effectiveRadius,
      deflection: depth,
      slipRatio,
      slipAngle,
      camber: input.camber ?? 0,
      utilization: actual ? Math.min(1, Math.hypot(longitudinalForce, lateralForce) / actual) : 0,
    };
  }
  return { evaluate, advance: (): Pair => [0, 0], effectiveRadius, bound: maximum, startup: 1 };
}

// Files supplied to Chrono may contain C and C++ comments. Strip comments
// outside strings only. Never open paths named in visualization metadata.
export function stripChronoJsonComments(source: string, label = 'Chrono JSON'): string {
  if (typeof source !== 'string') throw new TypeError(`expected ${label} text`);
  const out: string[] = [];
  let literal = false,
    start = 0;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (literal && c === '\\') {
      i++;
      continue;
    }
    if (c === '"') {
      literal = !literal;
      continue;
    }
    if (literal || c !== '/') continue;
    if (source[i + 1] === '/') {
      out.push(source.slice(start, i), ' ');
      while (i < source.length && source[i] !== '\n' && source[i] !== '\r') i++;
      start = i;
    } else if (source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      if (end < 0) throw new SyntaxError(`unterminated ${label} comment`);
      out.push(source.slice(start, i), ' ');
      i = end + 1;
      start = i + 1;
    }
  }
  return out.join('') + source.slice(start);
}

/** Parse a Chrono JSON string (stripping C/C++ comments) or validate an existing record. */
export function parseChronoJson(
  label: string,
  source: string | Readonly<Record<string, unknown>>
): Readonly<Record<string, unknown>> {
  const doc: unknown =
    typeof source === 'string' ? JSON.parse(stripChronoJsonComments(source, label)) : source;
  requireRecord(label, doc);
  return doc;
}

/** Import a Chrono Vehicle FialaTire JSON file in SI units. Mass (kg) and
 * principal inertia (kg m²) are tire-only, excluding the rim and carrier. */
export function loadFialaTireJson(source: string) {
  const doc = parseChronoJson('Fiala tire', source);
  if (doc.Type !== 'Tire' || doc.Template !== 'FialaTire')
    throw new TypeError('expected a FialaTire document');
  const p = doc['Fiala Parameters'];
  requireRecord('Fiala Parameters', p);
  const radius = scalar('Unloaded Radius', p['Unloaded Radius']);
  const tireDamping = scalar('Vertical Damping', p['Vertical Damping'], 'nonNegative');
  const mass = scalar('Mass', doc.Mass);
  const inertia = Object.freeze(
    readValue('Inertia', doc.Inertia, { components: 3, rule: 'positive' })
  );
  const tire = checkedChronoFiala({
    model: 'chronoFiala',
    width: scalar('Width', p.Width),
    radialStiffness: scalar('Vertical Stiffness', p['Vertical Stiffness']),
    ...(p['Vertical Curve Data'] !== undefined && {
      verticalCurve: p['Vertical Curve Data'] as Pair[],
    }),
    rollingLever: scalar('Rolling Resistance', p['Rolling Resistance'], 'nonNegative'),
    longitudinalStiffness: scalar('CSLIP', p.CSLIP),
    lateralStiffness: scalar('CALPHA', p.CALPHA),
    minFriction: scalar('UMIN', p.UMIN, 'nonNegative'),
    maxFriction: scalar('UMAX', p.UMAX),
    referenceFriction:
      doc['Coefficient of Friction'] === undefined
        ? 0.8
        : scalar('Coefficient of Friction', doc['Coefficient of Friction']),
  });
  const known = [
    'Unloaded Radius',
    'Width',
    'Vertical Stiffness',
    'Vertical Damping',
    'Vertical Curve Data',
    'Rolling Resistance',
    'CSLIP',
    'CALPHA',
    'UMIN',
    'UMAX',
  ];
  const ignored = Object.keys(p).filter((key) => !known.includes(key));
  return { radius, tire, tireDamping, mass, inertia, ignored };
}
