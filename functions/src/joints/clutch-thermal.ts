/** Lumped contacted plates, Newton cooling and energy-based lining wear. */
import type { ClutchRecord, ShaftGearboxRecord, World } from '@danielsimonjr/physjs-core';
import { fields, scalar } from '../continuum/common';
import { getBodyType } from '../world/bodies';
import { activeClutch, shaftJoints } from './shafts';

export interface ClutchThermalOptions {
  /** Effective heat capacity of the whole pack in J/K. */
  readonly heatCapacity: number;
  /** Reservoir temperature in °C, default 20. */
  readonly ambientTemperature?: number;
  /** Initial temperature in °C, default ambient. */
  readonly initialTemperature?: number;
  /** Heat loss coefficient in W/K, default zero. */
  readonly cooling?: number;
  /** Linear reversible capacity loss from start to end in °C. */
  readonly fade?: { readonly start: number; readonly end: number; readonly minimumFactor: number };
  /** Generated joules per unit of wear. Omit for no additional wear. */
  readonly wearEnergy?: number;
  /** Initial worn fraction in [0,1]. */
  readonly initialWear?: number;
}

export interface ClutchThermalState {
  /** Current plate temperature in °C. */
  readonly temperature: number;
  /** Worn fraction, from zero to one. */
  readonly wear: number;
  /** Combined fade and wear multiplier, before modulation. */
  readonly capacityFactor: number;
  /** Current bounds including modulation and thermal losses in N m. */
  readonly availableLimits: [number, number];
  /** Cumulative mechanical work dissipated by slip in J. */
  readonly generatedHeat: number;
  /** Net heat lost to the reservoir in J, negative for heat gained. */
  readonly rejectedHeat: number;
  /** Sensible energy relative to the reservoir in J. */
  readonly storedEnergy: number;
}

type Pack = NonNullable<ClutchRecord<unknown>['thermal']>;

function temperature(name: string, x: number) {
  if (scalar(name, x, 'finite') < -273.15) throw new RangeError(name + ' below absolute zero');
  return x;
}
function fraction(name: string, x: number) {
  if (scalar(name, x, 'nonNegative') > 1) throw new RangeError(name + ' must be in [0,1]');
  return x;
}

export function compileThermal(spec: ClutchThermalOptions): Pack {
  fields('clutch thermal', spec, [
    'heatCapacity',
    'ambientTemperature',
    'initialTemperature',
    'cooling',
    'fade',
    'wearEnergy',
    'initialWear',
  ]);
  const {
    heatCapacity,
    ambientTemperature = 20,
    initialTemperature = ambientTemperature,
    cooling = 0,
    fade,
    wearEnergy,
    initialWear = 0,
  } = spec;
  scalar('heatCapacity', heatCapacity);
  temperature('ambientTemperature', ambientTemperature);
  temperature('initialTemperature', initialTemperature);
  scalar('cooling', cooling, 'nonNegative');
  fraction('initialWear', initialWear);
  if (wearEnergy !== undefined) scalar('wearEnergy', wearEnergy);
  if (fade !== undefined) {
    fields('fade', fade, ['start', 'end', 'minimumFactor']);
    if (temperature('fade start', fade.start) >= temperature('fade end', fade.end))
      throw new RangeError('fade start must precede end');
    fraction('minimumFactor', fade.minimumFactor);
  }
  const energy = scalar(
    'initial clutch energy',
    heatCapacity * (initialTemperature - ambientTemperature),
    'finite'
  );
  return {
    heatCapacity,
    ambientTemperature,
    cooling,
    initialWear,
    ...(wearEnergy && { wearEnergy }),
    ...(fade && { fade: { ...fade } }),
    state: new Float64Array([energy, 0, 0]),
  };
}

const packTemperature = (p: Pack) => p.ambientTemperature + p.state[0]! / p.heatCapacity;
const wear = (p: Pack) =>
  Math.min(1, p.initialWear + (p.wearEnergy ? p.state[1]! / p.wearEnergy : 0));

export function capacityFactor(p: Pack) {
  let factor = 1;
  if (p.fade) {
    const { start, end, minimumFactor } = p.fade;
    const t = packTemperature(p);
    factor =
      t >= end
        ? minimumFactor
        : t <= start
          ? 1
          : 1 - (1 - minimumFactor) * ((t - start) / (end - start));
  }
  return (1 - wear(p)) * factor;
}

export function thermalState(c: ClutchRecord<unknown>, disabled: boolean): ClutchThermalState {
  return packState(c.thermal!, c.limits, disabled ? 0 : c.modulation);
}

export function packState(
  p: Pack,
  limits: readonly [number, number],
  modulation: number
): ClutchThermalState {
  const factor = capacityFactor(p);
  const scale = factor * modulation;
  return {
    temperature: packTemperature(p),
    wear: wear(p),
    capacityFactor: factor,
    availableLimits: scale ? [limits[0] * scale, limits[1] * scale] : [0, 0],
    generatedHeat: p.state[1]!,
    rejectedHeat: p.state[2]!,
    storedEnergy: p.state[0]!,
  };
}

export function clutchSlip<P>(c: ClutchRecord<P>, speed: (port: P) => number) {
  const read = (port: P | false) => (port === false ? 0 : speed(port));
  return read(c.ports[0]!) - read(c.ports[1]!);
}

/** Use the final signed impulse once per accepted mechanical slice. With
 * constant inertia the midpoint work gives the exact kinetic energy loss of
 * two otherwise free shafts, including a partial impulse at lock-up. */
export function exchangeHeat(
  p: Pick<Pack, 'heatCapacity' | 'ambientTemperature' | 'cooling' | 'state'>,
  dt: number,
  impulse = 0,
  before = 0,
  after = 0
) {
  const heat = Math.max(0, -impulse * (before * 0.5 + after * 0.5));
  const x = (dt * p.cooling) / p.heatCapacity;
  // Exact solution for uniform power during this interval. Avoid subtracting
  // nearly equal temperatures when the cooling time is much longer than dt.
  const loss = -Math.expm1(-x);
  const retained = x === 0 ? 1 : loss / x;
  const prev = p.state[0]!;
  const energy = prev * Math.exp(-x) + heat * retained;
  const generated = p.state[1]! + heat;
  const rejected = p.state[2]! + prev * loss + heat * (1 - retained);
  if (
    !Number.isFinite(p.ambientTemperature + energy / p.heatCapacity) ||
    !Number.isFinite(generated) ||
    !Number.isFinite(rejected)
  )
    throw new RangeError(
      'initialWear' in p ? 'clutch thermal overflow' : 'converter thermal overflow'
    );
  p.state[0] = energy;
  p.state[1] = generated;
  p.state[2] = rejected;
}

/** Dynamic bearings of an engaged pack share one local stepping schedule. */
export function heatedByRows(world: World, c: ClutchRecord) {
  return (
    activeClutch(c) &&
    shaftJoints(world, c).some(
      ({ joint }) =>
        getBodyType(world, joint.bodyA) === 'dynamic' ||
        getBodyType(world, joint.bodyB) === 'dynamic'
    )
  );
}

export function packCount(box: Pick<ShaftGearboxRecord, 'gears' | 'reverseRatio'>) {
  return box.gears.length + Number(box.reverseRatio !== undefined);
}
export function gearboxPack(box: ShaftGearboxRecord<unknown>, index: number, history = box.state) {
  const start = 8 + 3 * index;
  return { ...box.thermal!, state: history.subarray(start, start + 3) };
}

/** Detached bearings may run in separate islands. Cool once over the
 * outer interval, independently of how many rates the world schedules. */
export function coolDetachedClutches(world: World, dt: number) {
  for (const c of world.joints.clutches?.values() ?? [])
    if (c.thermal && !heatedByRows(world, c)) exchangeHeat(c.thermal, dt);
  for (const c of world.joints.torqueConverters?.values() ?? [])
    if (c.thermal && !shaftJoints(world, c).length) exchangeHeat(c.thermal, dt);
  // A disabled gearbox freezes its shift clock. Plates still exchange heat
  // with the reservoir while every bearing is disconnected.
  for (const b of world.joints.shaftGearboxes?.values() ?? []) {
    if (b.thermal && !shaftJoints(world, b).length)
      for (let i = 0; i < packCount(b); ++i) exchangeHeat(gearboxPack(b, i), dt);
  }
}
