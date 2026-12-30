/** Mapped crank torque and opposite reaction on a stationary or live engine block. */
import type {
  JointHandle,
  NumericInput,
  ShaftEngineRecord,
  World,
} from '@danielsimonjr/physjs-core';
import { fields, scalar, finite } from '../continuum/common';
import { readValue } from '../world/validate';
import { getJointCoordinate } from './joints';
import { rotaryPort, shaftJoints, shaftPorts, wakeShafts } from './shafts';

export type ShaftEngineCommand = Partial<ShaftEngineRecord['command']>;
export type ShaftEngineGovernor = NonNullable<ShaftEngineRecord['governor']>;
export interface ShaftEngineDescriptor<Port = string> extends ShaftEngineCommand {
  readonly id: string;
  /** Crank and block, in that order. Only the latter can be fixed. */
  readonly ports: readonly (Port | { readonly fixed: true })[];
  /** Full-throttle [relative rad/s, nonnegative N m], increasing from zero speed. */
  readonly torqueCurve: readonly NumericInput[];
  /** Parasitic [relative rad/s, nonpositive N m], starting at [0,0]. */
  readonly lossCurve?: readonly NumericInput[];
  /** Optional starter, firing latch, idle regulator and manifold response. */
  readonly governor?: ShaftEngineGovernor;
}

type Curve = ShaftEngineRecord['torqueCurve'];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
function curve(data: readonly NumericInput[], loss = false): Curve {
  const name = loss ? 'lossCurve' : 'torqueCurve';
  if (!Array.isArray(data) || data.length < 2)
    throw new TypeError(name + ' needs at least two samples');
  const points: [number, number][] = [];
  for (const pair of data) {
    const v = readValue(name, pair, { components: 2, rule: 'finite' }),
      x = v[0]!,
      y = v[1]!;
    const prev = points.at(-1);
    if ((prev ? x <= prev[0] : x !== 0) || (loss ? y > 0 || (!prev && y !== 0) : y < 0))
      throw new RangeError('invalid shaft engine ' + name);
    points.push([x, y]);
  }
  return points;
}
function lookup(points: Curve, x: number) {
  const last = points.at(-1)!;
  if (x >= last[0]) return last[1];
  let i = 0,
    j = points.length - 1;
  while (j - i > 1) {
    const mid = Math.floor((i + j) / 2);
    if (x < points[mid]![0]) j = mid;
    else i = mid;
  }
  const [a, u] = points[i]!,
    [b, v] = points[j]!;
  return u + (v - u) * ((x - a) / (b - a));
}
function governor(g: ShaftEngineGovernor) {
  const names = [
    'starterTorque',
    'starterSpeed',
    'fireSpeed',
    'stallSpeed',
    'idleSpeed',
    'idleGain',
    'responseTime',
  ] as const;
  fields('shaft engine governor', g, [...names, 'cutoffSpeed']);
  for (const name of names)
    scalar(
      name,
      g[name],
      name === 'responseTime' || name === 'idleGain' || name === 'starterTorque'
        ? 'nonNegative'
        : 'positive'
    );
  if (
    g.stallSpeed >= g.fireSpeed ||
    g.fireSpeed > g.idleSpeed ||
    (g.cutoffSpeed !== undefined && scalar('cutoffSpeed', g.cutoffSpeed) <= g.idleSpeed)
  )
    throw new RangeError('invalid shaft engine speed thresholds');
  return { ...g };
}
const controls = ['throttle', 'ignition', 'starter'];
export function engineCommand(c: ShaftEngineRecord['command'], hasGovernor: boolean) {
  fields('shaft engine command', c, controls);
  const { throttle, ignition, starter } = c;
  if (scalar('throttle', throttle, 'nonNegative') > 1)
    throw new RangeError('expected throttle in [0,1]');
  if (typeof ignition !== 'boolean' || typeof starter !== 'boolean')
    throw new TypeError('expected boolean ignition and starter');
  if (starter && !hasGovernor) throw new RangeError('starter requires a governor');
  return { throttle, ignition, starter };
}
export function compileShaftEngine<T extends string | number, P extends string | number>(
  spec: ShaftEngineDescriptor<T>,
  resolve: (id: T) => { port: P; position: number }
): ShaftEngineRecord<P> {
  fields('shaft engine', spec, [
    'id',
    'ports',
    'torqueCurve',
    'lossCurve',
    'governor',
    ...controls,
  ]);
  const ports = shaftPorts('shaft engine', spec, resolve).map((p) => p.port);
  if (ports[0] === false) throw new RangeError('shaft engine needs a moving crank port');
  const { id, throttle = 0, ignition = true, starter = false } = spec;
  return {
    id,
    ports,
    torqueCurve: curve(spec.torqueCurve),
    ...(spec.lossCurve !== undefined && { lossCurve: curve(spec.lossCurve, true) }),
    ...(spec.governor !== undefined && { governor: governor(spec.governor) }),
    command: engineCommand({ throttle, ignition, starter }, !!spec.governor),
    state: new Float64Array(2),
    impulse: new Float64Array(2),
    force: new Float64Array(2),
    loads: { impulse: new Float64Array(3), force: new Float64Array(3) },
  };
}

export function adjustShaftEngine(e: ShaftEngineRecord<unknown>, command: ShaftEngineCommand) {
  fields('shaft engine command', command, controls);
  const next = engineCommand({ ...e.command, ...command }, !!e.governor);
  if (
    next.ignition === e.command.ignition &&
    next.starter === e.command.starter &&
    next.throttle === e.command.throttle
  )
    return false;
  e.command = next;
  for (const r of [e, e.loads]) {
    r.impulse.fill(0);
    r.force.fill(0);
  }
  return true;
}

/** Sample at the beginning of the interval. Integrate both the manifold
 * state and its area exactly for that held throttle and idle request. */
export function engineLoad<P>(e: ShaftEngineRecord<P>, speed: (port: P) => number, h: number) {
  const [crank, block] = e.ports.map((p) => (p === false ? 0 : speed(p)));
  const w = scalar('relative crank speed', crank! - block!, 'finite');
  const { command: c, governor: g } = e;
  const running = c.ignition && w >= (g ? (e.state[0] ? g.stallSpeed : g.fireSpeed) : 0);
  const target = running ? Math.max(c.throttle, g ? clamp(g.idleGain * (g.idleSpeed - w)) : 0) : 0;
  let opening = target,
    mean = target;
  if (g?.responseTime) {
    const old = e.state[1]!,
      z = h / g.responseTime,
      a = -Math.expm1(-z);
    opening = clamp(old + (target - old) * a);
    // For short impact slices, avoid subtracting two nearly equal terms.
    mean = clamp(
      z < 1e-5
        ? old + (target - old) * z * (0.5 - z / 6 + (z * z) / 24)
        : target + (old - target) * (a / z)
    );
  }
  const firing = running && (g?.cutoffSpeed === undefined || w < g.cutoffSpeed);
  const combustion = firing ? lookup(e.torqueCurve, w) * mean * h : 0;
  const starter = c.starter && g ? g.starterTorque * clamp(1 - w / g.starterSpeed) * h : 0;
  const active = scalar('shaft engine impulse', combustion + starter, 'finite');
  const drag = scalar(
    'shaft loss impulse',
    e.lossCurve ? Math.sign(w) * lookup(e.lossCurve, Math.abs(w)) * h : 0,
    'finite'
  );
  scalar('shaft net impulse', active + drag, 'finite');
  return { running, opening, combustion, starter, active, drag };
}

/** A rigid step replaces the readback. A reduced solve may accumulate many slices. */
export function recordEngine(
  e: ShaftEngineRecord<unknown>,
  load: ReturnType<typeof engineLoad>,
  impulse: number,
  h?: number
) {
  e.state.set([+load.running, load.opening]);
  finite(e.state);
  function record(r: typeof e.loads, values: number[]) {
    if (h !== undefined) {
      r.impulse.set(values);
      r.force.set(values.map((v) => v / h));
      finite(r.force);
    } else
      values.forEach((v, i) => {
        r.impulse[i]! += v;
      });
    finite(r.impulse);
  }
  record(e, [impulse, -impulse]);
  record(e.loads, [load.combustion, load.starter, impulse - load.active]);
}

export function engineState<P>(
  e: ShaftEngineRecord<P>,
  sample: (port: P) => { position: number; speed: number },
  enabled = true
) {
  const coords = e.ports.map((p) => (p === false ? { position: 0, speed: 0 } : sample(p)));
  return {
    enabled,
    command: { ...e.command },
    running: !!e.state[0],
    opening: e.state[1]!,
    positions: coords.map((p) => p.position),
    speeds: coords.map((p) => p.speed),
    relativeSpeed: coords[0]!.speed - coords[1]!.speed,
    combustionTorque: e.loads.force[0]!,
    starterTorque: e.loads.force[1]!,
    lossTorque: e.loads.force[2]!,
    impulses: Array.from(e.impulse),
    torques: Array.from(e.force),
  };
}
export type ShaftEngineState = ReturnType<typeof engineState>;

/** Attach the crank and engine block to continuous-angle bearings. */
export function addShaftEngine(world: World, spec: ShaftEngineDescriptor<JointHandle>): void {
  const e = compileShaftEngine(spec, (h) => rotaryPort(world, h));
  if (world.joints.shaftEngines?.has(e.id)) throw new RangeError('duplicate shaft engine id');
  (world.joints.shaftEngines ??= new Map()).set(e.id, e);
  wakeShafts(world, e);
}
function find(world: World, id: string) {
  const e = world.joints.shaftEngines?.get(id);
  if (!e) throw new RangeError('unknown shaft engine ' + id);
  return e;
}
/** Change controls for the next step without resetting the intake or firing latch. */
export function setShaftEngine(world: World, id: string, command: ShaftEngineCommand): void {
  const e = find(world, id);
  if (adjustShaftEngine(e, command)) wakeShafts(world, e);
}
export function removeShaftEngine(world: World, id: string): void {
  const e = find(world, id);
  world.joints.shaftEngines!.delete(id);
  if (!world.joints.shaftEngines!.size) delete world.joints.shaftEngines;
  wakeShafts(world, e);
}
export function getShaftEngineState(world: World, id: string): ShaftEngineState {
  const e = find(world, id);
  return engineState(e, (h) => getJointCoordinate(world, h), !!shaftJoints(world, e).length);
}
