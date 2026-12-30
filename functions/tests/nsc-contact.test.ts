import { expect, it } from 'bun:test';
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import {
  addBody,
  addCollider,
  checksum,
  createParallelStepper,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  restore,
  runPhysicsJob,
  setAngularVelocity,
  setColliderMaterial,
  snapshot,
  step,
  type BodyHandle,
  type NscContactOptions,
  type SolverWorker,
  type World,
} from '../src/index';
import cases from './fixtures/chrono-nsc.json';
import spinCases from './fixtures/chrono-nsc-spin.json';

const zero = [0, 0, 0],
  tolerance = 1e-13;
const difference = (a: readonly number[], b: readonly number[]) => a.map((x, i) => x - b[i]!);
const length = (v: readonly number[]) => Math.hypot(...v);
function ball(
  w: World,
  r: number,
  m: number,
  position: number[],
  linearVelocity: number[],
  angularVelocity: number[],
  friction = 0.8,
  restitution = 0,
  rollingFriction = 0,
  spinningFriction = 0
) {
  const h = addBody(w, { type: 'dynamic', position, linearVelocity, angularVelocity });
  addCollider(w, h, {
    shape: { type: 'sphere', radius: r },
    density: (3 * m) / (4 * Math.PI * r ** 3),
    friction,
    restitution,
    rollingFriction,
    spinningFriction,
  });
  return h;
}
function plane(
  w: World,
  n: number[],
  friction = 0.8,
  restitution = 0,
  rollingFriction = 0,
  spinningFriction = 0
) {
  const h = addBody(w, { type: 'static' });
  addCollider(w, h, {
    shape: { type: 'halfSpace', normal: n },
    density: 1,
    friction,
    restitution,
    rollingFriction,
    spinningFriction,
  });
  return h;
}

it('matches finite Chrono NSC contact sweeps at rotated and rolling surfaces and two moving bodies', () => {
  const wasm = createWasmStepper();
  for (const row of cases) {
    const {
      gap,
      angle,
      iterations,
      speed,
      spin,
      mu,
      e,
      rolling,
      dynamic,
      omega,
      dt,
      recovery,
      bounce,
    } = row;
    const s = Math.sin(angle / 2) / Math.sqrt(14);
    const rotation = [Math.cos(angle / 2), s, 2 * s, 3 * s];
    const rotate = (v: number[]) => Array.from(quaternionRotate(rotation, v));
    const n = rotate([0, 1, 0]);
    const w = createWorld({
      dims: 3,
      gravity: rotate([0, -row.gravity, 0]),
      solver: { iterations, warmStart: false, contactMargin: 0.004 },
    });
    const a = dynamic
      ? ball(
          w,
          0.25,
          6,
          rotate([0, -0.25, 0]),
          rotate([-0.2, 0, 0.4]),
          rotate([1.4, 0.7, -0.9]),
          mu,
          e,
          rolling
        )
      : plane(w, n, mu, e, rolling);
    const b = ball(
      w,
      0.2,
      10,
      rotate([0, 0.2 + gap, 0]),
      rotate(speed),
      rotate(spin),
      mu,
      e,
      rolling
    );
    const pa = getPosition(w, a),
      pb = getPosition(w, b);
    const initial = snapshot(w);
    let reference: string | undefined;
    for (const advance of [step, wasm]) {
      restore(w, initial);
      const nscContact: NscContactOptions = {
        omega,
        tolerance,
        maxRecoverySpeed: recovery,
        minBounceSpeed: bounce,
      };
      let count = 0;
      advance(w, dt, {
        nscContact,
        postSolve(r) {
          count++;
          const sign = r.contact.bodyB === b ? 1 : -1;
          const [u, v] = sign === 1 ? [r.pointA!, r.pointB!] : [r.pointB!, r.pointA!];
          expect(length(difference(pb, v))).toBeCloseTo(0.2, 10);
          if (dynamic) expect(length(difference(pa, u))).toBeCloseTo(0.25, 10);
          expect(length(difference(u, v))).toBeCloseTo(Math.abs(gap), 10);
          expect(length(r.impulse)).toBeLessThanOrEqual(Math.hypot(1, mu) * r.normalImpulse + 1e-9);
          if (rolling)
            expect(length(r.angularImpulse!)).toBeLessThanOrEqual(rolling * r.normalImpulse + 1e-9);
        },
      });
      expect(count).toBe(row.contacts);
      const state = (h: BodyHandle) => [...getLinearVelocity(w, h), ...getAngularVelocity(w, h)];
      for (const [got, expected] of [
        [state(a), row.a],
        [state(b), row.b],
      ] as const) {
        const delta = difference(got, expected);
        expect(length(delta.slice(0, 3))).toBeLessThan(rolling ? 0.0006 : 0.0001);
        const angular = delta.slice(3);
        if (rolling) {
          const axial = angular.reduce((v, x, k) => v + x * n[k]!, 0);
          const tangent = angular.map((x, k) => x - axial * n[k]!);
          expect(length(tangent)).toBeLessThan(0.005);
          expect(Math.abs(axial)).toBeLessThanOrEqual(Math.abs(spin[1]!) + 1e-8);
        } else expect(length(angular)).toBeLessThan(0.0005);
      }
      // The native rolling block arrests axial spin even at zero spin friction.
      // PhysJS bounds its pure couple by the supplied rolling length.
      if (rolling) {
        const spinAlong = getAngularVelocity(w, b).reduce((v, x, k) => v + x * n[k]!, 0);
        expect(spinAlong).toBeCloseTo(spin[1]!, 9);
      }
      if (dynamic) {
        const expected = rotate(speed.map((x, j) => 10 * x + 6 * [-0.2, 0, 0.4][j]!));
        const total = getLinearVelocity(w, b).map(
          (x, j) => 10 * x + 6 * getLinearVelocity(w, a)[j]!
        );
        expect(length(difference(total, expected))).toBeLessThan(1e-10);
      }
      if (reference !== undefined) expect(checksum(w)).toEqual(reference);
      reference = checksum(w);
    }
  }
}, 60000);

const dt = 0.002;
function sliding() {
  const w = createWorld({
    dims: 3,
    gravity: zero,
    solver: { iterations: 60, contactMargin: 0.004 },
  });
  plane(w, [0, 1, 0]);
  const h = ball(w, 0.2, 10, [0, 0.201, 0], [2, 0, 0], zero);
  return { w, h };
}
it('distinguishes one-sided stopping from fixed sweeps and preserves ordinary speculative contact', () => {
  const { w, h } = sliding(),
    initial = snapshot(w);
  step(w, dt);
  expect(getLinearVelocity(w, h)).toEqual([2, 0, 0]);
  restore(w, initial);
  step(w, dt, { nscContact: { tolerance } });
  // Solid sphere with mr²/I = 2.5. Tangential inverse mass is 3.5 / m.
  const first = (3 * (0.8 * 2 - 0.001 / dt)) / ((1 + 2 * 3.5) * (1 + 0.8 ** 2));
  expect(getLinearVelocity(w, h)[1]).toBeCloseTo(first, 11);
  restore(w, initial);
  step(w, dt, { nscContact: {} });
  const limit = (0.8 * 2 - 0.001 / dt) / (1 + 3.5 * 0.8 ** 2);
  expect(getLinearVelocity(w, h)[1]).toBeCloseTo(limit, 11);
  expect(getLinearVelocity(w, h)[0]).toBeCloseTo(2 - 0.8 * limit, 11);
  expect(getAngularVelocity(w, h)[2]).toBeCloseTo(-10 * limit, 10);
});

it('distinguishes incoming impact from speed added by this step’s external load', () => {
  const w = createWorld({ dims: 3, gravity: [0, -10, 0], solver: { iterations: 120 } });
  plane(w, [0, 1, 0], 0, 0.7);
  const h = ball(w, 0.2, 10, [0, 0.1999, 0], [0, -0.2, 0], zero, 0, 0.7);
  const start = snapshot(w);
  for (const bouncePhase of ['incoming', 'free'] as const) {
    restore(w, start);
    step(w, 0.01, { nscContact: { bouncePhase } });
    // 0.14 m/s incoming rebound is below the threshold, so recover the
    // 0.1 mm overlap over the step. The free-speed rebound is 0.21 m/s.
    expect(getLinearVelocity(w, h)[1]).toBeCloseTo(bouncePhase === 'incoming' ? 0.01 : 0.21, 10);
  }
});

function localWorker(): SolverWorker {
  const listeners = new Set<(e: { data: unknown }) => void>();
  return {
    postMessage(job) {
      const data = runPhysicsJob(structuredClone(job));
      for (const fn of listeners) fn({ data });
    },
    addEventListener(_type, fn) {
      listeners.add(fn);
    },
    removeEventListener(_type, fn) {
      listeners.delete(fn);
    },
  };
}
it('tests convergence independently across islands bundled into a worker job', async () => {
  const { w, h } = sliding();
  for (let i = 1; i <= 3; i++) ball(w, 0.2, 10, [i, 0.201, 0], [2, -i, 0], zero);
  const parallel = createParallelStepper([localWorker(), localWorker()]);
  const trial = structuredClone(w);
  const hooks = { nscContact: { tolerance } };
  step(w, dt, hooks);
  const report = await parallel(trial, dt, hooks);
  expect(report.jobs).toBe(2);
  expect(getLinearVelocity(w, h)[1]).toBeCloseTo(0.25152439, 7);
  expect(checksum(w)).toEqual(checksum(trial));
});

it('rejects conflicting NSC modes and invalid controls before changing the world', () => {
  const { w } = sliding();
  const saved = checksum(w);
  for (const options of [
    { omega: 0 },
    { omega: 2 },
    { omega: Infinity },
    { minBounceSpeed: -1 },
    { maxRecoverySpeed: NaN },
    { tolerance: -1 },
    { unknown: 1 },
    { bouncePhase: 'late' },
    { spinProjection: 'unbounded' },
    { spinProjection: 'chrono10' },
    null,
  ]) {
    expect(() => step(w, dt, { nscContact: options as NscContactOptions })).toThrow(/nscContact/);
    expect(checksum(w)).toBe(saved);
  }
  const contactResponse = {
    hertz: 20,
    dampingRatio: 1,
    maxSpeed: 2,
    restitutionIterations: 2,
    propagate: false,
  };
  expect(() => step(w, dt, { nscContact: {}, contactResponse })).toThrow(/nscContact/);
  expect(checksum(w)).toBe(saved);
  for (const trial of [
    createWorld({ dims: 2 }),
    createWorld({ dims: 3, solver: { frictionModel: 'compression' } }),
    createWorld({ dims: 3, solver: { contactStiffness: 1000 } }),
  ]) {
    const before = checksum(trial);
    expect(() => step(trial, dt, { nscContact: {} })).toThrow(/nscContact/);
    expect(checksum(trial)).toBe(before);
  }
});

it('isolates Chrono 10 zero-length spin on a rolling material and preserves positive torque bounds', () => {
  const wasm = createWasmStepper();
  for (const row of spinCases.steps) {
    const { angle, dynamic, spin, speed, mu, gap, iterations, omega, rolling, twist } = row;
    const s = Math.sin(angle / 2) / Math.sqrt(14);
    const rotation = [Math.cos(angle / 2), s, 2 * s, 3 * s];
    const rotate = (v: number[]) => Array.from(quaternionRotate(rotation, v));
    const n = rotate([0, 1, 0]);
    const along = (v: readonly number[]) => v.reduce((sum, x, k) => sum + x * n[k]!, 0);
    const w = createWorld({
      dims: 3,
      gravity: zero,
      solver: { iterations, warmStart: false, contactMargin: 0.004 },
    });
    const a = dynamic
      ? ball(
          w,
          0.25,
          6,
          rotate([0, -0.25, 0]),
          rotate([-0.2, 0, 0.4]),
          rotate([1.4, 0.7, -0.9]),
          mu,
          0,
          rolling,
          twist
        )
      : plane(w, n, mu, 0, rolling, twist);
    const b = ball(
      w,
      0.2,
      10,
      rotate([0, 0.2 + gap, 0]),
      rotate(speed),
      rotate(spin),
      mu,
      0,
      rolling,
      twist
    );
    const initial = snapshot(w);
    const unbounded = rolling > 0 && twist === 0;
    let bounded: string | undefined;
    for (const spinProjection of ['bounded', 'chrono10'] as const) {
      let result: string | undefined;
      for (const advance of [step, wasm]) {
        restore(w, initial);
        let count = 0,
          couple = 0;
        advance(w, row.dt, {
          nscContact: { omega, tolerance, spinProjection },
          postSolve(p) {
            ++count;
            const v = p.angularImpulse ?? zero;
            const signed = along(v);
            const perpendicular = v.map((x, k) => x - n[k]! * signed);
            expect(length(perpendicular)).toBeLessThanOrEqual(rolling * p.normalImpulse + 1e-9);
            if (!unbounded || spinProjection === 'bounded')
              expect(Math.abs(signed)).toBeLessThanOrEqual(twist * p.normalImpulse + 1e-9);
            if (row.gap > 0 && row.speed[1]! > 0) expect(p.normalImpulse).toBeCloseTo(0, 12);
            couple += (p.contact.bodyB === b ? 1 : -1) * signed;
          },
        });
        expect(count).toBe(row.contacts);
        const rateB = along(getAngularVelocity(w, b));
        const rateA = along(getAngularVelocity(w, a));
        expect(couple).toBeCloseTo(0.16 * (rateB - spin[1]!), 10);
        if (dynamic) expect(-couple).toBeCloseTo(0.15 * (rateA - 0.7), 10);
        if (unbounded && spinProjection === 'bounded') {
          expect(rateB).toBeCloseTo(spin[1]!, 10);
        } else {
          const axial = along(row.b.slice(3)) - along(row.a.slice(3));
          expect(Math.abs(rateB - rateA - axial)).toBeLessThan(twist ? 0.005 : 0.000002);
          for (const [h, state] of [
            [a, row.a],
            [b, row.b],
          ] as const) {
            expect(length(difference(getLinearVelocity(w, h), state.slice(0, 3)))).toBeLessThan(
              0.0006
            );
            expect(length(difference(getAngularVelocity(w, h), state.slice(3)))).toBeLessThan(
              0.006
            );
          }
          if (dynamic && iterations <= 2) {
            // The scalar relaxed twist correction multiplies the remaining
            // relative spin by 1 - omega on each sweep.
            expect(rateB - rateA).toBeCloseTo((spin[1]! - 0.7) * (1 - omega) ** iterations, 10);
          }
        }
        const key = checksum(w);
        if (result !== undefined) expect(key).toBe(result);
        if (!unbounded && bounded !== undefined) expect(key).toBe(bounded);
        result = key;
      }
      if (spinProjection === 'bounded') bounded = result;
    }
  }
}, 60000);

it('switches spin limits on a live pair through both signs and a restored checkpoint', () => {
  for (const spinProjection of ['bounded', 'chrono10'] as const) {
    const w = createWorld({
      dims: 3,
      gravity: [0, -10, 0],
      solver: { iterations: 120, warmStart: false, contactMargin: 0.004 },
    });
    plane(w, [0, 1, 0], 0);
    const b = ball(w, 0.2, 10, [0, 0.2, 0], zero, zero, 0);
    const states: string[] = [];
    let checkpoint = snapshot(w);
    for (const [pass, advance] of [step, createWasmStepper()].entries()) {
      if (pass) restore(w, checkpoint);
      for (let i = pass ? 2 : 0; i < spinCases.changes.length; ++i) {
        if (!pass && i === 2) checkpoint = snapshot(w);
        const row = spinCases.changes[i]!;
        const rollingFriction = row[0]!,
          spinningFriction = row[1]!,
          rate = row[2]!;
        for (const h of w.colliders.byHandle.keys())
          setColliderMaterial(w, h, { rollingFriction, spinningFriction });
        setAngularVelocity(w, b, [0, rate, 0]);
        let count = 0;
        advance(w, dt, {
          nscContact: { tolerance, spinProjection },
          postSolve: () => {
            count++;
          },
        });
        expect(count).toEqual(row[3]!);
        const value = getAngularVelocity(w, b)[1]!;
        if (!spinningFriction && spinProjection === 'bounded') expect(value).toBeCloseTo(rate, 11);
        else expect(Math.abs(value - row[5]!)).toBeLessThan(0.001);
        expect(Math.abs(getLinearVelocity(w, b)[1]! - row[4]!)).toBeLessThan(0.00008);
        if (pass) expect(checksum(w)).toEqual(states[i]!);
        else states.push(checksum(w));
      }
    }
  }
});

it('returns unloaded spin reactions from independent worker islands only on explicit request', async () => {
  const w = createWorld({
    dims: 3,
    gravity: zero,
    solver: { iterations: 5, warmStart: false, contactMargin: 0.004 },
  });
  plane(w, [0, 1, 0], 0, 0, 0.003);
  const bodies = [0, 1, 2].map((x) =>
    ball(w, 0.2, 10, [x, 0.203, 0], [0, 1, 0], [0, -3, 0], 0, 0, 0.003)
  );
  const original = structuredClone(w);
  const parallel = createParallelStepper([localWorker(), localWorker()]);
  const nscContact = { spinProjection: 'chrono10' } as const;
  step(original, dt, { nscContact });
  let count = 0;
  const report = await parallel(w, dt, {
    nscContact,
    postSolve(p) {
      count++;
      expect(p.normalImpulse).toBe(0);
      expect(Math.abs(p.angularImpulse![1]!)).toBeCloseTo(0.48, 11);
    },
  });
  expect(count).toBe(3);
  expect(report.jobs).toBe(2);
  for (const b of bodies) expect(getAngularVelocity(w, b)[1]).toBeCloseTo(0, 11);
  expect(checksum(w)).toEqual(checksum(original));
});
