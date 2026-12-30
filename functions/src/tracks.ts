import {
  COMBINE_RULES,
  type CombineRule,
  type BodyHandle,
  type World,
} from '@danielsimonjr/physjs-core';
import {
  bodyPose,
  colliderPose,
  directionToWorld,
  directionToLocal,
  pointToWorld,
  type Pose,
} from './collision/pose';
import { raycast } from './collision/queries';
import { add, cross, dot, neg, scale, sub, unit } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { COMBINERS } from './dynamics/solver';
import { PendingLoads, requireEnabledChassis } from './dynamics/pending-loads';
import { velocityAtPoint } from './dynamics/actions';
import {
  trackDifferential,
  type TrackDifferentialTelemetry,
  type TrackDrivelineOptions,
} from './track-differential';
import {
  createMappedPowertrain,
  previewPowertrain,
  type MappedPowertrain,
  type PowertrainInput,
  type PowertrainTelemetry,
} from './vehicle-powertrain';
import { getBodyType, getMass } from './world/bodies';
import {
  applySoil,
  previewSoil,
  soilPressureAt,
  soilSample,
  type Soil,
  type SoilContact,
} from './soil';

/** Two parallel tracks in chassis coordinates, +Y up and +Z forward. */
export interface TrackedVehicleOptions {
  /** Separation of left and right centrelines in metres. */
  readonly track: number;
  /** Length of each straight run between equal end sprockets. */
  readonly wheelbase: number;
  readonly anchorY: number;
  readonly radius: number;
  readonly width: number;
  /** Number of equal-pitch shoes around one complete loop. */
  readonly shoeCount: number;
  readonly restLength: number;
  /** Stiffness and damping of one complete side in N/m and N s/m. */
  readonly stiffness: number;
  readonly damping: number;
  readonly friction: number;
  /** Optional rule combining track friction with rigid surface friction. */
  readonly frictionRule?: CombineRule;
  /** Longitudinal and lateral resistance per side, in N s/m of slip. */
  readonly longitudinal: number;
  readonly lateral: number;
  /** Equivalent inertia of each belt and driveline at the sprocket, kg m². */
  readonly inertia: number;
  /** Per-side drive rating. A mapped powertrain supplies torque independently of this rating. */
  readonly maxDriveTorque: number;
  /** Optional shared limited-slip differential in place of independent drive commands. */
  readonly driveline?: TrackDrivelineOptions;
  readonly maxBrakeTorque: number;
}

/** Inputs for driving a tracked vehicle. */
export interface TrackedVehicleInput {
  /** Signed drive in [-1,1], or mapped engine throttle in [0,1]. */
  readonly throttle: number;
  /** Signed differential command in [-1,1]. Positive turns toward +X. */
  readonly steering: number;
  /** With a shared driveline, reverse inner torque beyond half steering. */
  readonly gyration?: boolean;
  /** Mapped powertrain only. Defaults to automatic forward. */
  readonly gear?: PowertrainInput['gear'];
  /** Common and additional left/right brake fractions, each in [0,1]. */
  readonly brake?: number;
  readonly leftBrake?: number;
  readonly rightBrake?: number;
}

/** Side of a tracked vehicle. */
export type TrackSide = 'left' | 'right';
/** State of one track. */
export interface TrackState {
  /** Signed total belt travel in metres. Positive moves the lower run rearward. */
  distance: number;
  /** Signed sprocket speed in rad/s. */
  angularVelocity: number;
}
/** Vehicle with a track on each side. */
export interface TrackedVehicle {
  readonly chassis: BodyHandle;
  readonly options: TrackedVehicleOptions;
  readonly pitch: number;
  readonly loopLength: number;
  readonly left: TrackState;
  readonly right: TrackState;
  /** Last sampled mean sprocket speed in rad/s and the mapped transmission history. */
  readonly powertrain?: MappedPowertrain & { feedbackSpeed: number };
  time: number;
}

/** Pose of an individual track shoe. */
export interface TrackShoePose {
  readonly index: number;
  /** Unloaded centre, tangent for positive travel and outward normal, in chassis coordinates. */
  readonly position: number[];
  readonly tangent: number[];
  readonly normal: number[];
}

/** Contact of a track with the terrain. */
export interface TrackContact {
  readonly index: number;
  /** Length of this shoe on the straight lower run. */
  readonly length: number;
  /** Rigid support, or undefined for a deformable-soil footprint. */
  readonly support: BodyHandle | undefined;
  readonly point: number[];
  readonly normal: number[];
  readonly compression: number;
  readonly normalLoad: number;
  /** Belt speed minus relative forward speed in m/s. */
  readonly slip: number;
  /** Lateral speed of the chassis relative to the ground, in m/s. */
  readonly lateralSpeed: number;
  readonly traction: number;
  readonly force: number[];
  /** Resultant moment on the chassis about its centre of mass in N m. */
  readonly torque: number[];
}

/** Measurements from one track. */
export interface TrackTelemetry extends TrackState {
  readonly speed: number;
  readonly driveTorque: number;
  /** Signed torque actually applied by the brakes. */
  readonly brakeTorque: number;
  readonly traction: number;
  readonly normalLoad: number;
  readonly contacts: readonly TrackContact[];
}

/** Combined measurements for a tracked vehicle. */
export interface TrackedVehicleTelemetry {
  readonly left: TrackTelemetry;
  readonly right: TrackTelemetry;
  readonly differential?: TrackDifferentialTelemetry;
  readonly powertrain?: PowertrainTelemetry;
}

function chassisMass(world: World, chassis: BodyHandle) {
  if (world.dims !== 3 || getBodyType(world, chassis) !== 'dynamic')
    throw new RangeError('expected a dynamic 3D chassis');
  return scalar('chassis mass', getMass(world, chassis));
}

/** Create two independent sprocket states and a detached suspension configuration. */
export function createTrackedVehicle(
  world: World,
  chassis: BodyHandle,
  options: TrackedVehicleOptions
): TrackedVehicle {
  chassisMass(world, chassis);
  const positive = [
    'track',
    'wheelbase',
    'radius',
    'width',
    'restLength',
    'stiffness',
    'inertia',
  ] as const;
  const nonnegative = [
    'damping',
    'friction',
    'longitudinal',
    'lateral',
    'maxDriveTorque',
    'maxBrakeTorque',
  ] as const;
  fields('tracked vehicle', options, [
    ...positive,
    ...nonnegative,
    'anchorY',
    'shoeCount',
    'frictionRule',
    'driveline',
  ]);
  const drive = options.driveline;
  let powertrain: TrackedVehicle['powertrain'];
  if (drive !== undefined) {
    fields('track driveline', drive, ['maxBias', 'powertrain']);
    if (scalar('maximum bias', drive.maxBias) < 1)
      throw new RangeError('expected maximum bias of at least one');
    if (drive.powertrain !== undefined) {
      const p = createMappedPowertrain(drive.powertrain);
      if (p.options.automatic.clutchTorque !== undefined)
        throw new RangeError('track differential requires a massless powertrain');
      powertrain = { ...p, feedbackSpeed: 0 };
    }
  }
  if (options.frictionRule !== undefined && !COMBINE_RULES.includes(options.frictionRule))
    throw new RangeError('unknown track friction rule');
  for (const key of positive) scalar(key, options[key]);
  for (const key of nonnegative) scalar(key, options[key], 'nonNegative');
  scalar('anchorY', options.anchorY, 'finite');
  if (options.width > options.track) throw new RangeError('track widths overlap');
  if (!Number.isSafeInteger(options.shoeCount) || options.shoeCount < 4)
    throw new RangeError('expected at least four shoes per loop');
  const loopLength = scalar('loop length', 2 * (options.wheelbase + Math.PI * options.radius));
  const pitch = scalar('shoe pitch', loopLength / options.shoeCount);
  const pose = bodyPose(world, chassis);
  const forward = directionToWorld(pose, [0, 0, 1]);
  const initial = (x: number): TrackState => {
    const point = pointToWorld(pose, [x, options.anchorY - options.restLength - options.radius, 0]);
    const speed = dot(velocityAtPoint(world, chassis, point), forward);
    return {
      distance: 0,
      angularVelocity: scalar('initial track speed', speed / options.radius, 'finite'),
    };
  };
  return {
    chassis,
    options: Object.freeze({
      ...options,
      ...(drive && {
        driveline: Object.freeze({
          maxBias: drive.maxBias,
          ...(powertrain && { powertrain: powertrain.options }),
        }),
      }),
    }),
    ...(powertrain && { powertrain }),
    loopLength,
    pitch,
    left: initial(-options.track / 2),
    right: initial(options.track / 2),
    time: 0,
  };
}

function shoes(vehicle: TrackedVehicle, side: TrackSide) {
  if (side !== 'left' && side !== 'right') throw new RangeError('invalid track side');
  const { pitch, loopLength, options: o } = vehicle;
  const phase = scalar('track distance', vehicle[side].distance, 'finite') % loopLength;
  const x = ((side === 'left' ? -1 : 1) * o.track) / 2;
  return Array.from({ length: o.shoeCount }, (_, index) => {
    const s = ((index + 0.5) * pitch + phase) % loopLength;
    return { index, x, s: s < 0 ? s + loopLength : s };
  });
}

/** Labelled shoe centres along two straight runs and two semicircular wraps. */
export function trackShoePoses(vehicle: TrackedVehicle, side: TrackSide): TrackShoePose[] {
  const { radius: r, wheelbase: l, anchorY, restLength } = vehicle.options;
  const hub = anchorY - restLength;
  const arc = Math.PI * r;
  return shoes(vehicle, side).map(({ index, x, s }) => {
    let y: number, z: number, angle: number;
    if (s < l) {
      y = hub - r;
      z = l / 2 - s;
      angle = 0;
    } else if (s < l + arc) {
      angle = (s - l) / r;
      y = hub - r * Math.cos(angle);
      z = -l / 2 - r * Math.sin(angle);
    } else if (s < 2 * l + arc) {
      angle = Math.PI;
      y = hub + r;
      z = s - l - arc - l / 2;
    } else {
      angle = Math.PI + (s - 2 * l - arc) / r;
      y = hub - r * Math.cos(angle);
      z = l / 2 - r * Math.sin(angle);
    }
    return {
      index,
      position: [x, y, z],
      tangent: [0, Math.sin(angle), -Math.cos(angle)],
      normal: [0, -Math.cos(angle), -Math.sin(angle)],
    };
  });
}

interface Patch {
  index: number;
  x: number;
  z: number;
  length: number;
}

/** Clip each shoe to the lower run, including the one straddling the loop seam. */
function patches(v: TrackedVehicle, side: TrackSide): Patch[] {
  const half = v.pitch / 2,
    l = v.options.wheelbase;
  const out: Patch[] = [];
  for (const { s, x, index } of shoes(v, side)) {
    const mid = s > v.loopLength - half ? s - v.loopLength : s;
    const a = Math.max(0, mid - half),
      b = Math.min(l, mid + half);
    if (b - a > Number.EPSILON * v.loopLength)
      out.push({ index, x, z: (l - a - b) / 2, length: b - a });
  }
  return out;
}

interface RayPatch extends Patch {
  support: BodyHandle;
  point: number[];
  normal: number[];
  forward: number[];
  lateral: number[];
  compression: number;
  normalLoad: number;
  speed: number;
  lateralSpeed: number;
  slope: number;
  sideLoad: number;
  capacity: number;
}

function rayPatch(
  world: World,
  v: TrackedVehicle,
  pose: Pose,
  p: Patch,
  mass: number,
  dt: number
): RayPatch | undefined {
  const { options: o, chassis } = v;
  const down = directionToWorld(pose, [0, -1, 0]);
  const origin = pointToWorld(pose, [p.x, o.anchorY, p.z]);
  const reach = o.radius + o.restLength;
  const hit = raycast(world, origin, down, reach, { excludeBody: chassis, excludeSensors: true });
  if (!hit || dot(down, hit.normal) >= -1e-6) return;
  const normal = [...hit.normal],
    point = [...hit.point];
  const lateral = unit(cross(normal, directionToWorld(pose, [0, 0, 1])), 1e-9);
  if (!lateral) return;
  const forward = cross(lateral, normal);
  const relative = sub(
    velocityAtPoint(world, chassis, point),
    velocityAtPoint(world, hit.body, point)
  );
  const compression = Math.min(o.restLength, Math.max(0, reach - hit.distance));
  const share = p.length / o.wheelbase;
  const normalLoad = scalar(
    'normal load',
    share * Math.max(0, o.stiffness * compression - o.damping * dot(relative, normal)),
    'nonNegative'
  );
  // The conveyor's normal component cannot compress the suspension.
  const surface = world.colliders.byHandle.get(hit.collider)!;
  const tangentVelocity = surface.surfaceVelocity
    ? sub(relative, directionToWorld(colliderPose(world, surface), surface.surfaceVelocity))
    : relative;
  const lateralSpeed = dot(tangentVelocity, lateral);
  const rank = (rule?: CombineRule) => (rule === undefined ? -1 : COMBINE_RULES.indexOf(rule));
  const rule = COMBINE_RULES[Math.max(rank(o.frictionRule), rank(surface.combine?.friction))];
  const friction = rule ? COMBINERS[rule](o.friction, surface.friction) : o.friction;
  // Bound explicit slip damping by the two translating masses per time step.
  const cap = 0.5 / (dt * (1 / mass + 1 / getMass(world, hit.body)));
  return {
    ...p,
    support: hit.body,
    point,
    normal,
    forward,
    lateral,
    compression,
    normalLoad,
    speed: dot(tangentVelocity, forward),
    lateralSpeed,
    slope: share * Math.min(cap, o.longitudinal),
    sideLoad: -share * Math.min(cap, o.lateral) * lateralSpeed,
    capacity: scalar('track grip', friction * normalLoad, 'nonNegative'),
  };
}

function traction(p: RayPatch, speed: number) {
  const drive = p.slope * (speed - p.speed);
  const demand = Math.hypot(drive, p.sideLoad);
  const limit = demand > p.capacity ? p.capacity / demand : 1;
  return { longitudinal: drive * limit, side: p.sideLoad * limit };
}

interface TrackDrive {
  input: TrackedVehicleInput;
  differential?: TrackDifferentialTelemetry;
  powertrain?: PowertrainTelemetry;
}

// Sample just once before either belt advances. Each terrain trial sees the
// same torques, and a rejected trial cannot advance the gearbox or engine.
function previewDrive(v: TrackedVehicle, input: TrackedVehicleInput, dt: number): TrackDrive {
  const drive = v.options.driveline;
  if (!drive) return { input };
  const p = v.powertrain;
  const powertrain =
    p &&
    previewPowertrain(
      p,
      {
        throttle: input.throttle,
        gear: input.gear === undefined ? 'auto' : input.gear,
        speed: p.feedbackSpeed,
      },
      dt
    );
  const differential = trackDifferential({
    maxBias: drive.maxBias,
    leftSpeed: v.left.angularVelocity,
    rightSpeed: v.right.angularVelocity,
    torque: powertrain?.outputTorque ?? input.throttle * v.options.maxDriveTorque * 2,
    steering: input.steering,
    ...(input.gyration !== undefined && { gyration: input.gyration }),
  });
  return { input, differential, ...(powertrain && { powertrain }) };
}

/** The longitudinal force is monotone in belt speed even after combined slip clipping.
 * Solve the implicit scalar torque balance, including a brake that can hold at zero.
 */
function sprocket(
  v: TrackedVehicle,
  side: TrackSide,
  drive: TrackDrive,
  dt: number,
  rays: RayPatch[],
  extraForce = 0
) {
  const o = v.options;
  const { input, differential } = drive;
  const turn = side === 'left' ? input.steering : -input.steering;
  const driveTorque = differential
    ? side === 'left'
      ? differential.leftTorque
      : differential.rightTorque
    : o.maxDriveTorque * Math.max(-1, Math.min(1, input.throttle + turn));
  const additional = side === 'left' ? input.leftBrake : input.rightBrake;
  const brakeLimit = o.maxBrakeTorque * Math.min(1, (input.brake ?? 0) + (additional ?? 0));
  const initial = scalar('angular velocity', v[side].angularVelocity, 'finite');
  const balance = (w: number) => {
    let load = extraForce;
    for (const p of rays) load += traction(p, w * o.radius).longitudinal;
    return (o.inertia * (w - initial)) / dt - driveTorque + o.radius * load;
  };
  const hold = scalar('holding torque', balance(0), 'finite');
  const brakeTorque = Math.max(-brakeLimit, Math.min(brakeLimit, hold));
  let angularVelocity = 0;
  if (brakeTorque !== hold) {
    let a = 0,
      b = scalar('free angular velocity', ((brakeTorque - hold) * dt) / o.inertia, 'finite');
    if (rays.length)
      for (let i = 0; i < 52; i++) {
        const mid = 0.5 * (a + b);
        if ((balance(mid) - brakeTorque) * Math.sign(b) > 0) b = mid;
        else a = mid;
      }
    angularVelocity = b;
  }
  const speed = scalar('track speed', o.radius * angularVelocity, 'finite');
  const distance = scalar('track distance', v[side].distance + speed * dt, 'finite');
  return { angularVelocity, speed, distance, driveTorque, brakeTorque };
}

function report(
  v: TrackedVehicle,
  pose: Pose,
  side: TrackSide,
  drive: TrackDrive,
  dt: number,
  rays: RayPatch[],
  soilContacts: TrackContact[]
): TrackTelemetry {
  const extra = soilContacts.reduce((sum, p) => sum + p.traction, 0);
  const state = sprocket(v, side, drive, dt, rays, extra);
  const contacts = rays.map((p): TrackContact => {
    const { longitudinal, side } = traction(p, state.speed);
    const force = add(
      scale(p.normal, p.normalLoad),
      add(scale(p.forward, longitudinal), scale(p.lateral, side))
    );
    return {
      index: p.index,
      length: p.length,
      support: p.support,
      point: p.point,
      normal: p.normal,
      compression: p.compression,
      normalLoad: p.normalLoad,
      slip: state.speed - p.speed,
      lateralSpeed: p.lateralSpeed,
      traction: longitudinal,
      force: vector('shoe force', force),
      torque: cross(sub(p.point, pose.position), force),
    };
  });
  contacts.push(...soilContacts);
  return {
    ...state,
    contacts,
    traction: scalar(
      'track traction',
      contacts.reduce((sum, c) => sum + c.traction, 0),
      'finite'
    ),
    normalLoad: scalar(
      'track normal load',
      contacts.reduce((sum, c) => sum + c.normalLoad, 0),
      'nonNegative'
    ),
  };
}

interface SoilShoe extends Patch {
  side: TrackSide;
  center: number[];
  compression: number;
}

/** At the shoe centre, solve for the two springs in series. The soil batch
 * subsequently integrates the pressure across the whole clipped shoe. */
function soilShoe(
  world: World,
  v: TrackedVehicle,
  pose: Pose,
  p: Patch,
  side: TrackSide,
  soil: Soil,
  ray: RayPatch | undefined
): SoilShoe | undefined {
  const o = v.options;
  const center = [p.x, o.anchorY - o.restLength - o.radius, p.z];
  const point = pointToWorld(pose, center);
  const sample = soilSample(soil, point[0]!, point[2]!);
  const up = directionToWorld(pose, [0, 1, 0]);
  const vertical = up[1]!;
  if (!sample || vertical <= 1e-6) return;
  const rest = sample.height + sample.sinkage;
  if (ray && ray.point[1]! >= rest - sample.rut) return;
  const speed = velocityAtPoint(world, v.chassis, point)[1]!;
  let lo = 0,
    hi = o.restLength;
  const depth = rest - point[1]!;
  if (depth <= sample.rut) hi = 0;
  for (let i = 0; i < 40 && hi > lo; i++) {
    const mid = (lo + hi) / 2;
    const pressure = soilPressureAt(
      soil,
      point[0]!,
      point[2]!,
      depth - vertical * mid,
      o.width,
      speed
    )!;
    // Project patch area into XZ and vertical support onto the suspension axis.
    const force = pressure * o.width * o.wheelbase * vertical * vertical;
    const spring = Math.max(0, o.stiffness * mid - o.damping * speed * vertical);
    if (force > spring) lo = mid;
    else hi = mid;
  }
  center[1]! += hi;
  return { ...p, side, center, compression: hi };
}

const sides = ['left', 'right'] as const;

/** Solve the two scalar belt speeds together. Trial batches leave both the
 * soil and body untouched. Only the accepted footprint batch advances time. */
function soilLoads(
  world: World,
  v: TrackedVehicle,
  drive: TrackDrive,
  pose: Pose,
  soil: Soil,
  dt: number,
  shoes: SoilShoe[],
  rays: Record<TrackSide, RayPatch[]>
) {
  const heading = directionToWorld(pose, [0, 0, 1]);
  const forward = unit([heading[0]!, 0, heading[2]!]) ?? [0, 0, 1];
  const lateral = cross([0, 1, 0], forward);
  const reverse = directionToLocal(pose, neg(forward));
  const speed = { left: 0, right: 0 };
  const footprints = () =>
    shoes.map((p) => ({
      center: p.center,
      body: v.chassis,
      width: v.options.width,
      length: p.length,
      velocity: scale(reverse, speed[p.side]),
    }));

  // For monotone shear, speed - speedFromTorque(speed) is increasing
  // with slope at least one. Its first fixed-point iterate brackets zero.
  const previous = { left: 0, right: 0 },
    residual = { left: 0, right: 0 };
  const lower = { left: 0, right: 0 },
    upper = { left: 0, right: 0 };
  let result: SoilContact[] = [];
  for (let i = 0; shoes.length; i++) {
    if (i === 64) throw new RangeError('soil and belt speeds did not converge');
    const forces = { left: 0, right: 0 };
    result = previewSoil(world, soil, footprints(), dt);
    for (const [index, c] of result.entries()) forces[shoes[index]!.side] += dot(c.force, forward);
    let done = true;
    for (const side of sides) {
      const x = speed[side];
      const error = x - sprocket(v, side, drive, dt, rays[side], forces[side]).speed;
      if (Math.abs(error) < 1e-11 * Math.max(1, Math.abs(x))) continue;
      done = false;
      if (i === 0) {
        speed[side] = -error;
        lower[side] = Math.min(0, -error);
        upper[side] = Math.max(0, -error);
      } else {
        if (error > 0) upper[side] = x;
        else lower[side] = x;
        // Safeguard the secant step with bisection for steep shear laws.
        const slope = (error - residual[side]) / (x - previous[side]);
        const trial = x - error / slope;
        speed[side] =
          i < 10 && trial > lower[side] && trial < upper[side]
            ? trial
            : (lower[side] + upper[side]) / 2;
      }
      previous[side] = x;
      residual[side] = error;
    }
    if (done) break;
  }
  const contacts: Record<TrackSide, TrackContact[]> = { left: [], right: [] };
  for (const [i, c] of result.entries()) {
    if (!c.area) continue;
    const p = shoes[i]!;
    const velocity = velocityAtPoint(world, v.chassis, c.point);
    contacts[p.side].push({
      index: p.index,
      length: p.length,
      support: undefined,
      compression: p.compression,
      point: c.point,
      normal: c.normal,
      normalLoad: c.normalForce,
      slip: speed[p.side] - dot(velocity, forward),
      lateralSpeed: dot(velocity, lateral),
      traction: dot(c.force, forward),
      force: c.force,
      torque: c.torque,
    });
  }
  return { contacts, footprints: footprints(), result };
}

/**
 * Validate the complete sequence of pending loads before committing any
 * terrain changes, including moments on a displaced or moving support.
 */
function prepareLoads(
  world: World,
  chassis: BodyHandle,
  telemetry: TrackedVehicleTelemetry,
  soilContacts: readonly SoilContact[]
) {
  const rigid = new PendingLoads(world);
  // applySoil integrates distributed shear torques about the chassis,
  // which may differ from a point force at the pressure centroid.
  for (const contact of soilContacts)
    if (contact.normalForce) rigid.account(chassis, contact.force, contact.torque);
  for (const side of sides) {
    for (const { support, normalLoad, point, force, torque } of telemetry[side].contacts) {
      if (support === undefined || !normalLoad) continue;
      rigid.add(chassis, force, torque);
      if (getBodyType(world, support) === 'dynamic') rigid.atPoint(support, neg(force), point);
    }
  }
  return rigid;
}

/** Advance the belts and add loads to the rigid world once before each matching step. */
export function applyTrackedVehicle(
  world: World,
  v: TrackedVehicle,
  input: TrackedVehicleInput,
  dt: number,
  soil?: Soil
): TrackedVehicleTelemetry {
  requireEnabledChassis(world, v.chassis);
  const mass = chassisMass(world, v.chassis);
  scalar('dt', dt);
  const time = scalar('track time', v.time + dt, 'finite');
  fields('track input', input, [
    'throttle',
    'steering',
    'brake',
    'leftBrake',
    'rightBrake',
    ...(v.options.driveline ? ['gyration'] : []),
    ...(v.powertrain ? ['gear'] : []),
  ]);
  for (const key of ['throttle', 'steering'] as const)
    if (Math.abs(scalar(key, input[key], 'finite')) > 1)
      throw new RangeError('expected signed input in [-1,1]');
  for (const key of ['brake', 'leftBrake', 'rightBrake'] as const)
    if (input[key] !== undefined) scalar(key, input[key], 'unitInterval');
  const pose = bodyPose(world, v.chassis);
  const drive = previewDrive(v, input, dt);
  const rays: Record<TrackSide, RayPatch[]> = { left: [], right: [] };
  const shoes: SoilShoe[] = [];
  for (const side of sides) {
    scalar('angular velocity', v[side].angularVelocity, 'finite');
    for (const p of patches(v, side)) {
      const ray = rayPatch(world, v, pose, p, mass, dt);
      const pad = soil && soilShoe(world, v, pose, p, side, soil, ray);
      if (pad) shoes.push(pad);
      else if (ray) rays[side].push(ray);
    }
  }
  const terrain = soil && soilLoads(world, v, drive, pose, soil, dt, shoes, rays);
  const solve = (side: TrackSide) =>
    report(v, pose, side, drive, dt, rays[side], terrain?.contacts[side] ?? []);
  const { differential, powertrain } = drive;
  const telemetry = {
    left: solve('left'),
    right: solve('right'),
    ...(differential && { differential }),
    ...(powertrain && { powertrain }),
  };
  const rigid = prepareLoads(world, v.chassis, telemetry, terrain?.result ?? []);
  if (soil && terrain) applySoil(world, soil, terrain.footprints, dt);
  rigid.commit();
  for (const side of sides) {
    const result = telemetry[side];
    v[side].distance = result.distance;
    v[side].angularVelocity = result.angularVelocity;
  }
  if (v.powertrain && powertrain && differential) {
    v.powertrain.state = powertrain.state;
    v.powertrain.feedbackSpeed = differential.speed;
  }
  v.time = time;
  return telemetry;
}

export * from './articulated-track';
export * from './track-drive';
export * from './track-differential';
export * from './track-ground';
