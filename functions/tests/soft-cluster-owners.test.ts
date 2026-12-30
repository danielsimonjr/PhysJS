import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createScenario,
  createWasmSoftStepper,
  getSoftClusterShapeMatching,
  restoreScenario,
  snapshotScenario,
  stepScenarioSoftBodies,
  stepSoftBodies,
  setPendingSoftTears,
  setSoftClusterShapeMatching,
  isSoftClusterLive,
  type Scenario,
} from '../src/index';
type Piece = [owner: number, retained: boolean, ...particles: number[]];
const inputs = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-cluster-owners.json', import.meta.url), 'utf8')
) as {
  dim: 2 | 3;
  n: number;
  mass: number;
  pin: boolean;
  input: number[];
  selections: Piece[][];
}[];
const wasm = createWasmSoftStepper();

for (const [name, advance] of [
  ['TS', stepSoftBodies],
  ['WASM', wasm],
] as const)
  it(
    'matches cluster membership, transferred owners and retained selections against Rapier on ' +
      name,
    () => {
      let total = 0,
        moved = 0;
      for (const { dim, n, mass, pin, input, selections } of inputs) {
        const all = Array.from({ length: n }, (_, i) => i);
        const subsets = [
          all,
          all.slice(0, 4),
          all.slice(-4),
          all.slice(1, n - 1),
          [1, n - 2],
          [0, 1],
          [2, 3, 4],
        ];
        const masses = all.map((i) =>
          mass === 0
            ? 1
            : mass === 1
              ? (i + 2) / 4
              : mass === 2
                ? (n + 1 - i) / 4
                : i === 1
                  ? 24
                  : 1
        );
        const p = (x = 0) => [x, 0, 0].slice(0, dim);
        const scene = createScenario({
          version: 1,
          assets: [],
          instances: [],
          world: { dims: dim, gravity: p() },
          softBodies: [
            {
              id: 'line',
              mesh: { type: 'rope', start: p(), end: p((n - 1) / 2), particles: n },
              particleRadius: 0,
              masses,
              pinned: pin ? [0, n - 1] : [],
              pendingTears: { edges: input, minPiece: 1 },
              material: { edgeHertz: 5, bendHertz: 5, dampingRatio: 0.25 },
            },
          ],
          softClusters: subsets.map((particles, i) => ({
            id: 'group' + i,
            body: 'line',
            particles,
          })),
        });
        const report = stepScenarioSoftBodies(scene, 1 / 120, {
          iterations: 4,
          advance,
          splitClusters: true,
        });
        const ids = report.divisions[0]!.pieces.map((p) => p.id);
        for (const [i, parts] of selections.entries()) {
          const actual: Piece[] = report.clusterPieces
            .filter((row) => row.source === 'group' + i)
            .map(({ source, id, owner }) => {
              const cluster = scene.softClusters.get(id)!;
              expect(cluster.body === scene.softBodies.get(owner)).toBe(true);
              return [ids.indexOf(owner), source === id, ...cluster.particles] as Piece;
            })
            .sort((a, b) => a[0] - b[0] || a[2]! - b[2]!);
          total += actual.length;
          if (actual.some((a) => a[1] && a[0] !== 0)) moved++;
          expect(actual).toEqual(parts);
        }
      }
      expect(inputs).toHaveLength(288);
      expect(total).toBe(4288);
      expect(moved).toBe(644);
    },
    30000
  );

it('keeps cluster names and matching across repeat transfers and a cross-backend restart', () => {
  const doc: Scenario = {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'line',
        mesh: { type: 'rope', start: [0, 0], end: [12, 0], particles: 13 },
        particleRadius: 0,
        pendingTears: { edges: [5], minPiece: 1 },
      },
    ],
    softClusters: [
      { id: 'guide', body: 'line', particles: Array.from({ length: 13 }, (_, i) => i) },
      { id: 'guide#1', body: 'line', particles: [0, 1] },
    ],
  };
  const scene = createScenario(doc);
  const old = scene.softClusters.get('guide')!;
  const spring = { hertz: 4, dampingRatio: 0.8 };
  setSoftClusterShapeMatching(old, spring);
  const first = stepScenarioSoftBodies(scene, 0.001, { splitClusters: true });
  expect(first.retained).toEqual([]);
  expect(isSoftClusterLive(old)).toBe(false);
  expect([...scene.softClusters.keys()]).toEqual(['guide', 'guide#1', 'guide#2']);
  expect(getSoftClusterShapeMatching(scene.softClusters.get('guide#2')!)).toEqual(spring);
  expect(scene.softClusters.get('guide#1')!.body === scene.softBodies.get('line#1')).toBe(true);
  const child = scene.softBodies.get('line#1')!;
  setPendingSoftTears(child, { edges: [2], minPiece: 1 });
  const saved = snapshotScenario(scene);
  const twin = restoreScenario(saved);
  expect(snapshotScenario(twin)).toEqual(saved);
  for (const current of [scene, twin]) {
    const report = stepScenarioSoftBodies(current, 0.001, {
      advance: current === scene ? wasm : stepSoftBodies,
      splitClusters: true,
    });
    expect(report.divisions[0]?.parent).toBe('line#1');
    expect(current.softClusters.has('guide#2#1')).toBe(true);
    expect(getSoftClusterShapeMatching(current.softClusters.get('guide#2#1')!)).toEqual(spring);
  }
  expect(snapshotScenario(scene)).toEqual(snapshotScenario(twin));
  const after = restoreScenario(snapshotScenario(twin));
  expect([...after.softClusters.keys()]).toEqual([...scene.softClusters.keys()]);
  expect(snapshotScenario(after)).toEqual(snapshotScenario(scene));
  stepScenarioSoftBodies(after, 0.001, { advance: wasm, splitClusters: true });
  stepScenarioSoftBodies(scene, 0.001, { splitClusters: true });
  expect(snapshotScenario(after)).toEqual(snapshotScenario(scene));
});
