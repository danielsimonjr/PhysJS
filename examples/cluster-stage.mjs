import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createWasmSoftStepper,
  loadScenario,
  restoreScenario,
  setSoftClusterJointLimits,
  setSoftClusterJointMotor,
  snapshotScenario,
  stepSoftBodies,
} from '@danielsimonjr/physjs';

const stage = loadScenario(
  readFileSync(new URL('cluster-stage.yaml', import.meta.url), 'utf8'),
  'yaml'
);
function advance(scene, step = stepSoftBodies) {
  return step(scene.world, [...scene.softBodies.values()], 1 / 120, {
    iterations: 32,
    clusterJoints: [...scene.softClusterJoints.values()],
  }).clusterJoints.map((joint) => joint.axis);
}

// The hinge coordinate measures the carriage's twist relative to the disk.
for (let i = 0; i < 90; i++) advance(stage);
const [slide, spin] = advance(stage);
console.log('Slider (m, N)', slide);
console.log('Hinge (rad, N m)', spin);
assert.ok(Math.abs(slide.position - 0.2) < 1e-5 && Math.abs(spin.position - 0.5) < 1e-5);
assert.ok(Math.abs(slide.limitEffort + 100) < 1e-4 && Math.abs(spin.limitEffort + 20) < 1e-4);

// Reverse the slider and let the disk coast. Persist both command changes.
setSoftClusterJointMotor(stage.softClusterJoints.get('slide'), { speed: -1, maxEffort: 100 });
setSoftClusterJointMotor(stage.softClusterJoints.get('spin'));
setSoftClusterJointLimits(stage.softClusterJoints.get('spin'));
const replay = restoreScenario(snapshotScenario(stage));
const wasm = createWasmSoftStepper();
for (let i = 0; i < 90; i++) assert.deepEqual(advance(stage), advance(replay, wasm));
assert.deepEqual(snapshotScenario(stage), snapshotScenario(replay));
const [reversed] = advance(replay, wasm);
assert.ok(Math.abs(reversed.position + 0.2) < 1e-5);
console.log('Reversed slider (m, N)', reversed);
