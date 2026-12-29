// Run with bun examples/chain.ts after bun run build.
import assert from 'node:assert/strict';
import {
  addBody,
  addChain,
  createWorld,
  getChainMaterial,
  getChainSegments,
  getParentChain,
  hasChain,
  raycast,
  removeChain,
  restore,
  setChainMaterial,
  setChainVertices,
  shapeCast,
  snapshot,
  spliceChainVertices,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2 });
const ground = addBody(world, { type: 'static' });
const track = addChain(
  world,
  ground,
  [
    [4, 0],
    [0, 0],
    [-4, 0],
  ],
  {
    ghostBefore: [8, 0],
    ghostAfter: [-8, 0],
    materials: [{ friction: 0.2 }, { friction: 0.7 }],
  }
);
const [right, left] = getChainSegments(world, track);
const saved = snapshot(world);

// Insert a crest into the first segment. The left segment keeps its handle.
spliceChainVertices(world, track, 1, 0, [[2, 0.5]]);
const [first, slope, last] = getChainSegments(world, track);
assert.equal(first, right);
assert.equal(last, left);
assert.equal(getParentChain(world, slope!), track);
assert.equal(getChainMaterial(world, track, 2).friction, 0.7);
setChainMaterial(world, track, { friction: 0.4 }, 1);
assert.equal(raycast(world, [1, 2], [0, -1])?.collider, slope);
assert.equal(raycast(world, [1, -2], [0, 1]), undefined);
const sweep = shapeCast(world, { type: 'circle', radius: 0.25 }, [2, 2], [0, -3]);
assert.ok(sweep && Math.abs(sweep.distance - 1.25) < 1e-6);

// Closing the path replaces the endpoint ghosts with actual adjacent edges.
setChainVertices(
  world,
  track,
  [
    [4, 0],
    [0, 0],
    [-4, 0],
    [-4, -2],
    [4, -2],
  ],
  { closed: true }
);
assert.equal(getChainSegments(world, track).length, 5);
removeChain(world, track);
assert.equal(hasChain(world, track), false);
restore(world, saved);
assert.deepEqual(getChainSegments(world, track), [right, left]);
console.log('Restored the original two-segment track.');
