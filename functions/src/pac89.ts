import { fields, scalar } from './continuum/common';
import type { TireForces, TireInput } from './tires';
import { prepareBristles, sineStep } from './tread-state';
import { readValue } from './world/validate';

/** PAC89 uses kN, percent longitudinal slip and degrees inside its
 * coefficient tables. Public tire inputs and results remain SI. */
export interface Pac89Model {
  readonly model: 'pac89';
  /** B0 to B10 in order. */
  readonly longitudinal: readonly number[];
  /** A0 to A13 in order. */
  readonly lateral: readonly number[];
  /** C0 to C17 in order. */
  readonly aligning: readonly number[];
  readonly referenceFriction: number;
  /** Tread width, m. */
  readonly width: number;
  /** Carcass stiffness for lateral force offset, N/m. */
  readonly lateralStiffness: number;
  readonly radialStiffness: number;
  readonly radialQuadratic?: number;
  readonly bottoming?: { readonly radius: number; readonly stiffness: number };
  /** Maximum absolute fitted camber in radians. Defaults to π/60. */
  readonly camberLimit?: number;
  readonly rollingResistance?: number;
  readonly bristleStiffness?: number;
  readonly bristleDamping?: number;
}

export function checkedPac89(m: Pac89Model): Pac89Model {
  fields('PAC89 tire', m, [
    'model',
    'longitudinal',
    'lateral',
    'aligning',
    'width',
    'referenceFriction',
    'lateralStiffness',
    'radialStiffness',
    'radialQuadratic',
    'bottoming',
    'camberLimit',
    'rollingResistance',
    'bristleStiffness',
    'bristleDamping',
  ]);
  for (const key of ['width', 'referenceFriction', 'lateralStiffness', 'radialStiffness'] as const)
    scalar(key, m[key]);
  for (const key of ['radialQuadratic', 'rollingResistance', 'bristleDamping'] as const)
    if (m[key] !== undefined) scalar(key, m[key], 'nonNegative');
  if (m.bristleStiffness !== undefined) scalar('bristleStiffness', m.bristleStiffness);
  if (
    m.camberLimit !== undefined &&
    scalar('camberLimit', m.camberLimit, 'nonNegative') > Math.PI / 2
  )
    throw new RangeError('PAC89 camberLimit exceeds pi/2');
  let bottoming;
  if (m.bottoming !== undefined) {
    fields('PAC89 bottoming', m.bottoming, ['radius', 'stiffness']);
    bottoming = Object.freeze({
      radius: scalar('bottoming radius', m.bottoming.radius),
      stiffness: scalar('bottoming stiffness', m.bottoming.stiffness),
    });
  }
  const curve = (name: 'longitudinal' | 'lateral' | 'aligning', components: number) => {
    const c = readValue(name, m[name], { components, rule: 'finite' });
    if (c[0] === 0) throw new RangeError('PAC89 shape factor must be nonzero');
    return Object.freeze(c);
  };
  const lateral = curve('lateral', 14);
  scalar('PAC89 lateral load scale A4', lateral[4]);
  return Object.freeze({
    ...m,
    ...(bottoming && { bottoming }),
    lateral,
    longitudinal: curve('longitudinal', 11),
    aligning: curve('aligning', 18),
  });
}

/** Magnitude of the wheel resistance, with a hub-speed ramp near rest. */
export function pac89RollingLimit(m: Pac89Model, load: number, radius: number, speed: number) {
  return (m.rollingResistance ?? 0) * load * radius * sineStep((Math.abs(speed) - 0.125) / 0.375);
}

const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x));

// Freeze the load, camber, peak and shift during the wheel-speed solve.
// D can vanish at a zero crossing of a fitted load polynomial.
function formula(
  scale: number,
  shape: number,
  peak: number,
  gradient: number,
  curvature: number,
  shift: number,
  offset: number,
  angle: boolean
) {
  const stiffness = peak === 0 ? 0 : gradient / (shape * peak);
  const amplitude = scale * peak;
  if (![stiffness, amplitude, curvature, shift, offset].every(Number.isFinite))
    throw new RangeError('PAC89 curve overflow');
  return {
    bound: Math.abs(amplitude) + Math.abs(offset),
    value(slip: number) {
      const x = stiffness * (angle ? clamp(slip + shift, 89.5) : slip + shift);
      return offset + amplitude * Math.sin(shape * Math.atan(x - curvature * (x - Math.atan(x))));
    },
  };
}

export function preparePac89(
  m: Pac89Model,
  input: TireInput,
  bristles: readonly [number, number],
  depth: number,
  road: number
) {
  const { normalLoad, radius } = input;
  const effectiveRadius = radius - depth;
  const scale = road / m.referenceFriction;
  const capacity = normalLoad * scale;
  const camber = clamp(input.camber ?? 0, m.camberLimit ?? Math.PI / 60);
  const degrees = 180 / Math.PI;
  const g = camber * degrees,
    absG = Math.abs(g),
    q = normalLoad / 1000;
  const a = m.lateral,
    b = m.longitudinal,
    c = m.aligning;
  const quad = (p: readonly number[], i: number) => p[i]! * q ** 2 + p[i + 1]! * q;
  // Independent load-sensitive longitudinal, lateral and aligning curves.
  const x = formula(
    scale,
    b[0]!,
    quad(b, 1),
    quad(b, 3) * Math.exp(-b[5]! * q),
    quad(b, 6) + b[8]!,
    b[9]! * q + b[10]!,
    0,
    false
  );
  const y = formula(
    scale,
    a[0]!,
    quad(a, 1),
    a[3]! * Math.sin(2 * Math.atan(q / a[4]!)) * (1 - a[5]! * absG),
    a[6]! * q + a[7]!,
    a[9]! * q + a[10]! + a[8]! * g,
    a[11]! * q * g + a[12]! * q + a[13]!,
    true
  );
  const z = formula(
    scale,
    c[0]!,
    quad(c, 1),
    quad(c, 3) * (1 - c[6]! * absG) * Math.exp(-c[5]! * q),
    (quad(c, 7) + c[9]!) * (1 - c[10]! * absG),
    c[11]! * g + c[12]! * q + c[13]!,
    quad(c, 14) * g + c[16]! * q + c[17]!,
    true
  );
  const bound = scalar(
    'PAC89 capacity',
    capacity ? Math.max(capacity, Math.hypot(x.bound, y.bound)) : 0,
    'nonNegative'
  );
  const tread = prepareBristles(m, bristles, capacity, effectiveRadius, 'backwardEuler');
  const evaluate = ({
    longitudinalSpeed: u,
    lateralSpeed: v,
    angularSpeed: w,
  }: TireInput): TireForces => {
    const rolling = effectiveRadius * w;
    const slipRatio = u === 0 ? 0 : clamp((rolling - u) / Math.abs(u), 1);
    const slipAngle =
      rolling === 0 ? 0 : clamp(Math.atan(v / Math.abs(rolling)), Math.PI / 2 - 0.001);
    const blend = sineStep((u - 1) / 2);
    const [bx, by] = tread.force(u - rolling, v, blend);
    const alpha = slipAngle * degrees;
    // The tables express side force and yaw in modified SAE signs.
    // Bristles and public forces always use the road tangent frame.
    const fx = capacity ? bx + blend * x.value(slipRatio * 100) : 0;
    const fy = capacity ? by - blend * y.value(alpha) : 0;
    const offset = fy / m.lateralStiffness;
    return {
      slipRatio,
      slipAngle,
      longitudinalForce: fx,
      lateralForce: fy,
      effectiveRadius,
      deflection: depth,
      camber,
      overturningMoment: normalLoad * offset,
      aligningMoment: capacity ? fx * offset - z.value(alpha) : 0,
      utilization: bound ? Math.min(1, Math.hypot(fx, fy) / bound) : 0,
    };
  };
  return { evaluate, advance: tread.advance, effectiveRadius, bound, startup: 1 };
}
