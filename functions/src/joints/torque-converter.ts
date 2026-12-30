/** Three-shaft, passive hydrodynamic coupling. Angles use radians and torques use N m. */
import type {
  JointHandle,
  NumericInput,
  TorqueConverterRecord,
  World,
} from '@danielsimonjr/physjs-core';
import { fields, finite, scalar, vector } from '../continuum/common';
import { readValue } from '../world/validate';
import { compileThermal, type ClutchThermalOptions } from './clutch-thermal';
import { getJointCoordinate } from './joints';
import { rotaryPort, shaftJoints, shaftPorts, wakeShafts } from './shafts';

export interface TorqueConverterMap {
  /** [speed ratio, K] with positive K in (rad/s)/sqrt(N m), spanning 0 to 1. */
  readonly capacityFactor: readonly NumericInput[];
  /** [speed ratio, turbine torque / pump load] spanning 0 to 1. */
  readonly torqueRatio: readonly NumericInput[];
  /** Use pump speed as in Chrono 10 (default), or speed relative to the stator, for capacity. */
  readonly speedReference?: 'pump' | 'stator';
  /** Oil reservoir, cooler and optional [°C, multiplier of K] calibration. */
  readonly thermal?: Pick<
    ClutchThermalOptions,
    'heatCapacity' | 'initialTemperature' | 'ambientTemperature' | 'cooling'
  > & {
    readonly capacityScale?: readonly NumericInput[];
  };
}

export interface TorqueConverterDescriptor<Port = string> extends TorqueConverterMap {
  readonly id: string;
  /** Pump, turbine, stator. Typically the stator is { fixed: true }. */
  readonly ports: readonly (Port | { readonly fixed: true })[];
}

export interface TorqueConverterFlow {
  /** Unclamped ratio of turbine to pump speed in the stator frame. */
  readonly speedRatio: number;
  readonly slippage: number;
  readonly reverseFlow: boolean;
  readonly wrongImpellerDirection: boolean;
  readonly capacityFactor: number;
  readonly torqueRatio: number;
  /** Instantaneous map at the supplied speeds, before finite-step limiting. */
  readonly flowTorques: number[];
  /** Mechanical power absorbed by the instantaneous map in W. */
  readonly powerLoss: number;
}

export interface TorqueConverterState extends TorqueConverterFlow {
  readonly enabled: boolean;
  /** End oil temperature in °C, multiplier of K and cumulative energies in J. */
  readonly thermal?: {
    readonly temperature: number;
    readonly capacityScale: number;
    readonly storedEnergy: number;
    readonly generatedHeat: number;
    readonly rejectedHeat: number;
    /** Signed heat sent to the gearbox by vehicle oil circulation. */
    readonly gearboxHeat: number;
  };
  readonly positions: number[];
  readonly speeds: number[];
  /** Signed angular impulses and applied mean torques over the last accepted solve. */
  readonly impulses: number[];
  readonly torques: number[];
}

type Curve = TorqueConverterRecord['capacityFactor'];
type MapData = Pick<
  TorqueConverterRecord,
  'capacityFactor' | 'torqueRatio' | 'speedReference' | 'thermal'
>;
type Oil = NonNullable<TorqueConverterRecord['thermal']>;

function compileOil(thermal: NonNullable<TorqueConverterMap['thermal']>): Oil {
  fields('converter thermal', thermal, [
    'heatCapacity',
    'initialTemperature',
    'ambientTemperature',
    'cooling',
    'capacityScale',
  ]);
  const { capacityScale, ...rest } = thermal;
  const { heatCapacity, ambientTemperature, cooling, state } = compileThermal(rest);
  const points: [number, number][] = [];
  if (capacityScale !== undefined) {
    if (!Array.isArray(capacityScale) || capacityScale.length < 2)
      throw new TypeError('capacityScale needs at least two samples');
    for (const pair of capacityScale) {
      const [x, y] = readValue('capacityScale', pair, { components: 2, rule: 'finite' });
      if (x! < -273.15 || y! <= 0 || (points.length && x! <= points.at(-1)![0]))
        throw new RangeError('expected increasing temperatures and positive capacityScale');
      points.push([x!, y!]);
    }
  }
  return {
    heatCapacity,
    ambientTemperature,
    cooling,
    initialEnergy: state[0]!,
    ...(points.length && { capacityScale: points }),
    state: new Float64Array([state[0]!, 0, 0, 0]),
  };
}

function oilTemperature(oil: Oil) {
  return oil.ambientTemperature + oil.state[0]! / oil.heatCapacity;
}
function oilScale(oil: Oil) {
  const curve = oil.capacityScale;
  if (!curve) return 1;
  const t = oilTemperature(oil);
  if (t <= curve[0]![0]) return curve[0]![1];
  if (t >= curve.at(-1)![0]) return curve.at(-1)![1];
  return lookup(curve, t);
}

export function checkOilHistory(oil: Oil, history: Float64Array, circulating = false) {
  finite(history);
  const [stored, generated, rejected, gearbox] = history;
  const temp = oil.ambientTemperature + stored! / oil.heatCapacity;
  const residual = stored! - oil.initialEnergy + rejected! + gearbox! - generated!;
  if (
    history.length !== 4 ||
    (!circulating && gearbox !== 0) ||
    generated! < 0 ||
    !Number.isFinite(temp) ||
    temp < -273.15 - 1e-10 ||
    !Number.isFinite(residual) ||
    Math.abs(residual) >
      1e-8 *
        Math.max(1, Math.abs(stored!), generated!, Math.abs(oil.initialEnergy), Math.abs(gearbox!))
  )
    throw new RangeError('invalid converter oil history');
}

function curve(name: string, data: readonly NumericInput[]): Curve {
  if (!Array.isArray(data) || data.length < 2)
    throw new TypeError(name + ' needs at least two samples');
  const points: [number, number][] = [];
  for (const pair of data) {
    const v = readValue(name, pair, { components: 2, rule: 'finite' });
    const x = v[0]!,
      y = v[1]!;
    const prev = points.at(-1);
    if ((prev ? x <= prev[0] : x !== 0) || x > 1 || y <= 0)
      throw new RangeError(name + ' needs increasing ratios from 0 to 1 and positive values');
    if (name === 'torqueRatio') {
      // Input power must cover output power everywhere on each segment.
      // r*T(r) is quadratic and can peak strictly between valid endpoints.
      if (x * y > 1 + 1e-12) throw new RangeError('torque ratio creates power');
      if (prev && y < prev[1]) {
        const dx = x - prev[0],
          dy = y - prev[1];
        const u = -0.5 * (prev[1] / dy + prev[0] / dx);
        if (u > 0 && u < 1 && (prev[0] + u * dx) * (prev[1] + u * dy) > 1 + 1e-12)
          throw new RangeError('interpolated torque ratio creates power');
      }
    }
    points.push([x, y]);
  }
  const end = points.at(-1)!;
  if (end[0] !== 1) throw new RangeError(name + ' must end at speed ratio 1');
  if (name === 'torqueRatio' && end[1] !== 1)
    throw new RangeError('torque ratio must be 1 at synchronism');
  return points;
}

function compileMap(spec: TorqueConverterMap): MapData {
  const speedReference = spec.speedReference === undefined ? 'pump' : spec.speedReference;
  if (speedReference !== 'pump' && speedReference !== 'stator')
    throw new RangeError('unknown capacity speed reference');
  const thermal = spec.thermal === undefined ? undefined : compileOil(spec.thermal);
  const capacityFactor = curve('capacityFactor', spec.capacityFactor);
  if (thermal?.capacityScale) {
    let lo = Infinity,
      hi = 0;
    for (const [, k] of capacityFactor) {
      lo = Math.min(lo, k);
      hi = Math.max(hi, k);
    }
    for (const [, factor] of thermal.capacityScale) {
      scalar('minimum oil capacity factor', lo * factor);
      scalar('maximum oil capacity factor', hi * factor);
    }
  }
  return {
    speedReference,
    ...(thermal && { thermal }),
    capacityFactor,
    torqueRatio: curve('torqueRatio', spec.torqueRatio),
  };
}

function lookup(points: Curve, x: number): number {
  let i = 0,
    j = points.length - 1;
  while (j - i > 1) {
    const mid = Math.floor((i + j) / 2);
    if (x < points[mid]![0]) j = mid;
    else i = mid;
  }
  const [a, va] = points[i]!,
    [b, vb] = points[j]!;
  if (x === b) return vb;
  const fraction = (x - a) / (b - a);
  return va + (vb - va) * fraction;
}

function flow(map: MapData, speeds: readonly number[]): TorqueConverterFlow {
  const pump = speeds[0]!,
    stator = speeds[2]!;
  const input = scalar('relative pump speed', pump - stator, 'finite');
  const output = scalar('relative turbine speed', speeds[1]! - stator, 'finite');
  // Avoid an indeterminate ratio and a spurious driving torque at zero
  // relative pump speed, even with a spinning stator.
  const idle = Math.abs(input) < 1e-9;
  const speedRatio = idle ? 0 : scalar('speed ratio', output / input, 'finite');
  const reverseFlow = speedRatio > 1;
  const wrongImpellerDirection = input < 0;
  const r = Math.max(0, reverseFlow ? 2 - speedRatio : speedRatio);
  const base = lookup(map.capacityFactor, r);
  const capacityFactor = map.thermal
    ? scalar('oil capacity factor', base * oilScale(map.thermal))
    : base;
  const torqueRatio = reverseFlow ? 1 : lookup(map.torqueRatio, r);
  const speed = map.speedReference === 'pump' ? pump : input;
  const magnitude =
    idle || wrongImpellerDirection
      ? 0
      : scalar('pump load', (speed / capacityFactor) ** 2, 'finite');
  const torque = reverseFlow ? -magnitude : magnitude;
  const turbine = scalar('turbine torque', torque * torqueRatio, 'finite');
  const powerLoss = scalar('converter loss', torque * input - turbine * output, 'finite');
  return {
    speedRatio,
    slippage: 1 - speedRatio,
    reverseFlow,
    wrongImpellerDirection,
    capacityFactor,
    torqueRatio,
    flowTorques: [-torque, turbine, torque - turbine],
    powerLoss: Math.max(0, powerLoss),
  };
}

/** Evaluate a converter map without attaching shafts, in pump, turbine, stator order. */
export function evaluateTorqueConverter(
  map: TorqueConverterMap,
  speeds: NumericInput
): TorqueConverterFlow {
  fields('torque converter map', map, [
    'capacityFactor',
    'torqueRatio',
    'speedReference',
    'thermal',
  ]);
  return flow(compileMap(map), vector('shaft speeds', speeds));
}

export function compileTorqueConverter<T extends string | number, P extends string | number>(
  spec: TorqueConverterDescriptor<T>,
  resolve: (id: T) => { port: P; position: number }
): TorqueConverterRecord<P> {
  fields('torque converter', spec, [
    'id',
    'ports',
    'capacityFactor',
    'torqueRatio',
    'speedReference',
    'thermal',
  ]);
  const ports = shaftPorts('torque converter', spec, resolve).map((p) => p.port);
  return {
    id: spec.id,
    ports,
    ...compileMap(spec),
    impulse: new Float64Array(3),
    force: new Float64Array(3),
  };
}

/** J = [-1, T, 1-T]. A bounded signed impulse opposes J*w. The
 * finite-step solver can release map torque to avoid reversing that speed. */
export function converterLoad<P>(
  converter: TorqueConverterRecord<P>,
  speed: (port: P) => number,
  dt: number
) {
  const speeds = converter.ports.map((p) => (p === false ? 0 : speed(p)));
  const current = flow(converter, speeds);
  const ratio = current.torqueRatio;
  const nominal = scalar('converter impulse', -current.flowTorques[0]! * dt, 'finite');
  scalar('turbine impulse', nominal * ratio, 'finite');
  // The frozen torque ratio defines a relative speed conjugate to the
  // solved pump impulse. Its midpoint work includes a moving stator.
  const initial = converter.thermal
    ? scalar(
        'converter relative speed',
        speeds[2]! - speeds[0]! + ratio * (speeds[1]! - speeds[2]!),
        'finite'
      )
    : 0;
  return { coefficients: [-1, ratio, 1 - ratio], nominal, initial };
}

export function converterState<P>(
  converter: TorqueConverterRecord<P>,
  sample: (port: P) => { position: number; speed: number },
  enabled = true
): TorqueConverterState {
  const coords = converter.ports.map((p) => (p === false ? { position: 0, speed: 0 } : sample(p)));
  const speeds = coords.map((v) => v.speed);
  const oil = converter.thermal;
  return {
    ...flow(converter, speeds),
    ...(oil && {
      thermal: {
        temperature: oilTemperature(oil),
        capacityScale: oilScale(oil),
        storedEnergy: oil.state[0]!,
        generatedHeat: oil.state[1]!,
        rejectedHeat: oil.state[2]!,
        gearboxHeat: oil.state[3]!,
      },
    }),
    enabled,
    speeds,
    positions: coords.map((v) => v.position),
    impulses: Array.from(converter.impulse),
    torques: Array.from(converter.force),
  };
}

/** Attach a converter to existing continuous-angle bearings. */
export function addTorqueConverter(
  world: World,
  spec: TorqueConverterDescriptor<JointHandle>
): void {
  const c = compileTorqueConverter(spec, (h) => rotaryPort(world, h));
  if (world.joints.torqueConverters?.has(c.id))
    throw new RangeError('duplicate torque converter id');
  (world.joints.torqueConverters ??= new Map()).set(c.id, c);
  wakeShafts(world, c);
}

function find(world: World, id: string) {
  const c = world.joints.torqueConverters?.get(id);
  if (!c) throw new RangeError('unknown torque converter ' + id);
  return c;
}

/** Remove the converter and its reaction from all affected bearings. */
export function removeTorqueConverter(world: World, id: string): void {
  const c = find(world, id);
  world.joints.torqueConverters!.delete(id);
  if (!world.joints.torqueConverters!.size) delete world.joints.torqueConverters;
  wakeShafts(world, c);
}

/** Read the current map and last applied reactions separately. */
export function getTorqueConverterState(world: World, id: string): TorqueConverterState {
  const c = find(world, id);
  return converterState(c, (h) => getJointCoordinate(world, h), !!shaftJoints(world, c).length);
}
