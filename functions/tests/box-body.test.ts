import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  checksum,
  createWasmStepper,
  createWorld,
  getBodySolverOptions,
  getLinearVelocity,
  getPosition,
  isSleeping,
  replayBoxCommands,
  seekFrame,
  setBodySolverOptions,
  step,
  restore,
  snapshot,
} from '../src/index';

for (const dims of [2, 3] as const) {
  it(`replays native Box${dims}D bullet, world and body switches with both steppers`, () => {
    const data = readFileSync(new URL('./fixtures/bullet.b' + dims + 'rec', import.meta.url));
    const initial = createWorld({ dims, gravity: Array(dims).fill(0) });
    const before = checksum(initial);
    const checksums = [];
    // Box2D 3.2.0 and Box3D 0.1.0 returned identical measurements.
    const positions = [-0.195, 1, 1, -0.195];
    for (const advance of [step, createWasmStepper()]) {
      const { world, bodies, history, continuous } = replayBoxCommands(data, initial, { advance });
      expect(continuous).toBe(true);
      const projectile = [...bodies.values()][1]!;
      expect(history.frames).toHaveLength(5);
      for (let i = 0; i < 4; i++) {
        seekFrame(world, history, i + 1);
        const settings = getBodySolverOptions(world, projectile);
        expect(settings.ccdEnabled).toBe(i !== 1);
        expect(settings.canSleep).toBe(i === 3);
        expect(settings.sleepLinearSpeed).toBeCloseTo(i === 3 ? 0.1 : 0.05, 6);
        expect(settings.sleepAngularSpeed).toBe(settings.sleepLinearSpeed);
        expect(world.solver.options).toMatchObject({
          sleeping: i === 3,
          warmStart: i === 3,
          restitutionThreshold: 0.5,
        });
        const swept = i === 0 || i === 3;
        expect(positions[i]! - getPosition(world, projectile)[0]!).toBeCloseTo(
          swept ? 0.005 : 0,
          6
        );
        expect(getLinearVelocity(world, projectile)[0]).toBeCloseTo(swept ? 0 : 100, 6);
        expect(world.steps).toBe([2, 3, 4, 6][i]!);
      }
      checksums.push(checksum(world));
      expect(checksum(initial)).toBe(before);
      const disabled = replayBoxCommands(data, initial, { advance, continuous: false });
      seekFrame(disabled.world, disabled.history, 1);
      expect(getPosition(disabled.world, projectile)[0]).toBeCloseTo(1, 6);
    }
    expect(checksums[0]).toEqual(checksums[1]);
  });
}

it('inherits the world sleep policy and supports independent speed thresholds, duration and explicit opt-out', () => {
  const w = createWorld({
    dims: 2,
    gravity: [0, 0],
    solver: { sleepTime: 0.25, sleepLinearSpeed: 0.02, sleepAngularSpeed: 0.03 },
  });
  const make = () =>
    addBody(w, { type: 'dynamic', mass: 1, linearVelocity: [0.01, 0], angularVelocity: [0.02] });
  const a = make(),
    b = make(),
    c = make(),
    d = make(),
    e = make();
  setBodySolverOptions(w, b, { sleepTime: 0.125 });
  setBodySolverOptions(w, c, { canSleep: false });
  setBodySolverOptions(w, d, { sleepLinearSpeed: 0.005 });
  setBodySolverOptions(w, e, { sleepAngularSpeed: 0.015 });
  step(w, 0.125);
  expect([a, b, c, d, e].map((h) => isSleeping(w, h))).toEqual([false, true, false, false, false]);
  const saved = snapshot(w);
  setBodySolverOptions(w, b, { canSleep: false });
  expect(isSleeping(w, b)).toBe(false);
  restore(w, saved);
  step(w, 0.125);
  expect([a, b, c, d, e].map((h) => isSleeping(w, h))).toEqual([true, true, false, false, false]);
  setBodySolverOptions(w, d, { sleepLinearSpeed: 0.02 });
  expect(w.solver.bodyOptions?.has(d)).toBe(false);
  const initial = checksum(w);
  for (const invalid of [
    { sleepTime: -1 },
    { sleepLinearSpeed: Infinity },
    { sleepAngularSpeed: NaN },
    { canSleep: 1 as unknown as boolean },
  ])
    expect(() => setBodySolverOptions(w, a, invalid)).toThrow();
  expect(checksum(w)).toBe(initial);
});
