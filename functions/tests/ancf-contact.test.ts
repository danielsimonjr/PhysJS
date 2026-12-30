import { it, expect } from 'bun:test';
import {
  createAncfCable,
  createSparseAncfCable,
  ancfCableResponse,
  sparseAncfCableResponse,
  ancfCableSection,
  closestAncfCable,
  stepAncfCable,
  stepSparseAncfCable,
  solveAncfCable,
  solveSparseAncfCable,
  stepAdaptive,
  serializeContinuum,
  loadContinuum,
  createWorld,
  addBody,
  getPosition,
  getLinearVelocity,
  getAngularVelocity,
  setKinematicTarget,
  setBodyEnabled,
  removeBody,
  applyForce,
  checksum,
  createAncfCableCoupling,
  stepCoupledAncfCable,
  type AncfCableOptions,
  type AncfCableContact,
  type AncfCableSphere,
  type AncfCable,
  type SparseAncfCable,
} from '../src/index';
import { cableContact } from '../src/continuum/ancf-contact';

const coeff = { normalStiffness: 5000, cableRadius: 0.025 };
const probe = { radius: 0.05, center: [0.3578788, 0.13986, 0.065] };
function wire(
  p: AncfCableSphere = probe,
  config: Partial<AncfCableContact> = {},
  straight = false,
  fixed = true
): AncfCableOptions {
  return {
    nodes: [
      {
        position: [0, 0, 0],
        slope: straight ? [1, 0, 0] : [0.8, 0.6, 0],
        fixed: Array<boolean>(6).fill(fixed),
      },
      {
        position: [1, 0, 0],
        slope: straight ? [1, 0, 0] : [0.8, -0.6, 0],
        fixed: Array<boolean>(6).fill(fixed),
      },
    ],
    elements: [
      {
        nodes: [0, 1],
        young: 1e5,
        area: 0.01,
        density: 500,
        inertia: 0.0001,
        reference: 'chrono-10',
      },
    ],
    sphereContact: { ...coeff, ...config, spheres: [p] },
  };
}
const cross = (r: ArrayLike<number>, f: ArrayLike<number>) =>
  [0, 1, 2].map((i) => {
    const a = (i + 1) % 3,
      b = (i + 2) % 3;
    return r[a]! * f[b]! - r[b]! * f[a]!;
  });
function capture(s: AncfCable | SparseAncfCable) {
  return structuredClone([
    s.displacement,
    s.velocity,
    s.time,
    s.previousLoad,
    s.reaction,
    s.lastContact,
    s.sphereContact,
  ]);
}
it('finds and loads a point at 37% of a cubic with both nodes and chord clear', () => {
  const m = createAncfCable(wire());
  const near = closestAncfCable(m, probe.center);
  expect(near.parameter).toBeCloseTo(0.37, 12);
  expect(near.distance).toBeCloseTo(0.065, 12);
  const response = ancfCableResponse(m);
  expect(response.contact!.pressureEnergy).toBeCloseTo(0.25, 12);
  solveAncfCable(m);
  const t = 0.37,
    r = 1 - t,
    weights = [r * r * (1 + 2 * t), r * r * t, t * t * (1 + 2 * r), -t * t * r];
  for (const [j, N] of weights.entries()) {
    expect(m.reaction[3 * j + 2]).toBeCloseTo(50 * N, 10);
    expect(m.lastContact!.load[3 * j + 2]).toBeCloseTo(-50 * N, 10);
  }
  // Global distance must agree with a dense independent span scan even
  // for competing stationary points and endpoint minima.
  for (const point of [
    [0.5, -0.8, 0],
    [1.1, 0, 0],
    [-0.2, 0.1, 0],
    [0.49, -0.725, 0.1],
  ]) {
    const hit = closestAncfCable(m, point);
    let scan = Infinity;
    for (let i = 0; i <= 1000; i++) {
      const u = i / 1000;
      scan = Math.min(
        scan,
        Math.hypot(
          u * (0.8 + 0.6 * u - 0.4 * u * u) - point[0]!,
          0.6 * u * (1 - u) - point[1]!,
          point[2]!
        )
      );
    }
    expect(hit.distance).toBeLessThanOrEqual(scan + 1e-11);
    expect(scan - hit.distance).toBeLessThan(2e-6);
  }
});
it('recovers cantilever stiffness in series with an interior normal spring', () => {
  const a = 0.42,
    overlap = 1e-6;
  const options = wire({ ...probe, center: [a, 0, 0.075 - overlap] }, {}, true);
  const p = {
    ...options,
    nodes: [options.nodes[0]!, { ...options.nodes[1]!, fixed: Array<boolean>(6).fill(false) }],
  };
  const dense = createAncfCable(p),
    sparse = createSparseAncfCable(p);
  solveAncfCable(dense);
  solveSparseAncfCable(sparse);
  // Condense the 2x2 free end bending block with the two
  // Hermite weights at the load. EI = 10 N m².
  const N = a * a * (3 - 2 * a),
    M = -a * a * (1 - a);
  const load = overlap / (1 / 5000 + ((N * N) / 3 + N * M + M * M) / 10);
  for (const s of [dense, sparse]) {
    expect(s.lastContact!.points[0]!.normalForce).toBeCloseTo(load, 8);
    expect(s.reaction[2]).toBeCloseTo(load, 8);
    expect(s.reaction[5]).toBeCloseTo(load * a, 8);
    expect(s.displacement[8]).toBeCloseTo((-load * a * a * (3 - a)) / 60, 10);
  }
});
it('balances total force, angular momentum and instantaneous power in sliding motion', () => {
  const velocity = [2, 0.2, -0.3],
    angularVelocity = [1, 2, -3];
  const m = createAncfCable(
    wire(
      { ...probe, velocity, angularVelocity },
      { normalDamping: 8, friction: 0.25, shearDamping: 20 }
    )
  );
  m.velocity.set([0.1, 0.2, 0.3, 0.3, -0.4, -0.8, 0.7, -0.4, 0.3, 0.6, -0.3, -0.4]);
  const c = ancfCableResponse(m, m.displacement, m.velocity, 0.001).contact!;
  const p = c.points[0]!;
  expect(p.sliding).toBe(true);
  const torque = cross(p.center, p.force);
  for (let j = 0; j < 12; j += 3) {
    const moment = cross(m.rest.slice(j, j + 3), c.load.slice(j, j + 3));
    for (let k = 0; k < 3; k++) torque[k]! += moment[k]!;
  }
  for (let i = 0; i < 3; i++) {
    expect(c.load[i]! + c.load[i + 6]! + p.force[i]!).toBeCloseTo(0, 10);
    expect(torque[i]! + p.torque[i]!).toBeCloseTo(0, 10);
  }
  const power =
    c.load.reduce((sum, f, j) => sum + f * m.velocity[j]!, 0) +
    p.force.reduce((sum, f, j) => sum + f * velocity[j]! + p.torque[j]! * angularVelocity[j]!, 0);
  const vn = velocity[2]! - ancfCableSection(m, 0, p.parameter).velocity[2]!;
  expect(c.dampingPower).toBeGreaterThan(0);
  expect(c.frictionPower).toBeGreaterThan(0);
  expect(power).toBeCloseTo(5000 * p.depth * vn - c.dampingPower - c.frictionPower, 10);
});
it('has no contact loss in a common rigid rotation', () => {
  const axis = [0.7, -1, 2];
  const s = createAncfCable(
    wire(
      { ...probe, velocity: cross(axis, probe.center), angularVelocity: axis },
      { normalDamping: 8, friction: 0.3, shearDamping: 4 }
    )
  );
  for (let j = 0; j < 12; j += 3) s.velocity.set(cross(axis, s.rest.slice(j, j + 3)), j);
  const out = ancfCableResponse(s, s.displacement, s.velocity, 0.001).contact!;
  expect(out.dampingPower + out.frictionPower).toBeLessThan(1e-20);
  expect(out.points[0]!.slipSpeed).toBeLessThan(1e-12);
});
it('differentiates the moving closest point, finite radius couple, rate and Coulomb cap', () => {
  const h = 1e-7,
    dt = 0.001;
  for (const [law, slip, point] of [
    ['hooke', 0.2, probe.center],
    ['hertz', 5, probe.center],
    ['hooke', 2, [0.3578788, 0.13986, 0.0749]], // partial-step approach damping
    ['hooke', 7, [-0.02, 0, 0.06]],
  ] as const) {
    const s = createAncfCable(
      wire(
        { ...probe, center: point, velocity: [slip, 0, -0.3], angularVelocity: [0.5, -0.3, 1.3] },
        {
          normalDamping: 8,
          shearDamping: 6,
          shearStiffness: 2500,
          friction: 0.25,
          law,
        }
      )
    );
    const p = s.sphereContact!;
    const K = Array.from({ length: 12 }, () => new Float64Array(12));
    const base = cableContact(
      s,
      s.displacement,
      p,
      s.velocity,
      dt,
      1 / dt,
      (i, j, f) => (K[i]![j]! += f)
    );
    expect(base.points[0]!.sliding).toBe(slip > 1);
    let peak = 0;
    for (let j = 0; j < 12; j++) {
      const at = (delta: number) => {
        const u = s.displacement.slice(),
          v = s.velocity.slice();
        u[j]! += delta;
        v[j]! += delta / dt;
        return cableContact(s, u, p, v, dt, 1 / dt, () => {}).load;
      };
      const a = at(h),
        b = at(-h);
      for (let i = 0; i < 12; i++)
        peak = Math.max(peak, Math.abs(K[i]![j]! + (a[i]! - b[i]!) / (2 * h)));
    }
    expect(peak).toBeLessThan(0.002);
  }
}, 30000);
it('rejects hidden strikes of the curved span and advances clear paths without a false chord strike', () => {
  const point = { ...probe, center: [0.5, 0.15, 0.12], velocity: [0, 0, -24] };
  const s = createAncfCable(wire(point));
  const before = capture(s);
  expect(() => stepAncfCable(s, 0.01)).toThrow(/swept cable/);
  expect(capture(s)).toEqual(before);
  const clear = createSparseAncfCable(wire({ ...point, center: [0.5, 0, 0.12] }));
  stepSparseAncfCable(clear, 0.01);
  expect(clear.lastContact!.points).toHaveLength(0);
  expect(clear.sphereContact!.spheres[0]!.center[2]).toBeCloseTo(-0.12, 12);
});
it('keeps the correct center, report and implicit loads across adaptive and sparse steps', () => {
  const point = { ...probe, velocity: [0.1, 0, -0.1] };
  const input = wire(point, { normalDamping: 8, shearDamping: 2, friction: 0.25 }, false, false);
  const d = createAncfCable(input),
    s = createSparseAncfCable(input);
  stepAncfCable(d, 0.001, { steps: 2 });
  const report = stepSparseAncfCable(s, 0.001, { steps: 2, linear: { ordering: 'COLAMD' } });
  expect(report.linear.every((x) => x.factorNonzeros !== undefined)).toBe(true);
  expect(s.sphereContact!.spheres[0]!.center[0]).toBeCloseTo(probe.center[0]! + 0.0001, 12);
  for (let j = 0; j < 12; j++) expect(s.velocity[j]).toBeCloseTo(d.velocity[j]!, 9);
  expect(sparseAncfCableResponse(s).contact!.pressureEnergy).toBeGreaterThan(0);
  const before = capture(s);
  expect(() => stepAdaptive(s, 0.001, { initialStep: 0.0005, maxAttempts: 1 })).toThrow();
  expect(capture(s)).toEqual(before);
  expect(stepAdaptive(s, 0.00025, { relativeTolerance: 0.05 }).method).toBe('backward-euler');
  expect(s.sphereContact!.spheres[0]!.center[2]).toBeCloseTo(probe.center[2]! - 0.000125, 12);
  expect(() => stepAdaptive(s, 0.001, { method: 'sdirk2' })).toThrow(/backward Euler/);
}, 30000);
it('serializes both scenarios and validates solver and probe settings', () => {
  const p = wire(probe, { friction: 0.2, shearStiffness: 500 });
  for (const type of ['ancf-cable', 'sparse-ancf-cable'] as const) {
    const format = type === 'ancf-cable' ? 'yaml' : 'json';
    const m = loadContinuum(serializeContinuum({ version: 1, type, options: p }, format), format);
    if (m.type !== 'ancf-cable' && m.type !== 'sparse-ancf-cable') throw Error(m.type);
    expect(m.sphereContact!.cableRadius).toBe(0.025);
    expect(() => stepAdaptive(m, 0.001)).toThrow(/fixed time/);
  }
  for (const bad of [{ elements: [] }, { elements: [0, 0] }, { radius: 0 }, { velocity: [1, 2] }])
    expect(() => createAncfCable(wire({ ...probe, ...bad }))).toThrow();
  for (const bad of [
    { normalStiffness: 0 },
    { shearStiffness: 4 },
    { friction: 0.1 },
    { maxPenetrationFraction: 1 },
  ])
    expect(() => createAncfCable(wire(probe, bad))).toThrow();
  expect(() => closestAncfCable(createAncfCable(p), [0, 0, 0], [1])).toThrow();
});
const world = () => createWorld({ dims: 3, gravity: [0, 0, 0] });
it('couples a moving rigid body to a supported cable, handles disabled probes and rejects stale bindings', () => {
  const center = [0.5, 0, 0.065],
    m = createAncfCable(wire({ ...probe, center }, {}, true));
  const w = world(),
    body = addBody(w, { type: 'dynamic', mass: 0.25, position: center, inertia: [1, 1, 1] });
  const c = createAncfCableCoupling(w, m, [{ body, sphere: 0 }]);
  const dt = 0.001,
    r = stepCoupledAncfCable(c, dt);
  const exact = 50 / (1 + (5000 * dt * dt) / 0.25);
  expect(r.loads[0]!.force[2]).toBeCloseTo(exact, 5);
  expect(m.reaction[2]! + m.reaction[8]!).toBeCloseTo(exact, 5);
  expect(getLinearVelocity(w, body)[2]).toBeCloseTo((exact * dt) / 0.25, 7);
  expect(m.sphereContact!.spheres[0]!.center).toEqual(getPosition(w, body));
  setBodyEnabled(w, body, false);
  stepCoupledAncfCable(c, dt);
  expect(m.lastContact!.points).toHaveLength(0);
  setBodyEnabled(w, body, true);
  stepCoupledAncfCable(c, dt);
  expect(m.lastContact!.points).toHaveLength(1);
  removeBody(w, body);
  const before = capture(m);
  expect(() => stepCoupledAncfCable(c, dt)).toThrow();
  expect(capture(m)).toEqual(before);
});
it('balances flexible and rigid momentum under friction and rolls back both systems on failure', () => {
  const center = [0.42, 0, 0.065];
  const s = createSparseAncfCable(
    wire({ ...probe, center }, { friction: 0.3, shearDamping: 10 }, true, false)
  );
  const w = world(),
    body = addBody(w, {
      type: 'dynamic',
      position: [0.3, 0, 0.065],
      mass: 0.25,
      linearVelocity: [0.25, 0, 0],
      inertia: [1, 1, 1],
    });
  const c = createAncfCableCoupling(w, s, [{ sphere: 0, body }]);
  applyForce(w, body, [1, 0, 0]);
  const before = capture(s),
    hash = checksum(w),
    dt = 0.0005;
  expect(() => stepCoupledAncfCable(c, dt, { maxIterations: 1 })).toThrow(/did not converge/);
  expect(capture(s)).toEqual(before);
  expect(checksum(w)).toBe(hash);
  const report = stepCoupledAncfCable(c, dt);
  const load = report.loads[0]!;
  expect(load.force[0]).toBeLessThan(0);
  expect(load.torque[1]).toBeLessThan(-1);
  const momentum = s.massMatrix.matvec(Array.from(s.velocity));
  const v = getLinearVelocity(w, body),
    omega = getAngularVelocity(w, body);
  for (let i = 0; i < 3; i++) {
    const total = 0.25 * v[i]! + momentum[i]! + momentum[i + 6]!;
    expect(total).toBeCloseTo(i === 0 ? 0.25 * 0.25 + dt : 0, 8);
    expect(omega[i]).toBeCloseTo(dt * load.torque[i]!, 8);
  }
  expect([s.time, w.time, w.steps]).toEqual([dt, dt, 1]);
}, 30000);
it('uses kinematic target motion for friction and rolls back a hidden world strike', () => {
  const center = [0.5, 0, 0.065],
    s = createAncfCable(wire({ ...probe, center }, { friction: 0.25, shearDamping: 2 }, true));
  const w = world(),
    body = addBody(w, { type: 'kinematic-position', position: center });
  const c = createAncfCableCoupling(w, s, [{ sphere: 0, body }]);
  setKinematicTarget(w, body, [0.501, 0, 0.065], [1, 0, 0, 0]);
  const r = stepCoupledAncfCable(c, 0.001);
  expect(r.loads[0]!.force[0]).toBeCloseTo(-2, 8);
  setKinematicTarget(w, body, [0.501, 0, -0.1], [1, 0, 0, 0]);
  const hash = checksum(w),
    before = capture(s);
  expect(() => stepCoupledAncfCable(c, 0.001)).toThrow(/swept cable/);
  expect(checksum(w)).toBe(hash);
  expect(capture(s)).toEqual(before);
});
