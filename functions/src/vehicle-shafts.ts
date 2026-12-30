/** The four wheel inertias and all rotating drive parts share one bounded shaft solve. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { fields, scalar } from './continuum/common';
import type { ClutchDescriptor, ClutchState } from './joints/clutch';
import type { PlanetaryDescriptor, PlanetaryState } from './joints/planetary';
import type { ShaftEngineGovernor, ShaftEngineState } from './joints/shaft-engine';
import {
  checkGearboxHistory,
  type ShaftGearboxDescriptor,
  type ShaftGearboxState,
  type ShaftGearSelector,
} from './joints/shaft-gearbox';
import {
  checkOilHistory,
  type TorqueConverterMap,
  type TorqueConverterState,
} from './joints/torque-converter';
import { circulateOil, circulationRate, type OilCirculation } from './vehicle-oil';
import { multibodyPlanetaryState } from './multibody/loops';
import {
  createMultibody,
  multibodyClutchState,
  multibodyShaftEngineState,
  multibodyShaftGearboxState,
  multibodyTorqueConverterState,
  setMultibodyClutch,
  setMultibodyShaftEngine,
  setMultibodyShaftGearbox,
  type Multibody,
} from './multibody/model';
import { stepMultibody, trialState } from './multibody/step';
import type { VehicleInput, VehicleOptions } from './vehicle';
import { readValue } from './world/validate';

/** Optional transverse crank, turbine, stepped transmission and open differentials.
 * All engine and transmission speeds below use rad/s. Vehicle torqueCurve still uses rpm. */
export interface VehicleShaftDriveOptions {
  readonly initialSpeed: number;
  /** Turbine and output shaft inertia, kg m². The output includes reflected idlers. */
  readonly turbineInertia: number;
  readonly outputInertia: number;
  /** Each axle carrier inertia in AWD. Omit for front or rear drive. */
  readonly axleInertia?: number;
  /** Engine braking map [rad/s, nonpositive N m]. */
  readonly lossCurve?: readonly NumericInput[];
  readonly governor?: ShaftEngineGovernor;
  readonly converter: TorqueConverterMap;
  /** Optional common oil circuit connecting the converter to the wet gearbox. */
  readonly oilCirculation?: OilCirculation;
  /** The gearbox uses the vehicle's forward, reverse and final reductions. */
  readonly gearbox: Omit<ShaftGearboxDescriptor, 'ports' | 'id' | 'gears' | 'reverseRatio'>;
  /** Maximum converter bypass clutch capacity at full command, N m. */
  readonly lockupTorque?: number;
  /** Cross-axle clutch capacity per driven axle, N m. Omit for an open differential. */
  readonly limitedSlipTorque?: number;
}

/** Complete integration memory except the four wheel states, held by VehicleState. */
export interface VehicleShaftDriveState {
  readonly time: number;
  /** Crank, turbine, output, then front and rear carriers in AWD. */
  readonly angles: readonly number[];
  readonly speeds: readonly number[];
  readonly running: boolean;
  readonly opening: number;
  readonly selector: ShaftGearSelector;
  /** Gear, target, phase index, seconds, nominal capacity, shift count and slip work.
   * With thermal packs, applied capacity then three energies per gear in pack order. */
  readonly gearbox: readonly number[];
  /** Stored energy, fluid work, cooler loss and signed transfer to plates in J. */
  readonly oil?: readonly number[];
}

/** End rates and mean torques during one accepted vehicle step. */
export interface VehicleShaftTelemetry {
  readonly engine: ShaftEngineState;
  readonly converter: TorqueConverterState;
  readonly gearbox: ShaftGearboxState;
  readonly lockup?: ClutchState;
  readonly center?: PlanetaryState;
  readonly front?: PlanetaryState;
  readonly rear?: PlanetaryState;
  readonly frontClutch?: ClutchState;
  readonly rearClutch?: ClutchState;
  /** Signed wheel-side road and rolling moments, in wheel order. */
  readonly roadTorques: readonly number[];
  /** Net torque applied directly to the chassis about local +X from non-wheel rotor acceleration. */
  readonly housingTorque: number;
}

const model = Symbol('vehicle shafts');
const heatRate = Symbol('oil heat transfer');
/** Internal mechanism owned by a vehicle. Read and replace state via getVehicleState and setVehicleState. */
export interface VehicleShaftDrive {
  readonly options: VehicleShaftDriveOptions;
  readonly inertias: readonly number[];
  [model]: Multibody;
  readonly [heatRate]?: number;
}

const wheels = ['w0', 'w1', 'w2', 'w3'];
const fixed = { fixed: true } as const;

export function createVehicleShaftDrive(
  o: VehicleOptions,
  speeds: Float64Array
): VehicleShaftDrive {
  const d = o.shaftDrive!;
  fields('shaftDrive', d, [
    'initialSpeed',
    'turbineInertia',
    'outputInertia',
    'axleInertia',
    'lossCurve',
    'governor',
    'converter',
    'oilCirculation',
    'gearbox',
    'lockupTorque',
    'limitedSlipTorque',
  ]);
  fields('shaftDrive converter', d.converter, [
    'speedReference',
    'capacityFactor',
    'torqueRatio',
    'thermal',
  ]);
  fields('shaftDrive gearbox', d.gearbox, [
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
  if (o.efficiency !== 1) throw new RangeError('shaftDrive requires unit mechanical efficiency');
  const awd = o.frontDrive > 0 && o.frontDrive < 1;
  if (awd !== (d.axleInertia !== undefined))
    throw new RangeError('axleInertia is required only for all-wheel drive');
  const inertias = [
    scalar('drivetrainInertia', o.drivetrainInertia),
    scalar('turbineInertia', d.turbineInertia),
    scalar('outputInertia', d.outputInertia),
  ];
  const ids = ['crank', 'turbine', 'output'];
  const front = (speeds[0]! + speeds[1]!) / 2,
    rear = (speeds[2]! + speeds[3]!) / 2;
  const output = o.frontDrive * front + (1 - o.frontDrive) * rear;
  const initial = [scalar('initialSpeed', d.initialSpeed, 'nonNegative'), 0, output];
  const planetaries: PlanetaryDescriptor[] = [];
  const clutches: ClutchDescriptor[] = wheels.map((id, i) => ({
    id: 'brake' + i,
    ports: [id, fixed],
    torqueLimit: (o.maxBrakeTorque * (i < 2 ? o.frontBrake : 1 - o.frontBrake)) / 2,
    modulation: 0,
  }));
  if (awd) {
    const carrier = scalar('axleInertia', d.axleInertia);
    inertias.push(carrier, carrier);
    initial.push(front, rear);
    ids.push('frontCarrier', 'rearCarrier');
    planetaries.push({
      id: 'center',
      ports: ['output', 'frontCarrier', 'rearCarrier'],
      ratios: [-1, o.frontDrive, 1 - o.frontDrive],
      avoidPhaseDrift: false,
    });
  }
  if (d.lockupTorque !== undefined)
    clutches.push({
      id: 'lockup',
      ports: ['crank', 'turbine'],
      torqueLimit: scalar('lockupTorque', d.lockupTorque),
      modulation: 0,
    });
  function axle(id: string, offset: number) {
    const pair = wheels.slice(offset, offset + 2);
    planetaries.push({
      id,
      ports: [awd ? id + 'Carrier' : 'output', ...pair],
      avoidPhaseDrift: false,
    });
    if (d.limitedSlipTorque !== undefined)
      clutches.push({
        id: id + 'Clutch',
        ports: pair,
        torqueLimit: scalar('limitedSlipTorque', d.limitedSlipTorque),
      });
  }
  if (o.frontDrive > 0) axle('front', 0);
  if (o.frontDrive < 1) axle('rear', 2);
  const m = createMultibody({
    gravity: [0, 0, 0],
    links: [...ids, ...wheels].map((id, i) => {
      const j = inertias[i] ?? o.wheelInertia!;
      return {
        id,
        type: 'revolute',
        mass: 1,
        inertia: [j, j, j],
        speed: initial[i] ?? speeds[i - inertias.length]!,
      };
    }),
    shaftEngines: [
      {
        id: 'engine',
        ports: ['crank', fixed],
        torqueCurve: o.torqueCurve.map(([rpm, t]) => [(rpm! * Math.PI) / 30, t!]),
        ...(d.lossCurve !== undefined && { lossCurve: d.lossCurve }),
        ...(d.governor !== undefined && { governor: d.governor }),
      },
    ],
    shaftGearboxes: [
      {
        ...d.gearbox,
        id: 'box',
        ports: ['turbine', 'output', fixed],
        gears: o.gears.map((g) => g * o.finalDrive),
        reverseRatio: o.reverseRatio * o.finalDrive,
      },
    ],
    torqueConverters: [{ ...d.converter, id: 'fluid', ports: ['crank', 'turbine', fixed] }],
    planetaries,
    clutches,
  });
  m.velocity[1] = scalar(
    'initial turbine speed',
    output * multibodyShaftGearboxState(m, 'box').ratio,
    'finite'
  );
  return {
    options: Object.freeze(structuredClone(d)),
    inertias: Object.freeze(inertias),
    [model]: m,
    ...(d.oilCirculation !== undefined && { [heatRate]: circulationRate(d.oilCirculation, m) }),
  };
}

export function vehicleShaftState(d: VehicleShaftDrive): VehicleShaftDriveState {
  const m = d[model],
    engine = m.shaftEngines![0]!,
    oil = m.torqueConverters![0]!.thermal,
    box = m.shaftGearboxes![0]!;
  return {
    time: m.time,
    angles: Array.from(m.position.subarray(0, d.inertias.length)),
    speeds: Array.from(m.velocity.subarray(0, d.inertias.length)),
    running: !!engine.state[0],
    opening: engine.state[1]!,
    selector: box.selector,
    gearbox: Array.from(box.state),
    ...(oil && { oil: Array.from(oil.state) }),
  };
}

export function setVehicleShaftState(d: VehicleShaftDrive, s: VehicleShaftDriveState) {
  const oil = d[model].torqueConverters![0]!.thermal;
  fields('shaftDrive state', s, [
    'time',
    'angles',
    'speeds',
    'running',
    'opening',
    'selector',
    'gearbox',
    ...(oil ? ['oil'] : []),
  ]);
  const m = d[model],
    box = m.shaftGearboxes![0]!;
  const time = scalar('shaft time', s.time, 'nonNegative');
  const vector = (k: 'angles' | 'speeds' | 'gearbox', components = d.inertias.length) =>
    readValue(k, s[k], { components, rule: 'finite' });
  const angles = vector('angles'),
    speeds = vector('speeds'),
    history = new Float64Array(vector('gearbox', box.state.length));
  const opening = scalar('opening', s.opening, 'unitInterval');
  if (typeof s.running !== 'boolean') throw new TypeError('expected boolean running state');
  checkGearboxHistory(box, s.selector, history);
  if (oil) {
    const oilHistory = new Float64Array(
      readValue('converter oil', s.oil, { components: 4, rule: 'finite' })
    );
    checkOilHistory(oil, oilHistory, !!d[heatRate]);
    oil.state.set(oilHistory);
  }
  m.time = time;
  m.velocity.set(speeds);
  m.position.set(angles);
  m.shaftEngines![0]!.state.set([+s.running, opening]);
  box.selector = s.selector;
  box.state.set(history);
}

/** Stage every change until the rigid loads and any soil reactions have also passed validation. */
export function previewVehicleShaftDrive(
  d: VehicleShaftDrive,
  input: VehicleInput,
  angles: Float64Array,
  speeds: Float64Array,
  roadTorques: number[],
  dt: number
) {
  const base = d[model],
    m = trialState(base),
    n = d.inertias.length;
  m.position.set(angles, n);
  m.velocity.set(speeds, n);
  const { ignition = true, starter = false, clutch = 0 } = input;
  setMultibodyShaftEngine(m, 'engine', { throttle: input.throttle, ignition, starter });
  setMultibodyShaftGearbox(m, 'box', input.gear);
  if (d.options.lockupTorque !== undefined)
    setMultibodyClutch(m, 'lockup', { modulation: scalar('clutch', clutch, 'unitInterval') });
  for (let i = 0; i < 4; i++) setMultibodyClutch(m, 'brake' + i, { modulation: input.brake });
  stepMultibody(m, dt, [...d.inertias.map(() => 0), ...roadTorques]);
  if (d[heatRate]) circulateOil(base, m, d[heatRate], dt);
  const housingTorque =
    -d.inertias.reduce((l, j, i) => l + j * (m.velocity[i]! - base.velocity[i]!), 0) / dt;
  // Keep the end rates and forces from the same accepted impulse solution.
  const differential = (id: 'front' | 'rear' | 'center') =>
    m.planetaries!.some((p) => p.id === id) ? multibodyPlanetaryState(m, id) : undefined;
  const front = differential('front'),
    rear = differential('rear'),
    center = differential('center');
  const limited = d.options.limitedSlipTorque !== undefined;
  const frontClutch = front && limited ? multibodyClutchState(m, 'frontClutch') : undefined;
  const rearClutch = rear && limited ? multibodyClutchState(m, 'rearClutch') : undefined;
  const driveTorque = (i: number) => {
    const axle = i < 2 ? front : rear,
      pack = i < 2 ? frontClutch : rearClutch,
      side = i % 2;
    return (axle?.torques[side + 1] ?? 0) + (pack?.torques[side] ?? 0);
  };
  const report: VehicleShaftTelemetry = {
    engine: multibodyShaftEngineState(m, 'engine'),
    gearbox: multibodyShaftGearboxState(m, 'box'),
    converter: multibodyTorqueConverterState(m, 'fluid'),
    ...(d.options.lockupTorque !== undefined && { lockup: multibodyClutchState(m, 'lockup') }),
    ...(front && { front }),
    ...(rear && { rear }),
    ...(center && { center }),
    ...(frontClutch && { frontClutch }),
    ...(rearClutch && { rearClutch }),
    housingTorque,
    roadTorques,
  };
  return {
    report,
    rpm: scalar('engine rpm', (report.engine.relativeSpeed * 30) / Math.PI, 'finite'),
    wheels: wheels.map((_, i) => ({
      angularSpeed: m.velocity[n + i]!,
      angle: m.position[n + i]!,
      driveTorque: scalar('wheel drive torque', driveTorque(i), 'finite'),
      brakeTorque: multibodyClutchState(m, 'brake' + i).torques[0]!,
    })),
    // Sum only for vehicles requesting angular momentum transport.
    momentum() {
      const total = (state: Multibody) =>
        d.inertias.reduce((p, j, i) => p + j * state.velocity[i]!, 0);
      return { old: total(base), next: total(m) };
    },
    commit() {
      d[model] = m;
    },
  };
}
