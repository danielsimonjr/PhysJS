import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import {
  addBody,
  addCollider,
  addJoint,
  checksum,
  createParallelStepper,
  createWasmStepper,
  createWorld,
  getBodySolverOptions,
  getLinearVelocity,
  isSleeping,
  loadScenario,
  removeBody,
  restore,
  restoreScenario,
  serializeScenario,
  setBodySolverOptions,
  setBodyType,
  sleepBody,
  snapshot,
  snapshotScenario,
  step,
  type BodyHandle,
  type World,
} from '../src/index';
import native from './fixtures/rapier-body-solver.json';

const vec = (dims: number, x = 0, y = 0) => [x, y, 0].slice(0, dims);
function setup(dims: number, iterations = 2) {
  return createWorld({
    dims: dims === 3 ? 3 : 2,
    gravity: vec(dims),
    solver: { iterations, restitutionThreshold: 0 },
  });
}

function balls(w: World, speeds: number[], y = 0, restitution = 0) {
  return speeds.map((speed, i) => {
    const b = addBody(w, {
      type: 'dynamic',
      mass: 1,
      position: vec(w.dims, i - 0.5, y),
      linearVelocity: vec(w.dims, speed),
    });
    addCollider(w, b, {
      shape: w.dims === 2 ? { type: 'circle', radius: 0.5 } : { type: 'sphere', radius: 0.5 },
      density: 1,
      contributesMass: false,
      friction: 0,
      restitution,
    });
    return b;
  });
}
function speeds(w: World, bodies: BodyHandle[]) {
  return bodies.map((b) => getLinearVelocity(w, b)[0]!);
}

it('matches both Rapier dominance orders, tied groups and signed extremes with stationary dominant contact velocity', () => {
  for (const advance of [step, createWasmStepper()])
    for (const test of native.dominance) {
      const w = setup(test.dims);
      const pair = balls(w, [3, -1], 0, 0.5);
      pair.forEach((b, i) =>
        setBodySolverOptions(w, b, {
          dominanceGroup: test.groups[i]!,
          dominanceMotion: 'stationary',
        })
      );
      advance(w, native.dt);
      speeds(w, pair).forEach((x, i) => expect(x).toBeCloseTo(test.velocity[i]!, 6));
    }
});

it('uses moving surfaces by default and reads the latest velocity from the same sweep', () => {
  for (const dims of [2, 3]) {
    const w = setup(dims);
    const pair = balls(w, [3, -1], 0, 0.5);
    setBodySolverOptions(w, pair[0]!, { dominanceGroup: 2 });
    step(w, native.dt);
    expect(speeds(w, pair)).toEqual([3, 5]);
    const other = setup(dims);
    const participants = balls(other, [3, 0, 0]);
    for (const body of participants.slice(0, 2))
      setBodySolverOptions(other, body, { dominanceGroup: 3 });
    step(other, native.dt);
    expect(speeds(other, participants)).toEqual([1.5, 1.5, 1.5]);
  }
});

it('matches measured stiff-contact PGS convergence with a request on the far end of the chain', () => {
  for (const advance of [step, createWasmStepper()])
    for (const test of native.pgs) {
      const w = setup(test.dims);
      const group = balls(w, [3, 0, 0]);
      setBodySolverOptions(w, group[0]!, { additionalPgsIterations: Math.min(2, test.extra) });
      setBodySolverOptions(w, group[2]!, { additionalPgsIterations: test.extra });
      advance(w, native.dt);
      speeds(w, group).forEach((x, i) => {
        expect(x).toBeCloseTo(test.stiff[i]!, 7);
        expect(Math.abs(x - test.velocity[i]!)).toBeLessThan(0.037);
      });
    }
});

it('keeps separate iteration budgets in a shared worker job and never splits followers from drivers', async () => {
  const workers = Array.from(
    { length: 2 },
    () => new Worker(new URL('./fixtures/island-worker.ts', import.meta.url))
  );
  try {
    const advance = createParallelStepper(workers, { wasm: true, minPairs: 2 });
    const w = setup(3);
    const groups = [0, 1, 2, 8].map((extra, i) => {
      const group = balls(w, [3, 0, 0], i * 4);
      setBodySolverOptions(w, group[2]!, { additionalPgsIterations: extra });
      return group;
    });
    const driven = balls(w, [3, 0, 0], 20);
    for (const body of driven.slice(0, 2)) setBodySolverOptions(w, body, { dominanceGroup: 3 });
    const reference = structuredClone(w);
    step(reference, native.dt);
    const result = await advance(w, native.dt);
    expect(result.islands).toBe(5);
    expect(result.jobs).toBe(2);
    expect(checksum(w)).toBe(checksum(reference));
    expect(speeds(w, driven)).toEqual([1.5, 1.5, 1.5]);
    expect(groups.map((g) => speeds(w, g))).toEqual(
      native.pgs.filter((p) => p.dims === 3).map((p) => p.stiff)
    );
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()));
  }
}, 30000);

it('treats joint impulses as bilateral and propagates iteration requests across joint rows', () => {
  const run = (base: number, extra: number) => {
    const w = setup(2, base);
    const group = balls(w, [3, 0, 0]);
    const tail = addBody(w, { type: 'dynamic', mass: 1, position: [3, 0] });
    addJoint(w, {
      type: 'distance',
      bodyA: group[2]!,
      bodyB: tail,
      anchorA: [1.5, 0],
      anchorB: [3, 0],
    });
    setBodySolverOptions(w, tail, { dominanceGroup: 127, additionalPgsIterations: extra });
    step(w, native.dt);
    return speeds(w, [...group, tail]);
  };
  expect(run(2, 8)).toEqual(run(10, 0));
  expect(run(2, 8)[3]).toBeGreaterThan(0.7);
  expect(run(2, 0)[3]).toBeLessThan(0.5);
});

it('retunes safely, wakes the body, forgets stale impulses and clears settings on reuse and type changes', () => {
  const w = setup(2);
  const [b] = balls(w, [3, -1]) as [BodyHandle, BodyHandle];
  const initial = snapshot(w);
  step(w, native.dt);
  expect(w.solver.cache.size).toBe(1);
  sleepBody(w, b);
  const before = checksum(w);
  for (const invalid of [
    { dominanceGroup: -128 },
    { dominanceGroup: 128 },
    { dominanceGroup: 0.5 },
    { additionalPgsIterations: -1 },
    { additionalPgsIterations: Infinity },
    { dominanceMotion: 'bad' as 'moving' },
  ])
    expect(() => setBodySolverOptions(w, b, invalid)).toThrow();
  expect(checksum(w)).toBe(before);
  setBodySolverOptions(w, b, { dominanceGroup: 7 });
  expect(w.solver.cache.size).toBe(0);
  expect(isSleeping(w, b)).toBe(false);
  setBodySolverOptions(w, b, { additionalPgsIterations: 2 });
  expect(getBodySolverOptions(w, b).dominanceGroup).toBe(7);
  setBodyType(w, b, 'static');
  expect(() => setBodySolverOptions(w, b, { dominanceGroup: 3 })).toThrow();
  setBodyType(w, b, 'dynamic');
  expect(getBodySolverOptions(w, b).dominanceGroup).toBe(0);
  setBodySolverOptions(w, b, { dominanceGroup: 11 });
  removeBody(w, b);
  expect(() => getBodySolverOptions(w, b)).toThrow();
  const replacement = addBody(w, { type: 'dynamic', mass: 1 });
  expect(getBodySolverOptions(w, replacement).dominanceGroup).toBe(0);
  restore(w, initial);
  expect(w.solver.bodyOptions).toBeUndefined();
});

it('merges per-instance JSON and YAML overrides and checkpoints live edits', () => {
  const yaml = readFileSync(new URL('../../examples/dominance.yaml', import.meta.url), 'utf8');
  const scene = loadScenario(yaml, 'yaml');
  const loaded = loadScenario(serializeScenario(scene.scenario));
  const a = loaded.bodies.get('driver')!,
    b = loaded.bodies.get('follower')!;
  expect(getBodySolverOptions(loaded.world, b)).toEqual({
    dominanceGroup: 0,
    dominanceMotion: 'moving',
    additionalPgsIterations: 3,
    additionalSolverIterations: 0,
    ccdEnabled: false,
    softCcdPrediction: 0,
    canSleep: true,
    sleepLinearSpeed: 0.05,
    sleepAngularSpeed: 0.05,
    sleepTime: 0.5,
  });
  setBodySolverOptions(loaded.world, a, { dominanceMotion: 'stationary' });
  const other = restoreScenario(snapshotScenario(loaded));
  step(other.world, native.dt);
  expect(speeds(other.world, [a, b])[0]).toBe(3);
  expect(speeds(other.world, [a, b])[1]).toBeCloseTo(0.5, 10);
});
