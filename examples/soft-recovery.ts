// Run after bun run build with bun examples/soft-recovery.ts.
import assert from 'node:assert/strict';
import { addSoftBody, createWorld, softState, stepSoftBodies } from '@danielsimonjr/physjs';

for (const dims of [2, 3] as const) {
  const square = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const vertices = dims === 2 ? square : [-1, 1].flatMap((z) => square.map((p) => [...p, z]));
  const surface =
    dims === 2
      ? [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 0],
        ]
      : [
          [0, 3, 2],
          [0, 2, 1],
          [4, 5, 6],
          [4, 6, 7],
          [0, 1, 5],
          [0, 5, 4],
          [2, 3, 7],
          [2, 7, 6],
          [0, 4, 7],
          [0, 7, 3],
          [1, 2, 6],
          [1, 6, 5],
        ];
  for (const recovery of [false, true]) {
    const world = createWorld({ dims, gravity: new Array<number>(dims).fill(0) });
    const box = (x: number, radius: number, fixed: boolean) =>
      addSoftBody(world, {
        positions: vertices.map((p) => p.map((u, i) => (i === 0 ? x + 0.5 * u : radius * u))),
        surface,
        pinned: fixed ? vertices.map((_, i) => i) : [],
        particleMass: 1,
        particleRadius: 0,
        linearDamping: 0,
        material: { edgeHertz: 0 },
        collider: { friction: 0, restitution: 0 },
      });
    const a = box(0, 0.5, true),
      b = box(0.8, 0.3, false);
    for (let frame = 1; frame <= 60; frame++) {
      const report = stepSoftBodies(world, [a, b], 1 / 120, {
        iterations: 1,
        surfaceContacts: { deformable: true, recovery },
      });
      if (frame !== 1 && frame !== 60) continue;
      const { center, velocities } = softState(b);
      const vx = velocities.reduce((s, v) => s + v[0]!, 0) / velocities.length;
      const overlap = report.recovery?.overlaps[0];
      console.log({ dims, recovery, frame, x: center[0], vx, measure: overlap?.measure });
      if (frame === 1 && recovery) {
        assert.ok(overlap);
        assert.ok(Math.abs(overlap.depth - 0.2) < 1e-9);
      }
      if (frame === 60) {
        assert.ok(!overlap);
        assert.ok(Math.abs(center[0]! - (recovery ? 1.05 : 0.8)) < 1e-9);
      }
    }
  }
}
