import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createWasmSoftStepper,
  getPosition,
  getScenarioSoftClusterMesh,
  loadScenario,
  removeSoftClusterMesh,
  restoreScenario,
  setSoftClusterMeshEnabled,
  snapshotScenario,
  softClusterReaction,
  stepSoftBodies,
} from '@danielsimonjr/physjs';

const load = (file, format) =>
  loadScenario(readFileSync(new URL(file, import.meta.url), 'utf8'), format);
const wasm = createWasmSoftStepper();
function advance(scene, step) {
  // Always resolve the groups on the stepped scene, including after a restore.
  return step(scene.world, [...scene.softBodies.values()], 1 / 240, {
    iterations: 160,
    surfaceContacts: { clusters: [...scene.softClusters.values()], deformable: true },
  });
}

const press = load('./cluster-press.yaml', 'yaml');
for (let i = 0; i < 24; i++) advance(press, stepSoftBodies);
setSoftClusterMeshEnabled(getScenarioSoftClusterMesh(press, 'press', 'panel'), true);
removeSoftClusterMesh(getScenarioSoftClusterMesh(press, 'press', 'lining'));
const resumed = restoreScenario(snapshotScenario(press));
let impulse = 0;
for (let i = 0; i < 48; i++) {
  const report = advance(resumed, wasm);
  assert.deepEqual(report, advance(press, stepSoftBodies));
  impulse += softClusterReaction(report, 0, [0, 0, 0]).impulse[1];
}
const height = getPosition(resumed.world, resumed.bodies.get('ball'))[1];
assert.ok(Math.abs(height - 0.35) < 1e-9 && Math.abs(impulse + 2) < 1e-9);
assert.deepEqual(snapshotScenario(press), snapshotScenario(resumed));
console.log('3D press', { height, impulse });

const fold = load('./cluster-fold.json', 'json');
const copy = restoreScenario(snapshotScenario(fold));
const first = advance(copy, wasm);
assert.deepEqual(first, advance(fold, stepSoftBodies));
assert.equal(first.deformableContacts.length, 2);
assert.deepEqual(snapshotScenario(copy), snapshotScenario(fold));
console.log('2D lower strip', softClusterReaction(first, 0, [0, 0]));
