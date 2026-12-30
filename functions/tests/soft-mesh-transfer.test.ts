import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';
import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createScenario,
  addSoftClusterMesh,
  removeSoftClusterMesh,
  setSoftClusterMeshEnabled,
  setPendingSoftTears,
  loadScenario,
  serializeScenario,
  createWasmSoftStepper,
  getScenarioSoftClusterMesh,
  restoreScenario,
  snapshotScenario,
  stepScenarioSoftBodies,
  stepSoftBodies,
  softClusterMeshes,
  updateSoftSkin,
  type Scenario,
} from '../src/index';

interface Control {
  n: number;
  mode: 'cells' | 'nearest' | 'direct';
  input: number[];
  reversed: boolean;
  pieces: {
    group: number[];
    meshes: { id: number; enabled: boolean; indices: number[]; positions: number[] }[];
  }[];
}
const controls = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-mesh-splits.json', import.meta.url), 'utf8')
) as Control[];
const wasm = createWasmSoftStepper();

function specimen({ n, mode, input, reversed }: Omit<Control, 'pieces'>): Scenario {
  const spatial = n === 5;
  const positions = spatial
    ? [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ]
    : n === 4
      ? [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, -1],
        ]
      : Array.from({ length: n }, (_, i) => [i, 0]);
  const particles = positions.map((_, i) => i);
  const rest =
    mode === 'cells'
      ? [1, -1].flatMap((z) =>
          n === 4
            ? [
                [0.1, 0.1 * z],
                [0.5, 0.1 * z],
              ]
            : [
                [0.1, 0.1, 0.1 * z],
                [0.5, 0.1, 0.1 * z],
                [0.1, 0.5, 0.1 * z],
              ]
        )
      : positions;
  const order = rest.map((_, i) => i);
  if (reversed) order.reverse();
  const center = spatial ? [0.2, 0.2, 0] : n === 4 ? [0.25, 0] : [(n - 1) / 2, 0];
  const vertices = order.flatMap((i) => rest[i]!.map((x, k) => x - center[k]!));
  const faces =
    n === 4
      ? mode === 'cells'
        ? [
            [0, 1],
            [2, 3],
            [1, 2],
          ]
        : [
            [0, 2],
            [1, 2],
            [0, 3],
            [1, 3],
          ]
      : mode === 'cells'
        ? [
            [0, 1, 2],
            [3, 4, 5],
            [1, 2, 3],
          ]
        : spatial
          ? [
              [0, 1, 3],
              [0, 2, 4],
              [1, 2, 3],
              [0, 1, 4],
            ]
          : Array.from({ length: n - 1 }, (_, i) => [i, i + 1]).concat([[0, n - 1]]);
  return {
    version: 1,
    world: spatial ? { dims: 3, gravity: [0, 0, 0] } : { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'part',
        particleMass: 1,
        particleRadius: 0,
        ...(n <= 5
          ? {
              mesh: {
                type: 'mesh' as const,
                positions,
                cells:
                  n === 4
                    ? [
                        [0, 1, 2],
                        [0, 3, 1],
                      ]
                    : [
                        [0, 1, 2, 3],
                        [0, 2, 1, 4],
                      ],
              },
              elasticity: { youngModulus: 1200, poissonRatio: 0.25 },
              material: { edgeHertz: 0, bendHertz: 0, volumeHertz: 0 },
              pendingTears: { cells: input, minPiece: 1 },
            }
          : {
              mesh: { type: 'rope' as const, start: [0, 0], end: [n - 1, 0], particles: n },
              material: { edgeHertz: 5, bendHertz: 5, dampingRatio: 0.25 },
              pendingTears: { edges: input, minPiece: 1 },
            }),
      },
    ],
    softClusters: [
      {
        id: 'hull',
        body: 'part',
        particles,
        meshes: [faces.slice(0, 1), faces, faces.slice(-2, -1)].map((group, j) => {
          const indices = group.flat().map((i) => order.indexOf(i));
          return {
            id: 'skin' + j,
            friction: (j + 1) / 8,
            restitution: 0.5,
            radius: 0.02,
            selfContacts: false,
            binding:
              mode === 'direct'
                ? { mode, indices, particles: order }
                : { mode, indices, vertices, ...(mode === 'nearest' && { tolerance: 0.00001 }) },
          };
        }),
      },
    ],
  };
}

for (const advance of [stepSoftBodies, wasm]) {
  it(
    'matches restricted and copied Rapier collision mesh corners with ' +
      (advance === wasm ? 'WASM' : 'TS'),
    () => {
      let count = 0;
      for (const control of controls) {
        const scene = createScenario(specimen(control));
        const report = stepScenarioSoftBodies(scene, 0.0001, { splitClusters: true, advance });
        const pieces = report.divisions[0]!.pieces;
        expect(pieces.map((p) => p.particleIndices)).toEqual(control.pieces.map((p) => p.group));
        const saved = snapshotScenario(scene),
          twin = restoreScenario(saved);
        expect(snapshotScenario(twin)).toEqual(saved);
        for (const [j, part] of control.pieces.entries()) {
          const id = report.clusterPieces.find((c) => c.owner === pieces[j]!.id)!.id;
          // The first native mesh is the implicit body boundary.
          const expected = part.meshes.slice(1);
          for (const current of [scene, twin]) {
            const cluster = current.softClusters.get(id)!;
            const slots = softClusterMeshes(cluster).filter((m) => m !== null);
            expect(slots.length).toBe(expected.length);
            for (const [k, ref] of expected.entries()) {
              const mesh = slots[k]!;
              const data = updateSoftSkin(mesh.skin);
              expect([...data.indices]).toEqual(ref.indices);
              expect(mesh.enabled).toBe(ref.enabled);
              if (ref.id >= 0) expect(mesh.friction).toBe((ref.id + 1) / 8);
              expect(
                getScenarioSoftClusterMesh(current, id, 'skin' + (8 * mesh.friction! - 1)) === mesh
              ).toBe(true);
              expect(mesh.restitution).toBe(0.5);
              expect(mesh.radius).toBe(0.02);
              expect(mesh.selfContacts).toBe(false);
              expect(data.positions.length).toBe(ref.positions.length);
              for (const v of new Set(ref.indices))
                for (let d = 0; d < scene.world.dims; d++) {
                  const i = v * scene.world.dims + d;
                  expect(Math.abs(data.positions[i]! - ref.positions[i]!)).toBeLessThan(1e-6);
                }
              if (current === scene) count++;
            }
          }
        }
      }
      expect(controls.length).toBe(72);
      expect(count).toBe(300);
    },
    30000
  );
}
it('preserves holes, disabled meshes, names and the transfer log through another cut', () => {
  const doc = specimen({ n: 12, mode: 'direct', input: [2], reversed: false });
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(doc, format), format);
    const gone = getScenarioSoftClusterMesh(scene, 'hull', 'skin2');
    const main = getScenarioSoftClusterMesh(scene, 'hull', 'skin1');
    removeSoftClusterMesh(gone);
    setSoftClusterMeshEnabled(main, false);
    const first = stepScenarioSoftBodies(scene, 0.0001, { splitClusters: true });
    expect(first.divisions).toHaveLength(1);
    expect(() => setSoftClusterMeshEnabled(main, true)).toThrow();
    expect(softClusterMeshes(scene.softClusters.get('hull')!).map((m) => m?.index ?? null)).toEqual(
      [null, 1, null]
    );
    expect(softClusterMeshes(scene.softClusters.get('hull#1')!).map((m) => m?.enabled)).toEqual([
      false,
      false,
    ]);
    expect(() => getScenarioSoftClusterMesh(scene, 'hull#1', 'skin2')).toThrow();
    const live = getScenarioSoftClusterMesh(scene, 'hull', 'skin1');
    setSoftClusterMeshEnabled(live, true);
    setPendingSoftTears(live.cluster.body, { edges: [3], minPiece: 1 });
    const restored = restoreScenario(snapshotScenario(scene));
    for (const current of [scene, restored]) {
      const next = stepScenarioSoftBodies(current, 0.0001, {
        splitClusters: true,
        advance: current === scene ? stepSoftBodies : wasm,
      });
      expect(next.divisions).toHaveLength(1);
      expect(getScenarioSoftClusterMesh(current, 'hull', 'skin1').enabled).toBe(true);
      expect(getScenarioSoftClusterMesh(current, 'hull#2', 'skin1').enabled).toBe(true);
    }
    const saved = snapshotScenario(scene);
    expect(snapshotScenario(restored)).toEqual(saved);
    expect(snapshotScenario(restoreScenario(saved))).toEqual(saved);
    const broken = decodeEnvelope(saved) as { separations: { removedMeshes: string[][] }[] };
    broken.separations[0]!.removedMeshes = [['hull', 'unknown']];
    expect(() => restoreScenario(encodeEnvelope(broken))).toThrow();
    const revived = decodeEnvelope(saved) as {
      softClusters: Map<string, { meshes: { state: string }[] }>;
    };
    revived.softClusters.get('hull')!.meshes[0]!.state = 'enabled';
    expect(() => restoreScenario(encodeEnvelope(revived))).toThrow();
  }
});

it('retains the parent for unmanaged slots and when splitClusters is omitted', () => {
  for (const unmanaged of [false, true]) {
    const scene = createScenario(specimen({ n: 9, mode: 'nearest', input: [2], reversed: false }));
    const cluster = scene.softClusters.get('hull')!;
    if (unmanaged)
      addSoftClusterMesh(cluster, { mode: 'direct', particles: [0, 1], indices: [0, 1] });
    const report = stepScenarioSoftBodies(scene, 0.0001, unmanaged ? { splitClusters: true } : {});
    expect(report.retained).toEqual(['part']);
    expect(report.divisions).toHaveLength(0);
    expect(scene.softClusters.get('hull') === cluster).toBe(true);
  }
});
