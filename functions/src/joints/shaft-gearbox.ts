/** A stepped transmission between two shafts and a stationary or live case.
 * Gear changes transfer angular momentum through one friction row at a time. */
import type {
  JointHandle,
  NumericInput,
  ShaftGearboxRecord,
  World,
} from '@danielsimonjr/physjs-core';
import { fields, finite, scalar } from '../continuum/common';
import { readValue } from '../world/validate';
import {
  capacityFactor,
  compileThermal,
  exchangeHeat,
  packState,
  gearboxPack,
  packCount,
  type ClutchThermalOptions,
} from './clutch-thermal';
import { getJointCoordinate } from './joints';
import { rotaryPort, shaftJoints, shaftPorts, wakeShafts } from './shafts';

export type ShaftGearSelector = 'auto' | number;
export interface ShaftGearboxDescriptor<Port = string> {
  readonly id: string;
  /** Input, output and case. Only the case may be fixed. */
  readonly ports: readonly (Port | { readonly fixed: true })[];
  /** Positive input/output speed reductions in descending order. */
  readonly gears: readonly number[];
  /** Positive magnitude of the reverse reduction. */
  readonly reverseRatio?: number;
  /** Input shaft [downshift, upshift] thresholds in rad/s relative to the case. */
  readonly shiftBands?: readonly NumericInput[];
  /** -1 reverse, 0 neutral, 1..N forward. Default auto with bands or first without. */
  readonly selector?: ShaftGearSelector;
  /** Fully engaged and synchronizer-only torque limits at the input, in N m. */
  readonly torqueLimit: number;
  readonly synchronizerTorque: number;
  /** One independent friction pack per gear, including reverse. */
  readonly thermal?: ClutchThermalOptions;
  /** Maximum relative speed for synchronizer handoff, in rad/s. */
  readonly syncTolerance?: number;
  /** Opening ramp, disengaged wait, closing ramp and minimum automatic hold in s. */
  readonly releaseTime?: number;
  readonly neutralTime?: number;
  readonly engageTime?: number;
  readonly minimumHold?: number;
}
const phases = [
  'neutral',
  'engaged',
  'releasing',
  'selecting',
  'synchronizing',
  'engaging',
] as const;
type Phase = (typeof phases)[number];
type Ratios = Pick<ShaftGearboxRecord, 'gears' | 'reverseRatio' | 'shiftBands'>;
function ratio(box: Ratios, gear: number) {
  return gear === 0 ? 0 : gear === -1 ? -box.reverseRatio! : box.gears[gear - 1]!;
}
function validGear(box: Ratios, n: number) {
  return (
    Number.isSafeInteger(n) &&
    n <= box.gears.length &&
    n >= (box.reverseRatio !== undefined ? -1 : 0)
  );
}
function checkSelector(box: Ratios, selector: ShaftGearSelector) {
  if (selector === 'auto' ? !box.shiftBands : !validGear(box, selector))
    throw new RangeError('invalid shaft gearbox selector');
}

// History is a single vector so every trial, checkpoint and rollback retains
// the selected pack and all cooling packs together. Neutral has no pack.
function packIndex(box: Ratios, gear: number) {
  return gear === -1 ? box.gears.length : gear - 1;
}

export function compileShaftGearbox<T extends string | number, P extends string | number>(
  spec: ShaftGearboxDescriptor<T>,
  resolve: (id: T) => { port: P; position: number }
): ShaftGearboxRecord<P> {
  fields('shaft gearbox', spec, [
    'id',
    'ports',
    'gears',
    'reverseRatio',
    'shiftBands',
    'selector',
    'torqueLimit',
    'synchronizerTorque',
    'thermal',
    'syncTolerance',
    'releaseTime',
    'neutralTime',
    'engageTime',
    'minimumHold',
  ]);
  const ports = shaftPorts('shaft gearbox', spec, resolve).map((p) => p.port);
  if (ports[0] === false || ports[1] === false)
    throw new RangeError('only the gearbox case can be fixed');
  if (!Array.isArray(spec.gears) || !spec.gears.length)
    throw new RangeError('expected forward gears');
  const gears = Array.from(spec.gears, (g) => scalar('gear ratio', g));
  if (gears.some((g, i) => i > 0 && g >= gears[i - 1]!))
    throw new RangeError('expected decreasing gear ratios');
  const bands: [number, number][] = [];
  if (spec.shiftBands !== undefined) {
    if (!Array.isArray(spec.shiftBands) || spec.shiftBands.length !== gears.length)
      throw new RangeError('expected one shift band per gear');
    for (const [i, pair] of spec.shiftBands.entries()) {
      const values = readValue('shift band', pair, { components: 2, rule: 'nonNegative' });
      const low = values[0]!,
        high = values[1]!;
      if (low >= high || (i && low >= bands[i - 1]![1] * (gears[i]! / gears[i - 1]!)))
        throw new RangeError('shift bands need hysteresis at the output shaft');
      bands.push([low, high]);
    }
  }
  const {
    id,
    selector = bands.length ? 'auto' : 1,
    syncTolerance = 1e-6,
    releaseTime = 0,
    neutralTime = 0,
    engageTime = 0,
    minimumHold = 0,
  } = spec;
  const ratios = {
    gears,
    ...(spec.reverseRatio !== undefined && {
      reverseRatio: scalar('reverseRatio', spec.reverseRatio),
    }),
    ...(bands.length && { shiftBands: bands }),
  };
  checkSelector(ratios, selector);
  const gear = selector === 'auto' ? 1 : selector;
  const torqueLimit = scalar('torqueLimit', spec.torqueLimit),
    synchronizerTorque = scalar('synchronizerTorque', spec.synchronizerTorque);
  if (synchronizerTorque > torqueLimit)
    throw new RangeError('synchronizer torque exceeds engaged limit');
  for (const [name, v] of Object.entries({
    syncTolerance,
    releaseTime,
    neutralTime,
    engageTime,
    minimumHold,
  }))
    scalar(name, v, 'nonNegative');
  const nominal = gear ? torqueLimit : 0;
  const history = [gear, gear, gear ? 1 : 0, 0, nominal, 0, 0];
  let thermal: ShaftGearboxRecord<P>['thermal'];
  if (spec.thermal !== undefined) {
    const initial = compileThermal(spec.thermal);
    const { state, ...calibration } = initial;
    thermal = { ...calibration, initialEnergy: state[0]! };
    history.push(nominal * capacityFactor(initial));
    for (let i = 0; i < packCount(ratios); ++i) history.push(...state);
  }
  return {
    id,
    ports,
    ...ratios,
    selector,
    torqueLimit,
    synchronizerTorque,
    syncTolerance,
    releaseTime,
    neutralTime,
    engageTime,
    minimumHold,
    ...(thermal && { thermal }),
    state: new Float64Array(history),
    impulse: new Float64Array(3),
    force: new Float64Array(3),
  };
}
export function adjustGearbox(box: ShaftGearboxRecord<unknown>, selector: ShaftGearSelector) {
  checkSelector(box, selector);
  if (selector === box.selector) return false;
  box.selector = selector;
  box.impulse.fill(0);
  box.force.fill(0);
  return true;
}

export function checkGearboxHistory(
  box: ShaftGearboxRecord<unknown>,
  selector: ShaftGearSelector,
  state: Float64Array
) {
  checkSelector(box, selector);
  finite(state);
  const gear = state[0]!,
    target = state[1]!,
    index = state[2]!,
    time = state[3]!,
    capacity = state[4]!,
    count = state[5]!,
    work = state[6]!;
  const phase = phases[index];
  if (
    state.length !== box.state.length ||
    !validGear(box, gear) ||
    !validGear(box, target) ||
    !phase ||
    time < 0 ||
    capacity < 0 ||
    capacity > box.torqueLimit ||
    !Number.isSafeInteger(count) ||
    count < 0 ||
    work < 0 ||
    (phase === 'neutral' || phase === 'selecting' ? gear !== 0 || capacity !== 0 : gear === 0) ||
    (phase === 'neutral' ? target !== 0 : target === 0) ||
    ((phase === 'engaged' || phase === 'engaging' || phase === 'synchronizing') &&
      target !== gear) ||
    (phase === 'engaged' && capacity !== box.torqueLimit) ||
    (phase === 'releasing' && box.releaseTime === 0) ||
    (phase === 'selecting' && box.neutralTime === 0) ||
    (phase === 'engaging' && (box.engageTime === 0 || capacity < box.synchronizerTorque)) ||
    (phase === 'synchronizing' && capacity !== box.synchronizerTorque)
  )
    throw new RangeError('invalid shaft gearbox history');
  const t = box.thermal;
  if (!t) return;
  if (state[7]! < 0 || state[7]! > capacity)
    throw new RangeError('invalid applied gearbox capacity');
  let total = 0;
  for (let i = 0; i < packCount(box); ++i) {
    const p = gearboxPack(box, i, state);
    const stored = p.state[0]!,
      generated = p.state[1]!,
      rejected = p.state[2]!;
    const temperature = t.ambientTemperature + stored / t.heatCapacity;
    const residual = stored - t.initialEnergy + rejected - generated;
    if (
      !Number.isFinite(temperature) ||
      temperature < -273.15 - 1e-10 ||
      generated < 0 ||
      !Number.isFinite(residual) ||
      Math.abs(residual) >
        1e-8 * Math.max(1, Math.abs(stored), Math.abs(t.initialEnergy), generated)
    )
      throw new RangeError('invalid gearbox pack history');
    total += generated;
  }
  if (Math.abs(total - work) > 1e-8 * Math.max(1, work))
    throw new RangeError('gearbox pack heat differs from slip work');
}

// Average a linear pressure ramp over the sample, including time held
// after the end. Never activate two incompatible ratios in one solve.
function ramp(t: number, duration: number, h: number) {
  const start = Math.min(1, t / duration),
    active = Math.min(h, Math.max(0, duration - t));
  const end = Math.min(1, start + active / duration);
  return Math.min(1, Math.max(0, 1 - (active / h) * (1 - (start + end) / 2)));
}
export function gearboxLoad<P>(box: ShaftGearboxRecord<P>, speed: (port: P) => number, h: number) {
  const speeds = box.ports.map((p) => (p === false ? 0 : speed(p)));
  const u = scalar('relative input speed', speeds[0]! - speeds[2]!, 'finite'),
    v = scalar('relative output speed', speeds[1]! - speeds[2]!, 'finite');
  let gear = box.state[0]!,
    target = box.state[1]!,
    phase: Phase = phases[box.state[2]!]!,
    time = box.state[3]!,
    changes = box.state[5]!;
  const slip = (g: number) => scalar('synchronizer speed', u - ratio(box, g) * v, 'finite');
  // A nominally exact stop can still leave a few ulps of slip.
  const synchronized = (g: number) =>
    Math.abs(slip(g)) <=
    Math.max(
      box.syncTolerance,
      64 * Number.EPSILON * Math.max(1, Math.abs(u), Math.abs(ratio(box, g) * v))
    );
  const complete = (duration: number) => time >= duration * (1 - 1e-12);
  let request = box.selector;
  if (request === 'auto') {
    request = target > 0 ? target : 1;
    if (phase === 'engaged' && gear > 0 && complete(box.minimumHold) && synchronized(gear)) {
      const [down, up] = box.shiftBands![gear - 1]!;
      if (gear < box.gears.length && u > up) request++;
      else if (gear > 1 && u < down) request--;
    }
  }
  if (request !== target) {
    target = request;
    changes++;
    if (!target) {
      gear = 0;
      phase = 'neutral';
      time = 0;
    } else if (phase === 'engaged') {
      phase = 'releasing';
      time = 0;
    } else if (phase !== 'releasing' && phase !== 'selecting') {
      gear = 0;
      phase = 'selecting';
      time = 0;
    }
  }
  if (phase === 'releasing' && complete(box.releaseTime)) {
    gear = 0;
    phase = 'selecting';
    time = 0;
  }
  if (phase === 'selecting' && complete(box.neutralTime)) {
    gear = target;
    phase = 'synchronizing';
    time = 0;
  }
  if (phase === 'synchronizing' && synchronized(gear)) {
    phase = 'engaging';
    time = 0;
  }
  if (phase === 'engaging' && complete(box.engageTime)) {
    phase = 'engaged';
    time = 0;
  }
  let capacity = 0;
  if (phase === 'engaged') capacity = box.torqueLimit;
  if (phase === 'synchronizing') capacity = box.synchronizerTorque;
  if (phase === 'releasing') capacity = box.torqueLimit * (1 - ramp(time, box.releaseTime, h));
  if (phase === 'engaging')
    capacity = Math.min(
      box.torqueLimit,
      box.synchronizerTorque +
        (box.torqueLimit - box.synchronizerTorque) * ramp(time, box.engageTime, h)
    );
  const g = ratio(box, gear);
  // Pressure is integrated over the slice. Temperature and wear are sampled
  // at its start. A releasing clutch therefore uses the departing gear.
  const applied =
    box.thermal && gear
      ? capacity * capacityFactor(gearboxPack(box, packIndex(box, gear)))
      : capacity;
  const bound = scalar('gearbox impulse', applied * h, 'finite');
  scalar('output gearbox impulse', bound * g, 'finite');
  scalar('case gearbox impulse', bound * (g - 1), 'finite');
  const update = [gear, target, phases.indexOf(phase), time + h, capacity, changes];
  return {
    update,
    applied,
    duration: h,
    coefficients: gear ? [1, -g, g - 1] : [0, 0, 0],
    initial: gear ? slip(gear) : 0,
    bound,
  };
}

export function recordGearbox(
  box: ShaftGearboxRecord<unknown>,
  load: ReturnType<typeof gearboxLoad>,
  inputImpulse: number,
  finalSlip: number,
  h?: number
) {
  const work = Math.max(0, -inputImpulse * (0.5 * load.initial + 0.5 * finalSlip));
  box.state.set(load.update);
  box.state[6]! += work;
  if (box.thermal) {
    box.state[7] = load.applied;
    const active = packIndex(box, box.state[0]!);
    for (let i = 0; i < packCount(box); ++i) {
      const p = gearboxPack(box, i);
      if (i === active) exchangeHeat(p, load.duration, inputImpulse, load.initial, finalSlip);
      else exchangeHeat(p, load.duration);
    }
  }
  finite(box.state);
  for (const [i, k] of load.coefficients.entries()) {
    const value = k * inputImpulse;
    if (h === undefined) box.impulse[i]! += value;
    else {
      box.impulse[i] = value;
      box.force[i] = value / h;
    }
  }
  finite(box.impulse);
  finite(box.force);
}
export function gearboxState<P>(
  box: ShaftGearboxRecord<P>,
  sample: (port: P) => { position: number; speed: number },
  enabled = true
) {
  const coords = box.ports.map((p) => (p === false ? { position: 0, speed: 0 } : sample(p)));
  const speeds = coords.map((p) => p.speed),
    gear = box.state[0]!,
    g = ratio(box, gear);
  const slipSpeed = gear ? speeds[0]! - speeds[2]! - g * (speeds[1]! - speeds[2]!) : 0;
  return {
    enabled,
    selector: box.selector,
    gear,
    ratio: g,
    target: box.state[1]!,
    phase: phases[box.state[2]!]!,
    phaseTime: box.state[3]!,
    capacity: enabled ? box.state[box.thermal ? 7 : 4]! : 0,
    ...(box.thermal && {
      nominalCapacity: enabled ? box.state[4]! : 0,
      packs: Array.from({ length: packCount(box) }, (_, i) => {
        const state = packState(
          gearboxPack(box, i),
          [-box.torqueLimit, box.torqueLimit],
          Number(enabled)
        );
        return {
          gear: i === box.gears.length ? -1 : i + 1,
          ...state,
          availableSynchronizerTorque: enabled ? state.capacityFactor * box.synchronizerTorque : 0,
        };
      }),
    }),
    shiftCount: box.state[5]!,
    slipWork: box.state[6]!,
    slipSpeed,
    positions: coords.map((p) => p.position),
    speeds,
    impulses: Array.from(box.impulse),
    torques: Array.from(box.force),
  };
}
export type ShaftGearboxState = ReturnType<typeof gearboxState>;

function find(world: World, id: string) {
  const b = world.joints.shaftGearboxes?.get(id);
  if (!b) throw new RangeError('unknown shaft gearbox ' + id);
  return b;
}
export function addShaftGearbox(world: World, spec: ShaftGearboxDescriptor<JointHandle>) {
  const b = compileShaftGearbox(spec, (h) => rotaryPort(world, h));
  if (world.joints.shaftGearboxes?.has(b.id)) throw new RangeError('duplicate shaft gearbox id');
  (world.joints.shaftGearboxes ??= new Map()).set(b.id, b);
  wakeShafts(world, b);
}
export function removeShaftGearbox(world: World, id: string) {
  const b = find(world, id);
  world.joints.shaftGearboxes!.delete(id);
  if (!world.joints.shaftGearboxes!.size) delete world.joints.shaftGearboxes;
  wakeShafts(world, b);
}
/** Queue the next sampled selection. A neutral request releases on the next solve. */
export function setShaftGearbox(world: World, id: string, selector: ShaftGearSelector) {
  const b = find(world, id);
  if (adjustGearbox(b, selector)) wakeShafts(world, b);
}
export function getShaftGearboxState(world: World, id: string): ShaftGearboxState {
  const b = find(world, id);
  return gearboxState(b, (h) => getJointCoordinate(world, h), !!shaftJoints(world, b).length);
}
