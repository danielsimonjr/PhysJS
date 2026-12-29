import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  checksum,
  createScenario,
  createWasmSoftStepper,
  cutSoftBody,
  detachSoftParticle,
  getBodyType,
  getColliderContactSkin,
  getJoint,
  loadScenario,
  removeBody,
  restoreScenario,
  serializeScenario,
  setBodySolverOptions,
  setPosition,
  setSoftEdgeHertz,
  setSoftMaterial,
  setSoftPinned,
  setSoftTarget,
  setSoftVolumeFactor,
  snapshotScenario,
  softPieces,
  softState,
  stepSoftBodies,
  tearSoftEdges,
  type LoadedScenario,
  type Scenario,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

const dt = 1 / 120;
const read = (name: string) =>
  readFileSync(new URL('../../examples/' + name, import.meta.url), 'utf8');
const make = () => loadScenario(read('soft-suspension.yaml'), 'yaml');
const all = (scene: LoadedScenario) => [...scene.softBodies.values()];

it('runs a named hanging load, restores a severed tether and continues across scalar and SIMD kernels', () => {
  const scene = make();
  const other = loadScenario(serializeScenario(scene.scenario));
  expect(checksum(scene.world)).toEqual(checksum(other.world));
  const { world, softBodies, bodies } = scene;
  const rope = softBodies.get('tether')!,
    load = bodies.get('payload')!;
  const h = rope.attachments.get(8)!;
  expect(getJoint(world, h)!.bodyB).toBe(load);
  setSoftEdgeHertz(rope, 1, 44);
  setSoftMaterial(rope, { tearStrain: 12, dampingRatio: 1.2 });
  setBodySolverOptions(world, load, { additionalPgsIterations: 2 });
  const wasm = createWasmSoftStepper({ simd: 'off' });
  const simd = createWasmSoftStepper({ simd: 'required' });
  expect(wasm.simd).toBe(false);
  expect(simd.simd).toBe(true);
  for (let i = 0; i < 8; i++) expect(wasm(world, all(scene), dt).iterations).toBe(7);
  const cut = cutSoftBody(rope, [
    [-1, 3.1, -1],
    [1, 3.1, -1],
    [0, 3.1, 1],
  ]);
  expect(cut.edges.length).toBeGreaterThan(0);
  expect(softPieces(rope)).toHaveLength(2);
  setSoftTarget(rope, 0, [0, 4.05, 0]);
  const checkpoint = snapshotScenario(scene);
  const copy = restoreScenario(checkpoint);
  const twin = copy.softBodies.get('tether')!;
  expect(twin.world).toBe(copy.world);
  expect(twin.edges).toEqual(rope.edges);
  expect(twin.edges).not.toBe(rope.edges);
  expect(twin.surface).toEqual(rope.surface);
  expect(twin.material).toEqual(rope.material);
  expect(twin.attachments.get(8)).toBe(h);
  expect(snapshotScenario(copy)).toEqual(checkpoint);
  for (let i = 0; i < 9; i++) {
    expect(simd(copy.world, all(copy), dt)).toEqual(stepSoftBodies(world, all(scene), dt));
    expect(checksum(copy.world)).toBe(checksum(world));
  }
  expect(softState(twin)).toEqual(softState(rope));
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
  expect(softPieces(other.softBodies.get('tether')!)).toHaveLength(1);
});

it('restores plastic flow, cell and bending tears, ring pressure and targets without rebuilding from the deformed pose', () => {
  const scene = loadScenario(read('soft-sheet.json'));
  const sheet = scene.softBodies.get('sheet')!,
    ring = scene.softBodies.get('ring')!;
  setPosition(scene.world, sheet.particles[0]!, [-1.3, 0.4]);
  setSoftVolumeFactor(ring, 1.12);
  ring.selfContacts = true;
  stepSoftBodies(scene.world, all(scene), dt);
  expect(sheet.edges.some((e) => e.restLength !== e.originalLength)).toBe(true);
  tearSoftEdges(sheet, [1]);
  tearSoftEdges(sheet, [6]);
  expect(sheet.topologyVersion).toBe(2);
  expect(sheet.cells.some((c) => !c.active)).toBe(true);
  setSoftTarget(sheet, 2, [-1, 1.75]);
  const copy = restoreScenario(snapshotScenario(scene));
  const twin = copy.softBodies.get('sheet')!;
  expect(twin.cells).toEqual(sheet.cells);
  expect(twin.surface).toEqual(sheet.surface);
  expect(twin.edges).toEqual(sheet.edges);
  expect(twin.topologyVersion).toBe(2);
  expect(copy.softBodies.get('ring')!.volumeFactor).toBe(1.12);
  expect(copy.softBodies.get('ring')!.selfContacts).toBe(true);
  stepSoftBodies(scene.world, all(scene), dt);
  createWasmSoftStepper()(copy.world, all(copy), dt);
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
});

it('checks direct meshes, instance attachments, live pin changes, stale bindings and orphaned colliders', () => {
  const scenario: Scenario = {
    version: 1,
    world: { dims: 2 },
    assets: [{ id: 'base', body: { type: 'static' } }],
    instances: [{ id: 'wall', asset: 'base' }],
    softBodies: [
      {
        id: 'pair',
        mesh: {
          type: 'mesh',
          positions: [
            [0, 1],
            [0, 0],
          ],
          edges: [[0, 1]],
        },
        particleRadius: 0.05,
        attachments: [{ particle: 0, body: 'wall' }],
        collider: { contactSkin: 0.01 },
      },
    ],
  };
  const scene = createScenario(scenario),
    pair = scene.softBodies.get('pair')!;
  expect(getColliderContactSkin(scene.world, pair.colliders[0]!)).toBe(0.01);
  expect(detachSoftParticle(pair, 0)).toBe(true);
  setSoftPinned(pair, 0, true);
  const copy = restoreScenario(snapshotScenario(scene)),
    twin = copy.softBodies.get('pair')!;
  expect(twin.attachments.size).toBe(0);
  expect(getBodyType(copy.world, twin.particles[0]!)).toBe('kinematic-position');
  removeBody(copy.world, twin.particles[1]!);
  addBody(copy.world, { type: 'dynamic', mass: 1 });
  expect(() => snapshotScenario(copy)).toThrow();
  const yaml = serializeScenario(scenario, 'yaml');
  expect(loadScenario(yaml, 'yaml').softBodies.size).toBe(1);
});

it('rejects invalid generators, duplicate names, unknown rigid references and malformed checkpoint history', () => {
  const original = read('soft-suspension.yaml');
  for (const [a, b] of [
    ['type: rope', 'type: missing'],
    ['id: net', 'id: tether'],
    ['body: payload', 'body: missing'],
    ['particles: 9', 'particles: 9, startAt: 2'],
    ['particle: 8', 'particle: 0'],
    ['particle: 8', 'particle: 9'],
    ['particle: 8', 'particle: false'],
  ]) {
    expect(() => loadScenario(original.replace(a!, b!), 'yaml')).toThrow();
  }
  const saved = snapshotScenario(make());
  for (const field of ['version', 'attachments', 'edges', 'particles', 'colliders']) {
    const data = decodeEnvelope(saved) as { softBodies: Map<string, Record<string, unknown>> };
    data.softBodies.get('tether')![field] = 123;
    expect(() => restoreScenario(encodeEnvelope(data))).toThrow();
  }
});
