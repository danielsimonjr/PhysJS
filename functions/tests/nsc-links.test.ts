import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  checksum,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getJointReaction,
  getLinearVelocity,
  removeJoint,
  restore,
  setAngularVelocity,
  setLinearVelocity,
  setPosition,
  setRotation,
  snapshot,
  step,
  type BodyHandle,
  type NscJointOptions,
  type JointHandle,
} from '../src/index';
import cases from './fixtures/chrono-nsc-links.json';

const zero = [0, 0, 0];
const add = (a: readonly number[], b: readonly number[]) => a.map((x, i) => x + b[i]!);
const sub = (a: readonly number[], b: readonly number[]) => a.map((x, i) => x - b[i]!);
const scale = (v: readonly number[], s: number) => v.map((x) => s * x);
const cross = (a: readonly number[], b: readonly number[]) =>
  a.map((_, k) => a[(k + 1) % 3]! * b[(k + 2) % 3]! - a[(k + 2) % 3]! * b[(k + 1) % 3]!);
const norm = (x: readonly number[]) => Math.hypot(...x);

it('matches finite Chrono projections of four moving links, also coupled to NSC contacts', () => {
  const wasm = createWasmStepper();
  for (const row of cases) {
    const {
      kind,
      offset,
      angle,
      marker,
      arm,
      speed,
      spin,
      omega,
      limit,
      iterations,
      dt,
      dynamic,
      contact,
      gap,
    } = row;
    const w = createWorld({
      dims: 3,
      gravity: zero,
      solver: { iterations, warmStart: false, contactMargin: 0.004 },
    });
    const origin = [0, contact ? 0.2 + gap : 0, 0];
    const bodyA = addBody(
      w,
      dynamic
        ? { type: 'dynamic', mass: 5, inertia: [0.4, 0.4, 0.4], position: origin }
        : { type: 'static', position: origin }
    );
    const bodyB = addBody(
      w,
      contact
        ? { type: 'dynamic', position: origin }
        : { type: 'dynamic', position: origin, mass: 2, inertia: [0.2, 0.2, 0.2] }
    );
    if (contact) {
      const floor = addBody(w, { type: 'static' });
      addCollider(w, floor, {
        shape: { type: 'halfSpace', normal: [0, 1, 0] },
        density: 1,
        friction: 0.4,
      });
      addCollider(w, bodyB, {
        shape: { type: 'sphere', radius: 0.2 },
        density: (3 * 10) / (4 * Math.PI * 0.2 ** 3),
        friction: 0.4,
      });
    }
    const frameA = [Math.cos(marker / 2), 0, 0, Math.sin(marker / 2)];
    const universal = kind === 'ChLinkUniversal';
    const base = { bodyA, bodyB, anchorA: add(origin, arm) };
    const h = addJoint(
      w,
      universal
        ? {
            ...base,
            type: 'universal',
            axis: [-Math.sin(marker), Math.cos(marker), 0],
            secondaryAxis: [Math.cos(marker), Math.sin(marker), 0],
          }
        : kind === 'ChLinkLockSpherical'
          ? { ...base, type: 'spherical' }
          : { ...base, type: 'hinge', axis: [0, 0, 1] }
    );
    setPosition(w, bodyB, add(origin, offset));
    setRotation(w, bodyB, [Math.cos(angle / 2), Math.sin(angle / 2), 0, 0]);
    setLinearVelocity(w, bodyB, speed);
    setAngularVelocity(w, bodyB, spin);
    if (dynamic) {
      setRotation(w, bodyA, [Math.cos(0.06), 0, Math.sin(0.06), 0]);
      setLinearVelocity(w, bodyA, [0.2, -0.3, 0.4]);
      setAngularVelocity(w, bodyA, [0.7, -0.6, 0.3]);
    }
    const model = kind.startsWith('ChLinkLock') ? 'lock' : 'direction';
    const controls: NscJointOptions = { model, ...(!universal && { frameA }) };
    const nscContact = { omega, maxRecoverySpeed: limit, joints: new Map([[h, controls]]) };
    const initial = snapshot(w);
    let reference: string | undefined;
    for (const advance of [step, wasm]) {
      restore(w, initial);
      let n = 0;
      advance(w, dt, {
        nscContact,
        postSolve() {
          n++;
        },
      });
      expect(n).toBe(row.contacts);
      const state = (body: BodyHandle) => [
        ...getLinearVelocity(w, body),
        ...getAngularVelocity(w, body),
      ];
      for (const [actual, expected] of [
        [state(bodyA), row.a],
        [state(bodyB), row.b],
      ] as const) {
        const d = sub(actual, expected);
        expect(norm(d.slice(0, 3))).toBeLessThan(contact ? 1e-5 : 1e-11);
        expect(norm(d.slice(3))).toBeLessThan(contact ? 5e-5 : 1e-11);
      }
      if (dynamic) {
        const impulse = scale(getJointReaction(w, h).force, dt);
        expect(norm(sub(impulse, scale(sub(getLinearVelocity(w, bodyB), speed), 2)))).toBeLessThan(
          1e-12
        );
        expect(
          norm(add(impulse, scale(sub(getLinearVelocity(w, bodyA), [0.2, -0.3, 0.4]), 5)))
        ).toBeLessThan(1e-12);
        if (model === 'lock') {
          const da = scale(sub(getAngularVelocity(w, bodyA), [0.7, -0.6, 0.3]), 0.4);
          const db = scale(sub(getAngularVelocity(w, bodyB), spin), 0.2);
          // The moving marker applies both forces at B's world anchor.
          expect(norm(add(add(da, db), cross(offset, impulse)))).toBeLessThan(1e-12);
        }
      }
      if (reference !== undefined) expect(checksum(w)).toBe(reference);
      reference = checksum(w);
    }
  }
}, 60000);

function fixture(universal = false) {
  const w = createWorld({ dims: 3, gravity: zero, solver: { iterations: 4 } });
  const bodyA = addBody(w, { type: 'static' }),
    bodyB = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
  const base = { bodyA, bodyB, anchorA: zero };
  const h = addJoint(
    w,
    universal
      ? { ...base, type: 'universal', axis: [0, 1, 0], secondaryAxis: [1, 0, 0] }
      : { ...base, type: 'hinge', axis: [0, 0, 1] }
  );
  return { w, bodyB, h };
}
const control = (h: JointHandle, o: NscJointOptions) => ({
  nscContact: { joints: new Map([[h, o]]) },
});

it('limits large recovery rates in both tilt representations and at degenerate universal axes', () => {
  for (const model of ['lock', 'direction'] as const) {
    for (const angle of [0, 0.2, Math.PI / 2 - 1e-10, Math.PI, Math.PI - 1e-11]) {
      const { w, bodyB, h } = fixture();
      setPosition(w, bodyB, [0.08, 0, 0]);
      setRotation(w, bodyB, [Math.cos(angle / 2), Math.sin(angle / 2), 0, 0]);
      step(w, 0.002, control(h, { model }));
      expect(getLinearVelocity(w, bodyB)[0]).toBeCloseTo(-0.6, 11);
      const spin = getAngularVelocity(w, bodyB);
      expect(norm(spin)).toBeLessThan(1.3);
      if (angle === 0.2)
        expect(spin[0]).toBeCloseTo(
          model === 'lock' ? -1.2 / Math.cos(0.1) : -0.6 / Math.cos(0.2),
          11
        );
    }
  }
  for (const sign of [-1, 1]) {
    const { w, bodyB, h } = fixture(true);
    setRotation(w, bodyB, [Math.SQRT1_2, 0, 0, sign * Math.SQRT1_2]);
    step(w, 0.002, control(h, { model: 'direction' }));
    expect(norm(getAngularVelocity(w, bodyB))).toBeCloseTo(0.6, 10);
  }
});

it('validates marker axes, conflicting responses, controls and stale handles before stepping', () => {
  const { w, h } = fixture();
  const initial = checksum(w);
  for (const invalid of [
    { model: 'vector' },
    { model: 'lock', unknown: 1 },
    { model: 'lock', frameA: [1, 1, 0, 0] },
    { model: 'direction', frameA: [NaN, 0, 0, 0] },
    { model: 'lock', frameA: [0, 1, 0, 0] },
    undefined,
  ]) {
    expect(() => step(w, 0.01, control(h, invalid as NscJointOptions))).toThrow(/nscContact/);
    expect(checksum(w)).toBe(initial);
  }
  const hooks = control(h, { model: 'lock' });
  expect(() =>
    step(w, 0.01, { ...hooks, jointResponse: new Map([[h, { hertz: 10, dampingRatio: 1 }]]) })
  ).toThrow(/nscContact/);
  expect(checksum(w)).toBe(initial);
  removeJoint(w, h);
  const after = checksum(w);
  expect(() => step(w, 0.01, hooks)).toThrow(/nscContact/);
  expect(checksum(w)).toBe(after);
});

it('keeps hinge drive and limit rows independent of the marked tilt equations', () => {
  for (const model of ['lock', 'direction'] as const) {
    const w = createWorld({ dims: 3, gravity: zero, solver: { iterations: 10 } });
    const bodyA = addBody(w, { type: 'static' });
    const bodyB = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
    const h = addJoint(w, {
      type: 'hinge',
      bodyA,
      bodyB,
      axis: [0, 0, 1],
      anchorA: zero,
      motorSpeed: 10,
      maxMotorTorque: 40,
      limits: [-0.01, 0.01],
    });
    const hooks = control(h, { model });
    step(w, 0.01, hooks);
    expect(getAngularVelocity(w, bodyB)[2]).toBeCloseTo(0.4, 12);
    expect(getJointReaction(w, h).torque[2]).toBeCloseTo(40, 12);
    step(w, 0.01, hooks);
    expect(getAngularVelocity(w, bodyB)[2]).toBeCloseTo(0.6, 12);
    step(w, 0.01, hooks);
    expect(getAngularVelocity(w, bodyB)[2]).toBeCloseTo(0, 12);
  }
});
