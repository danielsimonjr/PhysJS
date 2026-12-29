// Run with bun examples/decomposition.ts after bun run build.
import assert from 'node:assert/strict';
import {
  addBody,
  addColliders,
  createWorld,
  decomposeMesh,
  decomposePolygon,
  getMass,
  overlap,
  principalCompound,
  shapeCast,
} from '@danielsimonjr/physjs';

// Cut a window in a static panel. A disk in the opening reaches the
// right jamb after 0.75 m of travel.
const planar = createWorld({ dims: 2 });
const frame = decomposePolygon(
  [
    [0, 0],
    [6, 0],
    [6, 4],
    [0, 4],
  ],
  {
    holes: [
      [
        [2, 1],
        [4, 1],
        [4, 3],
        [2, 3],
      ],
    ],
    friction: 0.4,
  }
);
addColliders(planar, addBody(planar, { type: 'static' }), frame);
const disk = { type: 'circle', radius: 0.25 } as const;
assert.deepEqual(overlap(planar, disk, [3, 2]), []);
const jamb = shapeCast(planar, disk, [3, 2], [2, 0]);
assert.ok(jamb && Math.abs(jamb.distance - 0.75) < 1e-6);

// Extrude an L-shaped bracket along Z. Each end has four triangles.
// The other twelve triangles close the six side walls.
const loop = [
  [0, 0],
  [3, 0],
  [3, 1],
  [1, 1],
  [1, 3],
  [0, 3],
];
const vertices = [0, 1].flatMap((z) => loop.map((p) => [...p, z]));
const indices = [2, 1, 0, 3, 2, 0, 5, 3, 0, 5, 4, 3, 6, 7, 8, 6, 8, 9, 6, 9, 11, 9, 10, 11];
for (let i = 0; i < 6; i++) {
  const j = (i + 1) % 6;
  indices.push(i, j, j + 6, i, j + 6, i + 6);
}
const spatial = createWorld({ dims: 3 });
const parts = decomposeMesh(vertices, indices, { density: 2 });
const compound = principalCompound(spatial, parts);
const body = addBody(spatial, {
  type: 'dynamic',
  position: compound.position,
  rotation: compound.rotation,
});
addColliders(spatial, body, compound.colliders);
assert.ok(Math.abs(getMass(spatial, body) - 10) < 1e-8);
const recess = shapeCast(spatial, { type: 'sphere', radius: 0.2 }, [2, 2, 0.5], [0, -2, 0]);
assert.ok(recess && Math.abs(recess.distance - 0.8) < 1e-6);
console.log('Verified the window clearance, bracket mass and recessed contact.');
