import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  createSensorManager,
  createWorld,
  drainSensorPackets,
  geodeticToEnu,
  getSensorStatus,
  removeBody,
  restore,
  restoreSensors,
  setLinearVelocity,
  snapshot,
  snapshotSensors,
  step,
  updateSensors,
  type SensorDescriptor,
  type SensorPacket,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

const reference = { latitude: 43.0731, longitude: -89.4012, altitude: 264 };
const gravity = [0, 0, 0];
function scene() {
  const w = createWorld({ dims: 3, gravity });
  const body = addBody(w, { type: 'kinematic-velocity' });
  return { w, mount: { body } };
}

it('clocks independent fractional and integer rates against elapsed physics time', () => {
  const { w, mount } = scene();
  const sensors = createSensorManager(w, [
    { id: 'fast', type: 'imu', mount, rateHz: 100, lag: 0.02 },
    { id: 'slow', type: 'gnss', mount, rateHz: 7.5, reference },
  ]);
  expect(updateSensors(sensors)).toBe(0);
  const delivered: SensorPacket[] = [];
  for (let i = 0; i < 1000; i++) {
    step(w, 0.001);
    updateSensors(sensors);
    expect(updateSensors(sensors)).toBe(0);
    delivered.push(...drainSensorPackets(sensors));
  }
  expect(getSensorStatus(sensors, 'fast')).toMatchObject({
    captured: 100,
    missed: 0,
    dropped: 0,
    queued: 2,
    ready: 0,
  });
  expect(getSensorStatus(sensors, 'slow')).toMatchObject({
    captured: 7,
    missed: 0,
    dropped: 0,
    queued: 0,
  });
  expect(delivered).toHaveLength(105);
  for (const p of delivered) {
    const rate = p.type === 'imu' ? 100 : 7.5;
    expect(p.scheduledTime).toBe(p.sequence / rate);
    expect(p.sample.time).toBeGreaterThanOrEqual(p.scheduledTime - 1e-12);
    expect(p.sample.time).toBeLessThan(p.scheduledTime + 0.001);
    expect(p.availableTime).toBe(p.sample.time + (p.type === 'imu' ? 0.02 : 0));
  }
  expect(delivered.map((p) => p.availableTime)).toEqual(
    delivered.map((p) => p.availableTime).sort((a, b) => a - b)
  );
});

it('uses actual capture time for lag and IMU finite differences after missed deadlines', () => {
  const { w, mount } = scene();
  step(w, 2);
  const sensors = createSensorManager(w, [{ type: 'imu', id: 'imu', mount, rateHz: 10, lag: 0.1 }]);
  step(w, 0.14);
  setLinearVelocity(w, mount.body, [1.4, 0, 0]);
  expect(updateSensors(sensors)).toBe(1);
  step(w, 0.09);
  expect(drainSensorPackets(sensors)).toEqual([]);
  step(w, 0.01);
  const first = drainSensorPackets(sensors)[0]!;
  expect(first.sequence).toBe(1);
  expect(first.sample.time).toBeCloseTo(2.14, 12);
  expect(first.scheduledTime).toBe(2.1);
  if (first.type !== 'imu') throw Error();
  expect(first.sample.accelerometer[0]).toBeCloseTo(10, 12);
  step(w, 0.11);
  setLinearVelocity(w, mount.body, [3.5, 0, 0]);
  expect(updateSensors(sensors)).toBe(1);
  expect(getSensorStatus(sensors, 'imu')).toMatchObject({ captured: 2, missed: 1, nextTime: 2.4 });
  step(w, 0.1);
  const second = drainSensorPackets(sensors, 'imu')[0]!;
  if (second.type !== 'imu') throw Error();
  expect(second.sequence).toBe(3);
  expect(second.sample.interval).toBeCloseTo(0.21, 12);
  expect(second.sample.accelerometer[0]).toBeCloseTo(10, 12);
});

it('bounds each queue including packets in transit and drains ties in declaration order', () => {
  const { w, mount } = scene();
  const sensors = createSensorManager(
    w,
    ['z', 'a', 'b'].map((id) => ({ id, type: 'imu', mount, rateHz: 4, capacity: 2, lag: 0.5 }))
  );
  for (let i = 0; i < 4; i++) {
    step(w, 0.25);
    updateSensors(sensors);
  }
  expect(getSensorStatus(sensors, 'z')).toEqual({
    captured: 4,
    missed: 0,
    dropped: 2,
    queued: 2,
    ready: 0,
    nextTime: 1.25,
  });
  step(w, 0.5);
  expect(drainSensorPackets(sensors, 'b').map((p) => p.sequence)).toEqual([3, 4]);
  expect(drainSensorPackets(sensors).map((p) => p.id)).toEqual(['z', 'a', 'z', 'a']);
  expect(() => drainSensorPackets(sensors, 'absent')).toThrow();
});

it('matches NumPy PCG64 Brownian drift and Gaussian output per axis', () => {
  const { w, mount } = scene();
  // NumPy 2.3.5. For each n in 1..3, draw default_rng([7,0,n,0]).standard_normal(6).
  // drift += .2 * sqrt(.25) * z[:3], then add bias and .03 * z[3:].
  const expected = [
    [-0.06861177136555224, -0.07216052559449002, 0.24956540359491022],
    [-0.041235012030497994, 0.12135673252897526, 0.40656562299962984],
    [0.033859064815878887, -0.003121619077251503, 0.48882200674635656],
  ];
  const noise = { bias: [0.05, 0.1, 0.15], randomWalk: 0.2, standardDeviation: 0.03 };
  const sensors = createSensorManager(w, [
    {
      id: 'a',
      type: 'imu',
      mount,
      rateHz: 4,
      seed: 7,
      accelerometerNoise: noise,
      gyroscopeNoise: noise,
    },
    { id: 'b', type: 'imu', mount, rateHz: 4, seed: 7, accelerometerNoise: noise },
    { id: 'c', type: 'imu', mount, rateHz: 4, seed: 6, accelerometerNoise: noise },
  ]);
  noise.bias.fill(3);
  for (const values of expected) {
    step(w, 0.25);
    updateSensors(sensors);
    const packets = drainSensorPackets(sensors);
    const samples = packets.map((p) => {
      if (p.type !== 'imu') throw Error();
      return p.sample;
    });
    values.forEach((x, k) => expect(samples[0]!.accelerometer[k]).toBeCloseTo(x, 13));
    expect(samples[0]!.gyroscope).not.toEqual(samples[0]!.accelerometer);
    expect(samples[0]!.accelerometer).toEqual(samples[1]!.accelerometer);
    expect(samples[0]!.accelerometer).not.toEqual(samples[2]!.accelerometer);
  }
});

it('restores queued packets, missed beams, field and antenna offsets, drift and IMU history exactly', () => {
  const { w, mount } = scene();
  const target = addBody(w, { type: 'static', position: [0, 0, 3] });
  addCollider(w, target, { density: 1, shape: { type: 'sphere', radius: 0.5 } });
  const timing = { mount, lag: 0.2, rateHz: 10 };
  const options = { azimuths: new Float32Array([0, Math.PI]), maxRange: 10 };
  const sensors = createSensorManager(w, [
    { ...timing, id: 'imu', type: 'imu', accelerometerNoise: { randomWalk: 0.2 } },
    { ...timing, id: 'gnss', type: 'gnss', reference, positionNoise: { bias: [100, 200, 10] } },
    {
      ...timing,
      id: 'mag',
      type: 'magnetometer',
      fieldWorld: [0, 0, 2e-5],
      noise: { bias: [1e-6, 0, 0] },
    },
    { ...timing, id: 'lidar', type: 'lidar', options, rangeNoise: { bias: 0.5 } },
    {
      ...timing,
      id: 'radar',
      type: 'radar',
      options: { ...options, carrierHz: 77e9 },
      rangeNoise: { bias: -0.1 },
    },
    {
      ...timing,
      id: 'depth',
      type: 'depth',
      options: { width: 3, height: 1, verticalFov: Math.PI / 2, far: 10 },
      depthNoise: { bias: 0.2 },
    },
  ]);
  options.azimuths.fill(42);
  step(w, 0.1);
  setLinearVelocity(w, mount.body, [1, 0, 0]);
  const before = checksum(w);
  expect(updateSensors(sensors)).toBe(6);
  expect(checksum(w)).toBe(before);
  const image = snapshot(w);
  const saved = snapshotSensors(sensors);
  const copy = createWorld({ dims: 3 });
  restore(copy, image);
  const resumed = restoreSensors(copy, saved);
  expect(snapshotSensors(resumed)).toEqual(saved);
  for (const manager of [sensors, resumed]) {
    removeBody(manager.world, target);
    step(manager.world, 0.1);
    setLinearVelocity(manager.world, mount.body, [1.1, 0, 0]);
    updateSensors(manager);
    step(manager.world, 0.1);
    updateSensors(manager);
  }
  expect(snapshotSensors(resumed)).toEqual(snapshotSensors(sensors));
  const first = drainSensorPackets(resumed);
  expect(first).toEqual(drainSensorPackets(sensors));
  expect(first).toHaveLength(6);
  for (const p of first) {
    switch (p.type) {
      case 'gnss': {
        const enu = geodeticToEnu(reference, p.sample);
        [100, 200, 10].forEach((x, k) => expect(enu[k]).toBeCloseTo(x, 7));
        break;
      }
      case 'magnetometer':
        expect(p.sample.magneticField).toEqual([1e-6, 0, 2e-5]);
        break;
      case 'lidar':
        expect(p.sample.returns[0]!.range).toBe(3);
        expect(p.sample.returns[0]!.point).toEqual([0, 0, 3]);
        expect(p.sample.returns[1]).toBeUndefined();
        break;
      case 'radar':
        expect(p.sample.returns[0]!.range).toBeCloseTo(2.4, 12);
        expect(p.sample.returns[0]!.radialVelocity).toBe(0);
        expect(p.sample.returns[1]).toBeUndefined();
        break;
      case 'depth':
        expect([...p.sample.depth]).toEqual([Infinity, 2.7, Infinity]);
        expect([...p.sample.colliders]).toEqual([-1, 1, -1]);
        break;
    }
  }
  for (const manager of [sensors, resumed]) step(manager.world, 0.2);
  expect(drainSensorPackets(resumed)).toEqual(drainSensorPackets(sensors));
  expect(() => restoreSensors(w, saved)).toThrow();
  expect(() => restoreSensors(w, saved.slice(0, -1))).toThrow();
});

it('clips noised ranges and depth and preserves the missing return convention', () => {
  const { w, mount } = scene();
  const target = addBody(w, { type: 'static', position: [0, 0, 3] });
  addCollider(w, target, { density: 1, shape: { type: 'sphere', radius: 0.5 } });
  const sensors = createSensorManager(w, [
    {
      id: 'depth',
      mount,
      rateHz: 1,
      type: 'depth',
      options: { width: 1, height: 1, verticalFov: 1, near: 2, far: 4 },
      depthNoise: { bias: -1 },
    },
    {
      id: 'lidar',
      mount,
      rateHz: 1,
      type: 'lidar',
      options: { azimuths: [0], maxRange: 3 },
      rangeNoise: { bias: 1 },
    },
  ]);
  step(w, 1);
  updateSensors(sensors);
  for (const p of drainSensorPackets(sensors)) {
    if (p.type === 'lidar') expect(p.sample.returns).toEqual([undefined]);
    if (p.type === 'depth') {
      expect(p.sample.colliders[0]).toBe(-1);
      expect(p.sample.depth[0]).toBe(Infinity);
    }
  }
});

it('validates configurations before acquisition and leaves all streams unchanged after a failed read', () => {
  const { w, mount } = scene();
  const base = { id: 'sample', mount, rateHz: 1, type: 'imu' } as const;
  for (const patch of [
    { rateHz: 0 },
    { rateHz: Infinity },
    { id: '  ' },
    { type: 'unknown' },
    { lag: -1 },
    { seed: 2 ** 32 },
    { capacity: 0 },
    { capacity: 1.5 },
    { accelerometerNoise: { standardDeviation: [1, -1, 1] } },
    { gyroscopeNoise: { randomWalk: Infinity } },
    { accelerometerNoise: { typo: true } },
    { type: 'gnss', reference: { ...reference, latitude: 190 } },
    { type: 'lidar', options: { azimuths: [], maxRange: 1 } },
    { type: 'radar', options: { azimuths: [0], maxRange: 10, carrierHz: 0 } },
    { type: 'depth', options: { width: 1, height: 1, verticalFov: Math.PI, far: 1 } },
    { type: 'magnetometer', fieldWorld: [0, 0] },
  ]) {
    expect(() => createSensorManager(w, [{ ...base, ...patch } as SensorDescriptor])).toThrow();
  }
  expect(() => createSensorManager(w, [base, base])).toThrow();
  const other = addBody(w, { type: 'static' });
  const sensors = createSensorManager(w, [
    base,
    { ...base, id: 'removed', mount: { body: other } },
  ]);
  step(w, 1);
  removeBody(w, other);
  const before = snapshotSensors(sensors);
  expect(() => updateSensors(sensors)).toThrow();
  expect(snapshotSensors(sensors)).toEqual(before);
});

it('rejects malformed checkpoints and clock rewind without mutating the world', () => {
  const { w, mount } = scene();
  const initial = snapshot(w);
  const sensors = createSensorManager(w, [{ id: 'imu', type: 'imu', mount, rateHz: 2 }]);
  step(w, 0.5);
  updateSensors(sensors);
  const data = snapshotSensors(sensors);
  const before = checksum(w);
  const state = decodeEnvelope(data) as {
    streams: { history: { sequence: number }; queue: { sequence: number }[] }[];
  };
  state.streams[0]!.queue[0]!.sequence = 5;
  expect(() => restoreSensors(w, encodeEnvelope(state))).toThrow();
  expect(checksum(w)).toBe(before);
  setLinearVelocity(w, mount.body, [1, 0, 0]);
  expect(() => restoreSensors(w, data)).toThrow();
  restore(w, initial);
  expect(() => updateSensors(sensors)).toThrow();
  expect(() => drainSensorPackets(sensors)).toThrow();
});
