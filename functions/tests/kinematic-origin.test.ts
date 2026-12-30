import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  box2DContactHooks,
  addBody,
  addCollider,
  createWorld,
  createWasmStepper,
  getBodyOriginPose,
  getNextBodyOriginPose,
  getPosition,
  getKinematicMotion,
  setKinematicOriginTarget,
  setKinematicTarget,
  setBodyType,
  getMass,
  setBodyEnabled,
  setColliderPoses,
  step,
  stepContinuous,
  setBodySolverOptions,
  snapshot,
  restore,
  checksum,
  removeBody,
  loadScenario,
} from '../src/index';

const controls = readFileSync(new URL('./fixtures/rapier-targets.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
const delta = (a: readonly number[], b: readonly number[]) =>
  Math.max(...a.map((x, i) => Math.abs(x - b[i]!)));
const orient = (a: number[], q: number[]) => {
  const v = a.length === 1 ? [Math.cos(a[0]! / 2), 0, 0, Math.sin(a[0]! / 2)] : a;
  return Math.min(
    delta(v, q),
    delta(
      v,
      q.map((x) => -x)
    )
  );
};
for (const dims of [2, 3] as const) {
  const flat = dims === 2;
  const v = (...a: number[]) => a.slice(0, dims);
  const rotation = (t: number, axis: number) =>
    flat ? [t] : [Math.cos(t / 2), ...[0, 1, 2].map((k) => (k === axis ? Math.sin(t / 2) : 0))];
  for (const [backend, advance] of [
    ['TypeScript', step],
    ['scalar WASM', createWasmStepper({ simd: 'off' })],
    ['WASM', createWasmStepper()],
  ] as const)
    it(
      'matches Rapier origin targets, centres and velocities in ' + dims + 'D on ' + backend,
      () => {
        let count = 0,
          position = 0,
          angle = 0,
          centre = 0,
          linear = 0,
          angular = 0,
          point = 0;
        for (const row of controls) {
          if (row[0] !== dims) continue;
          count++;
          const load = row[2]!,
            axis = row[3]!,
            turn = row[4]!,
            dt = row[5]!,
            order = row[6]!;
          const w = createWorld({ dims, gravity: v(0, 0, 0) });
          const b = addBody(w, {
            type: 'kinematic-position',
            massFrame: 'automatic',
            position: v(0.4, -0.65, 0.2),
            rotation: rotation(0.22, 2),
          });
          const shape = { type: flat ? ('circle' as const) : ('sphere' as const), radius: 0.25 };
          addCollider(w, b, { density: 1, shape, offset: load ? v(0.7, 0.2, -0.3) : v(0, 0, 0) });
          if (load === 2) addCollider(w, b, { shape, offset: v(-0.5, 0.4, 0.8), density: 3 });
          const move = { position: v(0.2, -0.45, 0.55) };
          if (order === 0) setKinematicOriginTarget(w, b, move);
          setKinematicOriginTarget(w, b, {
            rotation: rotation(turn + (axis === 2 ? 0.22 : 0), axis),
          });
          if (order === 1) setKinematicOriginTarget(w, b, move);
          const pending = getNextBodyOriginPose(w, b);
          advance(w, dt);
          const pose = getBodyOriginPose(w, b);
          const motion = getKinematicMotion(w, b, v(1, 0.5, -0.2));
          position = Math.max(
            position,
            delta(pose.position, row.slice(7)),
            delta(pending.position, row.slice(14))
          );
          angle = Math.max(
            angle,
            orient(pose.rotation, row.slice(10, 14)),
            orient(pending.rotation, row.slice(17, 21))
          );
          centre = Math.max(centre, delta(getPosition(w, b), row.slice(21)));
          linear = Math.max(linear, delta(motion.linearVelocity, row.slice(24)));
          angular = Math.max(angular, delta(motion.angularVelocity, row.slice(flat ? 29 : 27)));
          point = Math.max(point, delta(motion.pointVelocity!, row.slice(30)));
        }
        expect(count).toBe(flat ? 144 : 432);
        expect(position).toBeLessThan(3e-8);
        expect(angle).toBeLessThan(1e-7);
        expect(centre).toBeLessThan(1.5e-7);
        expect(linear).toBeLessThan(0.000018);
        expect(angular).toBeLessThan(0.000008);
        expect(point).toBeLessThan(0.000024);
      }
    );
}

it('preserves a queued origin through recentring, a pause and a restart', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const b = addBody(w, { type: 'kinematic-position', massFrame: 'automatic' });
  const h = addCollider(w, b, { density: 1, shape: { type: 'circle', radius: 1 }, offset: [1, 0] });
  setKinematicOriginTarget(w, b, { position: [1, 2], rotation: [Math.PI / 2] });
  setColliderPoses(w, [{ handle: h, space: 'body', position: [2, 0] }]);
  expect(getMass(w, b)).toBe(Infinity);
  expect(getPosition(w, b)).toEqual([2, 0]);
  expect(getNextBodyOriginPose(w, b).position[0]).toBeCloseTo(1, 12);
  setBodyEnabled(w, b, false);
  stepContinuous(w, 0.5, { substeps: 3 });
  expect(getPosition(w, b)).toEqual([2, 0]);
  setBodyEnabled(w, b, true);
  const saved = snapshot(w);
  step(w, 0.5);
  const after = checksum(w);
  restore(w, saved);
  createWasmStepper()(w, 0.5);
  expect(checksum(w)).toBe(after);
  expect(getKinematicMotion(w, b).angularVelocity[0]).toBeCloseTo(Math.PI / 2, 12);
  expect(getPosition(w, b)[1]).toBeCloseTo(4, 12);
  const motion = getKinematicMotion(w, b);
  motion.linearVelocity[1] = 123;
  expect(getKinematicMotion(w, b).linearVelocity[1]).toBeCloseTo(8, 12);
  step(w, 0.5);
  expect(getKinematicMotion(w, b).angularVelocity).toEqual([0]);
  expect(getKinematicMotion(w, b).linearVelocity).toEqual([0, 0]);
});

it('uses the same angular budget in continuous, Box and island substeps', () => {
  for (const kind of ['normal', 'island', 'continuous', 'box']) {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const b = addBody(w, { type: 'kinematic-position' });
    addCollider(w, b, { density: 1, shape: { type: 'circle', radius: 0.5 } });
    const other = addBody(w, { type: 'dynamic', position: [8, 0] });
    addCollider(w, other, { density: 1, shape: { type: 'circle', radius: 0.5 } });
    if (kind === 'island') setBodySolverOptions(w, other, { additionalSolverIterations: 3 });
    setKinematicOriginTarget(w, b, { rotation: [-1.5], angularStepLimit: 0.4 });
    setKinematicOriginTarget(w, b, { position: [2, 0] });
    if (kind === 'continuous') stepContinuous(w, 0.1, { substeps: 4 });
    else if (kind === 'box') step(w, 0.1, box2DContactHooks(w, { substeps: 4 }));
    else step(w, 0.1);
    expect(getBodyOriginPose(w, b).rotation[0]).toBeCloseTo(-1.5, 12);
    expect(getKinematicMotion(w, b).angularVelocity[0]).toBeCloseTo(-4, 11);
    expect(getKinematicMotion(w, b).linearVelocity[0]).toBeCloseTo(20, 11);
  }
});

it('rejects invalid edits atomically and distinguishes a centre target', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const b = addBody(w, { type: 'kinematic-position', massFrame: 'automatic' });
  addCollider(w, b, { density: 1, shape: { type: 'circle', radius: 0.5 }, offset: [1, 0] });
  setKinematicTarget(w, b, [3, 0]);
  expect(getNextBodyOriginPose(w, b).position).toEqual([2, 0]);
  const hash = checksum(w);
  for (const edit of [
    {},
    { position: [1] },
    { rotation: [NaN] },
    { position: [1, 0], angularStepLimit: -2 },
  ]) {
    expect(() => setKinematicOriginTarget(w, b, edit)).toThrow();
    expect(checksum(w)).toBe(hash);
  }
  setKinematicOriginTarget(w, b, { rotation: [-0.1] });
  step(w, 0.01);
  setBodyType(w, b, 'dynamic');
  expect(() => setKinematicOriginTarget(w, b, { rotation: [1] })).toThrow();
  setBodyType(w, b, 'kinematic-position');
  expect(getKinematicMotion(w, b).angularVelocity).toEqual([0]);
  removeBody(w, b);
  expect(() => getNextBodyOriginPose(w, b)).toThrow();
});

it('loads an origin command and an instance override in JSON and YAML', () => {
  const scenario = {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [
      {
        id: 'base',
        body: { type: 'kinematic-position', massFrame: 'automatic' },
        colliders: [{ density: 1, shape: { type: 'circle', radius: 0.1 }, offset: [1, 0] }],
        kinematicTarget: { position: [3, 0] },
      },
    ],
    instances: [
      { asset: 'base', id: 'p' },
      { asset: 'base', id: 'q', position: [0, 4], kinematicTarget: { rotation: [1] } },
    ],
  };
  for (const mode of ['json', 'yaml'] as const) {
    const s = loadScenario(JSON.stringify(scenario), mode);
    step(s.world, 0.25);
    expect(getBodyOriginPose(s.world, s.bodies.get('p')!).position).toEqual([3, 0]);
    expect(getBodyOriginPose(s.world, s.bodies.get('q')!).rotation[0]).toBeCloseTo(1, 12);
  }
});

it('keeps the chosen quaternion direction through a split step and ignores a sign flip without an axis', () => {
  for (const direction of [-1, 1]) {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const b = addBody(w, { type: 'kinematic-position' });
    const q = [Math.cos(1.85), 0, Math.sin(1.85), 0].map((x) => x * direction);
    setKinematicOriginTarget(w, b, { rotation: q });
    stepContinuous(w, 0.25, { substeps: 5 });
    expect(getKinematicMotion(w, b).angularVelocity[1]).toBeCloseTo(direction * Math.PI, 11);
    expect(orient(getBodyOriginPose(w, b).rotation, q)).toBeLessThan(1e-12);
    setKinematicOriginTarget(w, b, { rotation: q.map((x) => -x) });
    step(w, 0.25);
    expect(getKinematicMotion(w, b).angularVelocity[1]).toBeCloseTo(0, 11);
  }
});
