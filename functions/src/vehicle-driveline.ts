/** Longitudinal shafts, transverse axle carriers and independently controlled locks. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { fields, scalar } from './continuum/common';
import type { ClutchDescriptor, ClutchState } from './joints/clutch';
import type { PlanetaryDescriptor, PlanetaryState } from './joints/planetary';
import { multibodyPlanetaryState } from './multibody/loops';
import {
  createMultibody,
  multibodyClutchState,
  setMultibodyClutch,
  type Multibody,
} from './multibody/model';
import {
  advanceShafts,
  addFlex,
  initialTwist,
  type ShaftFlexOptions,
  type ShaftFlexState,
  type ShaftFlexTelemetry,
  type TorsionalLink,
} from './vehicle-torsion';
import { readValue } from './world/validate';
import { coupleHousing, standHousing, type ShaftHousingReaction } from './vehicle-housing';
import {
  appendHalfShafts,
  corners,
  transverseShafts,
  type AxleHalfShafts,
} from './vehicle-halfshaft';

/** One driven axle with an ideal final reduction and a symmetric differential. */
export interface DrivenAxleOptions {
  /** Carrier speed divided by longitudinal propeller speed, strictly between zero and one. */
  readonly ratio: number;
  /** Transverse differential box inertia, kg m². */
  readonly carrierInertia: number;
  /** Longitudinal branch shaft inertia in kg m². Required only for all-wheel drive. */
  readonly shaftInertia?: number;
  /** Optional flexible connection from the branch shaft to an added conical pinion. */
  readonly flex?: ShaftFlexOptions;
  /** Optional independent left and right half-shafts from the side gears to the wheels. */
  readonly halfShafts?: AxleHalfShafts;
  /** Maximum cross-axle clutch capacity in N m. Omit for an open axle. */
  readonly lockingTorque?: number;
}

export interface ShaftDrivelineOptions {
  /** Include exactly the axles driven by frontDrive. */
  readonly front?: DrivenAxleOptions;
  readonly rear?: DrivenAxleOptions;
  /** Optional coupling between the transmission output and a new driven shaft. */
  readonly inputFlex?: ShaftFlexOptions;
  /** Implicit end torque (default) or an entering sample held throughout each step. */
  readonly flexIntegration?: 'implicit' | 'sampled';
  /** Clutch between the two propeller shafts, N m. All-wheel drive only. */
  readonly centerLockingTorque?: number;
}

/** Commanded clutch capacity fractions. Omitted commands release the lock for this step. */
export interface DifferentialLocks {
  readonly front?: number;
  readonly rear?: number;
  readonly center?: number;
}

/** End rates (rad/s) and mean reactions (N m) of a right-angle gear pair. */
export interface ConicalGearState {
  readonly shaftSpeed: number;
  readonly carrierSpeed: number;
  readonly shaftTorque: number;
  readonly carrierTorque: number;
  /** Bearing reaction on the housing, in chassis axes, already included in vehicle loads. */
  readonly housingMoment: readonly [number, number, number];
}

export interface ShaftDrivelineTelemetry {
  /** Rotor acceleration feedback when a mobile housing is enabled. */
  readonly housing?: ShaftHousingReaction;
  /** End twist and differential rate at each flexible section. */
  readonly flexState?: ShaftFlexState;
  /** Transmitted torque, elastic energy and step losses at each flexible section. */
  readonly flex?: ShaftFlexTelemetry;
  /** With flexible half-shafts, combined differential and lock reactions before shaft flex. */
  readonly sideGearTorques?: readonly number[];
  /** Signed service-brake torques on inner rotors in wheel order, zero at wheel brakes. */
  readonly inboardBrakeTorques?: readonly number[];
  readonly center?: PlanetaryState;
  readonly front?: PlanetaryState;
  readonly rear?: PlanetaryState;
  readonly frontConical?: ConicalGearState;
  readonly rearConical?: ConicalGearState;
  readonly frontClutch?: ClutchState;
  readonly rearClutch?: ClutchState;
  readonly centerClutch?: ClutchState;
}

const axles = ['front', 'rear'] as const;
export const wheelIds = ['w0', 'w1', 'w2', 'w3'] as const;
export interface ShaftNetwork {
  ids: string[];
  inertias: number[];
  initial: number[];
  coordinates?: number[];
  planetaries: PlanetaryDescriptor[];
  clutches: ClutchDescriptor[];
}

/** Extend an existing transmission's output shaft. All longitudinal shafts
 * precede the transverse carriers and inner half-shafts, then the four wheels. */
export function assembleDriveline(
  network: ShaftNetwork,
  drive: ShaftDrivelineOptions,
  frontDrive: number,
  speeds: NumericInput,
  flexState?: ShaftFlexState
) {
  const { ids, inertias, initial, planetaries, clutches } = network;
  fields('driveline', drive, [
    'front',
    'rear',
    'centerLockingTorque',
    'inputFlex',
    'flexIntegration',
  ]);
  const all = frontDrive > 0 && frontDrive < 1;
  const lock = (name: string, ports: string[], limit?: number) => {
    if (limit !== undefined)
      clutches.push({
        id: name + 'Clutch',
        ports,
        torqueLimit: scalar(name + ' locking torque', limit),
        modulation: 0,
      });
  };
  const links: TorsionalLink[] = [];
  const { halves, rates, angles } = transverseShafts(drive, speeds, flexState);
  // The carrier follows the mean of the side gears. With half-shaft
  // deflection those coordinates can differ from wheel angle and speed.
  const front = (rates[0]! + rates[1]!) / 2,
    rear = (rates[2]! + rates[3]!) / 2;
  const carrierAngle = {
    front: (angles[0]! + angles[1]!) / 2,
    rear: (angles[2]! + angles[3]!) / 2,
  };
  if (flexState !== undefined) {
    const locations = [
      ...(drive.inputFlex !== undefined ? ['input'] : []),
      ...halves.map((h) => h.id),
      ...axles.filter((name) => drive[name]?.flex !== undefined),
    ];
    if (!locations.length) throw new RangeError('flexState requires flexible shafts');
    fields('flexState', flexState, locations);
  }
  const coordinates: number[] = [];
  const pinionRate = { front: 0, rear: 0 },
    pinionAngle = { front: 0, rear: 0 };
  let output = 0,
    angle = 0;
  for (const name of axles) {
    const axle = drive[name],
      share = name === 'front' ? frontDrive : 1 - frontDrive;
    if (share === 0 ? axle !== undefined : axle === undefined)
      throw new RangeError('driveline axles must match frontDrive');
    if (axle === undefined) continue;
    fields(name + ' driven axle', axle, [
      'ratio',
      'carrierInertia',
      'shaftInertia',
      'flex',
      'halfShafts',
      'lockingTorque',
    ]);
    const r = scalar(name + ' conical ratio', axle.ratio);
    if (r >= 1) throw new RangeError('conical ratio must be less than one');
    const speed = scalar(name + ' shaft speed', (name === 'front' ? front : rear) / r, 'finite');
    const branch = initialTwist(axle.flex === undefined ? undefined : flexState, name);
    pinionRate[name] = speed;
    pinionAngle[name] = carrierAngle[name] / r;
    const propeller = speed + branch.rate,
      propellerAngle = pinionAngle[name] + branch.twist;
    output += share * propeller;
    angle += share * propellerAngle;
    if (all) {
      coordinates[ids.length] = propellerAngle;
      ids.push(name + 'Propeller');
      inertias.push(scalar(name + ' shaftInertia', axle.shaftInertia));
      initial.push(propeller);
    } else if (axle.shaftInertia !== undefined)
      throw new RangeError('use outputInertia for the single driven axle shaft');
  }
  const append = (
    name: keyof ShaftFlexState,
    setting: ShaftFlexOptions,
    upstream: string,
    speed: number,
    x: number
  ) => {
    const inertia = addFlex(links, name, setting, ids.indexOf(upstream), ids.length);
    const id = name + 'Driven';
    coordinates[ids.length] = x;
    ids.push(id);
    inertias.push(inertia);
    initial.push(speed);
    return id;
  };
  const twist = initialTwist(drive.inputFlex === undefined ? undefined : flexState, 'input');
  const shaft = ids.indexOf('output');
  coordinates[shaft] = angle + twist.twist;
  initial[shaft] = output + twist.rate;
  const center =
    drive.inputFlex === undefined
      ? 'output'
      : append('input', drive.inputFlex, 'output', output, angle);
  if (all) {
    const branches = ['frontPropeller', 'rearPropeller'];
    planetaries.push({
      id: 'center',
      ports: [center, ...branches],
      ratios: [-1, frontDrive, 1 - frontDrive],
      avoidPhaseDrift: false,
    });
    lock('center', branches, drive.centerLockingTorque);
  } else if (drive.centerLockingTorque !== undefined)
    throw new RangeError('center lock requires two driven axles');
  const pinions = { front: center, rear: center };
  for (const name of axles) {
    const axle = drive[name];
    if (!axle) continue;
    const branch = all ? name + 'Propeller' : center;
    pinions[name] =
      axle.flex === undefined
        ? branch
        : append(name, axle.flex, branch, pinionRate[name], pinionAngle[name]);
  }
  if (drive.flexIntegration !== undefined) {
    if (!links.length && !halves.length)
      throw new RangeError('flexIntegration requires flexible shafts');
    if (!['implicit', 'sampled'].includes(drive.flexIntegration))
      throw new RangeError('expected implicit or sampled flexIntegration');
  }
  if (flexState !== undefined) network.coordinates = coordinates;
  const longitudinal = ids.length;
  for (const [i, name] of axles.entries()) {
    const axle = drive[name];
    if (!axle) continue;
    const carrier = name + 'Carrier',
      pair = wheelIds
        .slice(2 * i, 2 * i + 2)
        .map((wheel, side) => halves.find((h) => h.wheel === 2 * i + side)?.id ?? wheel);
    coordinates[ids.length] = carrierAngle[name];
    ids.push(carrier);
    initial.push(i === 0 ? front : rear);
    inertias.push(scalar(name + ' carrierInertia', axle.carrierInertia));
    // Only the two moving port torques are physical. The fixed port
    // balances the scalar gear equation, not the 3D housing wrench.
    planetaries.push(
      {
        id: name + 'Conical',
        ports: [pinions[name], carrier, { fixed: true }],
        ratios: [-axle.ratio, 1, axle.ratio - 1],
        avoidPhaseDrift: false,
      },
      { id: name, ports: [carrier, ...pair], avoidPhaseDrift: false }
    );
    lock(name, pair, axle.lockingTorque);
  }
  appendHalfShafts(network, links, halves);
  return { longitudinal, links };
}

export function shaftLinks(
  { ids, initial, inertias, coordinates }: ShaftNetwork,
  wheelSpeeds: NumericInput,
  wheelInertia: number
) {
  return [...ids, ...wheelIds].map((id, i) => {
    const j = inertias[i] ?? wheelInertia;
    return {
      id,
      type: 'revolute' as const,
      mass: 1,
      inertia: [j, j, j],
      ...(coordinates && { coordinate: coordinates[i] ?? 0 }),
      speed: initial[i] ?? wheelSpeeds[i - inertias.length]!,
    };
  });
}

export function applyDifferentialLocks(m: Multibody, locks: DifferentialLocks = {}) {
  const enabled = [...axles, 'center' as const].filter((name) =>
    m.clutches?.some((c) => c.id === name + 'Clutch')
  );
  fields('differentialLocks', locks, enabled);
  for (const name of enabled) {
    const value = locks[name];
    setMultibodyClutch(m, name + 'Clutch', {
      modulation: value === undefined ? 0 : scalar(name + ' lock', value, 'unitInterval'),
    });
  }
}

export function drivelineReactions(m: Multibody, flex?: ShaftFlexTelemetry) {
  const differential = (id: string) =>
    m.planetaries?.some((p) => p.id === id) ? multibodyPlanetaryState(m, id) : undefined;
  const pack = (id: string) =>
    m.clutches?.some((c) => c.id === id) ? multibodyClutchState(m, id) : undefined;
  const conical = (id: string): ConicalGearState | undefined => {
    const g = differential(id);
    if (!g) return;
    const shaftTorque = g.torques[0]!,
      carrierTorque = g.torques[1]!;
    return {
      shaftSpeed: g.speeds[0]!,
      carrierSpeed: g.speeds[1]!,
      shaftTorque,
      carrierTorque,
      housingMoment: [-carrierTorque, 0, -shaftTorque],
    };
  };
  const front = differential('front'),
    rear = differential('rear'),
    center = differential('center'),
    frontConical = conical('frontConical'),
    rearConical = conical('rearConical'),
    frontClutch = pack('frontClutch'),
    rearClutch = pack('rearClutch'),
    centerClutch = pack('centerClutch');
  const report: ShaftDrivelineTelemetry = {
    ...(front && { front }),
    ...(rear && { rear }),
    ...(center && { center }),
    ...(frontConical && { frontConical }),
    ...(rearConical && { rearConical }),
    ...(frontClutch && { frontClutch }),
    ...(rearClutch && { rearClutch }),
    ...(centerClutch && { centerClutch }),
  };
  const sideGearTorques = wheelIds.map((_, i) => {
    const diff = i < 2 ? front : rear,
      lock = i < 2 ? frontClutch : rearClutch,
      side = i % 2;
    return scalar(
      'wheel drive torque',
      (diff?.torques[side + 1] ?? 0) + (lock?.torques[side] ?? 0),
      'finite'
    );
  });
  // An inboard brake resists a side gear. Its load reaches the wheel
  // through the spring and must not be applied a second time there.
  const driveTorques = sideGearTorques.slice(),
    brakeTorques = [0, 0, 0, 0],
    inboardBrakeTorques = [0, 0, 0, 0];
  let flexible = false;
  for (const [i, name] of corners.entries()) {
    const shaft = flex?.[name];
    if (shaft) {
      flexible = true;
      driveTorques[i] = shaft.torque;
    }
    const id = 'brake' + i;
    const brake = m.clutches?.find((c) => c.id === id);
    if (!brake) continue;
    const torque = multibodyClutchState(m, id).torques[0]!;
    const port = brake.ports[0]!;
    if (port !== false && m.links[port]!.id === name) inboardBrakeTorques[i] = torque;
    else brakeTorques[i] = torque;
  }
  return {
    report: flexible ? { ...report, sideGearTorques, inboardBrakeTorques } : report,
    driveTorques,
    brakeTorques,
  };
}

/** Driveline on a fixed or recoiling dynamometer. Positive shaft torque drives the vehicle forward. */
export interface ShaftDrivelineStand {
  readonly driveline: ShaftDrivelineOptions;
  readonly frontDrive: number;
  /** Inertia of the driven input shaft, including any rigidly attached parts, kg m². */
  readonly outputInertia: number;
  /** Spin inertia at each wheel, including parts rigidly attached to it, kg m². */
  readonly wheelInertia: number;
  /** Locked assembly inertia [X,Y,Z] in kg m², zero for a fixed axis. Omit for a fixed stand. */
  readonly housingInertia?: NumericInput;
}

export interface ShaftDrivelineInput {
  /** Entering wheel speeds in rad/s, front left, front right, rear left, rear right. */
  readonly wheelSpeeds: NumericInput;
  /** Applied longitudinal input torque in N m. */
  readonly inputTorque: number;
  /** Torque applied directly to the case [X,Y,Z] in N m, e.g. [0,0,-inputTorque]. */
  readonly housingTorque?: NumericInput;
  /** Signed external spindle loads in N m in the same order. */
  readonly roadTorques: NumericInput;
  /** Optional nonnegative service-brake capacities in wheel order, N m. */
  readonly brakeLimits?: NumericInput;
  readonly differentialLocks?: DifferentialLocks;
  /** Feed back all flexible section states from the previous step. Defaults to zero. */
  readonly flexState?: ShaftFlexState;
}

export interface ShaftDrivelineResult extends ShaftDrivelineTelemetry {
  readonly shaftSpeed: number;
  readonly wheelSpeeds: readonly number[];
  /** Torque reaching each wheel, after any flexible half-shaft. */
  readonly driveTorques: readonly number[];
  /** Signed reactions directly on each wheel if brakeLimits were supplied. */
  readonly brakeTorques?: readonly number[];
}

/** Advance the shaft stand without hidden history. Feed back wheelSpeeds
 * and, for flexible sections, flexState. Clutches are phase independent. */
export function stepShaftDriveline(
  stand: ShaftDrivelineStand,
  input: ShaftDrivelineInput,
  dt: number
): ShaftDrivelineResult {
  fields('shaft stand', stand, [
    'driveline',
    'frontDrive',
    'outputInertia',
    'wheelInertia',
    'housingInertia',
  ]);
  fields('shaft stand input', input, [
    'wheelSpeeds',
    'inputTorque',
    'housingTorque',
    'roadTorques',
    'brakeLimits',
    'differentialLocks',
    'flexState',
  ]);
  scalar('shaft stand dt', dt);
  const speeds = readValue('wheelSpeeds', input.wheelSpeeds, { components: 4, rule: 'finite' }),
    torques = readValue('roadTorques', input.roadTorques, { components: 4, rule: 'finite' });
  const brakes =
    input.brakeLimits === undefined
      ? undefined
      : readValue('brakeLimits', input.brakeLimits, { components: 4, rule: 'nonNegative' });
  const network: ShaftNetwork = {
    ids: ['output'],
    inertias: [scalar('outputInertia', stand.outputInertia)],
    initial: [0],
    clutches: brakes
      ? wheelIds.map((id, i) => ({
          id: 'brake' + i,
          ports: [id, { fixed: true }],
          torqueLimit: brakes[i]!,
        }))
      : [],
    planetaries: [],
  };
  const { links, longitudinal } = assembleDriveline(
    network,
    stand.driveline,
    scalar('frontDrive', stand.frontDrive, 'unitInterval'),
    speeds,
    input.flexState
  );
  const m = createMultibody({
    gravity: [0, 0, 0],
    links: shaftLinks(network, speeds, scalar('wheelInertia', stand.wheelInertia)),
    clutches: network.clutches,
    planetaries: network.planetaries,
  });
  applyDifferentialLocks(m, input.differentialLocks);
  const applied = scalar('inputTorque', input.inputTorque, 'finite');
  const loads = [applied, ...network.ids.slice(1).map(() => 0), ...torques];
  const frame = standHousing(stand.housingInertia, input.housingTorque, applied, torques);
  const housing =
    frame &&
    coupleHousing(frame, dt, network.inertias, longitudinal, stand.wheelInertia, m.velocity, loads);
  const flex = advanceShafts(
    m,
    dt,
    loads,
    links,
    stand.driveline.flexIntegration === 'sampled',
    housing?.mass
  );
  const { report, driveTorques, brakeTorques } = drivelineReactions(m, flex.flex);
  return {
    ...report,
    ...flex,
    ...(brakes && { brakeTorques }),
    ...(housing && { housing: housing.finish(m.velocity) }),
    shaftSpeed: m.velocity[0]!,
    wheelSpeeds: Array.from(m.velocity.subarray(network.ids.length)),
    driveTorques,
  };
}
