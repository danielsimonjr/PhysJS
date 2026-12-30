import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  refineSoftSurface,
  checksum,
  createWorld,
  createWasmSoftStepper,
  softState,
  stepSoftBodies,
  type SoftRecoveryOptions,
} from '../src/index';

const trials = readFileSync(new URL('./fixtures/rapier-pressure-grid.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((line) => {
    const [dim, normal, pin, x, rim, offset, z, split, ...expected] = line.split(',').map(Number);
    return { dim, normal, pin, x: x!, rim: rim!, offset: offset!, z: z!, split, expected };
  });
const wasm = createWasmSoftStepper();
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

  for (const [name, step] of [
    ['TS', stepSoftBodies],
    ['WASM', wasm],
  ] as const) {
    for (const z of dims === 2 ? [0] : [0, 0.275]) {
      for (const split of [0, 1, 2, 3, 4, 5]) {
        it(
          [
            name,
            dims + 'D',
            'grid',
            split,
            'at Z',
            z,
            'checks every particle, pin and pressure impulse',
          ].join(' '),
          () => {
            const subset = trials.filter((r) => r.z === z && r.dim === dims && r.split === split);
            expect(subset.length).toBe(z ? 96 : 36);
            let residual = 0,
              subdivided = 0;
            for (const { normal, pin, x, rim, offset, expected } of subset) {
              const w = world();
              const a = addSoftBody(w, { ...mesh, positions: box(0, 0.5), pinned: pin ? ids : [] });
              const b = addSoftBody(w, {
                ...mesh,
                positions: box(x, rim).map((p) =>
                  p.map((value, i) => (i === 1 ? value + offset : i === 2 ? value + z : value))
                ),
              });
              const pairResponse = normal ? 'rapier-normal' : 'rapier-gradient';
              const report = step(w, [a, b], 1 / 120, {
                iterations: 1,
                surfaceContacts: {
                  recovery: {
                    pairResponse,
                    overlapMultiVolume: split > 0,
                    overlapSplit: split || 3,
                    patchConstraints: 'along-normal',
                  },
                },
              });
              expect(report.recovery!.overlaps).toHaveLength(1);
              const hit = report.recovery!.overlaps[0]!;
              const count = hit.pressureCells ?? 1;
              if (count > 1) subdivided++;
              expect(count).toBeLessThanOrEqual(Math.max(1, split) ** (dims - 1));
              const width = Math.min(0.5, rim + offset) - Math.max(-0.5, offset - rim);
              const height = dims === 2 ? 1 : Math.min(0.5, z + rim) - Math.max(-0.5, z - rim);
              expect(hit.measure).toBeCloseTo((1 - x) * width * height, 10);
              const left = softState(a).velocities,
                right = softState(b).velocities;
              for (const [side, velocities] of [
                [hit.a, left],
                [hit.b, right],
              ] as const) {
                expect(side.nodes.length).toBe(ids.length);
                const delta = side.nodes.flatMap((id, i) =>
                  velocities[id]!.map(
                    (u, k) => u - (side === hit.a && pin ? 0 : side.impulses[i]![k]!)
                  )
                );
                expect(Math.max(...delta.map(Math.abs))).toBeLessThan(1e-10);
              }
              for (const [i, value] of hit.impulse.entries())
                expect(hit.b.impulses.reduce((sum, u) => sum + u[i]!, 0)).toBeCloseTo(value, 10);
              const actual = [...left.flat(), ...right.flat()];
              expect(actual.length).toBe(expected.length);
              const err = Math.max(...actual.map((u, i) => Math.abs(u - expected[i]!)));
              if (err > 2e-6) residual++;
              expect(err).toBeLessThan(z && pin ? 6.1e-6 : 2e-6);
            }
            expect(residual).toBeLessThanOrEqual(z ? [0, 0, 6, 6, 4, 2][split]! : 0);
            const counts =
              dims === 2 ? [0, 0, 12, 12, 8, 8] : z ? [0, 0, 60, 56, 48, 44] : [0, 0, 0, 0, 0, 0];
            expect(subdivided).toBe(counts[split]!);
          }
        );
      }
    }
  }
  it(
    dims + 'D combines shared skin support across cells and leaves balanced recovery unchanged',
    () => {
      function run(
        step: typeof stepSoftBodies,
        pairResponse: 'balanced' | 'rapier-gradient',
        split: boolean
      ) {
        const w = world();
        const a = addSoftBody(w, { ...mesh, positions: box(0, 0.5), pinned: ids });
        const b = addSoftBody(w, {
          ...mesh,
          positions: box(0.84, 0.3).map((u) =>
            u.map((q, i) => (i === 1 ? q + 0.245 : i === 2 ? q + 0.275 : q))
          ),
        });
        const skins = [refineSoftSurface(a, 2), refineSoftSurface(b, 2)];
        const hit = step(w, [a, b], 1 / 120, {
          iterations: 3,
          surfaceContacts: { skins, recovery: { pairResponse, overlapMultiVolume: split } },
        }).recovery!.overlaps[0]!;
        expect(hit.a.skin).toBe(0);
        expect(hit.b.skin).toBe(1);
        const v = softState(b).velocities;
        for (const [j, id] of hit.b.nodes.entries()) {
          for (const [k, speed] of v[id]!.entries())
            expect(speed).toBeCloseTo(hit.b.impulses[j]![k]!, 10);
        }
        expect(
          softState(a)
            .velocities.flat()
            .every((x) => x === 0)
        ).toBe(true);
        expect(hit.targetSpeed).toBeGreaterThan(0);
        return hit;
      }
      const ts = run(stepSoftBodies, 'rapier-gradient', true);
      expect(ts.pressureCells!).toBeGreaterThan(1);
      expect(run(wasm, 'rapier-gradient', true)).toEqual(ts);
      expect(run(stepSoftBodies, 'balanced', true)).toEqual(run(wasm, 'balanced', false));
    }
  );
  it(dims + 'D rejects invalid pressure grid parameters before stepping', () => {
    const w = world();
    const a = addSoftBody(w, { ...mesh, positions: box(0, 0.5) });
    const before = checksum(w);
    for (const options of [
      { overlapMultiVolume: 2 },
      ...[0, 1.1, NaN, Infinity, 65536].map((overlapSplit) => ({ overlapSplit })),
    ]) {
      expect(() =>
        stepSoftBodies(w, [a], 1 / 120, {
          surfaceContacts: { recovery: options as SoftRecoveryOptions },
        })
      ).toThrow();
      expect(checksum(w)).toBe(before);
    }
  });
}
