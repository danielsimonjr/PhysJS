import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  loadScenario,
  serializeScenario,
  restoreScenario,
  snapshotScenario,
  createWasmSoftStepper,
  stepSoftBodies,
  getLinearVelocity,
  applyForce,
  type Scenario,
  createWorld,
  addSoftBody,
  setPosition,
  fractureSoftCell,
  softPieces,
} from '../src/index';

function mesh(dim: 2 | 3, n: number) {
  const positions: number[][] = [],
    cells: number[][] = [];
  const at = (a: number[]) => a[0]! + (n + 1) * (a[1]! + (n + 1) * a[2]!);
  const permutations =
    dim === 2
      ? [
          [0, 1],
          [1, 0],
        ]
      : [
          [0, 1, 2],
          [0, 2, 1],
          [1, 0, 2],
          [1, 2, 0],
          [2, 0, 1],
          [2, 1, 0],
        ];
  for (let k = 0; k <= (dim === 3 ? n : 0); k++)
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        positions.push([i, j, k].slice(0, dim));
        if (i === n || j === n || k === n) continue;
        for (const order of permutations) {
          const q = [i, j, k],
            ids = [at(q)];
          for (const d of order) {
            q[d] = q[d]! + 1;
            ids.push(at(q));
          }
          cells.push(ids);
        }
      }
  return { positions, cells };
}

type Measurement = {
  dim: 2 | 3;
  n: number;
  mode: number;
  minPiece: number | null;
  seed: number;
  pieces: number;
  groups: [number, number[], number][];
};
const data = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-partial.json', import.meta.url), 'utf8')
) as Measurement[];
for (const dims of [2, 3] as const)
  it(
    'matches local fracture connectivity and mass in Rapier ' + dims + 'D',
    () => {
      let peak = 0,
        samples = 0;
      for (const { dim, n, mode, minPiece, seed, pieces, groups } of data) {
        if (dim !== dims) continue;
        const { positions, cells } = mesh(dim, n);
        const world = createWorld({ dims, gravity: Array(dim).fill(0) });
        const b = addSoftBody(world, {
          positions,
          cells,
          particleMass: 1.5,
          elasticity: { youngModulus: 1200, poissonRatio: 0.25 },
        });
        for (const [i, p] of positions.entries()) {
          const [x, y] = p as [number, number];
          setPosition(world, b.particles[i]!, [
            mode === 0 ? 1.25 * x : mode === 1 ? x + 0.2 * y : x,
            mode === 2 ? 1.25 * y : y,
            ...p.slice(2),
          ]);
        }
        const event = fractureSoftCell(b, seed, minPiece ? { minPiece } : {});
        if (!event) throw Error('missed a requested fracture');
        expect(softPieces(b)).toHaveLength(pieces);
        const ids = new Set(event.copies.flat());
        const actual = [...ids]
          .map(
            (i) =>
              [
                event.copies.find(([, copy]) => copy === i)?.[0] ?? i,
                b.cells.flatMap((c, j) => (c.nodes.includes(i) ? [j] : [])),
                b.masses[i]!,
              ] as [number, number[], number]
          )
          .sort((a, b) => a[0] - b[0] || a[1][0]! - b[1][0]!);
        expect(actual.map((g) => g.slice(0, 2))).toEqual(groups.map((g) => g.slice(0, 2)));
        const springs = new Set(b.edges.map((e) => [e.a, e.b].sort((a, b) => a - b).join(',')));
        expect(springs.size).toBe(b.edges.length);
        for (const c of b.cells)
          for (const i of c.nodes)
            for (const j of c.nodes) if (i < j) expect(springs.has(i + ',' + j)).toBe(true);
        for (const [k, g] of groups.entries())
          peak = Math.max(peak, Math.abs(actual[k]![2] - g[2]));
        samples++;
      }
      expect(peak).toBeLessThan(1.3e-7);
      expect(samples).toBe(dims === 2 ? 300 : 288);
    },
    30000
  );

it('shares a pending force across three sectors and resumes each sector through a checkpoint', () => {
  const control = data.find(
    (r) => r.dim === 3 && r.groups.some(([v]) => r.groups.filter(([j]) => j === v).length === 3)
  )!;
  const { dim, n, mode, seed, minPiece, groups } = control;
  const source = groups.find(([v]) => groups.filter(([j]) => j === v).length === 3)![0];
  const doc: Scenario = {
    version: 1,
    world: { dims: dim, gravity: [0, 0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'block',
        mesh: { type: 'mesh', ...mesh(dim, n) },
        particleMass: 1.5,
        material: { edgeHertz: 0, volumeHertz: 0, bendHertz: 0 },
      },
    ],
  };
  const scene = loadScenario(serializeScenario(doc, 'json'), 'json');
  const b = scene.softBodies.get('block')!;
  for (const [i, p] of b.rest.entries()) {
    const [x, y] = p as [number, number];
    setPosition(scene.world, b.particles[i]!, [
      mode === 0 ? 1.25 * x : mode === 1 ? x + 0.2 * y : x,
      mode === 2 ? 1.25 * y : y,
      p[2]!,
    ]);
  }
  applyForce(scene.world, b.particles[source]!, [3, -6, 1.5]);
  const event = fractureSoftCell(b, seed, minPiece ? { minPiece } : {})!;
  const copies = [source, ...event.copies.filter(([i]) => i === source).map(([, j]) => j)];
  expect(copies).toHaveLength(3);
  const saved = snapshotScenario(scene);
  const restored = restoreScenario(saved);
  expect(snapshotScenario(restored)).toEqual(saved);
  const after = restored.softBodies.get('block')!;
  const dt = 0.0025;
  stepSoftBodies(scene.world, [b], dt, { iterations: 1 });
  createWasmSoftStepper()(restored.world, [after], dt, { iterations: 1 });
  for (const i of copies) {
    const v = getLinearVelocity(scene.world, b.particles[i]!);
    for (const [k, acc] of [2, -4, 1].entries()) expect(v[k]).toBeCloseTo(acc * dt, 12);
  }
  expect(snapshotScenario(restored)).toEqual(snapshotScenario(scene));
});
