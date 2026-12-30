import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createScenario,
  loadScenario,
  serializeScenario,
  stepSoftBodies,
  createWasmSoftStepper,
  stepScenarioSoftBodies,
  scenarioCollisionSkins,
  updateSoftSkin,
  snapshotScenario,
  restoreScenario,
  type Scenario,
} from '../src/index';
const controls = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-skin-pieces.json', import.meta.url), 'utf8')
) as {
  n: number;
  enabled: boolean;
  input: number[];
  vertices: number[];
  indices: number[];
  pieces: {
    group: number[];
    meshes: { skin: boolean; enabled: boolean; positions: number[]; indices: number[] }[];
  }[];
}[];
function doc({ n, enabled, input, vertices, indices }: (typeof controls)[number]): Scenario {
  const positions =
    n === 4
      ? [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, -1],
        ]
      : [
          [0, 0, 0],
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
          [0, 0, -1],
        ];
  const cells =
    n === 4
      ? [
          [0, 1, 2],
          [0, 3, 1],
        ]
      : [
          [0, 1, 2, 3],
          [0, 2, 1, 4],
        ];
  return {
    version: 1,
    world: n === 4 ? { dims: 2, gravity: [0, 0] } : { dims: 3, gravity: [0, 0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'bar',
        mesh: { type: 'mesh', positions, cells },
        particleMass: 1,
        particleRadius: 0,
        elasticity: { youngModulus: 1200, poissonRatio: 0.25 },
        pendingTears: { cells: input, minPiece: 1 },
      },
    ],
    softSkins: [
      { id: 'material', body: 'bar', collision: enabled, binding: { vertices, indices } },
    ],
  };
}
const wasm = createWasmSoftStepper();
for (const advance of [stepSoftBodies, wasm])
  it(
    'tracks Rapier standalone skins and active contact assignments on ' +
      (advance === wasm ? 'WASM' : 'TS'),
    () => {
      let count = 0,
        colliding = 0,
        max = 0;
      for (const sample of controls) {
        const scene = createScenario(doc(sample));
        const report = stepScenarioSoftBodies(scene, 0.0001, { advance, splitSkins: true });
        const pieces = report.divisions[0]!.pieces;
        expect(pieces.map((p) => p.particleIndices)).toEqual(sample.pieces.map((p) => p.group));
        const saved = snapshotScenario(scene),
          twin = restoreScenario(saved);
        expect(snapshotScenario(twin)).toEqual(saved);
        for (const [i, part] of sample.pieces.entries()) {
          const owner = pieces[i]!.id;
          const mesh = part.meshes.find((m) => m.skin);
          const entry = report.skinPieces!.find((m) => m.owner === owner);
          expect(!!entry).toBe(!!mesh);
          if (!mesh || !entry) continue;
          expect(entry.source).toBe('material');
          expect(entry.collision).toBe(mesh.enabled);
          for (const current of [scene, twin]) {
            const skin = current.softSkins.get(entry.id)!;
            expect(skin.body === current.softBodies.get(owner)).toBe(true);
            expect(scenarioCollisionSkins(current).includes(skin)).toBe(mesh.enabled);
            const data = updateSoftSkin(skin);
            expect([...data.indices]).toEqual(mesh.indices);
            expect(data.positions.length).toBe(mesh.positions.length);
            for (const v of new Set(mesh.indices))
              for (let d = 0; d < current.world.dims; d++) {
                const k = v * current.world.dims + d;
                max = Math.max(max, Math.abs(data.positions[k]! - mesh.positions[k]!));
              }
          }
          if (mesh.enabled) colliding++;
          count++;
        }
      }
      expect(max).toBeLessThan(1e-6);
      expect(count).toBe(96);
      expect(colliding).toBe(40);
    },
    30000
  );

it('keeps the old indexing by default and transfers overlapping direct and refined skins on request', () => {
  const base = doc(controls[4]!);
  const spec: Scenario = {
    ...base,
    softSkins: [
      ...base.softSkins!,
      { id: 'material#1', body: 'bar', binding: { mode: 'refine', subdivisions: 2 } },
      {
        id: 'corners',
        body: 'bar',
        binding: { mode: 'direct', particles: [0, 1, 2, 3], indices: [0, 2, 0, 3] },
      },
    ],
  };
  const kept = createScenario(spec);
  expect(stepScenarioSoftBodies(kept, 0.0001).retained).toEqual(['bar']);
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(spec, format), format);
    const result = stepScenarioSoftBodies(scene, 0.0001, { splitSkins: true, advance: wasm });
    expect(result.skinPieces).toHaveLength(6);
    expect(scene.softSkins.has('material#2')).toBe(true);
    for (const { id, owner, source } of result.skinPieces!) {
      const skin = scene.softSkins.get(id)!;
      expect(skin.body === scene.softBodies.get(owner)).toBe(true);
      if (source === 'material#1') expect(updateSoftSkin(skin).closed).toBe(true);
    }
    const saved = snapshotScenario(scene);
    const other = restoreScenario(saved);
    stepScenarioSoftBodies(scene, 0.001, { surfaceContacts: true });
    stepScenarioSoftBodies(other, 0.001, {
      surfaceContacts: { skins: scenarioCollisionSkins(other) },
      advance: wasm,
    });
    expect(snapshotScenario(other)).toEqual(snapshotScenario(scene));
    const changed = new Map(scene.softSkins);
    changed.delete('material#2');
    expect(() => snapshotScenario({ ...scene, softSkins: changed })).toThrow();
  }
  const a = base.softSkins![0]!;
  expect(() =>
    createScenario({ ...base, softSkins: [{ ...a, collision: 4 as unknown as boolean }] })
  ).toThrow();
  expect(() => createScenario({ ...base, softSkins: [a, { ...a, id: 'duplicate' }] })).toThrow();
});
it('separates a standalone skin and a collision cluster on the same lattice only with both options', () => {
  const sample = controls[37]!;
  const base = doc(sample);
  const spec: Scenario = {
    ...base,
    softClusters: [
      {
        id: 'shell',
        body: 'bar',
        particles: [0, 1, 2, 3, 4],
        meshes: [
          {
            id: 'corner',
            binding: { mode: 'direct', particles: [0, 1, 2, 3, 4], indices: [0, 1, 3, 0, 2, 4] },
          },
        ],
      },
    ],
  };
  for (const opts of [{ splitSkins: true }, { splitClusters: true }]) {
    const scene = createScenario(spec);
    expect(stepScenarioSoftBodies(scene, 0.0001, opts).retained).toEqual(['bar']);
    expect(scene.softBodies.size).toBe(1);
  }
  const scene = createScenario(spec);
  const report = stepScenarioSoftBodies(scene, 0.0001, {
    splitSkins: true,
    splitClusters: true,
    advance: wasm,
  });
  expect(report.skinPieces).toHaveLength(2);
  expect(report.clusterPieces).toHaveLength(2);
  const saved = snapshotScenario(scene);
  expect(snapshotScenario(restoreScenario(saved))).toEqual(saved);
  const skins = scene.scenario.softSkins!;
  Object.assign(scene.scenario, { softSkins: [] });
  expect(() => snapshotScenario(scene)).toThrow('checkpoint skin bindings changed');
  Object.assign(scene.scenario, { softSkins: skins });
  expect(snapshotScenario(scene)).toEqual(saved);
});
