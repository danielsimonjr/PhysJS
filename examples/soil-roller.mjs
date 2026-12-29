import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  applySoil,
  createWasmStepper,
  getPosition,
  loadScenario,
  restoreScenario,
  snapshotScenario,
  step,
} from '@danielsimonjr/physjs';
const source = readFileSync(new URL('./soil-roller.yaml', import.meta.url), 'utf8');
const scene = loadScenario(source, 'yaml');
const dt = 1 / 500;
function run(s, advance, steps) {
  const { soil, loads } = s.soils.get('bed');
  for (let i = 0; i < steps; i++) {
    applySoil(s.world, soil, loads, dt);
    advance(s.world, dt);
  }
  return {
    seconds: s.world.time,
    center: getPosition(s.world, s.bodies.get('roller')),
    rutMillimetres: 1000 * Math.max(...soil.rut),
    bermMillimetres: 1000 * Math.max(...soil.rest),
  };
}
console.log(run(scene, step, 100));
const resumed = restoreScenario(snapshotScenario(scene));
const final = run(resumed, createWasmStepper(), 100);
assert.deepEqual(final, run(scene, step, 100));
assert.deepEqual(snapshotScenario(scene), snapshotScenario(resumed));
assert.ok(final.rutMillimetres > 0 && final.bermMillimetres > 0);
console.log(final);
