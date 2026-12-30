/** Three-shaft, passive hydrodynamic coupling. Angles use radians and torques use N m. */
import type {
  JointHandle,
  NumericInput,
  TorqueConverterRecord,
  World,
} from '@danielsimonjr/physjs-core';
import { fields, scalar, vector } from '../continuum/common';
import { readValue } from '../world/validate';
import { getJointCoordinate } from './joints';
import { rotaryPort, shaftJoints, shaftPorts, wakeShafts } from './shafts';

export interface TorqueConverterMap {
  /** [speed ratio, K] with positive K in (rad/s)/sqrt(N m), spanning 0 to 1. */
  readonly capacityFactor: readonly NumericInput[];
  /** [speed ratio, turbine torque / pump load] spanning 0 to 1. */
  readonly torqueRatio: readonly NumericInput[];
  /** Use pump speed as in Chrono 10 (default), or speed relative to the stator, for capacity. */
  readonly speedReference?: 'pump' | 'stator';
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
  readonly positions: number[];
  readonly speeds: number[];
  /** Signed angular impulses and applied mean torques over the last accepted solve. */
  readonly impulses: number[];
  readonly torques: number[];
}

type Curve = TorqueConverterRecord['capacityFactor'];
type MapData = Pick<TorqueConverterRecord, 'capacityFactor' | 'torqueRatio' | 'speedReference'>;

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
  return {
    speedReference,
    capacityFactor: curve('capacityFactor', spec.capacityFactor),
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
  const capacityFactor = lookup(map.capacityFactor, r);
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
  fields('torque converter map', map, ['capacityFactor', 'torqueRatio', 'speedReference']);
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
  const current = flow(
    converter,
    converter.ports.map((p) => (p === false ? 0 : speed(p)))
  );
  const ratio = current.torqueRatio;
  const nominal = scalar('converter impulse', -current.flowTorques[0]! * dt, 'finite');
  scalar('turbine impulse', nominal * ratio, 'finite');
  return { coefficients: [-1, ratio, 1 - ratio], nominal };
}

export function converterState<P>(
  converter: TorqueConverterRecord<P>,
  sample: (port: P) => { position: number; speed: number },
  enabled = true
): TorqueConverterState {
  const coords = converter.ports.map((p) => (p === false ? { position: 0, speed: 0 } : sample(p)));
  const speeds = coords.map((v) => v.speed);
  return {
    ...flow(converter, speeds),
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
