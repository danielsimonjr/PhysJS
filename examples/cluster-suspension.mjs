import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createWasmSoftStepper,
  getPosition,
  isSoftClusterJointLive,
  loadScenario,
  removeSoftClusterJoint,
  restoreScenario,
  snapshotScenario,
  stepSoftBodies,
} from '@danielsimonjr/physjs';

const text = readFileSync(new URL('cluster-suspension.yaml', import.meta.url), 'utf8');
const rack = loadScenario(text, 'yaml');
const dt = 1 / 120;
function advance(scene, step = stepSoftBodies) {
  return step(scene.world, [...scene.softBodies.values()], dt, {
    clusterJoints: [...scene.softClusterJoints.values()].filter(isSoftClusterJointLive),
  }).clusterJoints;
}

// Let the loaded platform settle and measure the reaction on each spring.
let forces;
for (let i = 0; i < 360; ++i) forces = advance(rack).map((r) => r.b.impulse[1] / dt);
const [left, right, hook] = forces;
console.log('Vertical forces (N)', { left, right, hook });
assert.ok(Math.abs(left + right - 3 * 9.81) < 0.01);
assert.ok(Math.abs(hook - 9.81) < 0.01);

// Release the payload and resume in the WASM stepper.
removeSoftClusterJoint(rack.softClusterJoints.get('hook'));
const resumed = restoreScenario(snapshotScenario(rack));
const wasm = createWasmSoftStepper();
for (let i = 0; i < 60; ++i) assert.deepEqual(advance(rack), advance(resumed, wasm));
assert.deepEqual(snapshotScenario(rack), snapshotScenario(resumed));
console.log(
  'Released payload height (m)',
  getPosition(resumed.world, resumed.bodies.get('payload'))[1]
);
