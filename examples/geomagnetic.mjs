// Run with Node after building the packages.
import assert from 'node:assert/strict';
import {
  addBody,
  createSensorManager,
  createWorld,
  drainSensorPackets,
  geomagneticField,
  step,
  updateSensors,
} from '@danielsimonjr/physjs';

const reference = { latitude: 43.07, longitude: -89.4, altitude: 264 };
const model = { type: 'wmm2025', decimalYear: 2027.5 };
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'kinematic-velocity', linearVelocity: [30, 0, -15] });
const sensors = createSensorManager(world, [
  {
    type: 'magnetometer',
    id: 'compass',
    mount: { body },
    geomagnetic: { reference, model },
    rateHz: 2,
  },
]);
const initial = geomagneticField(reference, model);
console.log('Magnetic declination in degrees', initial.declination);
for (let i = 0; i < 4; i++) {
  step(world, 0.5);
  updateSensors(sensors);
  const [{ sample }] = drainSensorPackets(sensors);
  assert.ok(Math.abs(Math.hypot(...sample.magneticField) - initial.total) < 1e-8);
  console.log(
    'Time in seconds and instrument field in microtesla',
    sample.time,
    sample.magneticField.map((v) => v * 1e6)
  );
}
