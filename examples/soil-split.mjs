import { readFileSync } from 'node:fs';
import {
  applySoil,
  getAngularVelocity,
  loadScenario,
  soilSample,
  step,
} from '@danielsimonjr/physjs';

const scene = loadScenario(
  readFileSync(new URL('./soil-split.yaml', import.meta.url), 'utf8'),
  'yaml'
);
const { soil, loads } = scene.soils.get('bed');
const dt = 0.001;
const [load] = applySoil(scene.world, soil, loads, dt);
console.log(
  'Load (N), pressure centroid (m) and torque (N m)',
  load.force,
  load.point,
  load.torque
);
for (const x of [-0.25, 0.25]) {
  const { materialIndex, pressure, rut } = soilSample(soil, x, 0);
  console.log({ x, materialIndex, pressure, rut });
}
step(scene.world, dt);
console.log('Angular velocity (rad/s)', getAngularVelocity(scene.world, scene.bodies.get('plate')));
