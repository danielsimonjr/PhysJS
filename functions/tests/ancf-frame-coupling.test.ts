import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  createWorld,
  addBody,
  addCollider,
  step,
  createWasmStepper,
  setBodyEnabled,
  setKinematicTarget,
  removeBody,
  getPosition,
  getBodyOriginPose,
  getRotation,
  getLinearVelocity,
  getAngularVelocity,
  applyForce,
  checksum,
  createAncfCable,
  createSparseAncfCable,
  setAncfCableFrames,
  createAncfCableFrameCoupling,
  createAncfCableCoupling,
  stepCoupledAncfCable,
  snapshotAncfCableCoupling,
  restoreAncfCableCoupling,
  type AncfCableFrameBinding,
  type AncfCableCouplingOptions,
  type AncfCableOptions,
} from '../src/index';

const zero = [0, 0, 0],
  X = [1, 0, 0],
  spin = [0.12, -0.21, 0.16],
  vel = [0.025, 0.05, -0.035];
const wasm = createWasmStepper();
const strict: AncfCableCouplingOptions = {
  newton: { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 },
  relativeTolerance: 1e-9,
  forceTolerance: 1e-8,
  torqueTolerance: 1e-9,
};
const blank = () => createWorld({ dims: 3, gravity: zero, solver: { sleeping: false } });
function cable(n = 1): AncfCableOptions {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({ position: [i / n, 0, 0], slope: X })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      young: 1e5,
      area: 0.01,
      inertia: 0.0001,
      density: 500,
    })),
  };
}
const cross = (x: ArrayLike<number>, y: ArrayLike<number>) =>
  [0, 1, 2].map((i) => {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return x[j]! * y[k]! - x[k]! * y[j]!;
  });
const close = (x: ArrayLike<number>, y: ArrayLike<number>, tol = 1e-10) => {
  expect(x.length).toBe(y.length);
  expect(Math.max(...Array.from(x, (a, i) => Math.abs(a - y[i]!)))).toBeLessThan(tol);
};

it('replays position, slope, and combined tip attachments to a free moving Chrono ChBody', () => {
  const rows = readFileSync(new URL('./fixtures/chrono-ancf-world.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
  expect(rows).toHaveLength(9);
  let count = 0;
  for (const [n, mode, offset, rate] of [
    [1, 1, 1, 1],
    [2, 2, 0, 1],
    [1, 3, 1, 1],
    [4, 3, 0, 2],
  ] as const) {
    const world = blank();
    const body = addBody(world, {
      type: 'dynamic',
      mass: 3,
      inertia: [0.08, 0.08, 0.08],
      position: [1, 0.12 * offset, -0.04 * offset],
      linearVelocity: vel,
      angularVelocity: spin,
    });
    const m = (n === 1 ? createAncfCable : createSparseAncfCable)(cable(n));
    const frames: AncfCableFrameBinding[] = [
      { node: n, body, mode: mode === 1 ? 'position' : mode === 2 ? 'direction' : 'both' },
    ];
    const c = createAncfCableFrameCoupling(world, m, frames);
    let j = 0;
    for (const r of rows.filter(
      (r) => r[0] === n && r[1] === mode && r[2] === offset && r[3] === rate
    )) {
      count++;
      const options = { ...strict, advance: n === 1 ? step : wasm };
      while (++j < r[4]!) stepCoupledAncfCable(c, 0.002 / rate, options);
      const report = stepCoupledAncfCable(c, 0.002 / rate, options);
      expect(world.steps).toBe(r[4]!);
      expect(report.iterations).toBeLessThanOrEqual(12);
      const link = report.frameReactions![0]!,
        load = report.loads[0]!;
      expect([link.binding, link.body, link.node]).toEqual([0, body, n]);
      const q = getRotation(world, body),
        s = Math.hypot(...q.slice(1));
      close(getPosition(world, body), r.slice(5, 8), 2e-8);
      close(
        q.slice(1).map((v) => (2 * Math.atan2(s, q[0]!) * v) / s),
        r.slice(8, 11),
        1.1e-6
      );
      close(getLinearVelocity(world, body), r.slice(11, 14), 1.2e-6);
      close(getAngularVelocity(world, body), r.slice(14, 17), 5.5e-5);
      close(link.position, r.slice(17, 20), 7e-8);
      close(link.slope, r.slice(20, 23), 5e-7);
      close(m.displacement.slice(0, 3), r.slice(23, 26), 1.6e-8);
      close(load.force, r.slice(26, 29), 7.3e-4);
      close(load.torque, r.slice(29, 32), 1.21e-4);
      if (mode === 2) close(load.force, zero);
      if (mode === 1) close(link.torque, zero);
    }
  }
  expect(count).toBe(rows.length);
}, 30000);

it('conserves total impulse and angular momentum under a pure initial spin with a rotating offset', () => {
  for (const advance of [step, wasm]) {
    const world = blank(),
      m = createAncfCable(cable());
    const body = addBody(world, {
      type: 'dynamic',
      mass: 3,
      inertia: [0.08, 0.08, 0.08],
      position: [1, 0.12, -0.04],
      angularVelocity: spin,
    });
    const c = createAncfCableFrameCoupling(world, m, [{ body, node: 1, mode: 'both' }]);
    const r = stepCoupledAncfCable(c, 0.002, { ...strict, advance });
    const com = getPosition(world, body),
      omega = getAngularVelocity(world, body);
    const P = getLinearVelocity(world, body).map((v) => 3 * v);
    const L = cross(com, P).map((v, i) => v + 0.08 * omega[i]!);
    const p = m.massMatrix.matvec(Array.from(m.velocity));
    for (let i = 0; i < p.length; i += 3) {
      const x = m.displacement.slice(i, i + 3).map((v, k) => v + m.rest[i + k]!);
      const l = cross(x, p.slice(i, i + 3));
      for (let k = 0; k < 3; k++) {
        if (i % 6 === 0) P[k]! += p[i + k]!;
        L[k]! += l[k]!;
      }
    }
    close(P, zero);
    close(
      L,
      spin.map((v) => v * 0.08)
    );
    const row = r.frameReactions![0]!,
      a = r.loads[0]!;
    const arm = cross(
      row.position.map((x, i) => x - com[i]!),
      row.force
    );
    close(
      row.force,
      a.force.map((v) => -v)
    );
    close(
      row.torque,
      a.torque.map((v, i) => -v - arm[i]!)
    );
    expect(Math.hypot(...row.torque)).toBeGreaterThan(0.01);
    expect(Math.hypot(...arm)).toBeGreaterThan(0.01);
    expect(Math.abs(row.slope.reduce((sum, v, i) => sum + v * row.slopeForce[i]!, 0))).toBeLessThan(
      1e-10
    );
  }
}, 30000);

it('accelerates an unstable force substitution for a small payload and rolls failed trials back byte for byte', () => {
  const world = blank(),
    m = createSparseAncfCable(cable());
  const body = addBody(world, {
    type: 'dynamic',
    mass: 0.1,
    inertia: [0.1, 0.1, 0.1],
    position: X,
  });
  const c = createAncfCableFrameCoupling(world, m, [{ node: 1, body }]);
  applyForce(world, body, X);
  const snapshot = () => new Uint8Array(snapshotAncfCableCoupling(c)),
    before = snapshot();
  for (const settings of [
    { maxIterations: 1 },
    { maxIterations: 4, iteration: 'fixed-point' as const },
    { newton: { maxIterations: 1, absoluteTolerance: 1e-13, relativeTolerance: 1e-13 } },
  ]) {
    expect(() => stepCoupledAncfCable(c, 0.002, { ...strict, ...settings })).toThrow();
    expect(snapshot()).toEqual(before);
  }
  const r = stepCoupledAncfCable(c, 0.002, strict);
  expect(r.iterations).toBeLessThan(7);
  expect(r.loads[0]!.force[0]).toBeLessThan(-0.7);
  const momentum = m.massMatrix.matvec(Array.from(m.velocity));
  expect(momentum[0]! + momentum[6]! + 0.1 * getLinearVelocity(world, body)[0]!).toBeCloseTo(
    0.002,
    9
  );
  expect([m.time, world.time, world.steps]).toEqual([0.002, 0.002, 1]);
}, 30000);

it('restarts two live links and a contact probe with queued loads, switching dense and sparse storage', () => {
  const center = [0.45, 0, 0.073];
  const model: AncfCableOptions = {
    ...cable(),
    sphereContact: {
      normalStiffness: 5000,
      cableRadius: 0.025,
      spheres: [{ center, radius: 0.05 }],
      friction: 0.2,
      shearDamping: 5,
    },
  };
  for (const advance of [step, wasm]) {
    const world = blank(),
      m = createAncfCable(model);
    const a = addBody(world, {
      type: 'dynamic',
      mass: 3,
      inertia: [0.08, 0.08, 0.08],
      position: [1, 0.12, -0.04],
      linearVelocity: vel,
      angularVelocity: spin,
    });
    const b = addBody(world, {
      type: 'dynamic',
      mass: 1,
      inertia: [0.1, 0.1, 0.1],
      position: center,
      linearVelocity: [0.03, 0, 0],
    });
    const c = createAncfCableFrameCoupling(
      world,
      m,
      [
        { node: 1, body: a },
        { node: 1, body: a, mode: 'direction' },
      ],
      [{ body: b, sphere: 0 }]
    );
    // Preserve non-axis-aligned prescribed targets down to their last bit.
    setAncfCableFrames(m, [{ node: 0, direction: [1, 0.0002, 0.0003] }]);
    const options = { ...strict, advance };
    const dt = 0.001;
    const r = stepCoupledAncfCable(c, dt, options);
    expect(r.frameReactions!.map((p) => p.binding)).toEqual([0, 1]);
    expect(r.loads).toHaveLength(2);
    expect(m.lastContact!.points).toHaveLength(1);
    close(r.loads[0]!.force, m.lastContact!.points[0]!.force);
    expect(r.loads[0]!.force[2]).toBeGreaterThan(1);
    close(
      r.loads[1]!.force,
      r.frameReactions![0]!.force.map((x) => -x)
    );
    applyForce(world, a, [-1, 2, 3]);
    m.load.set([-0.04, 0.18, -0.1]);
    const saved = snapshotAncfCableCoupling(c);
    const next = stepCoupledAncfCable(c, dt, options);
    const expected = new Uint8Array(snapshotAncfCableCoupling(c));
    for (const create of [createAncfCable, createSparseAncfCable]) {
      const w = blank(),
        s = create(model);
      const copy = restoreAncfCableCoupling(w, s, new Uint8Array(saved));
      expect(new Uint8Array(snapshotAncfCableCoupling(copy))).toEqual(new Uint8Array(saved));
      expect(s.lastContact).toBeUndefined();
      const replay = stepCoupledAncfCable(copy, dt, options);
      close(replay.loads[0]!.force, next.loads[0]!.force, 1e-7);
      close(replay.loads[1]!.torque, next.loads[1]!.torque, 1e-7);
      close(s.velocity, m.velocity, 1e-8);
      close(getPosition(w, a), getPosition(world, a));
      close(getAngularVelocity(w, b), getAngularVelocity(world, b));
      expect(s.lastContact!.points).toHaveLength(1);
      if (s.type === 'ancf-cable')
        expect(new Uint8Array(snapshotAncfCableCoupling(copy))).toEqual(expected);
    }
    const changed = createAncfCable({ ...model, damping: 0.1 });
    expect(() => restoreAncfCableCoupling(world, changed, saved)).toThrow(/Incompatible/);
    expect(() => restoreAncfCableCoupling(world, m, saved.slice(0, -1))).toThrow();
    expect(new Uint8Array(snapshotAncfCableCoupling(c))).toEqual(expected);
  }
}, 30000);

it('keeps a contact-only binding and last enabled state on restart', () => {
  const world = blank(),
    center = [0.5, 0, 0.073],
    body = addBody(world, { type: 'static', position: center });
  const input = {
    ...cable(),
    sphereContact: {
      normalStiffness: 5000,
      cableRadius: 0.025,
      spheres: [{ center, radius: 0.05 }],
    },
  };
  const c = createAncfCableCoupling(world, createAncfCable(input), [{ body, sphere: 0 }]);
  const r = stepCoupledAncfCable(c, 0.001, { advance: wasm });
  expect(r.frameReactions).toBeUndefined();
  expect(r.loads[0]!.force[2]).toBeGreaterThan(0);
  setBodyEnabled(world, body, false);
  const restored = restoreAncfCableCoupling(
    blank(),
    createAncfCable(input),
    snapshotAncfCableCoupling(c)
  );
  expect(restored.frames).toBeUndefined();
  stepCoupledAncfCable(restored, 0.001);
  expect(restored.cable.lastContact!.points).toHaveLength(0);
  setBodyEnabled(restored.world, body, true);
  stepCoupledAncfCable(restored, 0.001);
  expect(restored.cable.lastContact!.points).toHaveLength(1);
});

it('keeps the original local attachment through automatic mass-centre edits and reports about the new centre', () => {
  const w = blank(),
    m = createSparseAncfCable(cable());
  const a = addBody(w, {
    type: 'dynamic',
    massFrame: 'automatic',
    position: [1, 0, 0],
    rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  });
  addCollider(w, a, {
    shape: { type: 'sphere', radius: 0.2 },
    offset: [0.1, 0, 0],
    density: 1,
    massOverride: 3,
  });
  const c = createAncfCableFrameCoupling(w, m, [{ node: 1, body: a, mode: 'both' }]);
  close(c.frames![0]!.offset!, zero);
  close(c.frames![0]!.direction!, [0, -1, 0]);
  addCollider(w, a, {
    shape: { type: 'sphere', radius: 0.1 },
    offset: [0, 0.1, 0],
    density: 1,
    massOverride: 2,
  });
  applyForce(w, a, [2, -1, 0.5]);
  const r = stepCoupledAncfCable(c, 0.001, strict),
    row = r.frameReactions![0]!,
    load = r.loads[0]!;
  close(row.position, getBodyOriginPose(w, a).position);
  const arm = row.position.map((v, k) => v - getPosition(w, a)[k]!);
  expect(Math.hypot(...arm)).toBeGreaterThan(0.06);
  close(
    load.torque,
    cross(arm, row.force).map((t, k) => -t - row.torque[k]!)
  );
}, 30000);

it('accepts prescribed motion, temporarily releases disabled links, rejects conflicts, stale bodies and excessive turns', () => {
  const w = blank(),
    m = createAncfCable(cable());
  const body = addBody(w, { type: 'kinematic-position', position: X });
  const bind: AncfCableFrameBinding = {
    body,
    node: 1,
    mode: 'both',
    offset: zero,
    direction: [2, 0, 0],
  };
  const c = createAncfCableFrameCoupling(w, m, [bind]);
  expect(() => createAncfCableFrameCoupling(w, m, [bind, { body, node: 1 }])).toThrow(/Duplicate/);
  expect(() => createAncfCableFrameCoupling(w, m, [{ body, node: 1, direction: X }])).toThrow();
  expect(() => createAncfCableFrameCoupling(w, m, [{ ...bind, direction: zero }])).toThrow();
  expect(() => createAncfCableFrameCoupling(createWorld({ dims: 2 }), m, [bind])).toThrow();
  const half = 0.002;
  setKinematicTarget(w, body, [1, 0, 0.002], [Math.cos(half), 0, 0, Math.sin(half)]);
  const r = stepCoupledAncfCable(c, 0.002),
    row = r.frameReactions![0]!;
  expect(r.iterations).toBe(1);
  close(row.position, [1, 0, 0.002]);
  close(cross(row.slope, [Math.cos(2 * half), Math.sin(2 * half), 0]), zero);
  setBodyEnabled(w, body, false);
  const skipped = stepCoupledAncfCable(c, 0.002);
  expect(skipped.frameReactions).toEqual([]);
  close(skipped.loads[0]!.force, zero);
  setBodyEnabled(w, body, true);
  setKinematicTarget(w, body, X, [0.5, 0, 0, Math.sqrt(0.75)]);
  const before = checksum(w),
    u = m.displacement.slice();
  expect(() => stepCoupledAncfCable(c, 0.002)).toThrow(/turn/);
  expect(checksum(w)).toBe(before);
  expect(m.displacement).toEqual(u);
  removeBody(w, body);
  expect(() => stepCoupledAncfCable(c, 0.002)).toThrow();
  expect(() => snapshotAncfCableCoupling(c)).toThrow();
  expect(m.time).toBe(0.004);
});
