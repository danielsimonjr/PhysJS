import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  addSoftCluster,
  createWorld,
  createWasmSoftStepper,
  loadScenario,
  removeSoftCluster,
  restoreScenario,
  serializeScenario,
  setPosition,
  setSoftClusterMaterial,
  snapshotScenario,
  softCellResponse,
  softState,
  stepSoftBodies,
  type Scenario,
  type SoftElasticity,
  type SoftClusterMaterial,
} from '../src/index';

interface Region {
  dim: 2 | 3;
  model: 1 | 2;
  mode: number;
  x: number[][];
  start: number[];
  cells: number[][];
  edges: number[];
  elastic: SoftElasticity;
  material: { tearForce: number; tearStrain: number | null; tearSmoothing: number };
  groups: ({ particles: number[] } & SoftClusterMaterial)[];
  dt: number;
  overrides: number[][][];
  frames: [number, number[], number[], number[]][];
}
const reference: Region[] = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-regions.json', import.meta.url), 'utf8')
);
for (const [name, step] of [
  ['TypeScript', stepSoftBodies],
  ['scalar WASM', createWasmSoftStepper({ simd: 'off' })],
  ['SIMD WASM', createWasmSoftStepper({ simd: 'required' })],
] as const)
  for (const dim of [2, 3] as const) {
    it(
      'matches Rapier ' + dim + 'D overlapping region updates, cell stresses and motion on ' + name,
      () => {
        const cases = reference.filter((c) => c.dim === dim);
        expect(cases.length).toBe(96);
        for (const {
          model,
          mode,
          x,
          start,
          cells,
          edges,
          elastic,
          material,
          groups,
          dt,
          overrides,
          frames,
        } of cases) {
          const w = createWorld({ dims: dim, gravity: x[0]! });
          const b = addSoftBody(w, {
            positions: x,
            cells,
            edges: edges.flatMap((a, i) => (i % 2 ? [] : [[a, edges[i + 1]!]])),
            material: { ...material, tearStrain: material.tearStrain ?? 0 },
            elasticity: { model: model === 1 ? 'corotational' : 'neo-hookean', ...elastic },
          });
          for (const [i, { particles, ...patch }] of groups.entries()) {
            const cluster = addSoftCluster(b, particles);
            setSoftClusterMaterial(cluster, patch);
            if (mode === 2) removeSoftCluster(cluster);
            expect([
              b.cells.map((c) => c.stiffnessScale),
              b.cells.map((c) => c.tearResistance),
              b.edges.map((c) => c.tearResistance),
            ]).toEqual(overrides[i]!);
          }
          setPosition(w, b.particles[1]!, start);
          let i = 0;
          for (const [frame, pos, velocity, stress] of frames) {
            while (i < frame) {
              const r = step(w, [b], dt, { iterations: 1 });
              expect(r.elastic![0]!.converged).toBeTrue();
              expect(r.tears.length).toBe(0);
              i++;
            }
            const st = softState(b);
            for (const [a, y, limit] of [
              [st.positions.flat(), pos, dim === 2 ? 3.5e-6 : 2.9e-6],
              [st.velocities.flat(), velocity, dim === 2 ? 3.4e-5 : 6.2e-5],
              [b.cells.map((c) => c.stress), stress, dim === 2 ? 3.2e-7 : 2.4e-6],
            ] as const)
              expect(Math.max(...a.map((q, k) => Math.abs(q - y[k]!)))).toBeLessThan(limit);
          }
        }
      },
      30000
    );
  }
const doc: Scenario = {
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [
    {
      id: 'patch',
      mesh: {
        type: 'mesh',
        positions: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        cells: [
          [0, 1, 2],
          [1, 3, 2],
        ],
      },
      elasticity: { youngModulus: 500 },
      material: { tearStrain: 0.6, tearSmoothing: 0.01 },
    },
  ],
  softClusters: [
    {
      id: 'left',
      body: 'patch',
      particles: [0, 1, 2],
      material: {
        stiffnessScale: 2,
        tearResistance: 1.25,
        edgeSoftness: { hertz: 15, dampingRatio: 0.5 },
      },
    },
  ],
};
it('updates a material region atomically and retains its force scale after removal', () => {
  const scene = loadScenario(serializeScenario(doc, 'json'), 'json'),
    b = scene.softBodies.get('patch')!,
    region = scene.softClusters.get('left')!;
  setPosition(b.world, b.particles[1]!, [1.125, 0]);
  const start = softCellResponse(b, 0).energy;
  expect(() =>
    setSoftClusterMaterial(region, { stiffnessScale: 0.5, tearResistance: 0 })
  ).toThrow();
  expect(() =>
    setSoftClusterMaterial(region, {
      stiffnessScale: 0.5,
      edgeSoftness: { hertz: -1, dampingRatio: 0 },
    })
  ).toThrow();
  expect(softCellResponse(b, 0).energy).toBe(start);
  expect(b.edges[0]!.hertz).toBe(15);
  setSoftClusterMaterial(region, { stiffnessScale: 1, edgeSoftness: false });
  expect(b.edges[0]!.hertz).toBeNull();
  expect(b.edges[0]!.tearResistance).toBe(1.25);
  expect(softCellResponse(b, 0).energy).toBe(start / 2);
  setSoftClusterMaterial(region, { stiffnessScale: 0 });
  removeSoftCluster(region);
  expect(() => setSoftClusterMaterial(region, { stiffnessScale: 1 })).toThrow();
  expect(softCellResponse(b, 0).energy).toBe(0);
  expect(softCellResponse(b, 1).energy).toBeGreaterThan(0);
});
it('restores filtered stress and live region edits, even when every override has been cleared', () => {
  for (const format of ['json', 'yaml'] as const)
    for (const clear of [true, false]) {
      const scene = loadScenario(serializeScenario(doc, format), format),
        b = scene.softBodies.get('patch')!,
        region = scene.softClusters.get('left')!;
      setSoftClusterMaterial(region, {
        stiffnessScale: clear ? 1 : 0.25,
        tearResistance: clear ? 1 : 2,
        edgeSoftness: false,
      });
      if (!clear) {
        setPosition(b.world, b.particles[1]!, [1.125, 0]);
        stepSoftBodies(b.world, [b], 0.01);
        expect(b.cells[0]!.stress).toBeGreaterThan(0);
      }
      const copy = restoreScenario(snapshotScenario(scene)),
        other = copy.softBodies.get('patch')!;
      expect(other.cells).toEqual(b.cells);
      expect(other.edges).toEqual(b.edges);
      for (const s of [b, other]) stepSoftBodies(s.world, [s], 0.01);
      expect(other.cells).toEqual(b.cells);
      expect(softState(other)).toEqual(softState(b));
    }
});
