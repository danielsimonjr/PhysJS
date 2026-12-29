// Run with bun examples/voxels.ts after bun run build.
import assert from 'node:assert/strict';
import {
  addVoxelGrid,
  combineVoxelStates,
  createScenario,
  getBodyVoxelGrids,
  getPosition,
  getVoxel,
  loadScenario,
  raycast,
  restoreScenario,
  serializeScenario,
  setVoxel,
  snapshotScenario,
  step,
  voxels,
} from '@danielsimonjr/physjs';

// The small crate is immutable. Export its packed rectangles in ordinary YAML.
const authored = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, -10], solver: { broadphase: 'tree' } },
  assets: [
    { id: 'base', body: { type: 'static' } },
    {
      id: 'crate',
      body: { type: 'dynamic' },
      colliders: voxels(
        [
          [0, 0],
          [1, 0],
        ],
        [0.25, 0.5],
        {
          origin: [-0.25, -0.25],
          friction: 0,
        }
      ),
    },
  ],
  instances: [
    { id: 'terrain', asset: 'base' },
    { id: 'slider', asset: 'crate', position: [-1.25, 0.25], linearVelocity: [2, 0] },
  ],
});
const scene = loadScenario(serializeScenario(authored.scenario, 'yaml'), 'yaml');
const { world, bodies } = scene;
const base = bodies.get('terrain')!;
const cells = [
  [0, -1],
  [1, -1],
];
const left = addVoxelGrid(world, base, cells, [1, 1], { origin: [-2, 0], friction: 0 });
const right = addVoxelGrid(world, base, cells, [1, 1], { friction: 0 });
combineVoxelStates(world, left, right, [2, 0]);

// Remove and replace the first tile of the right chunk. Neighbor faces
// update automatically and the slider can cross the restored seam.
setVoxel(world, right, [0, -1], false);
assert.equal(raycast(world, [0.5, 2], [0, -1]), undefined);
const saved = snapshotScenario(scene);
setVoxel(world, right, [0, -1], true);
for (let i = 0; i < 60; i++) step(world, 1 / 60);
const [x, y] = getPosition(world, bodies.get('slider')!);
assert.ok(Math.abs(x! - 0.75) < 1e-5 && Math.abs(y! - 0.25) < 1e-5);

const restored = restoreScenario(saved);
assert.deepEqual(getBodyVoxelGrids(restored.world, base), [left, right]);
assert.equal(getVoxel(restored.world, right, [0, -1]), false);
console.log('The slider crossed the joined floor. Restored the checkpoint with one tile missing.');
