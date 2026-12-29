import { it, expect } from 'bun:test';
import {
  addBody,
  addCollider,
  applyPidCorrection,
  checksum,
  createPidController,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  pidCorrection,
  removeBody,
  resetPidIntegrals,
  restore,
  setAxisLocks,
  setPidAxes,
  setPidGains,
  snapshot,
  step,
  createWasmStepper,
} from '../src/index';
import reference from './fixtures/rapier-pid.json';

const gains = { kp: 2, ki: 3, kd: 4 };
const close = (values: number[], ref: number[], tol = 4e-6) => {
  expect(values.length).toBe(ref.length);
  values.forEach((x, i) => expect(Math.abs(x - ref[i]!)).toBeLessThan(tol));
};

function rig(dims: 2 | 3) {
  const planar = dims === 2;
  const world = createWorld({ dims, gravity: Array(dims).fill(0) });
  const body = addBody(world, {
    type: 'dynamic',
    position: [1, 2, 3].slice(0, dims),
    linearVelocity: [1, 0, 1].slice(0, dims),
    rotation: planar ? [2] : [Math.cos(1), 0, Math.sin(1), 0],
    angularVelocity: planar ? [0.5] : [0.5, -0.5, 0],
  });
  addCollider(world, body, {
    shape: { type: planar ? 'circle' : 'sphere', radius: 0.5 },
    density: 1,
  });
  const target = {
    position: [3, 1, 4].slice(0, dims),
    linearVelocity: [2, 3, 4].slice(0, dims),
    rotation: planar ? [-2] : [Math.cos(0.75), Math.sin(0.75), 0, 0],
    angularVelocity: planar ? [2] : [2, 3, 4],
  };
  return { world, body, target };
}
for (const dims of [2, 3] as const) {
  it(
    'matches Rapier ' + dims + 'D PID error, integral, masking, shortest turns and gain changes',
    () => {
      const { world, body, target } = rig(dims);
      const c = createPidController(world, body, gains);
      const start = checksum(world);
      for (const [i, record] of reference[dims].history.entries()) {
        if (i === 2) setPidAxes(c, ['y', 'angZ']);
        if (i === 3)
          setPidAxes(c, dims === 2 ? ['x', 'y', 'angZ'] : ['x', 'y', 'z', 'angX', 'angY', 'angZ']);
        if (i === 4) {
          resetPidIntegrals(c);
          setPidGains(c, { ...gains, kp: 7 }, ['x']);
          setPidGains(c, { ...gains, kp: 5 }, ['angZ']);
        }
        const correction = pidCorrection(world, c, target, 0.125);
        close(correction.linear, record.linear);
        close(correction.angular, record.angular);
      }
      expect(checksum(world)).toBe(start);
    }
  );
  it(
    'tracks Rapier ' + dims + 'D linear and angular velocities for 60 steps on both steppers',
    () => {
      for (const advance of [step, createWasmStepper()]) {
        const { world, body, target } = rig(dims);
        const c = createPidController(world, body, {
          kp: 0.4,
          ki: 0.03,
          kd: 0.5,
          rotationPath: dims === 3 ? 'quaternion' : 'shortest',
        });
        for (let i = 0; i < 60; i++) {
          applyPidCorrection(world, c, target, 1 / 120);
          advance(world, 1 / 120);
          const record = reference[dims].trace.find((r) => r.i === i);
          if (record) {
            close(getPosition(world, body), record.position, 2e-5);
            close(getLinearVelocity(world, body), record.velocity, 2e-5);
            close(getAngularVelocity(world, body), record.spin, 2e-5);
          }
        }
      }
    }
  );
}
it('limits integrals and increments, respects locks and leaves omitted channels alone', () => {
  const { world, body, target } = rig(3);
  const c = createPidController(world, body, { ...gains, integralLimit: 0.1, maxCorrection: 0.5 });
  setAxisLocks(world, body, { translation: [false, true, false], rotation: [true, false, false] });
  const start = getAngularVelocity(world, body);
  const change = applyPidCorrection(world, c, { position: target.position }, 0.5);
  close(change.linear, [0.3, 0, -0.5], 1e-12);
  expect(change.angular).toEqual([0, 0, 0]);
  expect(getAngularVelocity(world, body)).toEqual(start);
  expect(c.integral).toEqual([0.1, 0, 0.1, 0, 0, 0]);
  resetPidIntegrals(c, ['z']);
  const a = pidCorrection(world, c, { rotation: target.rotation }, 0.5);
  const b = pidCorrection(world, c, { rotation: target.rotation.map((x) => -x) }, 0.5);
  expect(a).toEqual(b);
  expect(a.angular[0]).toBe(0);
  expect(c.integral.slice(0, 4)).toEqual([0.1, 0, 0, 0]);
});
it('rejects malformed targets and invalid controllers atomically and reproduces a checkpoint', () => {
  const { world, body, target } = rig(2);
  const c = createPidController(world, body, gains);
  const state = snapshot(world);
  const before = checksum(world);
  expect(() => setPidAxes(c, ['x', 'z'])).toThrow();
  expect(() => setPidGains(c, { ...gains, kd: -1 })).toThrow();
  expect(() =>
    applyPidCorrection(world, c, { ...target, angularVelocity: [Infinity] }, 0.05)
  ).toThrow();
  expect(() => applyPidCorrection(world, c, {}, 0.05)).toThrow();
  expect(() => applyPidCorrection(world, c, target, 0)).toThrow();
  expect(() =>
    applyPidCorrection(world, c, { ...target, position: [Number.MAX_VALUE, 2] }, 0.05)
  ).toThrow();
  expect(checksum(world)).toBe(before);
  expect(c).toEqual(createPidController(world, body, gains));
  const saved = structuredClone(c);
  applyPidCorrection(world, c, target, 0.05);
  const expected = checksum(world);
  restore(world, state);
  applyPidCorrection(world, saved, target, 0.05);
  expect(checksum(world)).toBe(expected);
  removeBody(world, body);
  expect(() => pidCorrection(world, c, target, 0.05)).toThrow();
});

it('matches the signed Rapier quaternion path across a half turn and defaults to shortest travel', () => {
  const world = createWorld({ dims: 3 }),
    body = addBody(world, { type: 'dynamic' });
  const g = { kp: 1, ki: 0, kd: 0 };
  const direct = createPidController(world, body, { ...g, rotationPath: 'quaternion' });
  const shortest = createPidController(world, body, g);
  const rotation = [Math.cos(2.5), Math.sin(2.5), 0, 0];
  const inverted = rotation.map((x) => -x);
  expect(pidCorrection(world, direct, { rotation }, 0.1).angular[0]).toBeCloseTo(5, 10);
  expect(pidCorrection(world, direct, { rotation: inverted }, 0.1).angular[0]).toBeCloseTo(
    -1.2831852436065674,
    6
  );
  for (const q of [rotation, inverted])
    expect(pidCorrection(world, shortest, { rotation: q }, 0.1).angular[0]).toBeCloseTo(
      5 - 2 * Math.PI,
      10
    );
});
