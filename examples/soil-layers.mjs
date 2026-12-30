import { readFileSync } from 'node:fs';
import {
  applySoil,
  loadScenario,
  soilMaterialIndex,
  soilPressureAt,
  soilSample,
  step,
  stepSoil,
} from '@danielsimonjr/physjs';

const scene = loadScenario(
  readFileSync(new URL('./soil-layers.yaml', import.meta.url), 'utf8'),
  'yaml'
);
const { soil, loads } = scene.soils.get('bed');
const dt = 0.001;
for (const depth of [0.01, 0.02, 0.03, 0.04, 0.05]) {
  for (const x of [-0.25, 0.25]) {
    console.log({
      x,
      depth,
      material: soilMaterialIndex(soil, x, 0, depth),
      pressure: soilPressureAt(soil, x, 0, depth, 0.375),
    });
  }
}
const [contact] = applySoil(scene.world, soil, loads, dt);
step(scene.world, dt);
console.log('Load (N) and moment (N m)', contact.force, contact.torque);
stepSoil(soil, [], dt);
for (const x of [-0.25, 0.25]) {
  const { materialIndex, rut } = soilSample(soil, x, 0);
  console.log('Unloaded', { x, materialIndex, rut });
}
