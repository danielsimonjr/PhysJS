import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  applyTorque,
  checksum,
  createMultibody,
  createMultibodyScene,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  restore,
  setAxisLocks,
  setBodySolverOptions,
  snapshot,
  step,
  stepMultibodyScene,
  stepMultibodyScenes,
  type SolvedContact,
  type World,
} from '../src/index';

const gravity = [0, -10, 0];
const mass = { mass: 1, inertia: [0.025, 0.025, 0.025] };
const ball = {
  shape: { type: 'sphere', radius: 0.25 },
  density: 1,
  contributesMass: false,
  friction: 0,
} as const;
const dimensional = { rollingFriction: 0.015, spinningFriction: 0.01 };
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
function floor(w: World) {
  const h = addBody(w, { type: 'static', position: [0, -0.75, 0] });
  return addCollider(w, h, { ...ball, shape: { type: 'sphere', radius: 0.75 } });
}
function near(actual: ArrayLike<number>, expected: number[], digits = 9) {
  expect(actual.length).toBe(expected.length);
  expected.forEach((x, i) => expect(actual[i]).toBeCloseTo(x, digits));
}
function sphere(
  w: World,
  y: number,
  angularVelocity: number[],
  settings: Partial<typeof dimensional> & { rollingResistance?: number }
) {
  const m = createMultibody({
    gravity,
    links: [],
    floatingBase: { ...mass, id: 'ball', position: [0, y, 0], angularVelocity },
  });
  return createMultibodyScene(w, m, new Map([['ball', [{ ...ball, ...settings }]]]));
}

describe('rolling disk and twist interval', () => {
  it('applies a circular tangential bound and an independent spin limit on every rigid stepper', () => {
    const states = steppers.map((advance) => {
      const w = createWorld({ dims: 3, gravity, solver: { sleeping: false } });
      floor(w);
      const b = addBody(w, {
        type: 'dynamic',
        ...mass,
        position: [0, 0.25, 0],
        angularVelocity: [3, 2, 4],
      });
      addCollider(w, b, { ...ball, ...dimensional });
      for (let i = 0; i < 20; i++) {
        const out: SolvedContact[] = [];
        advance(w, 0.01, { postSolve: (p) => out.push(p) });
        const p = out[0]!;
        expect(p.persisted).toBe(i > 0);
        expect(p.normalImpulse).toBeCloseTo(0.1, 10);
        near(p.angularImpulse!, [-0.0009, -0.001, -0.0012], 11);
        const entry = [...w.solver.cache.values()][0]![0]!;
        near(entry.angular!.rolling!, [-0.0009, 0, -0.0012], 11);
        near(entry.angular!.spinning!, [0, -0.001, 0], 11);
      }
      near(getAngularVelocity(w, b), [2.28, 1.2, 3.04]);
      return checksum(w);
    });
    expect(new Set(states).size).toBe(1);
  });
  it('enforces the same independent budgets in a floating articulation', () => {
    const w = createWorld({ dims: 3, gravity });
    floor(w);
    const scene = sphere(w, 0.25, [3, 2, 4], dimensional);
    for (let i = 0; i < 20; i++) {
      const [p] = stepMultibodyScene(scene, 0.01, { iterations: 1 });
      expect(p!.persisted).toBe(i > 0);
      near(p!.angularImpulse, [-0.0009, -0.001, -0.0012], 11);
    }
    const omega = scene.multibody.velocity.slice(3);
    near(omega, [2.28, 1.2, 3.04]);
    // Chrono 10 NSC, same material lengths and initial speeds. Its coupled
    // friction law dissipated more energy under this sustained combined load.
    const chrono = [1.7542279201907631, 0.6249172978433265, 2.338970366787163];
    expect(omega.every((v, i) => v > chrono[i]!)).toBe(true);
    expect(Math.hypot(...omega.map((v, i) => v - chrono[i]!))).toBeLessThan(1.06);
  });
  it('obeys angular locks, prevents reversal and releases all warm couples on a material override', () => {
    for (const advance of steppers) {
      const w = createWorld({ dims: 3, gravity });
      floor(w);
      const b = addBody(w, {
        type: 'dynamic',
        ...mass,
        position: [0, 0.25, 0],
        angularVelocity: [3, 2, 4],
      });
      addCollider(w, b, { ...ball, ...dimensional });
      advance(w, 0.01);
      setAxisLocks(w, b, { rotation: [false, true, true] });
      const out: SolvedContact[] = [];
      advance(w, 0.01, { postSolve: (p) => out.push(p) });
      near(out[0]!.angularImpulse!, [-0.0015, 0, 0]);
      const omega = getAngularVelocity(w, b);
      advance(w, 0.01, { preSolve: () => ({ rollingFriction: 0, spinningFriction: 0 }) });
      near(getAngularVelocity(w, b), omega);
      expect([...w.solver.cache.values()][0]![0]!.angular).toBeUndefined();
      advance(w, 0.01, { preSolve: () => ({ rollingFriction: 2 }) });
      near(getAngularVelocity(w, b), [0, 0, 0]);
      advance(w, 0.01);
      near(getAngularVelocity(w, b), [0, 0, 0]);
    }
  });
});

describe('resistance persistence', () => {
  for (const [kind, material, torque] of [
    ['disk', { rollingFriction: 0.05 }, [0.006, 0, 0.008]],
    ['twist', { spinningFriction: 0.05 }, [0, 0.01, 0]],
    ['radius', { rollingResistance: 0.05 }, [0.006, 0.008, 0]],
  ] as const) {
    it('holds a steady ' + kind + ' torque through two rigid contacts with one warm sweep', () => {
      for (const advance of steppers)
        for (const warmStart of [false, true]) {
          const w = createWorld({
            dims: 3,
            gravity,
            solver: { sleeping: false, iterations: 1, warmStart },
          });
          floor(w);
          const bodies = [0.25, 0.75].map((y) => {
            const b = addBody(w, { type: 'dynamic', ...mass, position: [0, y, 0] });
            addCollider(w, b, { ...ball, ...material });
            return b;
          });
          const top = bodies[1]!;
          setBodySolverOptions(w, top, { additionalPgsIterations: 80 });
          applyTorque(w, top, torque);
          advance(w, 0.01);
          setBodySolverOptions(w, top, { additionalPgsIterations: 0 });
          applyTorque(w, top, torque);
          advance(w, 0.02);
          for (const b of bodies)
            near(
              getAngularVelocity(w, b),
              torque.map((v) => (warmStart ? 0 : (v * 0.02) / 0.05))
            );
        }
    });
    it('rescales the ' + kind + ' torque across reordered multibody scenes and step sizes', () => {
      for (const warmStart of [false, true]) {
        const w = createWorld({ dims: 3, gravity, solver: { sleeping: false, warmStart } });
        floor(w);
        const lower = sphere(w, 0.25, [0, 0, 0], material);
        const upper = { ...sphere(w, 0.75, [0, 0, 0], material), efforts: [0, 0, 0, ...torque] };
        stepMultibodyScenes([lower, upper], 0.01, { iterations: 80 });
        const contacts = stepMultibodyScenes([upper, lower], 0.02, { iterations: 1 });
        for (const scene of [lower, upper])
          near(
            scene.multibody.velocity.slice(3),
            torque.map((v) => (warmStart ? 0 : (v * 0.02) / 0.05))
          );
        if (warmStart)
          for (const contact of contacts) {
            expect(contact.persisted).toBe(true);
            near(
              contact.angularImpulse,
              torque.map((v) => -v * 0.02)
            );
          }
      }
    });
  }
  it('shares one radius-scaled couple over a face and reproduces each cached load share after restore', () => {
    for (const advance of steppers) {
      const w = createWorld({ dims: 3, gravity, solver: { sleeping: false, iterations: 40 } });
      addCollider(w, addBody(w, { type: 'static', position: [0, -1, 0] }), {
        ...ball,
        shape: { type: 'box', halfExtents: [3, 1, 3] },
      });
      const body = addBody(w, {
        type: 'dynamic',
        ...mass,
        position: [0, 0.5, 0],
        angularVelocity: [0, 1, 0],
      });
      addCollider(w, body, {
        ...ball,
        shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
        rollingResistance: 0.1,
      });
      const tick = () => {
        const points: SolvedContact[] = [];
        advance(w, 0.01, { postSolve: (p) => points.push(p) });
        expect(points.length).toBe(4);
        let total = 0;
        for (const p of points) {
          near(p.angularImpulse!, [0, -0.025 * p.normalImpulse, 0], 8);
          total += p.angularImpulse![1]!;
        }
        expect(total).toBeCloseTo(-0.0025, 8);
        return checksum(w);
      };
      tick();
      const checkpoint = snapshot(w),
        after = tick();
      restore(w, checkpoint);
      expect(tick()).toBe(after);
    }
  });
});

it('measures sustained radius resistance against Box2D and Box3D over 20 gravity-loaded frames', () => {
  // Independently sampled after 1, 5, and 20 full steps. Native settings in COLLIDERS.md.
  const frames = [1, 5, 20];
  const planar = [10, 9.856129646, 9.088004112];
  const spatial = [
    [2.966169834, 3.954893112, 0],
    [2.820002556, 3.760003328, 1.094930635e-8],
    [2.280012608, 3.040016174, 3.674442155e-7],
  ];
  for (const dims of [2, 3] as const)
    for (const advance of steppers) {
      const w = createWorld({ dims, gravity: gravity.slice(0, dims), solver: { sleeping: false } });
      const shape = (radius: number) => ({
        type: dims === 2 ? ('circle' as const) : ('sphere' as const),
        radius,
      });
      addCollider(w, addBody(w, { type: 'static', position: [0, -0.75, 0].slice(0, dims) }), {
        density: 1,
        friction: 0,
        shape: shape(0.75),
      });
      const b = addBody(w, {
        type: 'dynamic',
        position: [0, 0.25, 0].slice(0, dims),
        angularVelocity: dims === 2 ? [10] : [3, 4, 0],
      });
      addCollider(w, b, { density: 1, friction: 0, rollingResistance: 0.02, shape: shape(0.25) });
      for (let i = 1; i <= 20; i++) {
        advance(w, 0.01);
        const k = frames.indexOf(i);
        if (k < 0) continue;
        const omega = getAngularVelocity(w, b);
        if (dims === 2) {
          near(omega, [10 - 0.048 * i]);
          expect(Math.abs(omega[0]! - planar[k]!)).toBeLessThan([0.049, 0.097, 0.049][k]!);
        } else {
          near(omega, [3 - 0.036 * i, 4 - 0.048 * i, 0]);
          spatial[k]!.forEach((v, j) =>
            expect(Math.abs(v - omega[j]!)).toBeLessThan([0.003, 0.000004, 0.000017][k]!)
          );
        }
      }
    }
});

it('propagates a persistent spin torque between a link and a rigid support in the same sweep', () => {
  const w = createWorld({ dims: 3, gravity, solver: { sleeping: false } });
  floor(w);
  const support = addBody(w, { type: 'dynamic', ...mass, position: [0, 0.25, 0] });
  addCollider(w, support, { ...ball, spinningFriction: 0.05 });
  const scene = sphere(w, 0.75, [0, 0, 0], { spinningFriction: 0.05 });
  const options = { efforts: [0, 0, 0, 0, 0.01, 0], coupleRigidBodies: true };
  stepMultibodyScene(scene, 0.01, { ...options, iterations: 80 });
  const [p] = stepMultibodyScene(scene, 0.01, { ...options, iterations: 1 });
  expect(p!.persisted).toBe(true);
  near(p!.angularImpulse, [0, -0.0001, 0]);
  near(getAngularVelocity(w, support), [0, 0, 0]);
  near(scene.multibody.velocity.slice(3), [0, 0, 0]);
});

it('freezes both angular budgets at compression and releases a separating point without a residual couple', () => {
  const w = createWorld({
    dims: 3,
    gravity: [0, 0, 0],
    solver: { frictionModel: 'compression', sleeping: false, restitutionThreshold: 0 },
  });
  floor(w);
  const b = addBody(w, {
    type: 'dynamic',
    ...mass,
    position: [0, 0.25, 0],
    linearVelocity: [0, -1, 0],
    angularVelocity: [3, 2, 4],
  });
  addCollider(w, b, { ...ball, ...dimensional, restitution: 1 });
  const points: SolvedContact[] = [];
  step(w, 0.00001, { postSolve: (p) => points.push(p) });
  const spin = getAngularVelocity(w, b);
  near(points[0]!.angularImpulse!, [-0.009, -0.01, -0.012]);
  expect(points[0]!.normalImpulse).toBeCloseTo(2, 8);
  step(w, 0.00001, { postSolve: (p) => points.push(p) });
  expect(points[1]!.persisted).toBe(true);
  near(points[1]!.angularImpulse!, [0, 0, 0]);
  near(getAngularVelocity(w, b), spin);
});

it('retains a world rolling couple when a tilting contact switches its tangent basis', () => {
  const w = createWorld({ dims: 3, gravity });
  floor(w);
  const lower = sphere(w, 0.25, [0, 0, 0], { rollingFriction: 0.05 });
  const upper = {
    ...sphere(w, 0.75, [0, 0, 0], { rollingFriction: 0.05 }),
    efforts: [0, 0, 0, 0, 0, 0.01],
  };
  stepMultibodyScenes([lower, upper], 0.01, { iterations: 80 });
  // Moving the normal away from Y towards X makes the least-aligned
  // coordinate axis switch from X to Z. The load is still entirely about Z.
  const x = 0.005;
  upper.multibody.position.set([x, 0.25 + Math.sqrt(0.25 - x * x) - 1e-12, 0]);
  const contacts = stepMultibodyScenes([lower, upper], 0.01, { iterations: 1 });
  expect(contacts.length).toBe(2);
  for (const p of contacts) {
    expect(p.persisted).toBe(true);
    near(p.angularImpulse, [0, 0, -0.0001], 9);
  }
  near(upper.multibody.velocity.slice(3), [0, 0, 0]);
  near(lower.multibody.velocity.slice(3), [0, 0, 0]);
});

it('reduces sliding, rolling and spin budgets when normal relaxation removes a recovery impulse', () => {
  const contactResponse = {
    hertz: 30,
    dampingRatio: 1,
    maxSpeed: 3,
    restitutionIterations: 1,
    propagate: false,
  };
  for (const acceleration of [0, -10])
    for (const settings of [dimensional, { rollingResistance: 0.02 }]) {
      const states = steppers.map((advance) => {
        const w = createWorld({
          dims: 3,
          gravity: [0, acceleration, 0],
          solver: { sleeping: false },
        });
        const fixed = addBody(w, { type: 'static', position: [0, -0.75, 0] });
        const material = { ...ball, friction: 0.5, ...settings };
        addCollider(w, fixed, { ...material, shape: { type: 'sphere', radius: 0.75 } });
        const b = addBody(w, {
          type: 'dynamic',
          ...mass,
          position: [0, 0.23, 0],
          linearVelocity: [2, 0, 0],
          angularVelocity: [3, 2, 4],
        });
        addCollider(w, b, material);
        const out: SolvedContact[] = [];
        advance(w, 0.01, { contactResponse, postSolve: (p) => out.push(p) });
        const point = out[0]!;
        const load = point.normalImpulse;
        const [x, y, z] = point.angularImpulse!;
        expect(load).toBeCloseTo(-acceleration * 0.01, 12);
        expect(Math.hypot(point.impulse[0]!, point.impulse[2]!)).toBeCloseTo(load * 0.5, 10);
        if ('rollingResistance' in settings)
          expect(Math.hypot(x!, y!, z!)).toBeCloseTo(load * 0.02 * 0.75, 10);
        else {
          expect(Math.hypot(x!, z!)).toBeCloseTo(load * 0.015, 10);
          expect(Math.abs(y!)).toBeCloseTo(load * 0.01, 10);
        }
        const cache = [...w.solver.cache.values()][0]![0]!;
        expect(Math.hypot(...cache.tangent)).toBeCloseTo(load * 0.5, 10);
        if (acceleration === 0) {
          near(getLinearVelocity(w, b), [2, 0, 0]);
          near(getAngularVelocity(w, b), [3, 2, 4]);
          expect(cache.angular).toBeUndefined();
        }
        return checksum(w);
      });
      expect(new Set(states).size).toBe(1);
    }
});
