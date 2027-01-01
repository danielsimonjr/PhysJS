/** Clocked acquisition. A stream captures the current world once, never backfills an unseen pose. */
import type { NumericInput, World } from '@danielsimonjr/physjs-core';
import { scale } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import {
  captureDepth,
  createImu,
  readImu,
  scanLidar,
  scanRadar,
  type DepthFrame,
  type DepthOptions,
  type ImuSample,
  type InstrumentMount,
  type LidarReturn,
  type RadarOptions,
  type RadarReturn,
  type ScanFrame,
  type ScanOptions,
} from './instruments';
import { readDepthOptions, readScanOptions } from './instrument-options';
import {
  validateGnssReference,
  readGnss,
  readMagnetometer,
  type GnssReference,
  type GnssSample,
  type MagnetometerSample,
} from './navigation';
import {
  readGnssSignal,
  validateGnssSignalOptions,
  type GnssSignalOptions,
  type GnssSignalSample,
} from './gnss-signals';
import { validateMagneticInterference, type MagneticInterference } from './magnetic-interference';
import {
  geomagneticField,
  readGeomagneticField,
  type GeographicMagneticField,
} from './geomagnetic';
import { channel, errors, type Channel, type SensorNoise } from './sensor-noise';
import { requireSlot } from './world/handles';
import { checksum, decodeEnvelope, encodeEnvelope } from './world/snapshot';

export type { SensorNoise };

interface Timing {
  readonly id: string;
  readonly mount: InstrumentMount;
  /** Acquisition frequency, Hz. The first deadline is one period after creation. */
  readonly rateHz: number;
  /** Delay in simulation seconds after actual capture. Default zero. */
  readonly lag?: number;
  /** Maximum retained packets, including those still in transit. Default 16. */
  readonly capacity?: number;
  /** Unsigned 32-bit seed. Defaults to the one-based stream index. */
  readonly seed?: number;
}

/** Configuration for a sensor in the acquisition schedule. */
export type SensorDescriptor = Timing &
  (
    | {
        readonly type: 'imu';
        readonly accelerometerNoise?: SensorNoise;
        readonly gyroscopeNoise?: SensorNoise;
      }
    | {
        readonly type: 'gnss';
        readonly reference: GnssReference;
        readonly positionNoise?: SensorNoise;
        readonly signals?: GnssSignalOptions;
      }
    | {
        readonly type: 'magnetometer';
        readonly fieldWorld: NumericInput;
        readonly geomagnetic?: never;
        readonly noise?: SensorNoise;
        readonly interference?: MagneticInterference;
      }
    | {
        readonly type: 'magnetometer';
        readonly fieldWorld?: never;
        readonly geomagnetic: GeographicMagneticField;
        readonly noise?: SensorNoise;
        readonly interference?: MagneticInterference;
      }
    | {
        readonly type: 'lidar';
        readonly options: ScanOptions;
        readonly rangeNoise?: SensorNoise<number>;
      }
    | {
        readonly type: 'radar';
        readonly options: RadarOptions;
        readonly rangeNoise?: SensorNoise<number>;
      }
    | {
        readonly type: 'depth';
        readonly options: DepthOptions;
        readonly depthNoise?: SensorNoise<number>;
      }
  );

interface Readings {
  imu: ImuSample;
  /** A stream with `signals` returns a GnssSignalSample. Narrow with `'fixValid' in sample`. */
  gnss: GnssSample | GnssSignalSample;
  magnetometer: MagnetometerSample;
  lidar: ScanFrame<LidarReturn>;
  radar: ScanFrame<RadarReturn>;
  depth: DepthFrame;
}

type Reading = {
  [T in keyof Readings]: { readonly type: T; readonly sample: Readings[T] };
}[keyof Readings];

/** Sensor output with acquisition metadata. */
export type SensorPacket = Reading & {
  readonly id: string;
  /** One-based deadline index. Gaps mark skipped or evicted readings. */
  readonly sequence: number;
  readonly scheduledTime: number;
  readonly availableTime: number;
};

interface History {
  time: number;
  sequence: number;
  missed: number;
  drift: number[][];
  imu?: { velocity: number[]; spin: number[] };
}

interface Stream {
  readonly descriptor: SensorDescriptor;
  readonly channels: (Channel | undefined)[];
  readonly seed: number;
  readonly local: ReturnType<typeof createImu>['local'];
  history: History;
  queue: SensorPacket[];
  dropped: number;
}

/** State for scheduling and collecting sensor readings. */
export interface SensorManager {
  readonly world: World;
  readonly epoch: number;
  readonly streams: ReadonlyMap<string, Stream>;
  time: number;
}

const configKeys: Record<SensorDescriptor['type'], string[]> = {
  imu: ['accelerometerNoise', 'gyroscopeNoise'],
  gnss: ['reference', 'positionNoise', 'signals'],
  magnetometer: ['fieldWorld', 'geomagnetic', 'noise', 'interference'],
  lidar: ['options', 'rangeNoise'],
  radar: ['options', 'rangeNoise'],
  depth: ['options', 'depthNoise'],
};

function channels(d: SensorDescriptor, world: World): (Channel | undefined)[] {
  switch (d.type) {
    case 'imu':
      return [channel(d.accelerometerNoise, 3), channel(d.gyroscopeNoise, 3)];
    case 'gnss':
      validateGnssReference(d.reference);
      if (d.signals !== undefined) validateGnssSignalOptions(d.signals);
      return [channel(d.positionNoise, 3)];
    case 'magnetometer':
      if (d.geomagnetic === undefined) vector('world field', d.fieldWorld);
      else {
        if (d.fieldWorld !== undefined) throw new TypeError('expected one magnetic field source');
        fields('geographic field', d.geomagnetic, ['reference', 'model']);
        validateGnssReference(d.geomagnetic.reference);
        geomagneticField(d.geomagnetic.reference, d.geomagnetic.model);
      }
      if (d.interference !== undefined) validateMagneticInterference(d.interference, world);
      return [channel(d.noise, 3)];
    case 'lidar':
    case 'radar':
      readScanOptions(d.options, d.type === 'radar');
      return [channel(d.rangeNoise, 1)];
    case 'depth':
      readDepthOptions(d.options);
      return [channel(d.depthNoise, 1)];
  }
}

function integer(name: string, x: number, min = 0) {
  if (!Number.isSafeInteger(x) || x < min) throw new RangeError('invalid ' + name);
  return x;
}

// Store all validated descriptor vectors as plain arrays for independent replay.
function plain(value: unknown): unknown {
  if (ArrayBuffer.isView(value)) return Array.from(value as unknown as ArrayLike<number>);
  if (Array.isArray(value)) return value.map(plain);
  if (value !== null && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]));
  return value;
}

function deadline(epoch: number, sequence: number, rate: number) {
  const time = epoch + sequence / rate;
  if (!Number.isFinite(time) || time <= epoch + (sequence - 1) / rate)
    throw new RangeError('sensor deadline outside clock resolution');
  return time;
}

/** Validate and copy stream configurations. The manager never advances the physics world. */
export function createSensorManager(
  world: World,
  descriptors: readonly SensorDescriptor[]
): SensorManager {
  if (world.dims !== 3) throw new RangeError('sensors require a 3D world');
  if (!Array.isArray(descriptors)) throw new TypeError('expected sensor descriptors');
  const streams = new Map<string, Stream>();
  for (const i of descriptors.keys()) {
    const d: SensorDescriptor = descriptors[i]!;
    if (typeof d?.type !== 'string' || !Object.hasOwn(configKeys, d.type))
      throw new TypeError('unknown sensor type');
    fields('sensor', d, [
      'id',
      'mount',
      'rateHz',
      'type',
      'lag',
      'capacity',
      'seed',
      ...configKeys[d.type],
    ]);
    if (typeof d.id !== 'string' || !d.id.trim() || streams.has(d.id))
      throw new RangeError('expected a unique sensor id');
    deadline(world.time, 1, scalar('rateHz', d.rateHz));
    if (d.lag !== undefined) scalar('lag', d.lag, 'nonNegative');
    if (d.capacity !== undefined) integer('capacity', d.capacity, 1);
    const seed = d.seed === undefined ? i + 1 : integer('seed', d.seed);
    if (seed > 0xffffffff) throw new RangeError('expected a 32-bit seed');
    const imu = createImu(world, d.mount);
    const config = channels(d, world);
    const history: History = {
      time: world.time,
      sequence: 0,
      missed: 0,
      drift: config.map((c) => (c ? c.bias.map(() => 0) : [])),
    };
    if (d.type === 'imu') history.imu = { velocity: imu.velocity, spin: imu.spin };
    streams.set(d.id, {
      descriptor: plain(d) as SensorDescriptor,
      channels: config,
      local: imu.local,
      seed,
      history,
      queue: [],
      dropped: 0,
    });
  }
  return { world, epoch: world.time, time: world.time, streams };
}

function capture(world: World, stream: Stream, h: History): Reading {
  const d = stream.descriptor;
  const dt = scalar('sensor interval', world.time - h.time);
  const noise = (index: number, count: number) =>
    errors(stream.channels[index], h.drift[index]!, stream.seed, index, h.sequence, dt, count);
  const noisy = (v: number[], index = 0) => {
    const offset = noise(index, 3);
    return vector('sensor reading', offset ? v.map((x, i) => x + offset[i]!) : v);
  };
  switch (d.type) {
    case 'imu': {
      const imu = { world, body: d.mount.body, local: stream.local, ...h.imu!, time: h.time };
      const reading = readImu(imu);
      h.imu = { velocity: imu.velocity, spin: imu.spin };
      return {
        type: d.type,
        sample: {
          ...reading,
          accelerometer: noisy(reading.accelerometer),
          gyroscope: noisy(reading.gyroscope, 1),
        },
      };
    }
    case 'gnss': {
      const offset = noise(0, 3);
      if (d.signals !== undefined) {
        const signalOptions: GnssSignalOptions = {
          ...d.signals,
          seed: d.signals.seed ?? stream.seed,
          sequence: h.sequence,
        };
        return {
          type: d.type,
          sample: readGnssSignal(world, d.mount, d.reference, signalOptions, offset),
        };
      }
      return { type: d.type, sample: readGnss(world, d.mount, d.reference, offset) };
    }
    case 'magnetometer': {
      const reading =
        d.geomagnetic === undefined
          ? readMagnetometer(world, d.mount, d.fieldWorld, d.interference)
          : readGeomagneticField(world, d.mount, d.geomagnetic, d.interference);
      return { type: d.type, sample: { ...reading, magneticField: noisy(reading.magneticField) } };
    }
    case 'lidar':
    case 'radar': {
      const result: Reading =
        d.type === 'lidar'
          ? { type: d.type, sample: scanLidar(world, d.mount, d.options) }
          : { type: d.type, sample: scanRadar(world, d.mount, d.options) };
      const { returns } = result.sample;
      const offsets = noise(0, returns.length);
      if (offsets)
        for (let i = 0; i < returns.length; i++) {
          const hit = returns[i];
          if (!hit || !hit.range) continue;
          const range = scalar('range', hit.range + offsets[i]!, 'finite');
          returns[i] =
            range < (d.options.minRange ?? 0) || range > d.options.maxRange
              ? undefined
              : {
                  ...hit,
                  range,
                  point: vector('return point', scale(hit.point, range / hit.range)),
                };
        }
      return result;
    }
    case 'depth': {
      const sample = captureDepth(world, d.mount, d.options);
      const offsets = noise(0, sample.depth.length);
      if (offsets)
        for (let i = 0; i < sample.depth.length; i++) {
          if (sample.depth[i] === Infinity) continue;
          const z = scalar('depth', sample.depth[i]! + offsets[i]!, 'finite');
          if (z < (d.options.near ?? 0) || z > d.options.far) {
            sample.depth[i] = Infinity;
            sample.colliders[i] = -1;
          } else sample.depth[i] = z;
        }
      return { type: d.type, sample };
    }
  }
}

// Bound accumulated error in world.time, never advancing by more than a
// millionth of the interval at issue even on very long simulations.
function tolerance(world: World, interval: number) {
  return Math.min(
    1e-6 * interval,
    Math.max(8, world.steps) * Number.EPSILON * Math.abs(world.time)
  );
}

function checkClock(manager: SensorManager) {
  const { world } = manager;
  if (!Number.isFinite(world.time) || world.time < manager.time)
    throw new RangeError('world time moved backwards, restore the sensor checkpoint');
}

function streamOf(manager: SensorManager, id: string) {
  const stream = manager.streams.get(id);
  if (!stream) throw new RangeError('unknown sensor ' + id);
  return stream;
}

/** Update after a physics advance. A late stream captures only the latest due
 * reading and counts earlier deadlines as missed. Commit all streams together. */
export function updateSensors(manager: SensorManager): number {
  checkClock(manager);
  const { world, epoch } = manager;
  const pending: { stream: Stream; history: History; packet: SensorPacket }[] = [];
  for (const stream of manager.streams.values()) {
    const { descriptor: d, history: old } = stream;
    requireSlot(world.bodies, d.mount.body);
    const elapsed = world.time - epoch;
    const sequence = integer(
      'deadline index',
      Math.floor((elapsed + tolerance(world, 1 / d.rateHz)) * d.rateHz)
    );
    if (sequence <= old.sequence) continue;
    const scheduledTime = deadline(epoch, sequence, d.rateHz);
    deadline(epoch, integer('next deadline', sequence + 1), d.rateHz);
    const lag = d.lag ?? 0;
    const availableTime = scalar('available time', world.time + lag, 'finite');
    if (lag > 0 && availableTime === world.time) throw new RangeError('lag below clock resolution');
    const history: History = {
      ...old,
      sequence,
      missed: old.missed + (sequence - old.sequence - 1),
      drift: old.drift.map((v) => v.slice()),
    };
    const reading = capture(world, stream, history);
    history.time = world.time;
    pending.push({
      stream,
      history,
      packet: { ...reading, id: d.id, sequence, scheduledTime, availableTime },
    });
  }
  for (const { stream, history, packet } of pending) {
    stream.history = history;
    if (stream.queue.length === (stream.descriptor.capacity ?? 16)) {
      stream.queue.shift();
      stream.dropped++;
    }
    stream.queue.push(packet);
  }
  manager.time = world.time;
  return pending.length;
}

function readyCount(world: World, stream: Stream) {
  const now = world.time + tolerance(world, stream.descriptor.lag ?? 0);
  let n = 0;
  while (n < stream.queue.length && stream.queue[n]!.availableTime <= now) n++;
  return n;
}

/** Return and remove available packets in delivery order. Ties use declaration order. */
export function drainSensorPackets(manager: SensorManager, id?: string): SensorPacket[] {
  checkClock(manager);
  const streams = id === undefined ? manager.streams.values() : [streamOf(manager, id)];
  const packets: SensorPacket[] = [];
  for (const stream of streams) {
    for (const packet of stream.queue.splice(0, readyCount(manager.world, stream)))
      packets.push(packet);
  }
  return packets.sort((a, b) => a.availableTime - b.availableTime);
}

/** Counts distinguish missed deadlines from captured packets evicted by a full queue. */
export function getSensorStatus(manager: SensorManager, id: string) {
  checkClock(manager);
  const stream = streamOf(manager, id);
  const { history, queue, dropped, descriptor } = stream;
  return {
    captured: history.sequence - history.missed,
    missed: history.missed,
    dropped,
    queued: queue.length,
    ready: readyCount(manager.world, stream),
    nextTime: deadline(manager.epoch, history.sequence + 1, descriptor.rateHz),
  };
}

interface Checkpoint {
  magic: 'PHYSJS-SENSORS';
  version: 1;
  epoch: number;
  time: number;
  worldChecksum: string;
  streams: Pick<Stream, 'descriptor' | 'history' | 'queue' | 'dropped'>[];
}

/** Save the acquisition clock, IMU differences, drift and all pending readings.
 * Save the matching physics world separately with snapshot(). */
export function snapshotSensors(manager: SensorManager): ArrayBuffer {
  checkClock(manager);
  return encodeEnvelope({
    magic: 'PHYSJS-SENSORS',
    version: 1,
    epoch: manager.epoch,
    time: manager.time,
    worldChecksum: checksum(manager.world),
    streams: Array.from(manager.streams.values(), ({ descriptor, history, queue, dropped }) => ({
      descriptor,
      history,
      queue,
      dropped,
    })),
  } satisfies Checkpoint);
}

function checkPacket(packet: SensorPacket, d: SensorDescriptor) {
  if (packet.type !== d.type || packet.id !== d.id) throw new RangeError('invalid sensor packet');
  switch (packet.type) {
    case 'imu':
      vector('accelerometer', packet.sample.accelerometer);
      vector('gyroscope', packet.sample.gyroscope);
      scalar('interval', packet.sample.interval);
      break;
    case 'magnetometer':
      vector('magnetic field', packet.sample.magneticField);
      break;
    case 'gnss': {
      const sample = packet.sample;
      if ('fixValid' in sample) {
        if (typeof sample.fixValid !== 'boolean') throw new RangeError('invalid GNSS fix flag');
        integer('satellitesInView', sample.satellitesInView);
        integer('satellitesUsed', sample.satellitesUsed);
        if (!Array.isArray(sample.observations)) throw new RangeError('invalid GNSS observations');
        if (!sample.fixValid) break;
      }
      const { latitude, longitude, altitude, velocityEnu } = sample;
      const point = { latitude, longitude, altitude };
      validateGnssReference(point);
      vector('velocityEnu', velocityEnu);
      break;
    }
    case 'depth': {
      const { depth, colliders, width, height } = packet.sample;
      if (
        d.type !== 'depth' ||
        d.options.width !== width ||
        d.options.height !== height ||
        !(depth instanceof Float64Array) ||
        !(colliders instanceof Float64Array) ||
        depth.length !== width * height ||
        colliders.length !== depth.length
      )
        throw new RangeError('invalid depth frame');
      for (let i = 0; i < depth.length; i++) {
        if (depth[i] === Infinity && colliders[i] === -1) continue;
        if (!(depth[i]! >= (d.options.near ?? 0) && depth[i]! <= d.options.far))
          throw new RangeError('invalid depth pixel');
        integer('depth collider', colliders[i]!, 1);
      }
      break;
    }
    case 'lidar':
    case 'radar': {
      const { returns, width, height } = packet.sample;
      if (
        (d.type !== 'lidar' && d.type !== 'radar') ||
        d.options.azimuths.length !== width ||
        (d.options.elevations?.length ?? 1) !== height ||
        !Array.isArray(returns) ||
        returns.length !== width * height
      )
        throw new RangeError('invalid scan frame');
      for (const hit of returns) {
        if (hit === undefined) continue;
        if (!(hit.range >= (d.options.minRange ?? 0) && hit.range <= d.options.maxRange))
          throw new RangeError('invalid return range');
        integer('hit body', hit.body);
        integer('hit collider', hit.collider, 1);
        vector('point', hit.point);
        vector('normal', hit.normal);
        if (d.type === 'radar') {
          const radar = hit as RadarReturn;
          vector('relative velocity', radar.relativeVelocity);
          scalar('radial velocity', radar.radialVelocity, 'finite');
          scalar('Doppler shift', radar.dopplerHz, 'finite');
        }
      }
    }
  }
}

/** Resume a trusted local checkpoint against its matching world and body handles. */
export function restoreSensors(world: World, data: ArrayBuffer | Uint8Array): SensorManager {
  const saved = decodeEnvelope(data) as Checkpoint;
  if (
    saved?.magic !== 'PHYSJS-SENSORS' ||
    saved.version !== 1 ||
    !Array.isArray(saved.streams) ||
    saved.worldChecksum !== checksum(world) ||
    !Number.isFinite(saved.epoch) ||
    !Number.isFinite(saved.time) ||
    !(saved.epoch >= 0 && saved.time >= saved.epoch && saved.time <= world.time)
  )
    throw new RangeError('invalid or mismatched sensor checkpoint');
  const manager = createSensorManager(
    world,
    saved.streams.map((s) => s.descriptor)
  );
  for (const { descriptor: d, history: h, queue, dropped } of saved.streams) {
    const stream = streamOf(manager, d.id);
    integer('sequence', h.sequence);
    integer('missed', h.missed);
    integer('dropped', dropped);
    const epsilon = tolerance(world, 1 / d.rateHz);
    if (
      !Array.isArray(queue) ||
      queue.length > (d.capacity ?? 16) ||
      queue.length + dropped + h.missed > h.sequence ||
      !Number.isFinite(h.time) ||
      !(h.time >= saved.epoch && h.time <= saved.time) ||
      (h.sequence === 0
        ? h.time !== saved.epoch
        : h.missed >= h.sequence ||
          h.time + epsilon < deadline(saved.epoch, h.sequence, d.rateHz)) ||
      (d.type === 'imu' && !h.imu) ||
      !Array.isArray(h.drift) ||
      h.drift.length !== stream.channels.length ||
      (h.imu !== undefined) !== (d.type === 'imu')
    )
      throw new RangeError('invalid sensor history');
    h.drift.forEach((values, i) => {
      if (
        !Array.isArray(values) ||
        values.length !== (stream.channels[i]?.bias.length ?? 0) ||
        !values.every(Number.isFinite)
      )
        throw new RangeError('invalid sensor drift');
    });
    if (h.imu) {
      vector('velocity', h.imu.velocity);
      vector('spin', h.imu.spin);
    }
    let previous = 0,
      lastTime = saved.epoch;
    for (const p of queue) {
      checkPacket(p, d);
      integer('packet sequence', p.sequence, 1);
      if (
        p.sequence <= previous ||
        p.sequence > h.sequence ||
        p.scheduledTime !== deadline(saved.epoch, p.sequence, d.rateHz) ||
        !Number.isFinite(p.sample.time) ||
        !(p.sample.time > lastTime && p.sample.time <= h.time) ||
        p.sample.time + epsilon < p.scheduledTime ||
        !Number.isFinite(p.availableTime) ||
        p.availableTime !== p.sample.time + (d.lag ?? 0)
      )
        throw new RangeError('invalid packet timing');
      previous = p.sequence;
      lastTime = p.sample.time;
    }
    if (queue.length && (previous !== h.sequence || lastTime !== h.time))
      throw new RangeError('inconsistent packet history');
    Object.assign(stream, { history: h, queue, dropped });
  }
  return { ...manager, epoch: saved.epoch, time: saved.time };
}
