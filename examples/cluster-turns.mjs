import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createWasmSoftStepper,
  getSoftClusterJointState,
  loadScenario,
  restoreScenario,
  setSoftClusterJointMotor,
  snapshotScenario,
  stepSoftBodies,
} from '@danielsimonjr/physjs';

const input = readFileSync(new URL('cluster-turns.yaml', import.meta.url), 'utf8');
const scene = loadScenario(input, 'yaml');
const shaft = scene.softClusterJoints.get('shaft');
function advance(s, step = stepSoftBodies) {
  return step(s.world, [...s.softBodies.values()], 1 / 120, {
    clusterJoints: [...s.softClusterJoints.values()],
    iterations: 1,
  }).clusterJoints[0];
}

// Replay the second full turn and arrival at the stop on the WASM backend.
for (let i = 0; i < 80; i++) advance(scene);
const replay = restoreScenario(snapshotScenario(scene));
const wasm = createWasmSoftStepper();
for (let i = 80; i < 150; i++) assert.deepEqual(advance(scene), advance(replay, wasm));
assert.deepEqual(snapshotScenario(scene), snapshotScenario(replay));
const angle = getSoftClusterJointState(shaft).angle;
assert.ok(Math.abs(angle - (4 * Math.PI + 0.25)) < 1e-9);
console.log('Stopped after two turns at', angle, 'rad');

// Reverse the motor while keeping the accumulated angle.
setSoftClusterJointMotor(shaft, { speed: -6, maxEffort: 60 });
advance(scene);
const reaction = advance(scene);
assert.ok(reaction.warmStarted);
console.log('Reversing at', reaction.axis.speed, 'rad/s with', reaction.axis.motorEffort, 'N m');
