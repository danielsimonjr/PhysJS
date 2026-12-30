import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftClusterJoint,
  checksum,
  createScenario,
  createWasmSoftStepper,
  getLinearVelocity,
  getSoftClusterJointControl,
  setSoftClusterJointMotor,
  setSoftClusterJointLimits,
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

it('restarts a driven 3D stage with changed motor, stops and explicit control removals', () => {
  const stage = load('cluster-stage');
  const initial = loadScenario(serializeScenario(stage.scenario));
  expect(snapshotScenario(stage)).toEqual(snapshotScenario(initial));
  const spin = stage.softClusterJoints.get('spin')!;
  const slide = stage.softClusterJoints.get('slide')!;
  for (let i = 0; i < 12; i++) {
    const r = step(stage);
    expect(r[0]!.axis!.speed).toBeGreaterThan(0);
    expect(r[1]!.axis!.speed).toBeGreaterThan(0);
    expect(r).toEqual(step(initial, scalar));
  }
  const servo = {
    target: -0.15,
    stiffness: 100,
    damping: 12,
    model: 'acceleration',
    maxEffort: 60,
  } as const;
  setSoftClusterJointMotor(slide, servo);
  setSoftClusterJointLimits(slide, new Float32Array([-0.125, 0.125]));
  setSoftClusterJointMotor(spin);
  setSoftClusterJointLimits(spin);
  const saved = snapshotScenario(stage);
  const resumed = restoreScenario(saved);
  expect(snapshotScenario(resumed)).toEqual(saved);
  const resumedSpin = resumed.softClusterJoints.get('spin')!;
  expect(getSoftClusterJointControl(resumedSpin)).toEqual({});
  expect(getSoftClusterJointControl(resumed.softClusterJoints.get('slide')!)).toEqual({
    motor: servo,
    limits: [-0.125, 0.125],
  });
  expect(getSoftClusterJointControl(initial.softClusterJoints.get('spin')!)).toEqual({
    limits: [-0.5, 0.5],
    motor: { speed: 2, maxEffort: 20 },
  });
  for (let i = 0; i < 18; i++) {
    const expected = step(stage);
    expect(expected[1]!.axis!.motorEffort).toBe(0);
    expect(step(resumed, i % 2 ? scalar : simd)).toEqual(expected);
  }
  expect(snapshotScenario(resumed)).toEqual(snapshotScenario(stage));
  setSoftClusterJointMotor(resumedSpin, { speed: -1, maxEffort: 5 });
  expect(getSoftClusterJointControl(spin)).toEqual({});
  removeSoftClusterJoint(resumedSpin);
  expect(
    isSoftClusterJointLive(
      restoreScenario(snapshotScenario(resumed)).softClusterJoints.get('spin')!
    )
  ).toBe(false);
});

it('restores controls added at runtime to an initially free revolute joint', () => {
  const scene = load();
  const hook = scene.softClusterJoints.get('hook')!;
  setSoftClusterJointMotor(hook, { speed: -2, maxEffort: 2 });
  setSoftClusterJointLimits(hook, [-1, 0.5]);
  const copy = restoreScenario(snapshotScenario(scene));
  expect(getSoftClusterJointControl(copy.softClusterJoints.get('hook')!)).toEqual({
    motor: { speed: -2, maxEffort: 2 },
    limits: [-1, 0.5],
  });
  const report = step(scene);
  expect(report[2]!.axis!.motorEffort).toBeCloseTo(-2, 9);
  expect(step(copy, scalar)).toEqual(report);
  expect(snapshotScenario(scene)).toEqual(snapshotScenario(copy));
});

it('rejects malformed active controls, inappropriate joint types and orphaned command states', () => {
  const bytes = snapshotScenario(load('cluster-stage'));
  const read = (snapshot = bytes) =>
    decodeEnvelope(snapshot) as {
      softClusterJoints: Map<string, { control?: unknown; active: boolean }>;
    };
  for (const control of [
    null,
    [],
    { limits: [1, 0] },
    { motor: { speed: 1 } },
    { motor: { speed: 2, maxEffort: -1 } },
    { foo: 1 },
  ]) {
    const bad = read();
    bad.softClusterJoints.get('slide')!.control = control;
    expect(() => restoreScenario(encodeEnvelope(bad))).toThrow();
  }
  const missing = read();
  delete missing.softClusterJoints.get('spin')!.control;
  expect(() => restoreScenario(encodeEnvelope(missing))).toThrow();
  const orphan = read();
  orphan.softClusterJoints.get('spin')!.active = false;
  expect(() => restoreScenario(encodeEnvelope(orphan))).toThrow();
  const spring = read(snapshotScenario(load()));
  spring.softClusterJoints.get('left')!.control = { limits: [0, 1] };
  expect(() => restoreScenario(encodeEnvelope(spring))).toThrow();
});
