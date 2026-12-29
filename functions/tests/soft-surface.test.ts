import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  addSoftBody,
  checksum,
  createWasmSoftStepper,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  isSleeping,
  setAxisLocks,
  setBodySolverOptions,
  setColliderEnabled,
  setLinearVelocity,
  setSensor,
  setSoftTarget,
  softRope,
  softCloth,
  step,
  stepSoftBodies,
  tearSoftEdges,
} from '../src/index';

const dt = 1 / 30;
const wasm = createWasmSoftStepper({ simd: 'off' });
const simd = createWasmSoftStepper({ simd: 'required' });

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const shape =
    dims === 2
      ? { type: 'circle' as const, radius: 0.25 }
      : { type: 'sphere' as const, radius: 0.25 };
  const positions = [v(-2, 0, -1), v(2, 0, -1), v(0, 0, 2)].slice(0, dims);
  const nodes = [0, 1, 2].slice(0, dims);
  const mesh = { positions, surface: [nodes], material: { edgeHertz: 0 } };
  const scene = (pinned = false, height = 0.25, speed = -(dims + 1), offset = 0, radius = 0) => {
    const w = createWorld({ dims, gravity: v(0, 0) });
    const s = addSoftBody(w, { ...mesh, particleRadius: radius, pinned: pinned ? nodes : [] });
    const b = addBody(w, {
      type: 'dynamic',
      position: v(-offset, height),
      linearVelocity: v(0, speed),
      mass: 1,
      inertia: dims === 2 ? [1] : [1, 1, 1],
    });
    const c = addCollider(w, b, {
      shape,
      offset: v(offset, 0),
      density: 1,
      contributesMass: false,
    });
    return { w, s, b, c };
  };
  describe(dims + 'D soft boundary', () => {
    it('transfers the analytic impulse through a face, with the expected momentum and energy', () => {
      for (const restitution of [0, 0.5, 1]) {
        const { w, s, b, c } = scene(false, 0.25, -dims - 1, 0, 0.01);
        const report = stepSoftBodies(w, [s], dt, { surfaceContacts: { restitution } });
        expect(report.surfaceContacts).toHaveLength(1);
        const p = report.surfaceContacts![0]!;
        expect(p.nodes).toEqual(nodes);
        expect(p.collider).toBe(c);
        expect(p.rigidBody).toBe(b);
        expect(p.fraction).toBe(0);
        expect(p.normalImpulse).toBeCloseTo(dims * (1 + restitution), 10);
        for (const weight of p.weights) expect(weight).toBeCloseTo(1 / dims, 11);
        const speeds = [...s.particles, b].map((h) => getLinearVelocity(w, h)[1]!);
        for (const j of nodes) expect(speeds[j]!).toBeCloseTo(-p.impulse[1]! / dims, 10);
        expect(speeds.reduce((a, b) => a + b)).toBeCloseTo(-dims - 1, 11);
        const loss = (dims + 1) ** 2 / 2 - speeds.reduce((t, v) => t + (v * v) / 2, 0);
        // Reduced mass of the face and the ball, times the lost relative energy per kg.
        expect(loss).toBeCloseTo(0.5 * dims * (dims + 1) * (1 - restitution ** 2), 10);
      }
    });

    it('resolves an offset hit through rigid inverse inertia and honors angular locks', () => {
      for (const locked of [false, true]) {
        const { w, s, b } = scene(true, 0.25, -4, 1);
        setAxisLocks(w, b, { rotation: locked });
        const p = stepSoftBodies(w, [s], dt, { surfaceContacts: { friction: 0 } })
          .surfaceContacts![0]!;
        expect(p.normalImpulse).toBeCloseTo(locked ? 4 : 2, 10);
        expect(getLinearVelocity(w, b)[1]!).toBeCloseTo(locked ? 0 : -2, 10);
        expect(getAngularVelocity(w, b)[dims === 2 ? 0 : 2]!).toBeCloseTo(locked ? 0 : 2, 10);
      }
    });

    it('catches a fast crossing through the gap in scalar and SIMD steps, and releases it after a cut', () => {
      const run = (advance: typeof stepSoftBodies) => {
        const { w, s, b } = scene(true, 2, -120);
        const report = advance(w, [s], dt, { surfaceContacts: true });
        const p = report.surfaceContacts![0]!;
        expect(p.fraction).toBeCloseTo(1.75 / 4, 11);
        expect(p.normalImpulse).toBeCloseTo(67.5, 10);
        expect(getPosition(w, b)[1]!).toBeCloseTo(0.25, 10);
        tearSoftEdges(s, [0]);
        expect(s.surface).toHaveLength(0);
        expect(advance(w, [s], dt, { surfaceContacts: true }).surfaceContacts).toEqual([]);
        expect(getPosition(w, b)[1]!).toBeCloseTo(-1.5, 10);
        return [report, checksum(w)];
      };
      const reference = run(stepSoftBodies);
      expect(run(wasm)).toEqual(reference);
      expect(run(simd)).toEqual(reference);
    });

    it('keeps the particle-only default and permits discrete-only surface testing', () => {
      for (const surfaceContacts of [false, { sweep: false }]) {
        const { w, s, b } = scene(true, 2, -120);
        const report = stepSoftBodies(w, [s], dt, surfaceContacts ? { surfaceContacts } : {});
        expect(report.surfaceContacts).toEqual(surfaceContacts ? [] : undefined);
        expect(getPosition(w, b)[1]!).toBeCloseTo(-2, 11);
      }
    });

    it('wakes a sleeping body in the path of a driven surface and couples its rigid island', () => {
      const { w, s, b } = scene(true, 2, 0);
      const linked = addBody(w, { type: 'dynamic', position: v(0, 3), mass: 1 });
      addJoint(w, { type: 'fixed', bodyA: b, bodyB: linked, anchorA: v(0, 2.5) });
      setBodySolverOptions(w, linked, { additionalPgsIterations: 40 });
      for (let i = 0; i < 20; i++) step(w, dt);
      expect(isSleeping(w, b)).toBe(true);
      expect(isSleeping(w, linked)).toBe(true);
      for (const i of nodes) setSoftTarget(s, i, v(positions[i]![0]!, 4, positions[i]![2]));
      const report = stepSoftBodies(w, [s], dt, { iterations: 2, surfaceContacts: true });
      expect(report.iterations).toBe(42);
      expect(report.surfaceContacts![0]!.normalImpulse).toBeCloseTo(135, 7);
      for (const h of [b, linked]) {
        expect(isSleeping(w, h)).toBe(false);
        expect(getLinearVelocity(w, h)[1]!).toBeCloseTo(67.5, 8);
      }
    });

    it('handles convex face clipping without inventing a torque', () => {
      const w = createWorld({ dims, gravity: v(0, 0) });
      const s = addSoftBody(w, { ...mesh, pinned: nodes });
      const b = addBody(w, {
        type: 'dynamic',
        mass: 1,
        position: v(0, 0.25),
        linearVelocity: v(0, -2),
      });
      addCollider(w, b, {
        density: 1,
        shape:
          dims === 2
            ? { type: 'rectangle', halfExtents: [0.25, 0.25] }
            : { type: 'box', halfExtents: [0.25, 0.25, 0.25] },
      });
      const r = stepSoftBodies(w, [s], dt, { iterations: 40, surfaceContacts: { friction: 0 } });
      expect(r.surfaceContacts).toHaveLength(dims === 2 ? 2 : 4);
      expect(getLinearVelocity(w, b)[1]!).toBeCloseTo(0, 8);
      for (const a of Array.from(getAngularVelocity(w, b))) expect(a).toBeCloseTo(0, 8);
    });

    it('checks filters, disabled colliders and sensors before resolving a surface', () => {
      const { w, s, c, b } = scene();
      setSensor(w, c, true);
      expect(stepSoftBodies(w, [s], dt, { surfaceContacts: true }).surfaceContacts).toEqual([]);
      setSensor(w, c, false);
      setColliderEnabled(w, c, false);
      expect(stepSoftBodies(w, [s], dt, { surfaceContacts: true }).surfaceContacts).toEqual([]);
      setColliderEnabled(w, c, true);
      for (const key of ['collisionGroups', 'solverGroups']) {
        const surfaceContacts = { [key]: { membership: 0, filter: 1 } };
        expect(stepSoftBodies(w, [s], dt, { surfaceContacts }).surfaceContacts).toEqual([]);
      }
      expect(getLinearVelocity(w, b)[1]!).toBe(-dims - 1);
    });

    it('validates the entire contact configuration before mutating the world', () => {
      const { w, s } = scene();
      const before = checksum(w);
      for (const surfaceContacts of [
        { radius: -1 },
        { sweep: 2 },
        { restitution: 1.1 },
        { friction: NaN },
        { bad: true },
        { collisionGroups: { membership: 1, filter: 2 ** 32 } },
      ]) {
        expect(() =>
          stepSoftBodies(w, [s], dt, { surfaceContacts: surfaceContacts as never })
        ).toThrow();
        expect(checksum(w)).toBe(before);
      }
    });
  });
}

it('merges the duplicate triangle witness at a shared diagonal', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const s = addSoftBody(w, {
    ...softCloth([-1, 0, -1], [2, 0, 0], [0, 0, 2], 2, 2),
    particleRadius: 0,
  });
  const b = addBody(w, {
    type: 'dynamic',
    position: [0, 0.25, 0],
    linearVelocity: [0, -3, 0],
    mass: 1,
  });
  addCollider(w, b, {
    shape: { type: 'sphere', radius: 0.25 },
    density: 1,
    contributesMass: false,
  });
  const hits = stepSoftBodies(w, [s], dt, { surfaceContacts: true }).surfaceContacts!;
  expect(hits).toHaveLength(1);
  expect(hits[0]!.normalImpulse).toBeCloseTo(2, 9);
  expect(hits[0]!.weights.filter((x) => x > 1e-8)).toHaveLength(2);
});

it('uses active structural segments for a vertical spatial rope and ignores bend links after cuts', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const s = addSoftBody(w, {
    ...softRope([0, 0, -1], [0, 0, 1], 3),
    particleRadius: 0,
    pinned: [0, 1, 2],
  });
  const b = addBody(w, {
    type: 'dynamic',
    position: [0, 2, -0.5],
    linearVelocity: [0, -120, 0],
    mass: 1,
  });
  addCollider(w, b, {
    shape: { type: 'sphere', radius: 0.25 },
    density: 1,
    contributesMass: false,
  });
  const hits = stepSoftBodies(w, [s], dt, { surfaceContacts: true }).surfaceContacts!;
  expect(hits).toHaveLength(1);
  expect(hits[0]!.weights).toEqual([0.5, 0.5]);
  expect(getPosition(w, b)[1]!).toBeCloseTo(0.25, 10);
  tearSoftEdges(s, [0]);
  expect(stepSoftBodies(w, [s], dt, { surfaceContacts: true }).surfaceContacts).toEqual([]);
});

it('resolves the independent crossing times of moving vertices against an infinite plane', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const s = addSoftBody(w, {
    positions: [
      [0, 1, 0],
      [0, 2, 1],
      [1, 3, 0],
    ],
    surface: [[0, 1, 2]],
    material: { edgeHertz: 0 },
  });
  for (const h of s.particles) setLinearVelocity(w, h, [0, -120, 0]);
  const b = addBody(w, { type: 'static' });
  addCollider(w, b, {
    density: 1,
    shape: { type: 'halfSpace', normal: [0, 1, 0] },
    contactSkin: 0.1,
  });
  const hits = stepSoftBodies(w, [s], dt, { surfaceContacts: { radius: 0.15 } }).surfaceContacts!;
  expect(hits).toHaveLength(3);
  for (const [i, h] of s.particles.entries()) {
    expect(hits[i]!.fraction).toBeCloseTo((i + 0.75) / 4, 10);
    expect(getPosition(w, h)[1]!).toBeCloseTo(0.25, 10);
  }
});

it('transfers sliding impulse in the Coulomb disk with a conveyor velocity and unequal masses', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const s = addSoftBody(w, {
    positions: [
      [-2, 0, -1],
      [2, 0, -1],
      [0, 0, 2],
    ],
    surface: [[0, 1, 2]],
    masses: [1, 2, 3],
    material: { edgeHertz: 0 },
  });
  const b = addBody(w, {
    type: 'dynamic',
    mass: 1,
    position: [0, 0.25, 0],
    linearVelocity: [0, -4, 0],
  });
  setAxisLocks(w, b, { rotation: true });
  addCollider(w, b, {
    density: 1,
    shape: { type: 'sphere', radius: 0.25 },
    contributesMass: false,
    friction: 1,
    surfaceVelocity: [6, 0, 8],
  });
  const p = stepSoftBodies(w, [s], dt, { surfaceContacts: { friction: 0.25 } })
    .surfaceContacts![0]!;
  const j = 4 / (1 + (1 + 1 / 2 + 1 / 3) / 9);
  expect(p.normalImpulse).toBeCloseTo(j, 10);
  expect(p.impulse[0]!).toBeCloseTo(-0.3 * j, 10);
  expect(p.impulse[2]!).toBeCloseTo(-0.4 * j, 10);
  for (const [i, h] of s.particles.entries()) {
    const v = getLinearVelocity(w, h);
    for (const [k, value] of p.impulse.entries())
      expect(v[k]!).toBeCloseTo(-value / (3 * (i + 1)), 10);
  }
});

it('finds a deforming segment crossing with unequal endpoint speeds', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const s = addSoftBody(w, {
    positions: [
      [-2, 0],
      [2, 0],
    ],
    surface: [[0, 1]],
    pinned: [0, 1],
  });
  setSoftTarget(s, 0, [-2, 20 * dt]);
  setSoftTarget(s, 1, [2, 100 * dt]);
  const b = addBody(w, { type: 'dynamic', position: [0, 1], mass: 1 });
  addCollider(w, b, {
    density: 1,
    shape: { type: 'circle', radius: 0.25 },
    contributesMass: false,
  });
  const p = stepSoftBodies(w, [s], dt, { surfaceContacts: { friction: 0 } }).surfaceContacts![0]!;
  // At fraction f, the segment is y = 2 f + (2 f / 3) x.
  const f = p.fraction;
  const slope = (2 * f) / 3;
  expect((1 - 2 * f) / Math.hypot(1, slope)).toBeCloseTo(0.25, 8);
  expect(p.weights[1]!).toBeGreaterThan(0.5);
  expect(p.normalImpulse).toBeGreaterThan(0);
  expect(getLinearVelocity(w, b)[1]!).toBeCloseTo(p.impulse[1]!, 9);
});

it('finds a crossing caused by angular velocity alone', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const s = addSoftBody(w, {
    positions: [
      [-3, 0],
      [3, 0],
    ],
    surface: [[0, 1]],
    pinned: [0, 1],
  });
  const b = addBody(w, {
    type: 'dynamic',
    position: [0, 1],
    mass: 1,
    inertia: [1],
    angularVelocity: [-Math.PI / dt],
  });
  addCollider(w, b, {
    density: 1,
    shape: { type: 'circle', radius: 0.25 },
    offset: [2, 0],
    contributesMass: false,
  });
  const p = stepSoftBodies(w, [s], dt, { surfaceContacts: { friction: 0 } }).surfaceContacts![0]!;
  expect(p.fraction).toBeCloseTo(Math.asin(0.375) / Math.PI, 8);
  expect(p.normalImpulse).toBeGreaterThan(0);
  expect(getAngularVelocity(w, b)[0]!).toBeCloseTo(
    -Math.PI / dt + p.point[0]! * p.normalImpulse,
    8
  );
});

it('reacts against a newly exposed cell boundary after a tear', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const s = addSoftBody(w, {
    positions: [
      [-2, -2],
      [2, -2],
      [2, 2],
      [-2, 2],
    ],
    cells: [
      [0, 1, 2],
      [0, 2, 3],
    ],
    pinned: [0, 1, 2, 3],
  });
  const d = 0.25 / Math.SQRT2;
  const b = addBody(w, { type: 'dynamic', position: [d, -d], mass: 1 });
  addCollider(w, b, {
    density: 1,
    shape: { type: 'circle', radius: 0.25 },
    contributesMass: false,
  });
  expect(stepSoftBodies(w, [s], dt, { surfaceContacts: true }).surfaceContacts).toEqual([]);
  const edge = s.edges.findIndex((e) => e.a === 0 && e.b === 1);
  tearSoftEdges(s, [edge]);
  setLinearVelocity(w, b, [-1, 1]);
  const hits = stepSoftBodies(w, [s], dt, { surfaceContacts: true }).surfaceContacts!;
  expect(hits).toHaveLength(1);
  expect(hits[0]!.nodes).toEqual([0, 2]);
  expect(hits[0]!.normalImpulse).toBeCloseTo(Math.SQRT2, 10);
});
