/** Ideal synchronous 3D instruments. +Z is forward, +Y up and +X image right. */
import { activeCollider } from './world/handles';
import { quaternionMultiply, quatRotate, speedOfLight } from '@danielsimonjr/mathts-functions';
import type {
  BodyHandle,
  ColliderHandle,
  InteractionGroups,
  NumericInput,
  World,
} from '@danielsimonjr/physjs-core';
import { groupsMatch } from './collision/broadphase';
import {
  bodyPose,
  colliderPose,
  directionToLocal,
  directionToWorld,
  makePose,
  pointToLocal,
  pointToWorld,
  type Pose,
} from './collision/pose';
import { kernelOf } from './collision/shape-kernels';
import { add, cross, dot, scale, sub } from './collision/vector';
import { scalar, vector, fields } from './continuum/common';
import { readScanOptions, readDepthOptions } from './instrument-options';
import { velocityAtPoint } from './dynamics/actions';
import { getLinearVelocity, getAngularVelocity } from './world/bodies';
import { readValue } from './world/validate';

/** Pose of an instrument relative to its host. */
export interface InstrumentMount {
  readonly body: BodyHandle;
  /** Origin in body coordinates, metres. */
  readonly offset?: NumericInput;
  /** Rotation from instrument coordinates to body coordinates, wxyz. */
  readonly rotation?: NumericInput;
}

function localPose(world: World, mount: InstrumentMount): Pose {
  if (world.dims !== 3) throw new RangeError('Instruments require a 3D world');
  fields('mount', mount, ['body', 'offset', 'rotation']);
  const offset = mount.offset === undefined ? [0, 0, 0] : vector('offset', mount.offset);
  const rotation =
    mount.rotation === undefined
      ? [1, 0, 0, 0]
      : readValue('rotation', mount.rotation, { components: 4, rule: 'finite' });
  return makePose(offset, rotation);
}

function compose(parent: Pose, local: Pose): Pose {
  return makePose(
    pointToWorld(parent, local.position),
    quaternionMultiply([...parent.rotation], [...local.rotation])
  );
}

/** Sensor pose in world coordinates, including the fixed mount transform. */
export function instrumentPose(world: World, mount: InstrumentMount): Pose {
  const local = localPose(world, mount);
  return compose(bodyPose(world, mount.body), local);
}

/** Inertial measurement for one sample. */
export interface ImuSample {
  readonly time: number;
  readonly interval: number;
  /** Specific force in instrument axes, m/s². */
  readonly accelerometer: number[];
  /** Angular velocity in instrument axes, rad/s. */
  readonly gyroscope: number[];
}

/** State of an inertial measurement unit. */
export interface Imu {
  readonly world: World;
  readonly body: BodyHandle;
  readonly local: Pose;
  time: number;
  velocity: number[];
  spin: number[];
}

/** Seed the finite difference at the current world time. Recreate after restoring a snapshot. */
export function createImu(world: World, mount: InstrumentMount): Imu {
  const local = localPose(world, mount);
  return {
    world,
    body: mount.body,
    local,
    time: world.time,
    velocity: getLinearVelocity(world, mount.body),
    spin: getAngularVelocity(world, mount.body),
  };
}

/** Average COM and angular accelerations over the interval, using the current lever arm and spin. */
export function readImu(imu: Imu): ImuSample {
  const { world, body, local } = imu;
  const interval = scalar('elapsed simulation time', world.time - imu.time);
  const parent = bodyPose(world, body);
  const pose = compose(parent, local);
  const r = directionToWorld(parent, local.position);
  const velocity = getLinearVelocity(world, body),
    spin = getAngularVelocity(world, body);
  const acceleration = scale(sub(velocity, imu.velocity), 1 / interval);
  const angular = scale(sub(spin, imu.spin), 1 / interval);
  // Rigid point acceleration a + α × r + ω × (ω × r).
  const lever = add(cross(angular, r), cross(spin, cross(spin, r)));
  const specific = sub(add(acceleration, lever), Array.from(world.gravity));
  const accelerometer = vector('specific force', directionToLocal(pose, specific));
  const gyroscope = directionToLocal(pose, spin);
  imu.time = world.time;
  imu.velocity = velocity;
  imu.spin = spin;
  return { time: world.time, interval, accelerometer, gyroscope };
}

/** Ray sampling settings for a scan. */
export interface ScanOptions {
  /** In radians from +Z toward +X, one entry per column. */
  readonly azimuths: NumericInput;
  /** In radians above the XZ plane, one entry per row. Defaults to [0]. */
  readonly elevations?: NumericInput;
  readonly minRange?: number;
  readonly maxRange: number;
  readonly groups?: InteractionGroups;
}

/** Radar sampling and detection settings. */
export interface RadarOptions extends ScanOptions {
  /** Transmit frequency in Hz for the monostatic Doppler approximation. */
  readonly carrierHz: number;
}

/** Measurement along a lidar ray. */
export interface LidarReturn {
  readonly body: BodyHandle;
  readonly collider: ColliderHandle;
  readonly range: number;
  /** Hit position relative to the instrument, in instrument axes. */
  readonly point: number[];
  /** Surface normal in instrument axes. */
  readonly normal: number[];
}

/** Radar measurement of a detected target. */
export interface RadarReturn extends LidarReturn {
  /** Target material point velocity minus instrument velocity, expressed in instrument axes. */
  readonly relativeVelocity: number[];
  /** Range rate in m/s, positive for recession. */
  readonly radialVelocity: number;
  /** Shift in Hz, positive for approach. */
  readonly dopplerHz: number;
}

/** Measurements collected in one sensor scan. */
export interface ScanFrame<T> {
  readonly time: number;
  readonly width: number;
  readonly height: number;
  /** Row-major, one entry per beam. Missing or out-of-range returns are undefined. */
  readonly returns: (T | undefined)[];
}

// Cache the common origin and relative orientations for a whole frame. Use
// the same local ray kernels and nearest-hit ordering as world.raycast.
function prepare(world: World, mount: InstrumentMount, groups?: InteractionGroups) {
  const pose = instrumentPose(world, mount);
  const targets = Array.from(world.colliders.byHandle)
    .filter(
      ([, c]) =>
        c.body !== mount.body &&
        !c.sensor &&
        activeCollider(world, c) &&
        (!groups || groupsMatch(groups, c.collisionGroups))
    )
    .sort(([a], [b]) => a - b)
    .map(([collider, c]) => {
      const target = colliderPose(world, c);
      const transform = makePose(
        pointToLocal(target, pose.position),
        quaternionMultiply([...target.inverse], [...pose.rotation])
      );
      return { body: c.body, collider, shape: c.shape, kernel: kernelOf(c.shape), transform };
    });
  // The generated MathTS kernel reuses one local direction across the frame.
  const localDirection = [0, 0, 0];
  function ray(direction: number[], limit: number) {
    let best:
      | {
          body: BodyHandle;
          collider: ColliderHandle;
          range: number;
          normal: number[];
          transform: Pose;
        }
      | undefined;
    for (const { body, collider, shape, kernel, transform } of targets) {
      quatRotate(localDirection, transform.rotation, direction);
      const hit = kernel.raycast(shape, transform.position, localDirection);
      if (hit && hit.t <= limit && (!best || hit.t < best.range))
        best = { body, collider, range: hit.t, normal: hit.normal, transform };
    }
    return best;
  }
  return { pose, ray };
}

function scan<T>(
  world: World,
  mount: InstrumentMount,
  options: ReturnType<typeof readScanOptions>,
  map: (hit: LidarReturn, direction: number[], pose: Pose) => T
): ScanFrame<T> {
  const { azimuths: az, elevations: el, minRange, maxRange, groups } = options;
  const { pose, ray } = prepare(world, mount, groups);
  const returns: (T | undefined)[] = [];
  for (const e of el)
    for (const a of az) {
      const direction = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
      const hit = ray(direction, maxRange);
      // Blind-zone occluders still block the beam.
      if (!hit || hit.range < minRange) {
        returns.push(undefined);
        continue;
      }
      const { body, collider, range } = hit;
      const point = scale(direction, range);
      const normal = directionToLocal(hit.transform, hit.normal);
      returns.push(map({ body, collider, range, point, normal }, direction, pose));
    }
  return { time: world.time, width: az.length, height: el.length, returns };
}

/** Cast the lidar scan rays and collect their returns. */
export function scanLidar(
  world: World,
  mount: InstrumentMount,
  options: ScanOptions
): ScanFrame<LidarReturn> {
  return scan(world, mount, readScanOptions(options, false), (hit) => hit);
}

/** Sample the scene for radar returns. */
export function scanRadar(
  world: World,
  mount: InstrumentMount,
  options: RadarOptions
): ScanFrame<RadarReturn> {
  const config = readScanOptions(options, true);
  const carrier = options.carrierHz;
  const c = speedOfLight.toNumeric('m/s');
  if (typeof c !== 'number') throw new TypeError('Expected speed of light in m/s');
  let receiver: number[] | undefined;
  return scan(world, mount, config, (hit, direction, pose) => {
    receiver ??= velocityAtPoint(world, mount.body, pose.position);
    const target = velocityAtPoint(world, hit.body, pointToWorld(pose, hit.point));
    const relativeVelocity = directionToLocal(pose, sub(target, receiver));
    const radialVelocity = dot(direction, relativeVelocity);
    const dopplerHz = scalar('Doppler shift', ((-2 * radialVelocity) / c) * carrier, 'finite');
    return { ...hit, relativeVelocity, radialVelocity, dopplerHz };
  });
}

/** Projection and range settings for a depth image. */
export interface DepthOptions {
  readonly width: number;
  readonly height: number;
  /** Vertical field of view, radians. */
  readonly verticalFov: number;
  /** Axial clipping distances in metres. */
  readonly near?: number;
  readonly far: number;
  readonly groups?: InteractionGroups;
}

/** Depth measurements for one image. */
export interface DepthFrame {
  readonly time: number;
  readonly width: number;
  readonly height: number;
  /** Row-major optical-axis distance in metres. Missing pixels are Infinity. */
  readonly depth: Float64Array;
  /** Corresponding collider handles, -1 for missed rays. */
  readonly colliders: Float64Array;
}

/** Ideal square pixels, centred principal point, top-left first. */
export function captureDepth(
  world: World,
  mount: InstrumentMount,
  options: DepthOptions
): DepthFrame {
  const { width, height, verticalFov, near, far, groups } = readDepthOptions(options);
  const { ray } = prepare(world, mount, groups);
  const depth = new Float64Array(width * height).fill(Infinity);
  const colliders = new Float64Array(width * height).fill(-1);
  const pitch = (2 * Math.tan(verticalFov / 2)) / height;
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const x = (col + 0.5 - width / 2) * pitch,
        y = (height / 2 - row - 0.5) * pitch;
      const z = 1 / Math.hypot(x, y, 1);
      const hit = ray([x * z, y * z, z], far / z);
      if (!hit || hit.range * z < near) continue;
      const pixel = row * width + col;
      depth[pixel] = hit.range * z;
      colliders[pixel] = hit.collider;
    }
  return { time: world.time, width, height, depth, colliders };
}
