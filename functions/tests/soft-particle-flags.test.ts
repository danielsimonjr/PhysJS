import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  createWorld,
  softGrid,
  softRope,
  isSoftParticleDamaged,
  isSoftParticleOnSurface,
  stepSoftBodies,
  createWasmSoftStepper,
  setPendingSoftTears,
  separateSoftPieces,
  restoreScenario,
  snapshotScenario,
  createScenario,
  tearSoftEdges,
  resetSoftPlasticity,
  type SoftBody,
} from '../src/index';
interface Control {
  dim: 2 | 3;
  kind: 'grid' | 'cells' | 'rope';
  at: number;
  minPiece: number;
  initial: string;
  final: { indices: string; surface: string; damage: string }[];
}
const controls = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-particle-flags.json', import.meta.url), 'utf8')
) as Control[];
const wasm = createWasmSoftStepper();
function mask(s: SoftBody, read: (s: SoftBody, i: number) => boolean) {
  return s.particles.map((_, i) => Number(read(s, i))).join('');
}
for (const advance of [stepSoftBodies, wasm])
  for (const dim of [2, 3] as const) {
    it(
      'matches Rapier ' +
        dim +
        'D boundary and tear flags on ' +
        (advance === wasm ? 'WASM' : 'TS'),
      () => {
        const rows = controls.filter((x) => x.dim === dim);
        expect(rows.length).toBe(32);
        for (const { kind, at, minPiece, initial, final } of rows) {
          const v = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dim);
          const w = createWorld({ dims: dim, gravity: v() });
          const mesh =
            kind === 'rope'
              ? softRope(v(), v(6), 7)
              : kind === 'grid'
                ? softGrid(v(), v(1, 1, 1), v(3, 3, 3))
                : dim === 2
                  ? {
                      positions: [v(), v(1), v(0, 1), v(0, -1)],
                      cells: [
                        [0, 1, 2],
                        [0, 3, 1],
                      ],
                    }
                  : {
                      positions: [v(), v(1), v(0, 1), v(0, 0, 1), v(0, 0, -1)],
                      cells: [
                        [0, 1, 2, 3],
                        [0, 2, 1, 4],
                      ],
                    };
          const a = addSoftBody(w, {
            ...mesh,
            particleRadius: 0,
            ...(kind !== 'rope' && { elasticity: { youngModulus: 1200, poissonRatio: 0.25 } }),
          });
          const step = () => advance(w, [a], 1 / 120, { iterations: 1 });
          step();
          expect(mask(a, isSoftParticleOnSurface)).toBe(initial);
          setPendingSoftTears(
            a,
            kind === 'rope' ? { edges: [at], minPiece } : { cells: [at], minPiece }
          );
          expect(mask(a, isSoftParticleDamaged)).toBe('0'.repeat(initial.length));
          step();
          const parts = separateSoftPieces(a);
          const groups = parts.length
            ? parts
            : [{ body: a, particleIndices: a.particles.map((_, i) => i) }];
          const read = () =>
            groups
              .map(({ body, particleIndices }) => ({
                indices: particleIndices.join(','),
                surface: mask(body, isSoftParticleOnSurface),
                damage: mask(body, isSoftParticleDamaged),
              }))
              .sort((a, b) => a.indices.localeCompare(b.indices));
          const target = final.slice().sort((a, b) => a.indices.localeCompare(b.indices));
          expect(read(), [dim, kind, at, minPiece].join('/')).toEqual(target);
          advance(
            w,
            groups.map((g) => g.body),
            1 / 120,
            { iterations: 1 }
          );
          expect(read()).toEqual(target);
        }
      }
    );
  }
it('preserves damage through restart and distinguishes torn springs from plasticity', () => {
  const scene = createScenario({
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [{ id: 'r', mesh: { type: 'rope', start: [0, 0], end: [6, 0], particles: 7 } }],
  });
  const b = scene.softBodies.get('r')!;
  setPendingSoftTears(b, { edges: [1], minPiece: 1 });
  stepSoftBodies(scene.world, [b], 1 / 120);
  const flags = mask(b, isSoftParticleDamaged);
  expect(flags).toBe('01100001');
  const twin = restoreScenario(snapshotScenario(scene));
  const rope = twin.softBodies.get('r')!;
  resetSoftPlasticity(rope);
  expect(mask(rope, isSoftParticleDamaged)).toBe(flags);
  tearSoftEdges(rope, [4]);
  expect(mask(rope, isSoftParticleDamaged)).toBe('01101101');
  expect(mask(b, isSoftParticleDamaged)).toBe(flags);
  for (const i of [-1, 1.5, 8])
    for (const read of [isSoftParticleDamaged, isSoftParticleOnSurface])
      expect(() => read(rope, i)).toThrow();
});
