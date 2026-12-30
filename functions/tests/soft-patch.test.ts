import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  createWorld,
  softState,
  stepSoftBodies,
  createWasmSoftStepper,
  refineSoftSurface,
  createScenario,
  snapshotScenario,
  restoreScenario,
  checksum,
  type SoftRecoveryOptions,
} from '../src/index';
interface Trial {
  dim: 2 | 3;
  x: number;
  rim: number;
  pace: number;
  pin: boolean;
  normal: boolean;
  swap: boolean;
  left: number[];
  right: number[];
}
const trials = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-soft-patch.json', import.meta.url), 'utf8')
) as Trial[];
const wasm = createWasmSoftStepper({ simd: 'required' });
const scalar = createWasmSoftStepper({ simd: 'off' });
const dt = 1 / 120;
for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const world = (integrator: 'semi-implicit-euler' | 'angular-momentum' = 'semi-implicit-euler') =>
    createWorld({ dims, gravity: v(0, 0), integrator });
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
  const ids = vertices.map((_, i) => i);
  const box = (x: number, r: number, half = 0.5) =>
    vertices.map((p) => p.map((u, i) => (i === 0 ? x + u * half : r * u)));
  const mesh = { surface, particleRadius: 0, linearDamping: 0, material: { edgeHertz: 0 } };
  for (const normal of [true, false]) {
    const pairResponse = normal ? 'rapier-normal' : 'rapier-gradient';
    const options = { iterations: 1, surfaceContacts: { recovery: { pairResponse } } } as const;
    it(
      dims +
        'D reproduces the Rapier 0.21 first-step velocities at every corner with ' +
        pairResponse,
      () => {
        const subset = trials.filter((r) => r.dim === dims && r.normal === normal);
        expect(subset.length).toBe(48);
        for (const { x, pace, swap, rim, pin, left, right } of subset) {
          const run = (advance: typeof stepSoftBodies) => {
            const w = world();
            const a = addSoftBody(w, {
              ...mesh,
              positions: box(0, swap ? rim : 0.5),
              pinned: pin ? ids : [],
            });
            const b = addSoftBody(w, { ...mesh, positions: box(x, swap ? 0.5 : rim) });
            const report = advance(w, [a, b], dt, {
              iterations: 1,
              surfaceContacts: { recovery: { pace, pairResponse } },
            });
            const hit = report.recovery!.overlaps[0]!;
            expect(hit.pairResponse).toBe(pairResponse);
            expect(hit.targetSpeed).toBeLessThanOrEqual(3 + 1e-12);
            expect(hit.measure).toBeCloseTo((1 - x) * (2 * rim) ** (dims - 1), 12);
            const actual = [...softState(a).velocities.flat(), ...softState(b).velocities.flat()];
            const reference = [...left, ...right];
            expect(actual.length).toBe(reference.length);
            for (const [i, value] of actual.entries())
              expect(Math.abs(value - reference[i]!)).toBeLessThan(2e-6);
            for (const [i, node] of hit.b.nodes.entries()) {
              const vel = softState(b).velocities[node]!;
              for (const [j, u] of vel.entries()) expect(hit.b.impulses[i]![j]).toBeCloseTo(u, 12);
            }
            return [report, checksum(w)];
          };
          const baseline = run(stepSoftBodies);
          expect(run(wasm)).toEqual(baseline);
          expect(run(scalar)).toEqual(baseline);
        }
      }
    );
    it(
      dims + 'D caps ' + pairResponse + ' at the most mobile particle and restarts on Wasm',
      () => {
        const scene = createScenario({
          version: 1,
          world: { dims, gravity: v(0, 0) },
          assets: [],
          instances: [],
          softBodies: [
            {
              id: 'outer',
              mesh: { type: 'mesh', positions: box(0, 0.5), surface },
              particleRadius: 0,
              linearDamping: 0,
              material: { edgeHertz: 0 },
            },
            {
              id: 'inner',
              mesh: { type: 'mesh', positions: box(0.8, 0.3), surface },
              particleRadius: 0,
              linearDamping: 0,
              material: { edgeHertz: 0 },
            },
          ],
        });
        const pair = [...scene.softBodies.values()];
        const hit = stepSoftBodies(scene.world, pair, dt, {
          iterations: 1,
          surfaceContacts: { recovery: { pairResponse, maxPatchSpeed: 0.27 } },
        }).recovery!.overlaps[0]!;
        expect(hit.targetSpeed).toBeCloseTo(0.27, 12);
        expect(
          Math.max(...pair.flatMap((s) => softState(s).velocities.map((p) => Math.hypot(...p))))
        ).toBeCloseTo(0.27, 12);
        const copy = restoreScenario(snapshotScenario(scene));
        const other = [...copy.softBodies.values()];
        for (let i = 0; i < 3; i++) {
          expect(wasm(copy.world, other, dt, options)).toEqual(
            stepSoftBodies(scene.world, pair, dt, options)
          );
          expect(checksum(copy.world)).toEqual(checksum(scene.world));
        }
      }
    );
    it(
      dims +
        'D scatters ' +
        pairResponse +
        ' through a refined skin and leaves pinned particles fixed',
      () => {
        const w = world(),
          a = addSoftBody(w, { ...mesh, positions: box(0, 0.5), pinned: ids }),
          b = addSoftBody(w, { ...mesh, positions: box(0.8, 0.3) });
        const skin = refineSoftSurface(b, 2);
        const hit = stepSoftBodies(w, [a, b], dt, {
          iterations: 1,
          surfaceContacts: { skins: [skin], recovery: { pairResponse } },
        }).recovery!.overlaps[0]!;
        expect(hit.b.skin).toBe(0);
        expect(hit.targetSpeed).toBeGreaterThan(0);
        expect(
          softState(a)
            .velocities.flat()
            .every((x) => x === 0)
        ).toBe(true);
        for (const [j, u] of hit.impulse.entries())
          expect(softState(b).velocities.reduce((s, p) => s + p[j]!, 0)).toBeCloseTo(u, 11);
      }
    );
  }
  it(dims + 'D validates the patch law before stepping', () => {
    const w = world(),
      a = addSoftBody(w, { ...mesh, positions: box(0, 0.5) }),
      before = checksum(w);
    for (const recovery of [
      { pairResponse: 'bad' },
      { maxPatchSpeed: -1 },
      { maxPatchSpeed: Infinity },
      { maxPatchSpeed: NaN },
    ]) {
      expect(() =>
        stepSoftBodies(w, [a], dt, {
          surfaceContacts: { recovery: recovery as SoftRecoveryOptions },
        })
      ).toThrow();
      expect(checksum(w)).toBe(before);
    }
  });
}
