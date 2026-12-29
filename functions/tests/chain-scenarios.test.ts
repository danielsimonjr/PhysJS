import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addChain,
  checksum,
  createScenario,
  getBodyChains,
  getChain,
  getChainMaterial,
  getChainSegments,
  getCollider,
  getMass,
  getParentChain,
  getPosition,
  getScenarioChain,
  loadScenario,
  overlap,
  raycast,
  removeChain,
  restoreScenario,
  serializeScenario,
  setChainMaterial,
  setChainVertices,
  shapeCast,
  snapshot,
  snapshotScenario,
  spliceChainVertices,
  step,
  type LoadedScenario,
  type Scenario,
  type ScenarioChain,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

const source = (name: string) =>
  readFileSync(new URL('../../examples/' + name, import.meta.url), 'utf8');
const example = () => loadScenario(source('chain.yaml'), 'yaml');
const circle = { type: 'circle', radius: 0.25 } as const;

it('loads a repeated lane with open and loop chains, local materials and an exact ghost joint', () => {
  const scene = example();
  const { world, chains, bodies } = scene;
  expect([...chains.keys()]).toEqual(['west', 'east']);
  const west = getScenarioChain(scene, 'west', 'floor');
  const east = getScenarioChain(scene, 'east', 'floor');
  expect(west).not.toBe(east);
  expect(chains.get('west')!.get('floor')).toBe(west);
  for (const side of ['west', 'east']) {
    const floor = getScenarioChain(scene, side, 'floor');
    const block = getScenarioChain(scene, side, 'block');
    const body = bodies.get(side)!;
    expect(getBodyChains(world, body)).toEqual([floor, block]);
    expect(getChain(world, floor)!.ghostBefore).toEqual([8, 0]);
    expect(getChain(world, block)!.closed).toBe(true);
    expect(getChainSegments(world, block)).toHaveLength(4);
    expect(getChainMaterial(world, block, 1).restitution).toBe(0.4);
    expect(getChainMaterial(world, floor, 0).friction).toBe(0.2);
    expect(getChainMaterial(world, floor, 1).friction).toBe(0.7);
    for (const h of getChainSegments(world, floor)) expect(getCollider(world, h)!.body).toBe(body);
  }
  const incoming = getChainSegments(world, east)[1]!;
  expect(overlap(world, circle, [0, 0.2])).toEqual([incoming]);
  expect(shapeCast(world, circle, [0, 2], [0, -4])?.collider).toBe(incoming);
  expect(getParentChain(world, raycast(world, [6.5, 1], [0, -1])!.collider)).toBe(
    getScenarioChain(scene, 'east', 'block')
  );
  expect(raycast(world, [1, -1], [0, 1])).toBeUndefined();
  for (let i = 0; i < 120; i++) step(world, 1 / 120);
  expect(getPosition(world, bodies.get('marble')!)[1]).toBeCloseTo(0.25, 2);
  expect(() => getScenarioChain(scene, 'missing', 'floor')).toThrow(/instance/);
  expect(() => getScenarioChain(scene, 'west', 'missing')).toThrow(/chain/);
  expect(() => getScenarioChain(scene, 'marble', 'floor')).toThrow(/chain/);
});

function edit(scene: LoadedScenario) {
  const { world } = scene;
  const floor = getScenarioChain(scene, 'west', 'floor');
  const block = getScenarioChain(scene, 'east', 'block');
  spliceChainVertices(world, floor, 1, 0, [[1, 0.25]]);
  setChainMaterial(world, floor, { friction: 0.3 }, 1);
  setChainVertices(
    world,
    block,
    [
      [3, 0],
      [3, 0.75],
      [2, 0.75],
      [2, 0],
    ],
    { closed: false }
  );
}

it('round trips the original JSON and YAML independently of live edits and simulation time', () => {
  const scene = example();
  const original = checksum(scene.world);
  const before = serializeScenario(scene.scenario);
  edit(scene);
  step(scene.world, 0.01);
  expect(serializeScenario(scene.scenario)).toBe(before);
  for (const format of ['json', 'yaml'] as const) {
    const text = serializeScenario(scene.scenario, format);
    const loaded = loadScenario(text, format);
    expect(loaded.scenario).toEqual(scene.scenario);
    expect(loaded.chains).toEqual(scene.chains);
    expect(checksum(loaded.world)).toBe(original);
    edit(loaded);
    step(loaded.world, 0.01);
    expect(checksum(loaded.world)).toBe(checksum(scene.world));
  }
});

it('normalizes typed coordinates, preserves explicit mass, and resolves names without separators', () => {
  const point = new Float64Array([1, 0]);
  const ghost = new Float64Array([2, 0]);
  const chain: ScenarioChain = {
    id: 'b/c',
    vertices: [point, [-1, 0]],
    ghostBefore: ghost,
    sensor: true,
  };
  const scene = createScenario({
    version: 1,
    world: { dims: 2 },
    assets: [
      {
        id: 'dynamic',
        body: { type: 'dynamic', mass: 3, inertia: [2] },
        chains: [chain, { ...chain, id: '__proto__' }],
      },
      { id: 'static', body: { type: 'static' }, chains: [{ ...chain, id: 'c' }] },
    ],
    instances: [
      { id: 'a', asset: 'dynamic' },
      { id: 'a/b', asset: 'static' },
    ],
  });
  point.fill(0);
  ghost.fill(0);
  const h = getScenarioChain(scene, 'a', 'b/c');
  expect(getScenarioChain(scene, 'a/b', 'c')).not.toBe(h);
  expect(getMass(scene.world, scene.bodies.get('a')!)).toBe(3);
  expect(scene.scenario.assets[0]!.chains![0]!.vertices[0]).toEqual([1, 0]);
  expect(getChain(scene.world, h)!.ghostBefore).toEqual([2, 0]);
  expect(getCollider(scene.world, getChainSegments(scene.world, h)[0]!)!.sensor).toBe(true);
  const restored = restoreScenario(snapshotScenario(scene));
  expect(getScenarioChain(restored, 'a', '__proto__')).toBe(
    getScenarioChain(scene, 'a', '__proto__')
  );
});

it('resumes live segment identities and materials with separate buffers and deterministic replay', () => {
  const scene = example();
  const west = getScenarioChain(scene, 'west', 'floor');
  const east = getScenarioChain(scene, 'east', 'floor');
  const savedRight = getChainSegments(scene.world, west)[0];
  edit(scene);
  const free = addChain(scene.world, scene.bodies.get('east')!, [
    [2, -1],
    [-2, -1],
  ]);
  for (let i = 0; i < 60; i++) step(scene.world, 1 / 120);
  const bytes = snapshotScenario(scene);
  const restored = restoreScenario(new Uint8Array(bytes));
  expect(restored.chains).toEqual(scene.chains);
  expect(restored.chains.get('west')).not.toBe(scene.chains.get('west'));
  expect(snapshotScenario(restored)).toEqual(bytes);
  expect(getChainSegments(restored.world, west)).toEqual(getChainSegments(scene.world, west));
  expect(getChainSegments(restored.world, west)[0]).toBe(savedRight!);
  expect(getChainSegments(restored.world, east)).toHaveLength(2);
  expect(getChainMaterial(restored.world, west, 1).friction).toBe(0.3);
  expect(getChainMaterial(restored.world, east, 1).friction).toBe(0.7);
  expect(getChain(restored.world, getScenarioChain(restored, 'east', 'block'))!.closed).toBe(false);
  expect(getChain(restored.world, free)).toEqual(getChain(scene.world, free));
  expect(restored.chains.get('east')!.size).toBe(2);
  const run = (s: LoadedScenario) => {
    spliceChainVertices(s.world, getScenarioChain(s, 'west', 'floor'), 1, 1, [
      [1, 0.4],
      [0.5, 0.1],
    ]);
    for (let i = 0; i < 10; i++) step(s.world, 1 / 120);
    return snapshotScenario(s);
  };
  const after = run(scene);
  expect(snapshotScenario(restored)).toEqual(bytes);
  expect(run(restored)).toEqual(after);
});

it('refuses invalid declarations even on unused assets and before serialization', () => {
  const chain = {
    id: 'deck',
    vertices: [
      [2, 0],
      [0, 0],
      [-2, 0],
    ],
  };
  const base = { version: 1, world: { dims: 2 }, assets: [], instances: [] };
  for (const chains of [
    {},
    [chain, chain],
    [{ ...chain, id: ' ' }],
    [{ vertices: chain.vertices }],
    [{ id: 'deck' }],
    [{ ...chain, oneSided: false }],
    [{ ...chain, density: 2 }],
    [
      {
        ...chain,
        vertices: [
          [1, 0],
          [1, 0],
        ],
      },
    ],
    [{ ...chain, closed: true, ghostBefore: [3, 0] }],
    [{ ...chain, materials: [{}, {}, {}] }],
    [{ ...chain, materials: [{ friction: -1 }] }],
    [{ ...chain, ghostAfter: [-2, 0] }],
    [{ ...chain, body: 'other' }],
  ]) {
    const doc = { ...base, assets: [{ id: 'unused', body: { type: 'static' }, chains }] };
    expect(() => loadScenario(JSON.stringify(doc))).toThrow();
    expect(() => serializeScenario(doc as unknown as Scenario, 'yaml')).toThrow();
  }
  const asset = { id: 'unused', body: { type: 'static' }, chains: [chain] };
  expect(() =>
    loadScenario(JSON.stringify({ ...base, world: { dims: 3 }, assets: [asset] }))
  ).toThrow(/2-D/);
  expect(() =>
    loadScenario(JSON.stringify({ ...base, assets: [{ ...asset, body: { type: 'dynamic' } }] }))
  ).toThrow(/mass/);
  expect(() => loadScenario(JSON.stringify({ ...base, chains: [chain] }))).toThrow();
  expect(() =>
    loadScenario(
      JSON.stringify({
        ...base,
        assets: [asset],
        instances: [{ id: 'i', asset: 'unused', chains: [] }],
      })
    )
  ).toThrow();
});

it('rejects stale and misbound named chains, including saved worlds with missing segments', () => {
  const scene = example();
  const bytes = snapshotScenario(scene);
  const saved = decodeEnvelope(bytes) as { chains: Map<string, Map<string, number>> };
  const chain = getScenarioChain(scene, 'west', 'floor');
  saved.chains.get('west')!.set('floor', getScenarioChain(scene, 'east', 'floor'));
  expect(() => restoreScenario(encodeEnvelope(saved))).toThrow(/binding/);
  saved.chains.delete('east');
  expect(() => restoreScenario(encodeEnvelope(saved))).toThrow(/group/);
  const damaged = restoreScenario(bytes);
  const byHandle = damaged.world.colliders.chains!.byHandle;
  const old = byHandle.get(chain)!;
  byHandle.set(chain, { ...old, handles: [old.handles[0]!, old.handles[0]!] });
  expect(() => snapshotScenario(damaged)).toThrow(/topology/);
  const h = getChainSegments(scene.world, chain)[0]!;
  scene.world.colliders.byHandle.delete(h);
  expect(() => snapshotScenario(scene)).toThrow(/segment/);
  const broken = {
    ...(decodeEnvelope(bytes) as object),
    world: new Uint8Array(snapshot(scene.world)),
  };
  expect(() => restoreScenario(encodeEnvelope(broken))).toThrow(/segment/);
  const live = restoreScenario(bytes);
  removeChain(live.world, chain);
  addChain(live.world, live.bodies.get('west')!, [
    [2, 0],
    [-2, 0],
  ]);
  expect(() => getScenarioChain(live, 'west', 'floor')).toThrow(/stale/);
  expect(() => snapshotScenario(live)).toThrow(/stale/);
  expect(snapshotScenario(restoreScenario(bytes))).toEqual(bytes);
});

it('keeps original v1 documents and checkpoints free of chain fields', () => {
  for (const scene of [
    loadScenario(source('drop.yaml'), 'yaml'),
    loadScenario(source('spring.json')),
  ]) {
    expect(scene.chains.size).toBe(0);
    expect(serializeScenario(scene.scenario)).not.toContain('chains');
    const bytes = snapshotScenario(scene);
    expect(decodeEnvelope(bytes)).not.toHaveProperty('chains');
    expect(snapshotScenario(restoreScenario(bytes))).toEqual(bytes);
  }
});
