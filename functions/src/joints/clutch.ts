/** Passive two-shaft dry friction clutch with a controllable normal load. */
import type { ClutchRecord, JointHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import {
  capacityFactor,
  compileThermal,
  thermalState,
  type ClutchThermalOptions,
  type ClutchThermalState,
} from './clutch-thermal';
import { fields, scalar } from '../continuum/common';
import { readValue } from '../world/validate';
import { getJointCoordinate } from './joints';
import { activeClutch, rotaryPort, shaftJoints, shaftPorts, wakeShafts } from './shafts';

export interface ClutchDescriptor<Port = string> {
  readonly id: string;
  /** First and second rotary joints. A fixed port turns the clutch into a brake. */
  readonly ports: readonly (Port | { readonly fixed: true })[];
  /** Magnitude or signed [minimum, maximum] torque on the first port (N m). */
  readonly torqueLimit: number | NumericInput;
  /** Capacity multiplier, clamped to [0,1]. Default 1. */
  readonly modulation?: number;
  /** Optional friction heating, cooling, fade and wear model. */
  readonly thermal?: ClutchThermalOptions;
}

export type ClutchSettings = Partial<Pick<ClutchDescriptor, 'torqueLimit' | 'modulation'>>;

export interface ClutchState {
  /** Track service brake using a fixed torque sampled before the solve. */
  readonly sampledBrake?: true;
  /** Unmodulated signed bounds on the first port. */
  readonly limits: [number, number];
  readonly modulation: number;
  /** Unwrapped first angle minus second, including the assembly offset (rad). */
  readonly slipAngle: number;
  /** First speed minus second (rad/s). */
  readonly slipSpeed: number;
  readonly status: 'locked' | 'slipping' | 'overrunning' | 'released' | 'disabled';
  readonly positions: number[];
  readonly speeds: number[];
  readonly impulses: number[];
  readonly torques: number[];
  readonly thermal?: ClutchThermalState;
}

function limits(value: number | NumericInput): [number, number] {
  if (typeof value === 'number') {
    const cap = scalar('torqueLimit', value, 'nonNegative');
    return [-cap, cap];
  }
  const pair = readValue('torqueLimit', value, { components: 2, rule: 'finite' });
  if (pair[0]! > 0 || pair[1]! < 0) throw new RangeError('clutch limits must contain zero');
  return [pair[0]!, pair[1]!];
}

const modulation = (value: number) =>
  Math.min(1, Math.max(0, scalar('modulation', value, 'finite')));

export function compileClutch<T extends string | number, P extends string | number>(
  spec: ClutchDescriptor<T>,
  resolve: (id: T) => { port: P; position: number }
): ClutchRecord<P> {
  fields('clutch', spec, ['id', 'ports', 'torqueLimit', 'modulation', 'thermal']);
  const ports = shaftPorts('clutch', spec, resolve).map((e) => e.port);
  return {
    id: spec.id,
    ports,
    limits: limits(spec.torqueLimit),
    modulation: spec.modulation === undefined ? 1 : modulation(spec.modulation),
    ...(spec.thermal !== undefined && { thermal: compileThermal(spec.thermal) }),
    impulse: new Float64Array(2),
    force: new Float64Array(2),
  };
}

export function adjustClutch(c: ClutchRecord<unknown>, settings: ClutchSettings) {
  fields('clutch settings', settings, ['torqueLimit', 'modulation']);
  const next = settings.torqueLimit === undefined ? c.limits : limits(settings.torqueLimit);
  const amount = settings.modulation === undefined ? c.modulation : modulation(settings.modulation);
  if (amount === c.modulation && next.every((x, i) => x === c.limits[i])) return false;
  c.limits = next;
  c.modulation = amount;
  c.impulse.fill(0);
  c.force.fill(0);
  return true;
}

/** Cap the accumulated impulse over this solver slice, including all iterations. */
export function clutchBounds(c: ClutchRecord<unknown>, dt: number) {
  const scale = c.modulation * dt * (c.thermal ? capacityFactor(c.thermal) : 1);
  const lower = c.limits[0] * scale,
    upper = c.limits[1] * scale;
  if (!Number.isFinite(lower) || !Number.isFinite(upper))
    throw new RangeError('clutch impulse overflow');
  return { lower, upper };
}

export function clutchState<P>(
  c: ClutchRecord<P>,
  sample: (port: P) => { position: number; speed: number },
  disabled = false
): ClutchState {
  const values = c.ports.map((port) => (port === false ? { position: 0, speed: 0 } : sample(port)));
  const positions = values.map((v) => v.position),
    speeds = values.map((v) => v.speed);
  const slipSpeed = speeds[0]! - speeds[1]!;
  const thermal = c.thermal ? thermalState(c, disabled) : undefined;
  const status = disabled
    ? 'disabled'
    : !activeClutch(c) || thermal?.capacityFactor === 0
      ? 'released'
      : c.sampledBrake
        ? c.force[0] === 0
          ? 'released'
          : 'slipping'
        : Math.abs(slipSpeed) <= 1e-10
          ? 'locked'
          : c.limits[slipSpeed > 0 ? 0 : 1] === 0
            ? 'overrunning'
            : 'slipping';
  return {
    ...(c.sampledBrake && { sampledBrake: true as const }),
    ...(thermal && { thermal }),
    limits: [...c.limits],
    modulation: c.modulation,
    status,
    slipAngle: positions[0]! - positions[1]!,
    slipSpeed,
    positions,
    speeds,
    impulses: Array.from(c.impulse),
    torques: Array.from(c.force),
  };
}

function find(world: World, id: string) {
  const c = world.joints.clutches?.get(id);
  if (!c) throw new RangeError('unknown clutch ' + id);
  return c;
}

/** Connect two continuous-angle joints or brake one against ground. */
export function addClutch(world: World, spec: ClutchDescriptor<JointHandle>): void {
  const c = compileClutch(spec, (handle) => rotaryPort(world, handle));
  if (world.joints.clutches?.has(c.id)) throw new RangeError('duplicate clutch id');
  (world.joints.clutches ??= new Map()).set(c.id, c);
  if (activeClutch(c)) wakeShafts(world, c);
}

/** Remove the coupling and wake its shaft bodies. */
export function removeClutch(world: World, id: string): void {
  const c = find(world, id);
  world.joints.clutches!.delete(id);
  if (!world.joints.clutches!.size) delete world.joints.clutches;
  if (activeClutch(c)) wakeShafts(world, c);
}

/** Set the capacity atomically. Re-engagement never imposes an angle target. */
export function setClutch(world: World, id: string, settings: ClutchSettings): void {
  const c = find(world, id);
  if (adjustClutch(c, settings)) wakeShafts(world, c);
}

/** Change the track brake law and capacity together before the next step. */
export function setTrackBrake(world: World, id: string, amount: number, sampled: boolean) {
  const c = find(world, id);
  const changed = adjustClutch(c, { modulation: amount });
  if (Boolean(c.sampledBrake) !== sampled) {
    if (sampled) c.sampledBrake = true;
    else delete c.sampledBrake;
    c.impulse.fill(0);
    c.force.fill(0);
  } else if (!changed) return;
  wakeShafts(world, c);
}

/** Read the current slip and signed reactions of both ports, including ground. */
export function getClutchState(world: World, id: string): ClutchState {
  const c = find(world, id);
  return clutchState(c, (h) => getJointCoordinate(world, h), !shaftJoints(world, c).length);
}
