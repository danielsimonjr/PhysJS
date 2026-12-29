// Run after bun run build. To save the final mesh, use bun examples/soft-skin.ts /tmp/sphere.obj
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import {
  addSoftBody,
  applySoftSkinImpulse,
  bindSoftSkin,
  createWorld,
  raycastSoftSkin,
  softGrid,
  stepSoftBodies,
  updateSoftSkin,
} from '@danielsimonjr/physjs';

// A welded sphere, poles first and last, with triangles wound outwards.
function sphere(radius: number, latitudes: number, longitudes: number) {
  const vertices = [0, radius, 0],
    indices: number[] = [];
  for (let i = 1; i < latitudes; i++) {
    const theta = (i * Math.PI) / latitudes;
    for (let j = 0; j < longitudes; j++) {
      const phi = (2 * Math.PI * j) / longitudes;
      vertices.push(
        radius * Math.sin(theta) * Math.cos(phi),
        radius * Math.cos(theta),
        radius * Math.sin(theta) * Math.sin(phi)
      );
    }
  }
  const south = vertices.length / 3;
  vertices.push(0, -radius, 0);
  for (let i = 0; i < latitudes - 1; i++)
    for (let j = 0; j < longitudes; j++) {
      const row = 1 + i * longitudes;
      const a = row + j,
        b = row + ((j + 1) % longitudes);
      if (i === 0) indices.push(0, b, a);
      if (i === latitudes - 2) indices.push(a, b, south);
      else indices.push(a, b, a + longitudes, a + longitudes, b, b + longitudes);
    }
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}

const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const cage = addSoftBody(world, {
  ...softGrid([0, 0, 0], [0.5, 0.5, 0.5], [2, 2, 2]),
  pinned: [2, 3, 6, 7],
  particleRadius: 0,
});
const skin = bindSoftSkin(cage, sphere(0.425, 24, 48));

// A renderer can bind these buffers once and upload changes after each step.
// Refresh the index binding too whenever topologyVersion changes.
let buffers = updateSoftSkin(skin);
assert.ok(buffers.closed);
console.log({
  particles: cage.particles.length,
  vertices: buffers.positions.length / 3,
  triangles: buffers.indices.length / 3,
});
for (let i = 0; i < 60; i++) {
  stepSoftBodies(world, [cage], 1 / 120, { iterations: 1 });
  buffers = updateSoftSkin(skin);
}
const hit = raycastSoftSkin(skin, [0.1, -1, 0], [0, 1, 0])!;
console.log('Picked surface point at 0.5 s', hit.point);
const load = applySoftSkinImpulse(hit, [0, 8, 0]);
console.log('Transferred impulse in N s', load);
for (let i = 0; i < 3; i++) {
  stepSoftBodies(world, [cage], 1 / 120, { iterations: 8 });
  buffers = updateSoftSkin(skin);
}

const file = process.argv[2];
if (file) {
  const { positions, normals, indices } = buffers;
  const lines: string[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    lines.push('v ' + positions.subarray(i, i + 3).join(' '));
    lines.push('vn ' + normals.subarray(i, i + 3).join(' '));
  }
  for (let i = 0; i < indices.length; i += 3) {
    const face = Array.from(indices.subarray(i, i + 3), (v) => v + 1 + '//' + (v + 1));
    lines.push('f ' + face.join(' '));
  }
  writeFileSync(file, lines.join('\n') + '\n', { flag: 'wx' });
}
