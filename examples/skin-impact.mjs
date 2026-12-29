import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  getPosition,
  loadScenario,
  stepSoftBodies,
  createWasmSoftStepper,
  restoreScenario,
  snapshotScenario,
} from '@danielsimonjr/physjs';

const source = readFileSync(new URL('./skin-impact.yaml', import.meta.url), 'utf8');
const scene = loadScenario(source, 'yaml');
function run(s, advance) {
  const opts = { surfaceContacts: { skins: [s.softSkins.get('membrane')] } };
  const bodies = [...s.softBodies.values()];
  let impulse = 0;
  for (let i = 0; i < 60; i++) {
    const report = advance(s.world, bodies, 1 / 240, opts);
    for (const hit of report.surfaceContacts) impulse += hit.normalImpulse;
  }
  return { height: getPosition(s.world, s.bodies.get('ball'))[1], impulse };
}
console.log(run(scene, stepSoftBodies));
const resumed = restoreScenario(snapshotScenario(scene));
const result = run(resumed, createWasmSoftStepper());
assert.deepEqual(result, run(scene, stepSoftBodies));
assert.ok(Math.abs(result.height - 0.35) < 1e-9 && Math.abs(result.impulse - 2) < 1e-9);
console.log(result);
