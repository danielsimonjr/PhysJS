import assert from 'node:assert/strict';
import {
  addBody,
  createSensorManager,
  createWorld,
  drainSensorPackets,
  getSensorStatus,
  restore,
  restoreSensors,
  snapshot,
  snapshotSensors,
  step,
  updateSensors,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'kinematic-velocity', linearVelocity: [4, 0, -2] });
const mount = { body, offset: [0, 1, 0] };
const sensors = createSensorManager(world, [
  {
    id: 'imu',
    mount,
    type: 'imu',
    rateHz: 100,
    lag: 0.02,
    capacity: 8,
    seed: 7,
    accelerometerNoise: { standardDeviation: 0.02, randomWalk: 0.001 },
  },
  {
    id: 'fix',
    mount,
    type: 'gnss',
    rateHz: 10,
    lag: 0.05,
    reference: { latitude: 43.0731, longitude: -89.4012, altitude: 264 },
  },
  { id: 'compass', mount, type: 'magnetometer', rateHz: 20, fieldWorld: [0, -45e-6, -20e-6] },
]);

function run(manager) {
  const packets = [];
  for (let i = 0; i < 100; i++) {
    step(manager.world, 0.005);
    updateSensors(manager);
    packets.push(...drainSensorPackets(manager));
  }
  return packets;
}

run(sensors);
const physics = snapshot(world);
const pending = snapshotSensors(sensors);
const packets = run(sensors);
const copy = createWorld({ dims: 3 });
restore(copy, physics);
const replay = restoreSensors(copy, pending);
assert.deepEqual(run(replay), packets);
assert.equal(getSensorStatus(sensors, 'imu').captured, 100);
const lastFix = packets.filter((p) => p.type === 'gnss').at(-1);
console.log(lastFix, getSensorStatus(sensors, 'imu'));
