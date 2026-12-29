import { expect, it } from 'bun:test';
import { Worker } from 'node:worker_threads';
import {
  addBody,
  addCollider,
  addJoint,
  applyForce,
  applyImpulse,
  applyTorque,
  bodyCount,
  checksum,
  createParallelStepper,
  createQueryIndex,
  createScenario,
  createWasmStepper,
  createWorld,
  drainEvents,
  explode,
  getAngularVelocity,
  getCollider,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  hasBody,
  isBodyEnabled,
  isSleeping,
  pointQuery,
  raycast,
  removeBody,
  restore,
  restoreScenario,
  setBodyEnabled,
  setColliderEnabled,
  setKinematicTarget,
  setPosition,
  sleepBody,
  snapshot,
  snapshotScenario,
  step,
  stepContinuous,
} from '../src/index';

const disc = { shape: { type: 'circle' as const, radius: 0.5 }, density: 1 };
const ball = { shape: { type: 'sphere' as const, radius: 0.5 }, density: 1 };
for (const dims of [2, 3] as const) {
  const v = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dims);
  const collider = dims === 2 ? disc : ball;
  it(`excludes paused ${dims}D bodies from explosions while accepting direct impulses`, () => {
    const w = createWorld({ dims, gravity: v() });
    const paused = addBody(w, { type: 'dynamic', mass: 2, position: v(1), enabled: false });
    const active = addBody(w, { type: 'dynamic', mass: 2, position: v(-1) });
    applyImpulse(w, paused, v(2));
    expect(explode(w, v(), 2, 8)).toEqual([active]);
    expect(getLinearVelocity(w, active)).toEqual(v(-2));
    expect(getLinearVelocity(w, paused)).toEqual(v(1));
    setBodyEnabled(w, paused, true);
    expect(explode(w, v(), 2, 8, false)).toContain(paused);
    expect(getLinearVelocity(w, paused)).toEqual(v(3));
  });
  it(`retains motion and pending loads in ${dims}D through scalar, SIMD and TypeScript suspension`, () => {
    const w = createWorld({ dims, gravity: v(0, -10) });
    const h = addBody(w, {
      type: 'dynamic',
      mass: 2,
      inertia: dims === 2 ? [1] : [1, 1, 1],
      linearVelocity: v(3),
      enabled: false,
    });
    const live = addBody(w, { type: 'dynamic', mass: 1 });
    applyForce(w, h, v(10));
    applyTorque(w, h, dims === 2 ? [6] : [0, 0, 6]);
    applyForce(w, live, v(10));
    const old = snapshot(w);
    let expected: ReturnType<typeof checksum> | undefined;
    for (const advance of [
      step,
      createWasmStepper({ simd: 'off' }),
      createWasmStepper({ simd: 'required' }),
    ]) {
      restore(w, old);
      expect(isBodyEnabled(w, h)).toBe(false);
      expect(isSleeping(w, h)).toBe(false);
      for (let i = 0; i < 10; i++) advance(w, 0.01);
      expect(getPosition(w, h)).toEqual(v());
      expect(getLinearVelocity(w, h)).toEqual(v(3));
      expect(getLinearVelocity(w, live)[0]).toBeCloseTo(0.1, 10);
      setBodyEnabled(w, h, true);
      advance(w, 0.1);
      expect(getPosition(w, h)[0]).toBeCloseTo(0.35, 10);
      expect(getAngularVelocity(w, h).at(-1)).toBeCloseTo(0.6, 10);
      advance(w, 0.1);
      expect(getLinearVelocity(w, h)).toEqual(v(3.5, -2));
      if (expected) expect(checksum(w)).toBe(expected);
      expected = checksum(w);
    }
  });
  it(`matches Rapier 0.21.0 motion and ray visibility on resume in ${dims}D`, () => {
    const w = createWorld({ dims, gravity: v(0, -10) });
    const b = addBody(w, {
      type: 'dynamic',
      position: v(1, 2),
      linearVelocity: v(3),
    });
    addCollider(w, b, collider);
    setBodyEnabled(w, b, false);
    for (let i = 0; i < 60; i++) step(w, 1 / 120);
    expect(getPosition(w, b)).toEqual(v(1, 2));
    expect(getLinearVelocity(w, b)).toEqual(v(3));
    expect(raycast(w, v(-2, 2), v(1))).toBeUndefined();
    setBodyEnabled(w, b, true);
    for (let i = 0; i < 60; i++) step(w, 1 / 120);
    const p = getPosition(w, b);
    expect(Math.abs(p[0]! - 2.5000009536743164)).toBeLessThan(1e-6);
    expect(Math.abs(p[1]! - 0.7291670441627502)).toBeLessThan(1e-6);
    expect(getLinearVelocity(w, b)[1]).toBeCloseTo(-5, 10);
    expect(Math.abs(raycast(w, v(-2, p[1]!), v(1))!.distance - 4.000000953674316)).toBeLessThan(
      1e-6
    );
  });
  for (const broadphase of ['tree', 'sweep'] as const)
    it(`evicts ${dims}D pairs and updates ${broadphase} visibility without changing collider settings`, () => {
      const w = createWorld({ dims, gravity: v(), solver: { broadphase } });
      const base = addBody(w, { type: 'static' });
      const selected = addCollider(w, base, collider);
      const probe = addBody(w, { type: 'dynamic', position: v(0, 0.95) });
      addCollider(w, probe, { ...collider, sensor: true });
      const index = createQueryIndex(w);
      const types = () => drainEvents(w).map((e) => e.type);
      step(w, 0.01);
      expect(types()).toContain('sensorBegin');
      setBodyEnabled(w, base, false);
      expect(getCollider(w, selected)?.enabled).not.toBe(false);
      expect(pointQuery(w, v())).toEqual([]);
      expect(index.raycast(v(-2), v(1))?.collider).toBe(selected);
      expect(raycast(w, v(-2), v(1))).toBeUndefined();
      index.refresh();
      expect(index.raycast(v(-2), v(1))).toBeUndefined();
      step(w, 0.01);
      expect(types()).toEqual(['sensorEnd']);
      step(w, 0.01);
      expect(types()).toEqual([]);
      setColliderEnabled(w, selected, false);
      setBodyEnabled(w, base, true);
      expect(pointQuery(w, v())).toEqual([]);
      setColliderEnabled(w, selected, true);
      step(w, 0.01);
      expect(types()).toEqual(['sensorBegin']);
      expect(pointQuery(w, v())).toEqual([selected]);
    });
  it(`skips ${dims}D disabled obstacles during CCD and restores them after a checkpoint`, () => {
    const w = createWorld({ dims, gravity: v() });
    const obstacle = addBody(w, { type: 'static', enabled: false });
    addCollider(w, obstacle, collider);
    const bullet = addBody(w, { type: 'dynamic', position: v(-3), linearVelocity: v(60) });
    addCollider(w, bullet, collider);
    const initial = snapshot(w);
    stepContinuous(w, 0.1);
    expect(getPosition(w, bullet)[0]).toBeCloseTo(3, 9);
    restore(w, initial);
    setBodyEnabled(w, obstacle, true);
    stepContinuous(w, 0.1);
    expect(getPosition(w, bullet)[0]).toBeLessThan(-0.99);
    expect(w.bodies.disabled).toBeUndefined();
  });
}

it('pauses spring and motor loads, clears reactions and wakes a joint partner on resume', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const bodyA = addBody(w, { type: 'static' });
  const bodyB = addBody(w, { type: 'dynamic', mass: 1, inertia: [1] });
  const joint = addJoint(w, {
    type: 'revolute',
    bodyA,
    bodyB,
    anchorA: [0, 0],
    motorSpeed: 2,
    maxMotorTorque: 10,
  });
  step(w, 0.01);
  expect(getJointReaction(w, joint).torque[0]).toBeCloseTo(10, 8);
  setBodyEnabled(w, bodyA, false);
  expect(getJointReaction(w, joint).torque[0]).toBe(0);
  const c = addBody(w, { type: 'dynamic', mass: 1, position: [2, 0] });
  addJoint(w, {
    type: 'spring',
    bodyA,
    bodyB: c,
    anchorA: [0, 0],
    anchorB: [2, 0],
    restLength: 1,
    stiffness: 10,
    damping: 0,
  });
  sleepBody(w, bodyB);
  step(w, 0.01);
  expect(isSleeping(w, bodyB)).toBe(true);
  expect(getLinearVelocity(w, c)).toEqual([0, 0]);
  setBodyEnabled(w, bodyA, true);
  expect(isSleeping(w, bodyB)).toBe(false);
  step(w, 0.01);
  expect(getLinearVelocity(w, c)[0]).toBeCloseTo(-0.1, 8);
});

it('retains a paused target through continuous steps, and preserves enabled state on named restart', () => {
  const a = createScenario({
    version: 1,
    world: { dims: 2 },
    assets: [{ id: 'support', body: { type: 'kinematic-position', enabled: false } }],
    instances: [{ id: 'platform', asset: 'support' }],
  });
  const h = a.bodies.get('platform')!;
  setKinematicTarget(a.world, h, [12, 2]);
  stepContinuous(a.world, 0.5, { substeps: 3 });
  expect(getPosition(a.world, h)).toEqual([0, 0]);
  const b = restoreScenario(snapshotScenario(a));
  expect(isBodyEnabled(b.world, h)).toBe(false);
  setBodyEnabled(b.world, h, true);
  step(b.world, 0.1);
  expect(getPosition(b.world, h)).toEqual([12, 2]);
  expect(getPosition(a.world, h)).toEqual([0, 0]);
});

it('wakes supported sleepers on removal and on overlapping reactivation', () => {
  const w = createWorld({ dims: 2 });
  const ground = addBody(w, { type: 'static' });
  addCollider(w, ground, disc);
  const h = addBody(w, { type: 'dynamic', position: [0, 1] });
  addCollider(w, h, disc);
  step(w, 1 / 120);
  sleepBody(w, h);
  setBodyEnabled(w, ground, false);
  expect(isSleeping(w, h)).toBe(false);
  step(w, 1 / 120);
  expect(getLinearVelocity(w, h)[1]).toBeLessThan(0);
  sleepBody(w, h);
  setPosition(w, ground, [0, 0.1]);
  setBodyEnabled(w, ground, true);
  expect(isSleeping(w, h)).toBe(false);
});

it('does not wake a neighbor on collider edits while its support is disabled', () => {
  const w = createWorld({ dims: 2 });
  const h = addBody(w, { type: 'dynamic', position: [0, 1] });
  addCollider(w, h, disc);
  sleepBody(w, h);
  const base = addBody(w, { type: 'static', enabled: false });
  const floor = addCollider(w, base, { ...disc, contactSkin: 0.1 });
  expect(isSleeping(w, h)).toBe(true);
  setColliderEnabled(w, floor, false);
  setColliderEnabled(w, floor, true);
  expect(isSleeping(w, h)).toBe(true);
  setBodyEnabled(w, base, true);
  expect(isSleeping(w, h)).toBe(false);
});

it('rejects invalid flags and stale handles without leaking a slot generation or mutating snapshots', () => {
  const w = createWorld({ dims: 3 });
  const initial = checksum(w);
  expect(() => addBody(w, { type: 'dynamic', enabled: 1 as unknown as boolean })).toThrow();
  expect(checksum(w)).toBe(initial);
  const h = addBody(w, { type: 'static', enabled: false });
  const check = checksum(w);
  expect(() => setBodyEnabled(w, h, null as unknown as boolean)).toThrow();
  setBodyEnabled(w, h, false);
  expect(checksum(w)).toBe(check);
  expect(hasBody(w, h)).toBe(true);
  expect(bodyCount(w)).toBe(1);
  removeBody(w, h);
  const replacement = addBody(w, { type: 'static' });
  expect(() => isBodyEnabled(w, h)).toThrow();
  expect(() => setBodyEnabled(w, h, true)).toThrow();
  expect(isBodyEnabled(w, replacement)).toBe(true);
  expect(w.bodies.disabled).toBeUndefined();
});

it('excludes paused worker islands and preserves exact step results through resumption', async () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const bodies = [0, 1, 2].map((i) => {
    const a = addBody(w, { type: 'static', position: [3 * i, 0, 0] });
    const b = addBody(w, {
      type: 'dynamic',
      position: [3 * i, 0.99, 0],
      linearVelocity: [0, -1, 0],
    });
    addCollider(w, a, ball);
    addCollider(w, b, ball);
    return b;
  });
  const paused = bodies[0]!;
  setBodyEnabled(w, paused, false);
  const workers = Array.from(
    { length: 2 },
    () => new Worker(new URL('./fixtures/island-worker.ts', import.meta.url))
  );
  try {
    const advance = createParallelStepper(workers, { wasm: true, minPairs: 2 });
    const reference = structuredClone(w);
    for (const active of [false, true]) {
      setBodyEnabled(w, paused, active);
      setBodyEnabled(reference, paused, active);
      step(reference, 0.01);
      const report = await advance(w, 0.01);
      if (!active) expect(report.islands).toBe(2);
      expect(checksum(w)).toBe(checksum(reference));
    }
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
  }
}, 30000);
