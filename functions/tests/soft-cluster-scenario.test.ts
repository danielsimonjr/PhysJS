import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftClusterMesh,
  checksum,
  createScenario,
  createWasmSoftStepper,
  getPosition,
  getScenarioSoftClusterMesh,
  getScenarioVoxelGrid,
  getVoxel,
  getVoxelGrid,
  loadScenario,
  removeSoftCluster,
  removeSoftClusterMesh,
  restoreScenario,
  serializeScenario,
  setSoftClusterMeshEnabled,
  setSoftClusterPinned,
  setSoftClusterTarget,
  setVoxel,
  snapshotScenario,
  softClusterMeshes,
  softClusterReaction,
  softClusterState,
  stepSoftBodies,
  tearSoftEdges,
  updateSoftSkin,
  type LoadedScenario,
  type Scenario,
  type ScenarioSoftCluster,
  type ScenarioSoftClusterMesh,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

const read = (file: string) =>
  readFileSync(new URL('../../examples/' + file, import.meta.url), 'utf8');
const press = () => loadScenario(read('cluster-press.yaml'), 'yaml');
const fold = () => loadScenario(read('cluster-fold.json'));
const scalar = createWasmSoftStepper({ simd: 'off' });
const simd = createWasmSoftStepper({ simd: 'required' });
const advance = (scene: LoadedScenario, step = stepSoftBodies) =>
  step(scene.world, [...scene.softBodies.values()], 1 / 240, {
    iterations: 160,
    surfaceContacts: { deformable: true, clusters: [...scene.softClusters.values()] },
  });

it('replays a named overlapping cell and direct selection after enabling and removing meshes', () => {
  const scene = press(),
    other = loadScenario(serializeScenario(scene.scenario));
  expect(snapshotScenario(other)).toEqual(snapshotScenario(scene));
  const cluster = scene.softClusters.get('press')!;
  expect(cluster.body).toBe(scene.softBodies.get('cage')!);
  expect(softClusterState(cluster).pinned).toEqual([0, 1, 2, 3]);
  const patch = getScenarioSoftClusterMesh(scene, 'press', 'panel');
  const base = getScenarioSoftClusterMesh(scene, 'base', 'panel');
  expect(patch).not.toBe(base);
  expect(patch.enabled).toBe(false);
  for (let i = 0; i < 24; i++) advance(scene);
  expect(softClusterState(cluster).position[1]).toBeCloseTo(0.1, 10);
  setSoftClusterMeshEnabled(patch, true);
  removeSoftClusterMesh(getScenarioSoftClusterMesh(scene, 'press', 'lining'));
  const saved = snapshotScenario(scene);
  const copy = restoreScenario(new Uint8Array(saved));
  const twin = getScenarioSoftClusterMesh(copy, 'press', 'panel');
  expect(twin).not.toBe(patch);
  expect(twin.enabled).toBe(true);
  expect(twin.cluster).toBe(copy.softClusters.get('press')!);
  expect(twin.skin.body.world).toBe(copy.world);
  expect(copy.softSkins.get('casing')!.body).toBe(twin.skin.body);
  expect(getScenarioSoftClusterMesh(copy, 'base', 'panel').enabled).toBe(false);
  expect(() => getScenarioSoftClusterMesh(copy, 'press', 'lining')).toThrow();
  expect(softClusterMeshes(twin.cluster)[1]).toBeNull();
  expect(snapshotScenario(copy)).toEqual(saved);
  let transferred = 0;
  for (let i = 0; i < 48; i++) {
    const r = advance(scene);
    expect(advance(copy, i % 2 === 0 ? scalar : simd)).toEqual(r);
    expect(checksum(copy.world)).toBe(checksum(scene.world));
    transferred += softClusterReaction(r, 0, [0, 0, 0]).impulse[1]!;
  }
  expect(transferred).toBeCloseTo(-2, 10);
  expect(getPosition(copy.world, copy.bodies.get('ball')!)[1]).toBeCloseTo(0.35, 10);
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
  setSoftClusterMeshEnabled(twin, false);
  expect(patch.enabled).toBe(true);
  const initial = loadScenario(serializeScenario(scene.scenario, 'yaml'), 'yaml');
  expect(snapshotScenario(initial)).toEqual(snapshotScenario(other));
});

it('restores a pending cluster target with neighboring voxels, self contact and voxel edits', () => {
  const scene = fold(),
    other = loadScenario(serializeScenario(scene.scenario, 'yaml'), 'yaml');
  expect(snapshotScenario(other)).toEqual(snapshotScenario(scene));
  const west = getScenarioVoxelGrid(scene, 'west', 'floor'),
    east = getScenarioVoxelGrid(scene, 'east', 'floor');
  setVoxel(scene.world, west, [0, -2], true);
  const copy = restoreScenario(snapshotScenario(scene));
  expect(getVoxel(copy.world, west, [0, -2])).toBe(true);
  expect(getVoxelGrid(copy.world, east)!.neighbors).toContain(west);
  const r = advance(copy, simd);
  expect(r).toEqual(advance(scene));
  expect(r.deformableContacts).toHaveLength(2);
  const lower = softClusterReaction(r, 0, [0, 0]),
    upper = softClusterReaction(r, 1, [0, 0]);
  expect(lower.impulse[1]).toBeCloseTo(-192, 8);
  expect(lower.angularImpulse[0]).toBeCloseTo(0, 8);
  expect(upper.impulse[1]).toBeCloseTo(192, 8);
  expect(softClusterState(copy.softClusters.get('upper')!).position[1]).toBeCloseTo(-0.3, 10);
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
});

it('rebuilds cluster embeddings before cuts and restores live pin and target changes without reapplying defaults', () => {
  const scene = press();
  advance(scene);
  const pressCluster = scene.softClusters.get('press')!;
  setSoftClusterMeshEnabled(getScenarioSoftClusterMesh(scene, 'press', 'panel'), true);
  tearSoftEdges(pressCluster.body, [0]);
  setSoftClusterTarget(pressCluster, [0.1, 0.12, 0]);
  const copy = restoreScenario(snapshotScenario(scene));
  const skin = getScenarioSoftClusterMesh(copy, 'press', 'panel').skin;
  expect(updateSoftSkin(skin).indices).toHaveLength(0);
  expect(updateSoftSkin(copy.softSkins.get('casing')!).indices).toHaveLength(0);
  expect(advance(copy, scalar)).toEqual(advance(scene));
  expect(softClusterState(copy.softClusters.get('press')!).position[0]).toBeCloseTo(0.1, 10);
  setSoftClusterPinned(pressCluster, false);
  const free = restoreScenario(snapshotScenario(scene));
  expect(softClusterState(free.softClusters.get('press')!).pinned).toHaveLength(0);
  expect(advance(free, simd)).toEqual(advance(scene));
  expect(snapshotScenario(free)).toEqual(snapshotScenario(scene));
});

it('keeps Float32 rounding and local coordinates in both portable encodings and checkpoints', () => {
  const binding = {
    vertices: new Float32Array([-1 / 3, -1 / 3, 2 / 3, -1 / 3]),
    indices: new Uint32Array([0, 1]),
  };
  const source: Scenario = {
    version: 1,
    world: { dims: 2 },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'cell',
        mesh: {
          type: 'mesh',
          positions: [
            [0, 0],
            [1, 0],
            [0, 1],
          ],
          cells: [[0, 1, 2]],
        },
      },
    ],
    softClusters: [
      {
        id: 'patch',
        body: 'cell',
        particles: new Uint32Array([0, 1, 2]),
        meshes: [{ id: 'base', binding }],
      },
    ],
  };
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(source, format), format);
    expect(scene.scenario.softClusters![0]!.meshes![0]!.binding).toHaveProperty(
      'precision',
      'float32'
    );
    const copy = restoreScenario(snapshotScenario(scene));
    const mesh = getScenarioSoftClusterMesh(copy, 'patch', 'base');
    expect(updateSoftSkin(mesh.skin).positions).toEqual(new Float32Array([0, 0, 1, 0]));
    expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
  }
});

it('resolves pin overrides before targets and rejects invalid IDs, settings, bindings and conflicting releases', () => {
  const { scenario } = press(),
    [main, base] = scenario.softClusters!;
  const primary = main!,
    panel = main!.meshes![0]!;
  const withMesh = (m: unknown) => ({ ...primary, meshes: [m] });
  const invalid: unknown[] = [
    false,
    [primary, primary],
    [{ ...primary, id: ' ' }],
    [{ ...primary, body: 'unknown' }],
    [{ ...primary, body: 'ball' }],
    [{ ...primary, bad: true }],
    [{ ...primary, particles: [] }],
    [{ ...primary, particles: [0, -1] }],
    [{ ...primary, meshes: {} }],
    [{ ...primary, meshes: [panel, panel] }],
    [withMesh({ ...panel, id: '' })],
    [withMesh({ ...panel, friction: -1 })],
    [withMesh({ ...panel, enabled: 3 })],
    [withMesh({ ...panel, unknown: true })],
    [withMesh({ ...panel, binding: { mode: 'refine', subdivisions: 2 } })],
    [withMesh({ ...panel, binding: { mode: 'direct', particles: [0, 1, 9], indices: [0, 1, 2] } })],
    [{ ...base, meshes: [panel] }],
    [{ ...primary, pinned: 'yes' }],
    [{ ...primary, pinned: false }],
    [{ ...primary, target: {} }],
    [{ ...primary, target: { position: [0, 1, 2], rotation: [0] } }],
    [{ ...primary, target: { position: [0, 0, 0], extra: true } }],
    [primary, { ...base, pinned: false }],
  ];
  for (const softClusters of invalid)
    expect(() =>
      createScenario({ ...scenario, softClusters: softClusters as ScenarioSoftCluster[] })
    ).toThrow();
  const pinnedLater = createScenario({
    ...scenario,
    softClusters: [
      { ...primary, pinned: false },
      { id: 'pins', body: 'cage', particles: [0, 1, 2, 3], pinned: true },
    ],
  });
  advance(pinnedLater);
  expect(softClusterState(pinnedLater.softClusters.get('press')!).position[1]).toBeCloseTo(0.1, 10);
});

it('rejects stale selections, undeclared additions, reordered handles and changed definitions', () => {
  const s = press(),
    [a, b] = s.softClusters.values();
  expect(() => getScenarioSoftClusterMesh(s, 'absent', 'panel')).toThrow();
  expect(() => getScenarioSoftClusterMesh(s, 'base', 'absent')).toThrow();
  expect(() => snapshotScenario({ ...s, softClusters: press().softClusters })).toThrow();
  expect(() =>
    snapshotScenario({
      ...s,
      softClusters: new Map([
        ['press', b!],
        ['base', a!],
      ]),
    })
  ).toThrow();
  expect(() =>
    snapshotScenario({ ...s, softClusters: new Map([...s.softClusters].reverse()) })
  ).toThrow();
  const spec = s.scenario.softClusters![0]!,
    panel = spec.meshes![0]!;
  const changed: ScenarioSoftClusterMesh = { ...panel, radius: 0.5 };
  expect(() =>
    snapshotScenario({
      ...s,
      scenario: {
        ...s.scenario,
        softClusters: [
          { ...spec, meshes: [changed, spec.meshes![1]!] },
          s.scenario.softClusters![1]!,
        ],
      },
    })
  ).toThrow();
  addSoftClusterMesh(a!, panel.binding);
  expect(() => snapshotScenario(s)).toThrow();
  const stale = press();
  removeSoftCluster(stale.softClusters.get('base')!);
  expect(() => snapshotScenario(stale)).toThrow();
  expect(() => getScenarioSoftClusterMesh(stale, 'base', 'panel')).toThrow();
});

it('validates checkpoint mesh histories and retains the old v1 layout without clusters', () => {
  const saved = snapshotScenario(press());
  interface History {
    body: string;
    particles: number[];
    meshes: { id: string; state: string }[];
  }
  const readSaved = () => decodeEnvelope(saved) as { softClusters?: Map<string, History> };
  const bad = readSaved();
  delete bad.softClusters;
  expect(() => restoreScenario(encodeEnvelope(bad))).toThrow();
  const reordered = readSaved();
  reordered.softClusters = new Map([...reordered.softClusters!].reverse());
  expect(() => restoreScenario(encodeEnvelope(reordered))).toThrow();
  const edits: ((entry: History) => void)[] = [
    (e) => {
      e.body = 'missing';
    },
    (e) => {
      e.particles.reverse();
    },
    (e) => {
      e.meshes.pop();
    },
    (e) => {
      e.meshes.reverse();
    },
    (e) => {
      e.meshes[0]!.state = 'hidden';
    },
    (e) => {
      e.meshes[0]!.id = 'wrong';
    },
    (e) => {
      Object.assign(e.meshes[0]!, { bad: 1 });
    },
    (e) => {
      Object.assign(e, { extra: 1 });
    },
  ];
  for (const edit of edits) {
    const data = readSaved();
    edit(data.softClusters!.get('press')!);
    expect(() => restoreScenario(encodeEnvelope(data))).toThrow();
  }
  const legacy = snapshotScenario(loadScenario(read('soft-suspension.yaml'), 'yaml'));
  expect(decodeEnvelope(legacy)).not.toHaveProperty('softClusters');
  const restored = restoreScenario(legacy);
  expect(restored.softClusters.size).toBe(0);
  expect(snapshotScenario(restored)).toEqual(legacy);
});
