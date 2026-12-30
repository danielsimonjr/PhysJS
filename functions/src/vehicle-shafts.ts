/** The four wheel inertias and all rotating drive parts share one bounded shaft solve. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { fields, scalar } from './continuum/common';
import type { ClutchDescriptor, ClutchState } from './joints/clutch';
import type { PlanetaryDescriptor } from './joints/planetary';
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
import {
  applyDifferentialLocks,
  assembleDriveline,
  drivelineReactions,
  shaftLinks,
  wheelIds as wheels,
  type ShaftDrivelineOptions,
  type ShaftDrivelineTelemetry,
} from './vehicle-driveline';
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
import { trialState } from './multibody/step';
import { advanceShafts, type TorsionalLink } from './vehicle-torsion';
import type { VehicleInput, VehicleOptions } from './vehicle';
import { readValue } from './world/validate';
import { coupleHousing, type HousingFrame } from './vehicle-housing';

/** Optional crank, turbine, stepped transmission and open differentials.
 * All engine and transmission speeds below use rad/s. Vehicle torqueCurve still uses rpm. */
export interface VehicleShaftDriveOptions {
  readonly initialSpeed: number;
  /** Couple housing acceleration back into rotor rates. Requires spinTransport and chassis-mounted bearings. */
  readonly housingFeedback?: boolean;
  /** Turbine and output shaft inertia, kg m². The output includes reflected idlers. */
  readonly turbineInertia: number;
  readonly outputInertia: number;
  /** Longitudinal shafts, transverse carriers, optional half-shafts and selectable locks. */
  readonly driveline?: ShaftDrivelineOptions;
  /** Each axle carrier inertia in AWD without driveline. Omit for front or rear drive. */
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
  /** Crank, turbine, output, then any branch shafts, flexible driven rotors, driven carriers and half-shaft inner rotors. */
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
export interface VehicleShaftTelemetry extends ShaftDrivelineTelemetry {
  readonly engine: ShaftEngineState;
  readonly converter: TorqueConverterState;
  readonly gearbox: ShaftGearboxState;
  readonly lockup?: ClutchState;
  /** Signed wheel-side road and rolling moments, in wheel order. */
  readonly roadTorques: readonly number[];
  /** Net torque applied directly to the chassis about local +X from non-wheel rotor acceleration. */
  readonly housingTorque: number;
  /** Additional chassis torque about local +Z for a longitudinal driveline, N m. */
  readonly longitudinalHousingTorque?: number;
}

const model = Symbol('vehicle shafts');
const heatRate = Symbol('oil heat transfer');
const torsion = Symbol('shaft torsion');
/** Internal mechanism owned by a vehicle. Read and replace state via getVehicleState and setVehicleState. */
export interface VehicleShaftDrive {
  readonly options: VehicleShaftDriveOptions;
  readonly inertias: readonly number[];
  /** Number of longitudinal rotor inertias preceding the transverse carriers. */
  readonly longitudinalCount?: number;
  [model]: Multibody;
  readonly [torsion]?: readonly TorsionalLink[];
  readonly [heatRate]?: number;
}

const fixed = { fixed: true } as const;

export function createVehicleShaftDrive(
  o: VehicleOptions,
  speeds: Float64Array
): VehicleShaftDrive {
  const d = o.shaftDrive!;
  fields('shaftDrive', d, [
    'initialSpeed',
    'housingFeedback',
    'turbineInertia',
    'outputInertia',
    'axleInertia',
    'driveline',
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
  if (d.housingFeedback !== undefined && typeof d.housingFeedback !== 'boolean')
    throw new TypeError('expected boolean housingFeedback');
  if (d.housingFeedback && (!o.spinTransport || o.suspension))
    throw new RangeError('housingFeedback requires spinTransport and chassis-mounted bearings');
  if (o.efficiency !== 1) throw new RangeError('shaftDrive requires unit mechanical efficiency');
  const awd = o.frontDrive > 0 && o.frontDrive < 1;
  if (
    d.driveline !== undefined &&
    (d.axleInertia !== undefined || d.limitedSlipTorque !== undefined)
  )
    throw new RangeError('driveline replaces axleInertia and limitedSlipTorque');
  if (d.driveline === undefined && awd !== (d.axleInertia !== undefined))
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
  const network = { ids, initial, inertias, planetaries, clutches };
  const { longitudinal, links } =
    d.driveline !== undefined
      ? assembleDriveline(network, d.driveline, o.frontDrive, speeds)
      : { longitudinal: 0, links: [] };
  if (!longitudinal && awd) {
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
  if (!longitudinal) {
    if (o.frontDrive > 0) axle('front', 0);
    if (o.frontDrive < 1) axle('rear', 2);
  }
  const m = createMultibody({
    gravity: [0, 0, 0],
    links: shaftLinks(network, speeds, o.wheelInertia!),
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
    initial[2]! * multibodyShaftGearboxState(m, 'box').ratio,
    'finite'
  );
  return {
    options: Object.freeze(structuredClone(d)),
    inertias: Object.freeze(inertias),
    ...(longitudinal && { longitudinalCount: longitudinal }),
    [model]: m,
    ...(links.length && { [torsion]: links }),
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
  dt: number,
  frame?: HousingFrame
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
  if (d.longitudinalCount) applyDifferentialLocks(m, input.differentialLocks);
  for (let i = 0; i < 4; i++) setMultibodyClutch(m, 'brake' + i, { modulation: input.brake });
  const split = d.longitudinalCount ?? 0;
  const loads = [...d.inertias.map(() => 0), ...roadTorques];
  const housing =
    frame &&
    coupleHousing(frame, dt, d.inertias, split, m.links[n]!.inertia[0]!, m.velocity, loads);
  const flex = advanceShafts(
    m,
    dt,
    loads,
    d[torsion],
    d.options.driveline?.flexIntegration === 'sampled',
    housing?.mass
  );
  if (d[heatRate]) circulateOil(base, m, d[heatRate], dt);
  // The scalar closure of a bevel pair has no physical fixed-axis torque.
  // React rotor momentum about the actual chassis axes, once per inertia.
  const reaction = (start: number, end: number) => {
    let sum = 0;
    for (let i = start; i < end; i++) sum += d.inertias[i]! * (m.velocity[i]! - base.velocity[i]!);
    return -sum / dt;
  };
  const { report: driveline, driveTorques, brakeTorques } = drivelineReactions(m, flex.flex);
  const report: VehicleShaftTelemetry = {
    engine: multibodyShaftEngineState(m, 'engine'),
    gearbox: multibodyShaftGearboxState(m, 'box'),
    converter: multibodyTorqueConverterState(m, 'fluid'),
    ...(d.options.lockupTorque !== undefined && { lockup: multibodyClutchState(m, 'lockup') }),
    ...driveline,
    ...flex,
    ...(housing && { housing: housing.finish(m.velocity) }),
    housingTorque: reaction(split, n),
    ...(split && { longitudinalHousingTorque: reaction(0, split) }),
    roadTorques,
  };
  return {
    report,
    rpm: scalar('engine rpm', (report.engine.relativeSpeed * 30) / Math.PI, 'finite'),
    wheels: wheels.map((_, i) => ({
      angularSpeed: m.velocity[n + i]!,
      angle: m.position[n + i]!,
      driveTorque: driveTorques[i]!,
      brakeTorque: brakeTorques[i]!,
    })),
    // Sum only for vehicles requesting angular momentum transport.
    momentum() {
      const total = (start: number, end: number) => {
        let old = 0,
          next = 0;
        for (let i = start; i < end; i++) {
          old += d.inertias[i]! * base.velocity[i]!;
          next += d.inertias[i]! * m.velocity[i]!;
        }
        return { old, next };
      };
      return { ...total(split, n), ...(split && { longitudinal: total(0, split) }) };
    },
    commit() {
      d[model] = m;
    },
  };
}
