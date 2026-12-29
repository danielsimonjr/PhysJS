import { expect, it } from 'bun:test';
import example from '../../examples/articulated-track.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  checksum,
  createArticulatedTrack,
  createSensorManager,
  createWorld,
  drainSensorPackets,
  encodeRos2Mcap,
  getArticulatedTrackState,
  getSensorStatus,
  restore,
  restoreSensors,
  ros2Clock,
  ros2JointState,
  ros2SensorRecord,
  setJointMotor,
  snapshot,
  snapshotSensors,
  step,
  streamRos2Mcap,
  updateSensors,
  type Ros2Record,
} from '../src/index';

it('streams identical MCAP bytes without buffering future readings or sharing file headers', () => {
  const count = 20;
  let captured = 0;
  function* readings() {
    for (let i = 0; i < count; i++) {
      captured++;
      yield { topic: '/clock', message: ros2Clock(i) };
    }
  }
  const stream = streamRos2Mcap(readings());
  const magic = stream.next().value!;
  const chunks: Uint8Array[] = [magic.slice()];
  magic.fill(0);
  expect(captured).toBe(0);
  while (captured === 0) {
    const next = stream.next();
    if (next.done) throw new Error('missing data records');
    chunks.push(next.value);
  }
  expect(captured).toBe(1);
  for (const chunk of stream) chunks.push(chunk);
  expect(captured).toBe(count);
  expect(chunks.at(-1)).toEqual(chunks[0]);
  expect(new Uint8Array(Buffer.concat(chunks))).toEqual(encodeRos2Mcap(readings()).slice());
});

it('replays a loaded sprocket and pending noisy vehicle telemetry byte for byte', () => {
  const world = createWorld({ ...example.world, dims: 3 });
  const body = addBody(world, { ...example.chassis, type: 'dynamic' });
  const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
  addCollider(world, ground, {
    shape: { type: 'box', halfExtents: [5, 1, 5] },
    density: 1,
    friction: 0.8,
  });
  const track = createArticulatedTrack(world, body, example.track);
  const { dt } = example;
  const mount = { body };
  let manager = createSensorManager(world, [
    {
      type: 'imu',
      id: 'imu',
      rateHz: 240,
      lag: 2 * dt,
      mount,
      seed: 42,
      accelerometerNoise: { randomWalk: 0.02, standardDeviation: 0.05 },
    },
    {
      type: 'gnss',
      id: 'fix',
      rateHz: 60,
      mount,
      reference: { latitude: 43.0731, longitude: -89.4012, altitude: 264 },
    },
  ]);
  setJointMotor(world, track.sprocket.axle, example.speed, example.maxTorque);
  function run() {
    const log: Ros2Record[] = [];
    for (let i = 0; i < 4; i++) {
      step(world, dt);
      updateSensors(manager);
      for (const packet of drainSensorPackets(manager)) {
        const record = ros2SensorRecord(packet, '/' + packet.id, 'base_link');
        expect(record.message.stamp).toBe(BigInt(Math.round(packet.sample.time * 1e9)));
        expect(record.received).toBe(packet.availableTime);
        log.push(record);
      }
      const state = getArticulatedTrackState(world, track);
      log.push({
        topic: '/joint_states',
        message: ros2JointState('base_link', {
          time: world.time,
          names: ['sprocket'],
          velocity: [state.angularVelocity],
          effort: [state.driveTorque],
        }),
      });
    }
    return {
      file: encodeRos2Mcap(log),
      state: checksum(world),
      packets: log.length,
      sensors: new Uint8Array(snapshotSensors(manager)),
    };
  }
  expect(run().packets).toBe(7);
  expect(getSensorStatus(manager, 'imu').queued).toBe(2);
  const state = snapshot(world),
    sensing = snapshotSensors(manager);
  const expected = run();
  expect(expected.packets).toBe(9);
  restore(world, state);
  manager = restoreSensors(world, sensing);
  expect(run()).toEqual(expected);
}, 30000);
