import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftClusterJoint,
  addSoftCluster,
  addSoftBody,
  addBody,
  createWorld,
  createWasmSoftStepper,
  getAngularVelocity,
  getSoftClusterJointState,
  restoreSoftClusterJointState,
  getSoftClusterJointControl,
  loadScenario,
  removeSoftClusterJoint,
  restoreScenario,
  serializeScenario,
  setSoftClusterJointMotor,
  setSoftClusterJointLimits,
  setSoftClusterTarget,
  setRotation,
  setAngularVelocity,
  snapshotScenario,
  stepSoftBodies,
  type LoadedScenario,
  type SoftClusterJointOptions,
  type SoftClusterJointState,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';
import native from './fixtures/cluster-turns.json';

const dt = 1 / 120,
  end = 4 * Math.PI + 0.25;
const scalar = createWasmSoftStepper({ simd: 'off' });
const simd = createWasmSoftStepper({ simd: 'required' });
const speed = { speed: 12, damping: 1e6, maxEffort: 1e6 };
const servo = { target: end, stiffness: 100, damping: 20, maxEffort: 1e6 };

for (const dims of [2, 3] as const) {
  const angular = (n: number) => (dims === 2 ? [n] : [0, 0, n]);
  const rotation = (r: number) => (dims === 2 ? [r] : [Math.cos(r / 2), 0, 0, Math.sin(r / 2)]);
  const hinge =
    dims === 2 ? ({ type: 'revolute' } as const) : ({ type: 'hinge', axis: [0, 0, 1] } as const);
  const positions = [
    [-1, 0, 0],
    [1, 0, 0],
    [0, -1, 0],
    [0, 1, 0],
    [0, 0, -1],
    [0, 0, 1],
  ]
    .slice(0, 2 * dims)
    .map((v) => v.slice(0, dims));
  const ids = positions.map((_, k) => k);
  const base = () => {
    const w = createWorld({ dims, gravity: Array(dims).fill(0) });
    const body = addSoftBody(w, {
      positions: [...positions, [10, 10, 0].slice(0, dims)],
      pinned: ids,
    });
    const c = addSoftCluster(body, ids);
    const b = addBody(w, { type: 'dynamic', mass: 2, inertia: dims === 2 ? [2] : [2, 2, 2] });
    return { w, body, c, b };
  };
  for (const mode of ['speed', 'limit', 'target'] as const) {
    it(`checks the ${dims}D ${mode} trajectory against backward Euler and Rapier 0.21.0 cluster data`, () => {
      const { w, body, c, b } = base();
      const samples = native[`Rapier${dims}D`][mode];
      const joint = addSoftClusterJoint(c, b, {
        ...hinge,
        continuousAngle: true,
        warmStart: true,
        ...(mode === 'limit' && { limits: [-4 * Math.PI, end] }),
        motor: mode === 'target' ? servo : speed,
      });
      let q = 0,
        v = 0,
        sampled = 0;
      for (let i = 1; i <= 180; i++) {
        const step = i % 3 === 0 ? stepSoftBodies : i % 3 === 1 ? simd : scalar;
        const report = step(w, [body], dt, { clusterJoints: [joint], iterations: 1 })
          .clusterJoints![0]!;
        const axis = report.axis!;
        expect(axis.position).toBeCloseTo(q, 10);
        expect(axis.initialSpeed).toBeCloseTo(v, 9);
        const initial = v;
        // 2 kg m², implicit torque k (target-q') + c (drive-v').
        v =
          mode === 'target'
            ? (2 * v + dt * 100 * (end - q)) / (2 + dt * 20 + dt * dt * 100)
            : (2 * v + dt * 1e6 * 12) / (2 + dt * 1e6);
        if (mode === 'limit') v = Math.min(v, (end - q) / dt);
        q += dt * v;
        expect(axis.speed).toBeCloseTo(v, 9);
        expect(getAngularVelocity(w, b).at(-1)!).toBeCloseTo(v, 9);
        const state = getSoftClusterJointState(joint);
        expect(state.angle).toBeCloseTo(q, 10);
        expect(state.cache!.axis).toBeCloseTo(2 * (v - initial), 9);
        if (samples[sampled]?.[0] === i) {
          const [, turns, omega] = samples[sampled++]!;
          if (mode === 'speed' || (mode === 'limit' && i <= 120)) {
            expect(Math.abs(turns! - q)).toBeLessThan(dims === 2 ? 0.061 : 0.017);
            expect(Math.abs(omega! - v)).toBeLessThan(i === 1 ? 0.05 : 2e-6);
          } else if (mode === 'limit') {
            expect(turns!).toBeGreaterThan(end);
            expect(q).toBeCloseTo(end, 10);
          } else if (i === 180) {
            expect(turns!).toBeGreaterThan(3 * end);
            expect(Math.abs(q - end)).toBeLessThan(0.011);
          }
        }
      }
      expect(sampled).toBe(samples.length);
    }, 30000);
  }
  it(`keeps the ${dims}D winding on release, reverse, large lock corrections and rejected control edits`, () => {
    const { w, body, c, b } = base();
    const joint = addSoftClusterJoint(c, b, {
      ...hinge,
      continuousAngle: true,
      warmStart: true,
      correction: 1,
    });
    const advance = () =>
      stepSoftBodies(w, [body], dt, { clusterJoints: [joint], iterations: 1 }).clusterJoints![0]!;
    setAngularVelocity(w, b, angular(-120));
    for (let i = 0; i < 13; i++) expect(advance().axis!.position).toBeCloseTo(-i, 10);
    setSoftClusterJointMotor(joint, { ...servo, target: 10 });
    expect(getSoftClusterJointState(joint)).toEqual({ angle: expect.closeTo(-13, 10) });
    setSoftClusterJointLimits(joint, [end, end]);
    const state = getSoftClusterJointState(joint);
    const control = getSoftClusterJointControl(joint);
    expect(() => setSoftClusterJointLimits(joint, [1, -1])).toThrow();
    expect(() => setSoftClusterJointMotor(joint, { ...servo, target: Infinity })).toThrow();
    expect(getSoftClusterJointState(joint)).toEqual(state);
    expect(getSoftClusterJointControl(joint)).toEqual(control);
    for (let i = 0; i < 18; i++) {
      const axis = advance().axis!;
      expect(axis.position).toBeCloseTo(Math.min(end, -13 + (i * Math.PI) / 2), 9);
      expect(axis.speed * dt).toBeLessThanOrEqual(Math.PI / 2 + 1e-10);
    }
    setSoftClusterJointLimits(joint);
    setSoftClusterJointMotor(joint, { target: 0, stiffness: 1e7, damping: 1, maxEffort: 1e7 });
    const reverse = advance();
    expect(reverse.warmStarted).toBe(false);
    const gain = dt * (1 + dt * 1e7);
    expect(reverse.axis!.speed * dt).toBeCloseTo(((-Math.PI / 2) * gain) / (2 + gain), 8);
  });
  it(`tracks two pinned ${dims}D selections through quaternion sign changes and reversed rotations`, () => {
    const { w, body, c } = base();
    const other = addSoftBody(w, { positions, pinned: ids });
    const target = addSoftCluster(other, ids);
    const j = addSoftClusterJoint(c, target, { ...hinge, continuousAngle: true, warmStart: true });
    for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0]) {
      const sign = dims === 3 && k % 2 ? -1 : 1;
      setSoftClusterTarget(c, Array(dims).fill(0), rotation(-k * 0.5));
      setSoftClusterTarget(
        target,
        Array(dims).fill(0),
        rotation(k * 0.75).map((x) => sign * x)
      );
      const report = simd(w, [body, other], dt, { clusterJoints: [j], iterations: 1 })
        .clusterJoints![0]!;
      expect(getSoftClusterJointState(j).angle).toBeCloseTo(1.25 * k, 9);
      expect(report.warmStarted).toBe(false);
    }
  });
  it(`rejects invalid ${dims}D winding settings, keeps bounded angular defaults and preserves history on failure`, () => {
    const { w, body, c, b } = base();
    const add = (o: unknown) => addSoftClusterJoint(c, b, o as SoftClusterJointOptions);
    for (const bad of [
      { ...hinge, motor: servo },
      { ...hinge, limits: [-Math.PI, 1] },
      { ...hinge, continuousAngle: 1 },
      { ...hinge, warmStart: null },
      { type: 'prismatic', axis: positions[0], continuousAngle: true },
      { type: 'fixed', continuousAngle: false },
    ])
      expect(() => add(bad)).toThrow();
    const j = add({ ...hinge, continuousAngle: true, warmStart: true, motor: servo });
    const initial = getSoftClusterJointState(j);
    expect(() => stepSoftBodies(w, [body], dt, { clusterJoints: [j, j] })).toThrow();
    expect(getSoftClusterJointState(j)).toEqual(initial);
    expect(() => restoreSoftClusterJointState(j, {})).toThrow();
    expect(() => restoreSoftClusterJointState(j, { angle: Infinity })).toThrow();
    expect(getSoftClusterJointState(j)).toEqual(initial);
    if (dims === 3) {
      restoreSoftClusterJointState(j, { angle: 4 * Math.PI });
      setRotation(w, b, [0, 1, 0, 0]);
      const report = stepSoftBodies(w, [body], dt, { clusterJoints: [j] }).clusterJoints![0]!;
      expect(report.axis).toBeUndefined();
      expect(getSoftClusterJointState(j).angle).toBeCloseTo(4 * Math.PI, 10);
      setRotation(
        w,
        b,
        rotation(0.25).map((x) => -x)
      );
      setAngularVelocity(w, b, angular(0));
      expect(
        scalar(w, [body], dt, { clusterJoints: [j] }).clusterJoints![0]!.axis!.position
      ).toBeCloseTo(end, 9);
    }
  });
}

const read = () =>
  loadScenario(
    readFileSync(new URL('../../examples/cluster-turns.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
function run(s: LoadedScenario, step = stepSoftBodies) {
  return step(s.world, [...s.softBodies.values()], dt, {
    clusterJoints: [...s.softClusterJoints.values()],
    iterations: 1,
  }).clusterJoints![0]!;
}
it('restores edited motor commands, turn count and warm impulses across JSON/YAML and both backends', () => {
  const scene = read();
  const b = loadScenario(serializeScenario(scene.scenario));
  const c = loadScenario(serializeScenario(b.scenario, 'yaml'), 'yaml');
  expect(snapshotScenario(c)).toEqual(snapshotScenario(scene));
  const joint = scene.softClusterJoints.get('shaft')!;
  for (let i = 0; i < 77; i++) run(scene);
  setSoftClusterJointLimits(joint, [-2 * end, 2 * end]);
  setSoftClusterJointMotor(joint, { speed: -12, maxEffort: 12 });
  run(scene);
  const state = getSoftClusterJointState(joint);
  expect(state.angle!).toBeGreaterThan(2 * Math.PI);
  expect(state.cache!.axis).toBeCloseTo(-0.1, 11);
  const data = snapshotScenario(scene);
  const resumed = restoreScenario(data);
  expect(snapshotScenario(resumed)).toEqual(data);
  for (let i = 0; i < 60; i++) {
    const original = run(scene);
    expect(original.warmStarted).toBe(true);
    expect(run(resumed, i % 2 ? simd : scalar)).toEqual(original);
  }
  expect(snapshotScenario(resumed)).toEqual(snapshotScenario(scene));
  removeSoftClusterJoint(joint);
  expect(snapshotScenario(restoreScenario(snapshotScenario(scene)))).toEqual(
    snapshotScenario(scene)
  );
}, 30000);

it('rejects stale, incomplete and malformed cluster checkpoint state atomically', () => {
  const scene = read();
  run(scene);
  const j = scene.softClusterJoints.get('shaft')!;
  const state = getSoftClusterJointState(j);
  const copy = getSoftClusterJointState(j);
  (copy.cache!.linear as number[])[0] = 99;
  expect(getSoftClusterJointState(j)).toEqual(state);
  const bad = [
    undefined,
    {},
    null,
    { angle: NaN },
    { angle: 'bad' },
    { angle: 0, other: 0 },
    ...[
      { dt: 0 },
      { step: 0 },
      { step: 2 },
      { linear: [0, 0, 0] },
      { angular: [0, 0, 0] },
      { axis: Infinity },
    ].map((delta) => ({ ...state, cache: { ...state.cache, ...delta } })),
  ];
  const bytes = snapshotScenario(scene);
  for (const input of bad) {
    const saved = decodeEnvelope(bytes) as { softClusterJoints: Map<string, { state: unknown }> };
    saved.softClusterJoints.get('shaft')!.state = input;
    expect(() => restoreScenario(encodeEnvelope(saved))).toThrow();
    expect(() => restoreSoftClusterJointState(j, input as SoftClusterJointState)).toThrow();
    expect(getSoftClusterJointState(j)).toEqual(state);
  }
});

it('restores a warmed spatial rail and hinge on a deforming wheel', () => {
  const input = readFileSync(new URL('../../examples/cluster-stage.yaml', import.meta.url), 'utf8');
  const { scenario } = loadScenario(input, 'yaml');
  const softClusterJoints = scenario.softClusterJoints!.map((spec) => ({
    ...spec,
    warmStart: true,
    ...(spec.type === 'hinge' && { continuousAngle: true }),
  }));
  const stage = loadScenario(serializeScenario({ ...scenario, softClusterJoints }));
  const shaft = stage.softClusterJoints.get('spin')!;
  setSoftClusterJointLimits(shaft, [-end, end]);
  setSoftClusterJointMotor(shaft, { speed: 12, maxEffort: 24 });
  for (let i = 0; i < 18; i++) run(stage);
  expect(getSoftClusterJointState(shaft).angle!).toBeGreaterThan(0);
  const bytes = snapshotScenario(stage);
  const copy = restoreScenario(bytes);
  expect(snapshotScenario(copy)).toEqual(bytes);
  for (let i = 0; i < 18; i++) expect(run(copy, i % 2 ? simd : scalar)).toEqual(run(stage));
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(stage));
});
