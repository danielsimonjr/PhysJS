import { fields, scalar } from './continuum/common';
import type { TireForces, TireInput } from './tires';
import { prepareBristles, sineStep } from './tread-state';
import { readValue } from './world/validate';

// PAC2002 property-file names. Group by the corresponding TIR section so
// unknown or misplaced coefficients cannot silently alter the calibration.
export const pac02Groups = {
  SCALING_COEFFICIENTS: [
    'LFZO',
    'LCX',
    'LMUX',
    'LEX',
    'LKX',
    'LHX',
    'LVX',
    'LGAX',
    'LCY',
    'LMUY',
    'LEY',
    'LKY',
    'LHY',
    'LVY',
    'LGAY',
    'LTR',
    'LRES',
    'LGAZ',
    'LXAL',
    'LYKA',
    'LVYKA',
    'LS',
    'LMX',
    'LVMX',
    'LMY',
    'LIP',
    'LKYG',
    'LCZ',
    'LSGKP',
    'LSGAL',
  ],
  LONGITUDINAL_COEFFICIENTS: [
    'PCX1',
    'PDX1',
    'PDX2',
    'PDX3',
    'PEX1',
    'PEX2',
    'PEX3',
    'PEX4',
    'PKX1',
    'PKX2',
    'PKX3',
    'PHX1',
    'PHX2',
    'PVX1',
    'PVX2',
    'RBX1',
    'RBX2',
    'RCX1',
    'REX1',
    'REX2',
    'RHX1',
    'PPX1',
    'PPX2',
    'PPX3',
    'PPX4',
    'PTX1',
    'PTX2',
    'PTX3',
  ],
  LATERAL_COEFFICIENTS: [
    'PCY1',
    'PDY1',
    'PDY2',
    'PDY3',
    'PEY1',
    'PEY2',
    'PEY3',
    'PEY4',
    'PKY1',
    'PKY2',
    'PKY3',
    'PHY1',
    'PHY2',
    'PHY3',
    'PVY1',
    'PVY2',
    'PVY3',
    'PVY4',
    'RBY1',
    'RBY2',
    'RBY3',
    'RCY1',
    'REY1',
    'REY2',
    'RHY1',
    'RHY2',
    'RVY1',
    'RVY2',
    'RVY3',
    'RVY4',
    'RVY5',
    'RVY6',
    'PPY1',
    'PPY2',
    'PPY3',
    'PPY4',
    'PTY1',
    'PTY2',
  ],
  ALIGNING_COEFFICIENTS: [
    'QBZ1',
    'QBZ2',
    'QBZ3',
    'QBZ4',
    'QBZ5',
    'QBZ9',
    'QBZ10',
    'QCZ1',
    'QDZ1',
    'QDZ2',
    'QDZ3',
    'QDZ4',
    'QDZ6',
    'QDZ7',
    'QDZ8',
    'QDZ9',
    'QEZ1',
    'QEZ2',
    'QEZ3',
    'QEZ4',
    'QEZ5',
    'QHZ1',
    'QHZ2',
    'QHZ3',
    'QHZ4',
    'QPZ1',
    'QPZ2',
    'SSZ1',
    'SSZ2',
    'SSZ3',
    'SSZ4',
  ],
  OVERTURNING_COEFFICIENTS: [
    'QSX1',
    'QSX2',
    'QSX3',
    'QSX4',
    'QSX5',
    'QSX7',
    'QSX8',
    'QSX9',
    'QSX10',
    'QSX11',
    'QPX1',
  ],
  ROLLING_COEFFICIENTS: ['QSY1', 'QSY2', 'QSY3', 'QSY4', 'QSY5', 'QSY6', 'QSY7', 'QSY8'],
} as const;
const keys = Object.values(pac02Groups).flat();
export type Pac02Coefficient = (typeof keys)[number];
type Fit = Record<Pac02Coefficient, number>;
export interface Pac02Model {
  readonly model: 'pac02';
  /** 0 vertical, 1 longitudinal, 2 lateral, 3 both pure, 4 combined (default). */
  readonly useMode?: 0 | 1 | 2 | 3 | 4;
  /** Combined-slip force reduction. Defaults to the friction ellipse. */
  readonly combination?: 'ellipse' | 'weighted';
  /** Opt in to slip transport using PTX and PTY length fits. Defaults to steady-state. */
  readonly relaxation?: 'backwardEuler' | 'exponential';
  /** Opposite-side mounting reflects the asymmetric terms. Defaults to left. */
  readonly measuredSide?: 'left' | 'right' | 'symmetric';
  /** Width in metres and unscaled reference load in N. */
  readonly width: number;
  readonly nominalLoad: number;
  readonly referenceFriction: number;
  readonly radialStiffness: number;
  readonly radialQuadratic?: number;
  readonly bottoming?: { readonly radius: number; readonly stiffness: number };
  /** Additional vertical force versus deflection (m, N). Endpoints held. */
  readonly bottomingCurve?: readonly (readonly [number, number])[];
  /** Inflation pressure divided by nominal pressure. Defaults to one. */
  readonly pressureRatio?: number;
  /** Gravity magnitude in m/s² for the rolling speed scale. Defaults to 9.81. */
  readonly gravity?: number;
  readonly camberLimit?: number;
  readonly bristleStiffness?: number;
  readonly bristleDamping?: number;
  /** Omitted scaling factors default to one. Other optional terms default to zero. */
  readonly coefficients: Readonly<Partial<Fit>>;
}

const mirrored: Pac02Coefficient[] = [
  'RHX1',
  'QSX1',
  'PEY3',
  'PHY1',
  'PHY2',
  'PVY1',
  'PVY2',
  'RBY3',
  'RVY1',
  'RVY2',
  'QBZ4',
  'QDZ3',
  'QDZ6',
  'QDZ7',
  'QEZ4',
  'QHZ1',
  'QHZ2',
  'SSZ1',
];
const defaults = Object.fromEntries(keys.map((k) => [k, k.startsWith('L') ? 1 : 0])) as Fit;
const tables = new WeakMap<Pac02Model['coefficients'], readonly [Fit, Fit]>();

export function checkedPac02(m: Pac02Model): Pac02Model {
  fields('PAC02 tire', m, [
    'model',
    'useMode',
    'combination',
    'relaxation',
    'measuredSide',
    'width',
    'nominalLoad',
    'referenceFriction',
    'radialStiffness',
    'radialQuadratic',
    'bottoming',
    'bottomingCurve',
    'pressureRatio',
    'gravity',
    'camberLimit',
    'bristleStiffness',
    'bristleDamping',
    'coefficients',
  ]);
  for (const k of ['width', 'nominalLoad', 'referenceFriction', 'radialStiffness'] as const)
    scalar(k, m[k]);
  for (const k of ['pressureRatio', 'gravity', 'bristleStiffness'] as const)
    if (m[k] !== undefined) scalar(k, m[k]);
  for (const k of ['radialQuadratic', 'bristleDamping'] as const)
    if (m[k] !== undefined) scalar(k, m[k], 'nonNegative');
  if (
    m.camberLimit !== undefined &&
    scalar('camberLimit', m.camberLimit, 'nonNegative') > Math.PI / 2
  )
    throw new RangeError('PAC02 camberLimit exceeds pi/2');
  if (m.useMode !== undefined && ![0, 1, 2, 3, 4].includes(m.useMode))
    throw new RangeError('PAC02 useMode must be an integer from 0 to 4');
  if (m.combination !== undefined && !['ellipse', 'weighted'].includes(m.combination))
    throw new RangeError('unknown PAC02 combination');
  if (m.measuredSide !== undefined && !['left', 'right', 'symmetric'].includes(m.measuredSide))
    throw new RangeError('unknown PAC02 measuredSide');
  let bottoming;
  if (m.bottoming !== undefined) {
    fields('PAC02 bottoming', m.bottoming, ['radius', 'stiffness']);
    bottoming = Object.freeze({
      radius: scalar('bottoming radius', m.bottoming.radius),
      stiffness: scalar('bottoming stiffness', m.bottoming.stiffness),
    });
  }
  let bottomingCurve;
  if (m.bottomingCurve !== undefined) {
    if (bottoming || !Array.isArray(m.bottomingCurve) || m.bottomingCurve.length < 2)
      throw new RangeError('invalid PAC02 bottoming curve');
    let last = -1,
      load = 0;
    bottomingCurve = Object.freeze(
      m.bottomingCurve.map((row, i) => {
        const [d, f] = readValue('bottomingCurve', row, { components: 2, rule: 'nonNegative' }) as [
          number,
          number,
        ];
        if (d <= last || f < load || (i === 0 && f !== 0))
          throw new RangeError('PAC02 bottoming curve must start unloaded and increase');
        last = d;
        load = f;
        return Object.freeze([d, f] as const);
      })
    );
  }
  fields('PAC02 coefficients', m.coefficients, keys);
  const coefficients = Object.freeze({ ...m.coefficients });
  for (const [k, v] of Object.entries(coefficients)) scalar(k, v, 'finite');
  const p = { ...defaults, ...coefficients };
  for (const k of ['LFZO', 'LIP', 'LCZ'] as const) scalar(k, p[k]);
  const mode = m.useMode ?? 4;
  if (m.relaxation !== undefined) {
    if (m.relaxation !== 'backwardEuler' && m.relaxation !== 'exponential')
      throw new RangeError('unknown PAC02 relaxation method');
    if (mode < 3) throw new RangeError('PAC02 relaxation requires useMode 3 or 4');
    checkLengths(p);
  }
  if (mode === 1 || mode >= 3) {
    for (const k of ['PCX1', 'PDX1', 'PKX1', 'LCX', 'LMUX'] as const) scalar(k, p[k]);
  }
  if (mode >= 2) {
    for (const k of ['PCY1', 'PDY1', 'PKY2', 'LCY', 'LMUY'] as const) scalar(k, p[k]);
    if (!p.PKY1) throw new RangeError('PAC02 requires nonzero lateral stiffness PKY1');
  }
  if (mode === 4 && m.combination === 'weighted') {
    for (const k of ['RCX1', 'RCY1', 'RBX1', 'RBY1'] as const)
      if (!p[k])
        throw new RangeError('PAC02 requires nonzero ' + k + ' for weighted combined slip');
  }
  const mirror = { ...p };
  for (const k of mirrored) mirror[k] *= -1;
  tables.set(coefficients, [p, mirror]);
  return Object.freeze({
    ...m,
    coefficients,
    ...(bottoming && { bottoming }),
    ...(bottomingCurve && { bottomingCurve }),
  });
}

export function bottomingLoad(m: Pac02Model, d: number) {
  const rows = m.bottomingCurve;
  if (!rows || d <= rows[0]![0]) return 0;
  for (let i = 1; i < rows.length; i++) {
    const [x1, y1] = rows[i]!;
    if (d <= x1) {
      const [x0, y0] = rows[i - 1]!;
      return y0 + ((y1 - y0) * (d - x0)) / (x1 - x0);
    }
  }
  return rows[rows.length - 1]![1];
}

const limit = (v: number, max: number) => Math.max(-max, Math.min(max, v));
const maxAngle = Math.PI / 2 - 0.01;
function phase(x: number, shape: number, curvature: number) {
  return shape * Math.atan(x - Math.min(1, curvature) * (x - Math.atan(x)));
}
function weight(value: number, shift: number, b: number, c: number, e: number) {
  const denominator = Math.cos(phase(b * shift, c, e));
  if (Math.abs(denominator) < 1e-12) throw new RangeError('singular PAC02 combined-slip weighting');
  return Math.cos(phase(b * (value + shift), c, e)) / denominator;
}
function signRatio(n: number, d: number) {
  if (!n) return 0;
  if (!d) throw new RangeError('singular PAC02 slip stiffness');
  return n / d;
}
// Intersect a ray in the shifted slip plane with each friction ellipse.
// Working in components avoids acos and 0/0 at pure slip and at rest.
const reduction = (along: number, across: number) =>
  across === 0 ? 1 : along / Math.hypot(along, across);

interface OperatingPoint {
  p: Fit;
  mode: number;
  q: number;
  g: number;
  f: number;
  f0: number;
  dp: number;
  nominal: number;
  k: number;
  a: number;
  r: number;
  scale: number;
}

function pure({ p, q, g, f, f0, dp, k, a, scale }: OperatingPoint) {
  const pressure = (linear: number, quadratic: number) => 1 + dp * linear + dp ** 2 * quadratic;
  const gx = g * p.LGAX,
    gy = g * p.LGAY;
  const ux = k + (p.PHX1 + p.PHX2 * q) * p.LHX;
  const uy = a + (p.PHY1 + p.PHY2 * q) * p.LHY + p.PHY3 * gy * p.LKYG;
  const ox = f * (p.PVX1 + p.PVX2 * q) * p.LVX * p.LMUX;
  const oy = f * ((p.PVY1 + p.PVY2 * q) * p.LVY + (p.PVY3 + p.PVY4 * q) * gy * p.LKYG) * p.LMUY;
  const sx = f * (p.PKX1 + p.PKX2 * q) * Math.exp(p.PKX3 * q) * pressure(p.PPX1, p.PPX2) * p.LKX;
  const peakLoad = p.PKY2 * f0 * (1 + p.PPY2 * dp);
  const sy =
    peakLoad === 0
      ? 0
      : p.PKY1 *
        f0 *
        (1 + p.PPY1 * dp) *
        Math.sin(2 * Math.atan(f / peakLoad)) *
        p.LMUY *
        (1 - p.PKY3 * Math.abs(gy));
  const dx =
    f *
    Math.abs(
      scale * (p.PDX1 + p.PDX2 * q) * pressure(p.PPX3, p.PPX4) * (1 - p.PDX3 * gx ** 2) * p.LMUX
    );
  const dy =
    f *
    Math.abs(
      scale * (p.PDY1 + p.PDY2 * q) * pressure(p.PPY3, p.PPY4) * (1 + p.PDY3 * gy ** 2) * p.LMUY
    );
  const ex = (p.PEX1 + p.PEX2 * q + p.PEX3 * q * q) * (1 - p.PEX4 * Math.sign(ux)) * p.LEX;
  const ey = (p.PEY1 + p.PEY2 * q) * (1 - (p.PEY3 + p.PEY4 * gy) * Math.sign(uy)) * p.LEY;
  const cx = p.PCX1 * p.LCX,
    cy = p.PCY1 * p.LCY;
  const bx = sx / (cx * dx + 0.1),
    by = sy / (cy * dy + 0.1);
  const tx = Math.sin(phase(limit(bx * ux, maxAngle), cx, ex)),
    ty = Math.sin(phase(limit(by * uy, maxAngle), cy, ey));
  return { ux, uy, ox, oy, sx, sy, dx, dy, by, cy, tx, ty, fx: dx * tx + ox, fy: dy * ty + oy };
}

function steady(op: OperatingPoint, weighted: boolean) {
  const { p, q, g, f, f0, dp, k, a, r, mode } = op;
  const { ux, uy, ox, oy, sx, sy, dx, dy, by, cy, tx, ty, fx, fy } = pure(op);
  const saturation = {
    longitudinalSaturation: dx ? Math.abs(tx) : 0,
    lateralSaturation: dy ? Math.abs(ty) : 0,
  };
  if (mode === 1) return { x: fx, y: 0, z: 0, ...saturation };
  const gz = g * p.LGAZ;
  const at = a + p.QHZ1 + p.QHZ2 * q + (p.QHZ3 + p.QHZ4 * q) * gz;
  const ar = uy + signRatio(oy, sy);
  const bt = Math.abs(
    ((p.QBZ1 + p.QBZ2 * q + p.QBZ3 * q * q) * (1 + p.QBZ4 * gz + p.QBZ5 * Math.abs(gz)) * p.LKY) /
      p.LMUY
  );
  const et =
    (p.QEZ1 + p.QEZ2 * q + p.QEZ3 * q * q) *
    (1 + (((p.QEZ4 + p.QEZ5 * gz) * 2) / Math.PI) * Math.atan(bt * p.QCZ1 * at));
  const dt =
    ((f * (p.QDZ1 + p.QDZ2 * q) * (1 - p.QPZ1 * dp) * (1 + p.QDZ3 * gz + p.QDZ4 * gz ** 2) * r) /
      f0) *
    p.LTR;
  const br = (p.QBZ9 * p.LKY) / p.LMUY + p.QBZ10 * by * cy;
  const dr =
    f *
    ((p.QDZ6 + p.QDZ7 * q) * p.LRES + (p.QDZ8 + p.QDZ9 * q) * (1 + p.QPZ2 * dp) * gz) *
    r *
    p.LMUY;
  let x = mode === 2 ? 0 : fx,
    y = fy,
    trailSlip = at,
    residualSlip = ar,
    sideShift = 0,
    lever = 0;
  if (mode === 4 && weighted) {
    const xGain = weight(
      a,
      p.RHX1,
      Math.abs(p.RBX1 * Math.cos(Math.atan(p.RBX2 * k)) * p.LXAL),
      p.RCX1,
      p.REX1 + p.REX2 * q
    );
    const yGain = weight(
      k,
      p.RHY1 + p.RHY2 * q,
      p.RBY1 * Math.cos(Math.atan(p.RBY2 * (a - p.RBY3))) * p.LYKA,
      p.RCY1,
      p.REY1 + p.REY2 * q
    );
    sideShift =
      dy *
      (p.RVY1 + p.RVY2 * q + p.RVY3 * g) *
      Math.cos(Math.atan(p.RVY4 * a)) *
      Math.sin(p.RVY5 * Math.atan(p.RVY6 * k)) *
      p.LVYKA;
    x *= xGain;
    y = y * yGain + sideShift;
    const coupled = signRatio(sx * k, sy);
    const equivalent = (s: number) => Math.atan(Math.hypot(Math.tan(s), coupled));
    trailSlip = equivalent(at) * Math.sign(k);
    residualSlip = equivalent(ar) * Math.sign(ar);
    lever = (p.SSZ1 + (p.SSZ2 * y) / f0 + (p.SSZ3 + p.SSZ4 * q) * g) * r * p.LS;
  } else if (mode === 4) {
    const h = Math.abs(ux + signRatio(ox, sx)),
      v = Math.abs(Math.sin(ar));
    x *= reduction(h * dy, v * (fx - ox));
    y *= reduction(v * dx, h * (fy - oy));
  }
  const trail = dt * Math.cos(phase(bt * trailSlip, p.QCZ1, et)) * Math.cos(a);
  const residual = dr * Math.cos(Math.atan(br * residualSlip)) * Math.cos(a);
  return { x, y, z: residual - trail * (y - sideShift) + lever * x, ...saturation };
}

// PAC02 uses the modified SAE sign for side force and aligning torque.
// Convert once at the edge. Rolling resistance uses the signed QSY fit.
function couples(op: OperatingPoint, x: number, y: number, speed: number, pressure: number) {
  const { p, dp, f, f0, g, r, nominal, mode } = op;
  const load = f / f0,
    ratio = f / nominal;
  const mx =
    r *
    f *
    p.LMX *
    (p.QSX1 * p.LVMX +
      (p.QSX3 * y) / f0 +
      p.QSX4 *
        Math.cos(p.QSX5 * Math.atan(load ** 2)) *
        Math.sin(p.QSX7 * g + p.QSX8 * Math.atan((p.QSX9 * y) / f0)) +
      (p.QSX10 * Math.atan(p.QSX11 * load) - p.QSX2 * (1 + p.QPX1 * dp)) * g);
  const my =
    f *
    r *
    p.LMY *
    (p.QSY1 +
      (p.QSY2 * x) / nominal +
      p.QSY3 * speed +
      p.QSY4 * speed ** 4 +
      (p.QSY5 + p.QSY6 * ratio) * g ** 2) *
    ratio ** p.QSY7 *
    pressure ** p.QSY8;
  return { overturningMoment: mode === 1 ? 0 : mx, rollingTorque: mode === 2 ? 0 : -my };
}

// A rounded product can turn near-pure rolling into exactly zero slip.
// PAC02 uses the sign of this residual in the equivalent trail angle.
// Recover the product tail by splitting each operand at 27 bits.
function rollingSlip(radius: number, omega: number, velocity: number) {
  const speed = radius * omega;
  if (speed !== velocity || speed === 0) return speed - velocity;
  const x = 134217729 * radius,
    y = 134217729 * omega;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
  const rh = x - (x - radius),
    wh = y - (y - omega);
  const rl = radius - rh,
    wl = omega - wh;
  return rh * wh - speed + rh * wl + rl * wh + rl * wl;
}

// PAC02's steady-state driver does not call these native length laws.
// Relaxation is opt-in and uses two additional states per contact.
function checkLengths(p: Fit) {
  for (const key of ['PTX1', 'PTY1', 'PTY2', 'LSGKP', 'LSGAL'] as const) scalar(key, p[key]);
}

function lengths(m: Pac02Model, p: Fit, radius: number, load: number, camber: number) {
  if (load === 0) return { longitudinal: 0, lateral: 0 };
  const reference = m.nominalLoad * p.LFZO;
  const q = (load - reference) / reference;
  const longitudinal =
    load * (p.PTX1 + p.PTX2 * q) * Math.exp(p.PTX3 * q) * (radius / reference) * p.LSGKP;
  const lateral =
    p.PTY1 *
    Math.sin(2 * Math.atan(load / (p.PTY2 * reference))) *
    (1 - p.PKY3 * Math.abs(camber)) *
    (radius * p.LFZO) *
    p.LSGAL;
  return {
    longitudinal: scalar('PAC02 longitudinal relaxation length', longitudinal),
    lateral: scalar('PAC02 lateral relaxation length', lateral),
  };
}

/** Native PAC02 length fits in metres. The supplied axle tilt is clipped
 * to the fit limit in radians. Both lengths are zero off the ground. */
export function pac02RelaxationLengths(
  tire: Pac02Model,
  radius: number,
  normalLoad: number,
  camber = 0
) {
  if (tire.model !== 'pac02') throw new RangeError('expected a PAC02 tire');
  const m = checkedPac02(tire);
  const p = tables.get(m.coefficients)![0];
  checkLengths(p);
  scalar('radius', radius);
  scalar('normalLoad', normalLoad, 'nonNegative');
  if (Math.abs(scalar('camber', camber, 'finite')) >= Math.PI / 2)
    throw new RangeError('camber outside upright range');
  return lengths(m, p, radius, normalLoad, limit(camber, m.camberLimit ?? Math.PI / 60));
}

export interface Pac02Transport {
  dt: number;
  ratio: number;
  angle: number;
}

export function readRelaxedSlip(value: unknown, count: number) {
  const state = readValue('relaxedSlip', value, { components: count, rule: 'finite' });
  for (let i = 0; i < state.length; i++)
    if (Math.abs(state[i]!) > (i % 2 === 0 ? 1 : maxAngle))
      throw new RangeError('PAC02 relaxed slip outside the calibrated slip range');
  return state;
}

export function pac02Transport(
  slip: ArrayLike<number> | undefined,
  offset: number,
  dt: number
): Pac02Transport | undefined {
  return slip ? { dt, ratio: slip[offset]!, angle: slip[offset + 1]! } : undefined;
}

// Transport the longitudinal ratio and the tangent of the lateral angle.
// Entering hub velocity and loads stay fixed over the step. The two
// updates are convex combinations for every nonnegative travel distance.
function transported(
  state: Pac02Transport,
  method: NonNullable<Pac02Model['relaxation']>,
  distance: number,
  lx: number,
  ly: number,
  k: number,
  angle: number
) {
  const mix = (previous: number, target: number, length: number) => {
    const travel = distance / length;
    const gain = method === 'backwardEuler' ? 1 / (1 + 1 / travel) : -Math.expm1(-travel);
    return gain === 1 ? target : previous + gain * (target - previous);
  };
  return {
    longitudinalRelaxationLength: lx,
    lateralRelaxationLength: ly,
    relaxedSlipRatio: !lx ? 0 : !distance ? state.ratio : limit(mix(state.ratio, k, lx), 1),
    relaxedSlipAngle: !ly
      ? 0
      : !distance
        ? state.angle
        : limit(Math.atan(mix(Math.tan(state.angle), Math.tan(angle), ly)), maxAngle),
  };
}

export function preparePac02(
  m: Pac02Model,
  input: TireInput,
  bristles: readonly [number, number],
  depth: number,
  road: number,
  transport?: Pac02Transport
) {
  const measured = m.measuredSide ?? 'left';
  const mirror = measured !== 'symmetric' && input.side !== undefined && input.side !== measured;
  const p = tables.get(m.coefficients)![mirror ? 1 : 0];
  const { normalLoad: f, radius: r } = input;
  const mode = m.useMode ?? 4,
    effectiveRadius = (2 * r + (r - depth)) * (1 / 3),
    pressure = m.pressureRatio ?? 1;
  const camber = limit(input.camber ?? 0, m.camberLimit ?? Math.PI / 60);
  const scale = road / m.referenceFriction;
  const capacity = scalar('PAC02 capacity', f * scale, 'nonNegative');
  if (m.relaxation && !transport)
    throw new RangeError('transient PAC02 requires stepPac02Tire with previous relaxed slip');
  const sigma = m.relaxation ? lengths(m, p, r, capacity ? f : 0, camber) : undefined;
  const tread = prepareBristles(
    m,
    bristles,
    mode >= 3 ? capacity : 0,
    effectiveRadius,
    'trapezoidal'
  );
  function evaluate({
    longitudinalSpeed: u,
    lateralSpeed: v,
    angularSpeed: w,
  }: TireInput): TireForces {
    const speed = Math.abs(u);
    const slipRatio = limit(rollingSlip(effectiveRadius, w, u) / (speed + 0.1), 1);
    const slipAngle = limit(Math.atan2(v, speed + 0.1), maxAngle);
    const delayed =
      transport && sigma
        ? transported(
            transport,
            m.relaxation!,
            transport.dt * speed,
            sigma.longitudinal,
            sigma.lateral,
            slipRatio,
            slipAngle
          )
        : undefined;
    const common = { slipRatio, slipAngle, effectiveRadius, camber, deflection: depth, ...delayed };
    if (!capacity || !mode)
      return {
        ...common,
        longitudinalForce: 0,
        lateralForce: 0,
        aligningMoment: 0,
        overturningMoment: 0,
        rollingTorque: 0,
        longitudinalSaturation: 0,
        lateralSaturation: 0,
        utilization: 0,
      };
    const f0 = m.nominalLoad * p.LFZO;
    const op = {
      p,
      mode,
      f,
      nominal: m.nominalLoad,
      f0,
      q: (f - f0) / f0,
      g: camber,
      r,
      scale,
      dp: (pressure - p.LIP) / p.LIP,
      k: mode === 2 ? 0 : (delayed?.relaxedSlipRatio ?? slipRatio),
      a: mode === 1 ? 0 : -(delayed?.relaxedSlipAngle ?? slipAngle),
    };
    const fit = steady(op, m.combination === 'weighted');
    const blend = mode >= 3 ? sineStep((speed - 1) / 2) : 1;
    const [bx, by] = tread.force(u - w * effectiveRadius, v, blend);
    const x = bx + blend * fit.x,
      y = by - blend * fit.y;
    const moment = couples(op, x, -y, speed / Math.sqrt((m.gravity ?? 9.81) * r), pressure);
    return {
      ...common,
      ...moment,
      longitudinalForce: x,
      lateralForce: y,
      aligningMoment: -fit.z,
      longitudinalSaturation: fit.longitudinalSaturation,
      lateralSaturation: fit.lateralSaturation,
      utilization: Math.min(1, Math.hypot(x, y) / capacity),
    };
  }
  return { evaluate, advance: tread.advance, effectiveRadius, bound: capacity, startup: 1 };
}
