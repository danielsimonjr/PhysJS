import { fields, scalar } from './continuum/common';
import { checkedPac02, pac02Groups, type Pac02Coefficient, type Pac02Model } from './pac02';

export interface Pac02TirOptions {
  /** Preserve the calibration by default. Choose chrono10 for replay of
   * the native 10.0.0 file loader and its zero fitted camber. */
  readonly interpretation?: 'coefficients' | 'chrono10';
  /** Road coefficient of the calibration surface. Defaults to 0.8. */
  readonly referenceFriction?: number;
  /** Apply the PTX and PTY fits as optional transient slip states. */
  readonly relaxation?: Pac02Model['relaxation'];
}

type Pair = readonly [number, number];
const curves = new Set(['DEFLECTION_LOAD_CURVE', 'BOTTOMING_CURVE']);
const finiteDecimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[EeDd][+-]?\d+)?$/;
function decimal(name: string, raw: string) {
  if (!finiteDecimal.test(raw)) throw new TypeError('expected a decimal for ' + name);
  return scalar(name, Number(raw.replace(/[dD]/, 'e')), 'finite');
}

// Keep section boundaries and line numbers. No expressions, includes or
// path access are involved in reading a property file.
function parse(source: string) {
  if (typeof source !== 'string' || source.includes('\0')) throw new TypeError('expected TIR text');
  const entries = new Map<string, string>(),
    tables = new Map<string, Pair[]>(),
    sections = new Set<string>();
  let section = '';
  for (const [i, line] of source.split(/\r\n?|\n/).entries()) {
    const row = line.replace(/[$!].*/, '').trim();
    if (!row) continue;
    const where = 'TIR line ' + (i + 1);
    const header = /^\[\s*([\w]+)\s*\]$/.exec(row);
    if (header) {
      section = header[1]!.toUpperCase();
      if (sections.has(section)) throw new TypeError(where + ' duplicate section ' + section);
      sections.add(section);
      if (curves.has(section)) tables.set(section, []);
      continue;
    }
    if (!section) throw new TypeError(where + ' missing section');
    const table = tables.get(section);
    if (table) {
      if (/^\{.*\}$/.test(row)) continue;
      const values = row.split(/[\s,]+/);
      if (values.length !== 2) throw new TypeError(where + ' expected a force pair');
      table.push([decimal(where, values[0]!), decimal(where, values[1]!)]);
      continue;
    }
    const pair = /^([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(row);
    if (!pair) throw new TypeError(where + ' expected an assignment');
    const key = section + '.' + pair[1]!.toUpperCase();
    if (entries.has(key)) throw new TypeError(where + ' duplicate ' + key);
    const text = pair[2]!.trim();
    entries.set(key, text.replace(/^(['"])(.*)\1$/, '$2').trim());
  }
  return { entries, tables };
}

function units(value: string | undefined, group: string, factors: Record<string, number>) {
  if (value === undefined) return 1;
  const key = value.toUpperCase();
  if (!Object.hasOwn(factors, key)) throw new RangeError('unsupported ' + group + ' unit ' + value);
  return factors[key]!;
}

// Fit F = k d + q d² using orthogonal columns d and d(d − centre).
function fitVertical(rows: readonly Pair[]) {
  let s2 = 0,
    s3 = 0,
    work = 0,
    last = -1;
  for (const [d, f] of rows) {
    if (d <= last || d < 0 || f < 0) throw new RangeError('invalid PAC02 load curve');
    s2 += d * d;
    s3 += d * d * d;
    work += d * f;
    last = d;
  }
  const centre = s3 / s2;
  let rhs = 0,
    norm = 0;
  for (const [d, f] of rows) {
    const basis = d * (d - centre);
    rhs += basis * f;
    norm += basis * basis;
  }
  if (!(norm > Number.EPSILON * s2 * last ** 2))
    throw new RangeError('degenerate PAC02 load curve');
  const q = rhs / norm,
    k = work / s2 - centre * q;
  return [k, Math.abs(q) * last < 1e-12 * Math.abs(k) ? 0 : q] as const;
}

// The Chrono 10.0.0 text reader omits PDX3 and resets the other terms
// after testing the two inflation keys on separate lines.
const suppressed = new Set<string>([
  'PDX3',
  'PPX1',
  'PPX2',
  'PPX3',
  'PPX4',
  'PPY1',
  'PPY2',
  'PPY3',
  'PPY4',
  'QSY1',
  'QSY2',
  'QSY8',
]);

/** Import a PAC2002 / MF_05 property file from text. Inspect
 * ignored for unused section keys. Radius is metres and tireDamping N s/m. */
export function loadPac02Tir(source: string, options: Pac02TirOptions = {}) {
  fields('PAC02 import', options, ['interpretation', 'referenceFriction', 'relaxation']);
  if (
    options.interpretation !== undefined &&
    !['coefficients', 'chrono10'].includes(options.interpretation)
  )
    throw new RangeError('unknown PAC02 interpretation');
  const native = options.interpretation === 'chrono10';
  const { entries, tables } = parse(source);
  const take = (key: string) => {
    const value = entries.get(key);
    entries.delete(key);
    return value;
  };
  const numeric = (key: string, fallback?: number) => {
    const raw = take(key);
    if (raw !== undefined) return decimal(key, raw);
    if (fallback !== undefined) return fallback;
    throw new RangeError('missing ' + key);
  };
  const format = take('MODEL.PROPERTY_FILE_FORMAT')?.toUpperCase();
  if (format !== 'PAC2002' && format !== 'MF_05') throw new RangeError('expected PAC2002 or MF_05');
  if (![6, 21, 52].includes(numeric('MODEL.FITTYP', 6)))
    throw new RangeError('unsupported PAC02 FITTYP');
  const mode = numeric('MODEL.USE_MODE');
  const method = take('MODEL.FE_METHOD')?.toUpperCase() ?? 'YES';
  if (!['YES', 'NO'].includes(method)) throw new RangeError('expected FE_METHOD YES or NO');
  const side = take('MODEL.TYRESIDE')?.toUpperCase() ?? 'LEFT';
  if (!['LEFT', 'RIGHT', 'UNKNOWN', 'SYMMETRIC'].includes(side))
    throw new RangeError('unknown TYRESIDE');
  const length = units(take('UNITS.LENGTH'), 'length', {
    M: 1,
    METER: 1,
    METRE: 1,
    MM: 0.001,
    CM: 0.01,
    IN: 0.0254,
    INCH: 0.0254,
    FOOT: 0.3048,
  });
  const force = units(take('UNITS.FORCE'), 'force', {
    N: 1,
    NEWTON: 1,
    KN: 1000,
    KNEWTON: 1000,
    POUND_FORCE: 4.4482216153,
    LBF: 4.4482216153,
  });
  const time = units(take('UNITS.TIME'), 'time', {
    S: 1,
    SECOND: 1,
    SEC: 1,
    MILLI: 0.001,
    MS: 0.001,
  });
  units(take('UNITS.PRESSURE'), 'pressure', {
    PA: 1,
    PASCAL: 1,
    KPA: 1000,
    KPASCAL: 1000,
    BAR: 1e5,
    PSI: 6894.7572932,
  });
  units(take('UNITS.ANGLE'), 'angle', { RAD: 1, RADIAN: 1, RADIANS: 1 });
  const radius = scalar('radius', numeric('DIMENSION.UNLOADED_RADIUS') * length);
  const width = numeric('DIMENSION.WIDTH') * length;
  const nominalLoad = numeric('VERTICAL.FNOMIN') * force;
  const tireDamping = scalar(
    'tireDamping',
    (numeric('VERTICAL.VERTICAL_DAMPING', 0) * force * time) / length,
    'nonNegative'
  );
  const condition = (keys: string[]) => {
    const found = keys.filter((key) => entries.has(key));
    if (found.length > 1) throw new TypeError('ambiguous TIR pressure');
    return found.length ? scalar('pressure', numeric(found[0]!)) : undefined;
  };
  const pressure = condition([
    'TIRE_CONDITIONS.IP',
    'TIRE_CONDITIONS.INFLPRES',
    'OPERATING_CONDITIONS.INFLPRES',
  ]);
  const reference = condition([
    'TIRE_CONDITIONS.IP_NOM',
    'TIRE_CONDITIONS.NOMPRES',
    'OPERATING_CONDITIONS.NOMPRES',
  ]);
  if ((pressure === undefined) !== (reference === undefined))
    throw new RangeError('supply both inflation pressures');
  const pressureRatio = (pressure ?? 1) / (reference ?? 1);
  const coefficients: Partial<Record<Pac02Coefficient, number>> = {};
  for (const [section, names] of Object.entries(pac02Groups))
    for (const name of names) {
      const key = section + '.' + name;
      if (!entries.has(key)) continue;
      const value = decimal(key, entries.get(key)!);
      if (native && suppressed.has(name)) continue;
      coefficients[name] = value;
      entries.delete(key);
    }
  const table = (name: string) =>
    tables.get(name)?.map(([x, y]) => [x * length, y * force] as const);
  const vertical = table('DEFLECTION_LOAD_CURVE'),
    bottomingCurve = table('BOTTOMING_CURVE');
  let radialStiffness: number,
    radialQuadratic = 0;
  if (vertical) [radialStiffness, radialQuadratic] = fitVertical(vertical);
  else if (!native && entries.has('VERTICAL.QFZ1')) {
    radialStiffness = (numeric('VERTICAL.QFZ1') * nominalLoad) / radius;
    radialQuadratic = (numeric('VERTICAL.QFZ2', 0) * nominalLoad) / radius ** 2;
  } else radialStiffness = (numeric('VERTICAL.VERTICAL_STIFFNESS') * force) / length;
  if (!native) {
    const factor = 1 + numeric('VERTICAL.QPFZ1', 0) * (pressureRatio / (coefficients.LIP ?? 1) - 1);
    radialStiffness *= factor;
    radialQuadratic *= factor;
  }
  const tire = checkedPac02({
    model: 'pac02',
    width,
    nominalLoad,
    referenceFriction: options.referenceFriction === undefined ? 0.8 : options.referenceFriction,
    radialStiffness,
    ...(radialQuadratic !== 0 && { radialQuadratic }),
    ...(bottomingCurve && { bottomingCurve }),
    pressureRatio,
    measuredSide: side === 'SYMMETRIC' ? 'symmetric' : side === 'RIGHT' ? 'right' : 'left',
    useMode: mode as 0 | 1 | 2 | 3 | 4,
    combination: method === 'NO' ? 'weighted' : 'ellipse',
    camberLimit: native ? 0 : Math.PI / 60,
    coefficients,
    ...(options.relaxation !== undefined && { relaxation: options.relaxation }),
  });
  return { radius, tire, tireDamping, ignored: Array.from(entries.keys()) };
}
