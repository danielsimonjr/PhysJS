import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  stepScenarioSoftBodies,
  scenarioSoftPieces,
  scenarioSoftOrigin,
  createWasmSoftStepper,
  stepSoftBodies,
  loadScenario,
  createScenario,
  serializeScenario,
  snapshotScenario,
  restoreScenario,
  setPendingSoftTears,
  setPosition,
  setLinearVelocity,
  type Scenario,
} from '../src/index';

interface Trial {
  dim: 2 | 3;
  n: number;
  mass: number;
  pin: boolean;
  input: number[];
  groups: { members: number[]; masses: number[]; root: boolean }[];
}
const data = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-owner.json', import.meta.url), 'utf8')
) as Trial[];
const wasm = createWasmSoftStepper();
for (const [label, advance] of [
  ['TS', stepSoftBodies],
  ['WASM', wasm],
] as const)
  it(
    'assigns the original Rapier owner and piece order by material length on ' + label,
    () => {
      let parts = 0,
        peak = 0;
      expect(data).toHaveLength(576);
      for (const { dim, n, mass, pin, input, groups } of data) {
        const masses = Array.from({ length: n }, (_, i) =>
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
        const x = (i: number) =>
          i / 2 + ((mass === 4 && i > 0) || (mass === 5 && i === n - 1) ? 20 : 0);
        const p = (v: number) => [v, 0, 0].slice(0, dim);
        const doc: Scenario = {
          version: 1,
          world: { dims: dim, gravity: p(0) },
          assets: [],
          instances: [],
          softBodies: [
            {
              id: 'line',
              masses,
              pinned: pin ? [0, n - 1] : [],
              particleRadius: 0,
              mesh:
                mass < 4
                  ? { type: 'rope', start: p(0), end: p(x(n - 1)), particles: n }
                  : {
                      type: 'mesh',
                      positions: masses.map((_, i) => p(x(i))),
                      edges: Array.from({ length: n - 1 }, (_, i) => [i, i + 1]),
                    },
              material: { edgeHertz: 5, bendHertz: 5, dampingRatio: 0.25 },
              pendingTears: { edges: input, minPiece: 1, maxTearsPerStep: n },
            },
          ],
        };
        const scene = createScenario(doc);
        const original = scene.softBodies.get('line')!;
        const report = stepScenarioSoftBodies(scene, 1 / 120, { advance, iterations: 4 });
        expect(report.bodyNames).toEqual(['line']);
        expect(report.retained).toEqual([]);
        expect(report.divisions).toHaveLength(1);
        const pieces = report.divisions[0]!.pieces;
        expect(pieces).toHaveLength(groups.length);
        expect(scenarioSoftPieces(scene, 'line')).toEqual(pieces.slice(1).map((q) => q.id));
        for (const [k, g] of groups.entries()) {
          const { id, body, particleIndices } = pieces[k]!;
          expect(body === original).toBe(g.root);
          expect(scenarioSoftOrigin(scene, id)).toBe(g.root ? null : 'line');
          expect(particleIndices).toEqual(g.members);
          expect(body.masses.length).toBe(g.masses.length);
          g.masses.forEach((m, i) => {
            peak = Math.max(peak, Math.abs(body.masses[i]! - m));
          });
          parts++;
        }
      }
      expect(peak).toBeLessThan(3e-7);
      expect(parts).toBe(1512);
    },
    30000
  );

for (const format of ['json', 'yaml'] as const)
  it(
    'allocates collision-free child names across repeated ' +
      format +
      ' tears, restores and independent loads',
    () => {
      const doc: Scenario = {
        version: 1,
        world: { dims: 2, gravity: [0, 0] },
        assets: [],
        instances: [],
        softBodies: [
          {
            id: 'a',
            mesh: { type: 'rope', start: [0, 0], end: [12, 0], particles: 13 },
            particleRadius: 0,
            pendingTears: { edges: [5], minPiece: 1 },
          },
          {
            id: 'a#1',
            mesh: { type: 'rope', start: [0, 1], end: [4, 1], particles: 5 },
            particleRadius: 0,
            pendingTears: { edges: [2], minPiece: 1 },
          },
        ],
      };
      const scene = loadScenario(serializeScenario(doc, format), format);
      const report = stepScenarioSoftBodies(scene, 0.0025);
      expect(report.bodyNames).toEqual(['a', 'a#1']);
      expect(scenarioSoftPieces(scene, 'a')).toEqual(['a#2']);
      expect(scenarioSoftPieces(scene, 'a#1')).toEqual(['a#1#1']);
      setPendingSoftTears(scene.softBodies.get('a#2')!, { edges: [2], minPiece: 1 });
      setPendingSoftTears(scene.softBodies.get('a')!, { edges: [2], minPiece: 1 });
      const second = restoreScenario(snapshotScenario(scene));
      for (const s of [scene, second]) {
        stepScenarioSoftBodies(s, 0.0025, { advance: s === scene ? stepSoftBodies : wasm });
        expect(scenarioSoftPieces(s, 'a')).toEqual(['a#2', 'a#3']);
        expect(scenarioSoftOrigin(s, 'a#2#1')).toBe('a#2');
        expect(scenarioSoftPieces(s, 'a#2')).toEqual(['a#2#1']);
        for (const h of s.softBodies.get('a#2#1')!.particles) setLinearVelocity(s.world, h, [0, 1]);
        stepScenarioSoftBodies(s, 0.0025, { advance: s === scene ? wasm : stepSoftBodies });
      }
      const saved = snapshotScenario(scene);
      expect(snapshotScenario(second)).toEqual(saved);
      const next = restoreScenario(saved);
      expect(snapshotScenario(next)).toEqual(saved);
      expect(scenarioSoftOrigin(next, 'a#2#1')).toBe('a#2');
      expect(() => scenarioSoftOrigin(next, 'missing')).toThrow();
    }
  );

it('retains the longer cell strip and a disconnected untouched component under the original name', () => {
  const positions = Array.from({ length: 5 }, (_, i) => [
    [i, 0],
    [i, 1],
  ]).flat();
  const cells = Array.from({ length: 4 }, (_, i) => [
    [2 * i, 2 * i + 2, 2 * i + 1],
    [2 * i + 1, 2 * i + 2, 2 * i + 3],
  ]).flat();
  positions.push([10, 0], [12, 0], [10, 2]);
  cells.push([10, 11, 12]);
  const scene = createScenario({
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'panel',
        mesh: { type: 'mesh', positions, cells },
        elasticity: { youngModulus: 1200, poissonRatio: 0.25 },
        pendingTears: { cells: [2], minPiece: 1 },
      },
    ],
  });
  const b = scene.softBodies.get('panel')!;
  for (const [i, p] of b.rest.entries())
    if (p[0]! > 1) setPosition(scene.world, b.particles[i]!, [p[0]! + 0.2, p[1]!]);
  const report = stepScenarioSoftBodies(scene, 0.0001, { iterations: 1 });
  expect(report.divisions[0]?.pieces.map((p) => p.cellIndices)).toEqual([
    [2, 3, 4, 5, 6, 7, 8],
    [0, 1],
  ]);
  const saved = snapshotScenario(scene);
  expect(snapshotScenario(restoreScenario(saved))).toEqual(saved);
});

it('restores a nonuniform strand with the original cluster still bound', () => {
  const scene = createScenario({
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'rope',
        mesh: {
          type: 'mesh',
          positions: [
            [0, 0],
            [2, 0],
            [3, 0],
            [4, 0],
          ],
          edges: [
            [0, 1],
            [1, 2],
            [2, 3],
          ],
        },
        masses: [1, 6, 1, 1],
        pendingTears: { edges: [1], minPiece: 1 },
      },
    ],
    softClusters: [{ id: 'group', body: 'rope', particles: [0, 1, 2] }],
  });
  const report = stepScenarioSoftBodies(scene, 0.001);
  expect(report.retained).toEqual(['rope']);
  expect(report.divisions).toHaveLength(0);
  expect(scene.softBodies.get('rope')!.masses).toEqual([1, 4, 1, 1, 2]);
  const saved = snapshotScenario(scene);
  const next = restoreScenario(saved);
  expect(snapshotScenario(next)).toEqual(saved);
  expect(next.softBodies.get('rope')!.masses).toEqual([1, 4, 1, 1, 2]);
  expect(next.softClusters.get('group')!.body === next.softBodies.get('rope')).toBe(true);
});
