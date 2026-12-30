import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  createWorld,
  setBodyType,
  setBodyEnabled,
  getLinearVelocity,
  getAngularVelocity,
  getPosition,
  step,
  createWasmStepper,
  setBodySolverOptions,
  stepContinuous,
  applyForce,
  applyTorque,
  setPersistentLoad,
  addPersistentLoad,
  clearPersistentLoad,
  getPersistentLoad,
  sleepBody,
  isSleeping,
  loadScenario,
  serializeScenario,
  restoreScenario,
  snapshotScenario,
  removeBody,
  snapshot,
  restore,
  uptRotation,
  checksum,
} from '../src/index';

const fixture = readFileSync(new URL('./fixtures/rapier-user-loads.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const sample = readFileSync(
  new URL('../../examples/persistent-loads.yaml', import.meta.url),
  'utf8'
);
const runs = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
for (const dims of [2, 3] as const)
  for (const iterations of [1, 4]) {
    it(
      'retains, adds and clears loads independently against Rapier in ' +
        dims +
        'D at ' +
        iterations +
        (iterations === 1 ? ' substep' : ' substeps'),
      () => {
        const v = (x: number, y: number, z: number) => [x, y, z].slice(0, dims);
        const moment = (x: number, y: number, z: number) => (dims === 2 ? [z] : [x, y, z]);
        const lines = fixture.filter((row) => row[0] === dims && row[1] === iterations);
        expect(lines.length).toBe(72);
        const ref: string[] = [];
        let forcePeak = 0,
          speedPeak = 0,
          positionPeak = 0;
        for (const advance of runs) {
          const w = createWorld({ dims, gravity: v(0, -2, 0) });
          const b = addBody(w, {
            type: 'dynamic',
            mass: 2,
            inertia: moment(2.5, 2.5, 2.5),
            position: v(0.5, -0.25, 0.75),
          });
          if (iterations > 1)
            setBodySolverOptions(w, b, { additionalSolverIterations: iterations - 1 });
          for (const row of lines) {
            const i = row[2]!;
            if (i === 1)
              setPersistentLoad(w, b, { force: v(-1, 4, 0.5), torque: moment(0.5, 0.25, -0.5) });
            if (i === 9) addPersistentLoad(w, b, { force: v(3, -2, 1), point: v(1, 0.25, -0.5) });
            if (i === 17) clearPersistentLoad(w, b, 'force');
            if (i === 25) addPersistentLoad(w, b, { force: v(1, 3, 0) });
            if (i === 33) clearPersistentLoad(w, b, 'torque');
            if (i === 41)
              addPersistentLoad(w, b, { force: v(-2, 0.5, -1), point: v(-1, 0, 0.625) });
            if (i === 49) addPersistentLoad(w, b, { torque: moment(0.25, -1, 0.75) });
            if (i === 57) clearPersistentLoad(w, b);
            advance(w, 1 / 120);
            const { force, torque } = getPersistentLoad(w, b);
            const linear = (a: number[]) => (dims === 2 ? [...a, 0] : a);
            const angular = (a: number[]) => (dims === 2 ? [0, 0, ...a] : a);
            const delta = (start: number, values: number[]) =>
              Math.max(...values.map((x, k) => Math.abs(x - row[start + k]!)));
            forcePeak = Math.max(forcePeak, delta(3, [...linear(force), ...angular(torque)]));
            speedPeak = Math.max(
              speedPeak,
              delta(9, [...linear(getLinearVelocity(w, b)), ...angular(getAngularVelocity(w, b))])
            );
            positionPeak = Math.max(positionPeak, delta(15, linear(getPosition(w, b))));
            if (advance === step) ref.push(checksum(w));
            else expect(checksum(w)).toBe(ref[i - 1]!);
          }
        }
        expect(forcePeak).toBeLessThan(1.9e-6);
        expect(speedPeak).toBeLessThan(8.5e-6);
        expect(positionPeak).toBeLessThan(1.2e-6);
      }
    );
  }

it('resolves asset and instance overrides in JSON, YAML and checkpoints', () => {
  const a = loadScenario(sample, 'yaml');
  const b = loadScenario(serializeScenario(a.scenario, 'json'));
  const w = a.world;
  const id = a.bodies.get('offCentre')!;
  expect(getPersistentLoad(w, id)).toEqual({ force: [2, 0], torque: [-2] });
  expect(getPersistentLoad(w, a.bodies.get('unpowered')!)).toEqual({ force: [0, 0], torque: [0] });
  for (const s of [a, b]) step(s.world, 0.25);
  expect(snapshot(w)).toEqual(snapshot(b.world));
  expect(getLinearVelocity(w, a.bodies.get('level')!)).toEqual([0, 0]);
  expect(getAngularVelocity(w, id)[0]).toBeCloseTo(-0.2, 12);
  const c = restoreScenario(snapshotScenario(a));
  for (const world of [w, c.world]) step(world, 0.25);
  expect(snapshot(c.world)).toEqual(snapshot(w));
  expect(() => loadScenario(sample.replace('force: [2, 0]', 'force: [2, 0, 0]'), 'yaml')).toThrow();
});

it('keeps held loads separate from one-step forces and includes both in rotational observations', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const b = addBody(w, { type: 'dynamic', mass: 2, position: [1, 0], inertia: [2] });
  const old = snapshot(w);
  const force = [0, 4];
  setPersistentLoad(w, b, { force, torque: [2] });
  force[1] = 0;
  getPersistentLoad(w, b).force[1] = 10;
  applyForce(w, b, [0, 2]);
  applyTorque(w, b, [4]);
  expect(uptRotation(w, b).torque[2]).toBeCloseTo(12, 12);
  for (const expected of [3, 5]) {
    step(w, 1);
    expect(getLinearVelocity(w, b)[1]).toBeCloseTo(expected, 12);
  }
  expect(getAngularVelocity(w, b)[0]).toBeCloseTo(4, 12);
  restore(w, old);
  expect(getPersistentLoad(w, b)).toEqual({ force: [0, 0], torque: [0] });
  expect(snapshot(w)).toEqual(old);
});

it('samples a continuous load once per unit time across a collision split', () => {
  for (const advance of runs) {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const b = addBody(w, { type: 'dynamic', mass: 2, inertia: [1], linearVelocity: [10, 0] });
    const wall = addBody(w, { type: 'static', position: [4, 0] });
    for (const body of [b, wall])
      addCollider(w, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
    const other = addBody(w, { type: 'dynamic', mass: 2, inertia: [1], position: [0, 3] });
    setPersistentLoad(w, other, { force: [0, 4], torque: [1] });
    expect(stepContinuous(w, 0.6, { advance })).toBeGreaterThan(1);
    expect(getLinearVelocity(w, other)[1]).toBeCloseTo(1.2, 12);
    expect(getAngularVelocity(w, other)[0]).toBeCloseTo(0.6, 12);
  }
});

it('holds while asleep and paused, honors wake flags and clears stale load state', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const b = addBody(w, { type: 'dynamic', mass: 1 });
  sleepBody(w, b);
  setPersistentLoad(w, b, { force: [1, 0, 0] }, false);
  step(w, 0.5);
  expect(isSleeping(w, b)).toBe(true);
  expect(getLinearVelocity(w, b)).toEqual([0, 0, 0]);
  addPersistentLoad(w, b, { force: [0, 1, 0] });
  expect(isSleeping(w, b)).toBe(false);
  setBodyEnabled(w, b, false);
  step(w, 0.5);
  setBodyEnabled(w, b, true);
  step(w, 0.5);
  expect(getLinearVelocity(w, b)).toEqual([0.5, 0.5, 0]);
  setBodyType(w, b, 'static');
  expect(getPersistentLoad(w, b).force).toEqual([0, 0, 0]);
  expect(() => setPersistentLoad(w, b, { force: [0, 1, 0] })).toThrow();
  removeBody(w, b);
  expect(() => getPersistentLoad(w, b)).toThrow();
  const next = addBody(w, { type: 'dynamic', mass: 1 });
  expect(getPersistentLoad(w, next).force).toEqual([0, 0, 0]);
});

it('validates the full load before changing stored values or wake state', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'dynamic', mass: 1 });
  setPersistentLoad(w, b, { force: [Number.MAX_VALUE, 0] });
  sleepBody(w, b);
  const initial = snapshot(w);
  for (const load of [
    { force: [NaN, 0] },
    { point: [1, 2] },
    { force: [Number.MAX_VALUE, 0] },
    { force: [1, 0], torque: [1, 2] },
    { force: [1, 2], point: [Number.MAX_VALUE, 1] },
  ]) {
    expect(() => addPersistentLoad(w, b, load)).toThrow();
    expect(snapshot(w)).toEqual(initial);
  }
});
