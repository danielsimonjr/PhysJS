import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftClusterJoint,
  checksum,
  createScenario,
  createWasmSoftStepper,
  getLinearVelocity,
  isSoftClusterJointLive,
  loadScenario,
  removeSoftCluster,
  removeSoftClusterJoint,
  restoreScenario,
  serializeScenario,
  setSoftClusterPinned,
  setSoftClusterTarget,
  snapshotScenario,
  softClusterFrame,
  stepSoftBodies,
  type LoadedScenario,
  type ScenarioSoftClusterJoint,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

const load = (name = 'cluster-suspension') =>
  loadScenario(
    readFileSync(new URL('../../examples/' + name + '.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
const scalar = createWasmSoftStepper({ simd: 'off' });
const simd = createWasmSoftStepper({ simd: 'required' });
const step = (s: LoadedScenario, fn = stepSoftBodies) =>
  fn(s.world, [...s.softBodies.values()], 1 / 120, {
    clusterJoints: [...s.softClusterJoints.values()].filter(isSoftClusterJointLive),
  }).clusterJoints!;

it('replays a moving, asymmetric suspension across YAML, JSON, TS, scalar and SIMD steppers', () => {
  const scene = load();
  const initial = loadScenario(serializeScenario(scene.scenario));
  expect(snapshotScenario(initial)).toEqual(snapshotScenario(scene));
  expect([...scene.softClusterJoints.keys()]).toEqual(['left', 'right', 'hook']);
  for (let i = 0; i < 20; i++) expect(step(initial, scalar)).toEqual(step(scene));
  expect(softClusterFrame(scene.softClusters.get('platform')!).rotation![0]!).toBeLessThan(-0.01);
  setSoftClusterTarget(scene.softClusters.get('support')!, [0.005, 1.002], [0.002]);
  const bytes = snapshotScenario(scene);
  const copy = restoreScenario(bytes);
  const left = copy.softClusterJoints.get('left')!;
  expect(left).not.toBe(scene.softClusterJoints.get('left')!);
  expect(left.cluster).toBe(copy.softClusters.get('support')!);
  expect(left.target).toBe(copy.softClusters.get('platform')!);
  expect(copy.softClusterJoints.get('hook')!.target).toBe(copy.bodies.get('payload')!);
  expect(snapshotScenario(copy)).toEqual(bytes);
  for (let i = 0; i < 36; i++) {
    const original = step(scene);
    expect(original).toHaveLength(3);
    expect(step(copy, i % 2 ? scalar : simd)).toEqual(original);
    expect(checksum(copy.world)).toBe(checksum(scene.world));
  }
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
});

it('retains joint removals in checkpoints while keeping the original document intact', () => {
  const scene = load();
  for (let i = 0; i < 5; i++) step(scene);
  const name = 'hook';
  expect(removeSoftClusterJoint(scene.softClusterJoints.get(name)!)).toBe(true);
  const copy = restoreScenario(snapshotScenario(scene));
  const initial = loadScenario(serializeScenario(scene.scenario, 'yaml'), 'yaml');
  expect(isSoftClusterJointLive(initial.softClusterJoints.get(name)!)).toBe(true);
  expect(isSoftClusterJointLive(copy.softClusterJoints.get(name)!)).toBe(false);
  expect(removeSoftClusterJoint(copy.softClusterJoints.get(name)!)).toBe(false);
  const h = copy.bodies.get('payload')!;
  const velocity = getLinearVelocity(copy.world, h)[1]!;
  for (let i = 0; i < 12; i++) {
    const reactions = step(copy, simd);
    expect(reactions).toHaveLength(2);
    expect(reactions).toEqual(step(scene));
  }
  expect(getLinearVelocity(copy.world, h)[1]).toBeCloseTo(velocity - 0.981, 10);
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
  expect(removeSoftClusterJoint(copy.softClusterJoints.get('left')!)).toBe(true);
  expect(isSoftClusterJointLive(scene.softClusterJoints.get('left')!)).toBe(true);
});

it('restores a 3D hinge with typed local anchors alongside named meshes and an overlapping group', () => {
  const spec: ScenarioSoftClusterJoint = {
    id: 'hinge',
    type: 'hinge',
    axis: new Float32Array([0, 0, 1]),
    axisB: [0, 0, 1],
    cluster: 'press',
    body: 'ball',
    anchorA: new Float64Array([0, 0.75, 0]),
  };
  const scene = createScenario({ ...load('cluster-press').scenario, softClusterJoints: [spec] });
  expect(scene.scenario.softClusterJoints![0]!.anchorA).toEqual([0, 0.75, 0]);
  const other = loadScenario(serializeScenario(scene.scenario, 'yaml'), 'yaml');
  const initial = step(scene);
  expect(initial[0]!.b.impulse[1]).toBeGreaterThan(2);
  expect(step(other, simd)).toEqual(initial);
  setSoftClusterPinned(scene.softClusters.get('press')!, false);
  const copy = restoreScenario(snapshotScenario(scene));
  for (let i = 0; i < 5; i++) expect(step(copy, scalar)).toEqual(step(scene));
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
});

it('rejects malformed named endpoints, dimensions and options', () => {
  const { scenario } = load();
  const hook = scenario.softClusterJoints![2]!;
  const options = { id: 'x', type: 'fixed', cluster: 'platform' };
  for (const softClusterJoints of [
    {},
    [hook, hook],
    [{ ...hook, id: ' ' }],
    [{ ...hook, cluster: 'missing' }],
    [{ ...hook, body: 'bar' }],
    [{ ...hook, body: 1 }],
    [{ ...hook, targetCluster: 'support' }],
    [options],
    [{ ...options, targetCluster: 'missing' }],
    [{ ...options, targetCluster: 'platform' }],
    [{ ...options, targetCluster: 'support', frameB: [1, 0, 0, 0] }],
    [{ ...hook, type: 'hinge', axis: [0, 0, 1] }],
    [{ ...hook, type: 'prismatic' }],
    [{ ...hook, correction: -1 }],
    [{ ...hook, collideConnected: true }],
  ])
    expect(() =>
      createScenario({
        ...scenario,
        softClusterJoints: softClusterJoints as ScenarioSoftClusterJoint[],
      })
    ).toThrow();
});

it('validates declaration order, endpoint identity, stale groups and replacement joints on save', () => {
  const s = load();
  const entries = [...s.softClusterJoints];
  const reordered = new Map(entries.reverse());
  expect(() => snapshotScenario({ ...s, softClusterJoints: reordered })).toThrow();
  expect(() => snapshotScenario({ ...s, softClusterJoints: load().softClusterJoints })).toThrow();
  const modified = new Map(s.softClusterJoints);
  const hook = modified.get('hook')!;
  modified.set('hook', addSoftClusterJoint(hook.cluster, hook.target, hook.options));
  expect(() => snapshotScenario({ ...s, softClusterJoints: modified })).toThrow();
  modified.delete('hook');
  expect(() => snapshotScenario({ ...s, softClusterJoints: modified })).toThrow();
  const specs = [...s.scenario.softClusterJoints!];
  specs[2] = { ...specs[2]!, anchorA: [1, 0] };
  expect(() =>
    snapshotScenario({ ...s, scenario: { ...s.scenario, softClusterJoints: specs } })
  ).toThrow();
  removeSoftCluster(s.softClusters.get('support')!);
  expect(() => snapshotScenario(s)).toThrow();
});

it('rejects malformed joint state and permits older v1 checkpoints without joint sections', () => {
  const bytes = snapshotScenario(load());
  const read = () =>
    decodeEnvelope(bytes) as {
      softClusterJoints?: Map<string, { active: boolean; definition: string }>;
    };
  const incomplete = read();
  delete incomplete.softClusterJoints;
  expect(() => restoreScenario(encodeEnvelope(incomplete))).toThrow();
  const reordered = read();
  reordered.softClusterJoints = new Map([...reordered.softClusterJoints!].reverse());
  expect(() => restoreScenario(encodeEnvelope(reordered))).toThrow();
  for (const update of [{ active: 0 }, { definition: 'other' }, { extra: true }]) {
    const saved = read();
    Object.assign(saved.softClusterJoints!.get('hook')!, update);
    expect(() => restoreScenario(encodeEnvelope(saved))).toThrow();
  }
  const plain = snapshotScenario(load('cluster-press'));
  expect(decodeEnvelope(plain)).not.toHaveProperty('softClusterJoints');
  expect(restoreScenario(plain).softClusterJoints.size).toBe(0);
});
