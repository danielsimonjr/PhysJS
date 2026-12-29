import { expect, it } from 'bun:test';
import input from '../../examples/articulation-stack.json' with { type: 'json' };
import {
  createWorld,
  addBody,
  addCollider,
  addJoint,
  checksum,
  createMultibody,
  createMultibodyScene,
  createMultibodySceneJoint,
  stepMultibodyScene,
  stepMultibodyScenes,
  multibodySceneJointState,
  getLinearVelocity,
  getPosition,
  getAngularVelocity,
  getJointReaction,
  drainEvents,
  isSleeping,
  sleepBody,
  worldCounters,
  setAxisLocks,
  setLinearVelocity,
  setColliderMaterial,
  type BodyHandle,
  type World,
  type MultibodyLink,
} from '../src/index';

const gravity = [0, 0, 0];
const x = [1, 0, 0];
const slider: MultibodyLink = {
  id: 'slide',
  type: 'prismatic',
  axis: x,
  mass: 3,
  inertia: [0.3, 0.3, 0.3],
  speed: -3,
  origin: [2, 0, 0],
};
const ball = { ...input.ball, shape: { ...input.ball.shape, type: 'sphere' } } as const;
const { dt, options } = input;
function near(a: ArrayLike<number>, b: ArrayLike<number>, digits = 8) {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i]).toBeCloseTo(b[i]!, digits);
}
function body(world: World, x: number, mass: number, e = 0) {
  const h = addBody(world, {
    type: 'dynamic',
    mass,
    inertia: [0.1 * mass, 0.1 * mass, 0.1 * mass],
    position: [x, 0, 0],
  });
  addCollider(world, h, { ...ball, restitution: e });
  return h;
}

it('transmits gravity to terrain in one step and matches a resting Chrono stack for one second', () => {
  const world = createWorld({
    ...input.world,
    dims: 3,
    solver: { ...input.world.solver, broadphase: 'tree' },
  });
  const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
  addCollider(world, floor, { ...input.ground, shape: { ...input.ground.shape, type: 'box' } });
  const bodies = input.bodies.map((d) => {
    const b = addBody(world, { ...d, type: 'dynamic' });
    addCollider(world, b, ball);
    return b;
  });
  const m = createMultibody({
    ...input.mechanism,
    links: input.mechanism.links.map((l) => ({ ...l, type: 'prismatic' })),
  });
  const scene = createMultibodyScene(world, m, new Map([['press', [ball]]]));
  let maxDrift = 0;
  for (let i = 1; i <= 120; i++) {
    const [p] = stepMultibodyScene(scene, dt, options);
    expect(p!.normalForce).toBeCloseTo(30, 6);
    const events = drainEvents(world).filter((e) => e.type === 'contactForce');
    expect(events).toHaveLength(3);
    const load = (h: BodyHandle) => events.find((e) => e.bodyA === h)!.totalForceMagnitude;
    near([load(floor), load(bodies[0]!)], [60, 50], 6);
    // Chrono 10.0 NSC on the first and last steps. See MULTIBODY.md.
    if (i === 1 || i === 120) {
      const [base, top] =
        i === 1
          ? ([59.98487282402084, 29.990513707567185] as const)
          : ([59.99395529508154, 29.996114580174723] as const);
      expect(Math.abs(load(floor) - base)).toBeLessThan(0.016);
      expect(Math.abs(p!.normalForce - top)).toBeLessThan(0.01);
    }
    maxDrift = Math.max(
      maxDrift,
      Math.abs(m.position[0]!),
      ...bodies.map((b, i) => Math.abs(getPosition(world, b)[1]! - i - 0.5))
    );
  }
  expect(maxDrift).toBeLessThan(1e-8);
  expect(worldCounters(world).cachedPoints).toBe(3); // Two rigid points and the slider.
}, 15000);

it('conserves linear momentum and transmits an impact through two free bodies, with and without compression rebound', () => {
  for (const frictionModel of ['coulomb', 'compression', 'cone'] as const)
    for (const restitution of [0, 0.5, 1]) {
      const world = createWorld({ dims: 3, gravity, solver: { frictionModel } });
      const a = body(world, 0, 1, restitution),
        b = body(world, 1, 2, restitution);
      const m = createMultibody({ gravity, links: [slider] });
      const scene = createMultibodyScene(
        world,
        m,
        new Map([['slide', [{ ...ball, restitution }]]])
      );
      const [p] = stepMultibodyScene(scene, dt, options);
      const u = getLinearVelocity(world, a)[0]!,
        v = getLinearVelocity(world, b)[0]!,
        w = m.velocity[0]!;
      const shared = -1.5 * (1 + restitution);
      near([u, v, w], [shared, shared, -1.5 * (1 - restitution)]);
      expect(u + 2 * v + 3 * w).toBeCloseTo(-9, 9);
      expect(p!.normalImpulse).toBeCloseTo(-3 * shared, 9);
      if (restitution === 1) expect(0.5 * (u * u + 2 * v * v + 3 * w * w)).toBeCloseTo(13.5, 8);
      if (restitution === 0)
        for (const [i, speed] of [u, v, w].entries())
          expect(
            Math.abs(speed - [-1.49999105930252, -1.4999977648257503, -1.5000044703486552][i]!)
          ).toBeLessThan(0.00001);
    }
});

it('keeps the original separate solves by default and validates the opt-in flag', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = body(world, 0, 1),
    b = body(world, 1, 2);
  const m = createMultibody({ gravity, links: [slider] });
  const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
  const before = checksum(world);
  expect(() =>
    stepMultibodyScene(scene, dt, { coupleRigidBodies: 1 as unknown as boolean })
  ).toThrow(/boolean/);
  expect(checksum(world)).toBe(before);
  stepMultibodyScene(scene, dt);
  near(
    [getLinearVelocity(world, a)[0]!, getLinearVelocity(world, b)[0]!, m.velocity[0]!],
    [0, -1.8, -1.8]
  );
});

it('wakes the entire loaded path before gravity and preserves angular locks', () => {
  const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
  const a = body(world, 0, 1),
    b = body(world, 1, 2);
  setAxisLocks(world, b, { rotation: [false, true, true] });
  sleepBody(world, a);
  sleepBody(world, b);
  const m = createMultibody({ gravity, links: [slider] });
  const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
  stepMultibodyScene(scene, 0.01, options);
  for (const h of [a, b]) {
    expect(isSleeping(world, h)).toBe(false);
    near(getLinearVelocity(world, h), [-1.5, -0.1, 0]);
  }
  near(getAngularVelocity(world, b), [0, 0, 0]);
});

it('sends contact load through an ordinary joint and a cross-tree point constraint', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = body(world, 0, 1),
    b = body(world, 1, 2);
  const bar = addJoint(world, {
    type: 'distance',
    bodyA: a,
    bodyB: b,
    anchorA: gravity,
    anchorB: x,
  });
  const c = createMultibodyScene(
    world,
    createMultibody({ gravity, links: [{ ...slider, mass: 2 }] }),
    new Map([['slide', [ball]]])
  );
  const d = createMultibodyScene(
    world,
    createMultibody({ gravity, links: [{ ...slider, mass: 1 }] }),
    new Map()
  );
  const tie = createMultibodySceneJoint(c, d, {
    id: 'tie',
    type: 'point',
    linkA: 'slide',
    linkB: 'slide',
  });
  const [p] = stepMultibodyScenes([d, c], dt, { ...options, joints: [tie] });
  near(
    [
      getLinearVelocity(world, a)[0]!,
      getLinearVelocity(world, b)[0]!,
      c.multibody.velocity[0]!,
      d.multibody.velocity[0]!,
    ],
    [-1.5, -1.5, -1.5, -1.5]
  );
  expect(p!.sceneB).toBe(1);
  near(p!.impulse, [4.5, 0, 0]);
  near(multibodySceneJointState(tie).impulse, [1.5, 0, 0]);
  near(getJointReaction(world, bar).force, [1.5 / dt, 0, 0]);
});

it('conserves angular momentum in an offset three-body impact', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = body(world, 0, 1);
  const b = addBody(world, { type: 'dynamic', mass: 2, inertia: [2, 2, 2], position: [1, -1, 0] });
  addCollider(world, b, { ...ball, offset: [0, 1, 0] });
  const m = createMultibody({
    gravity,
    links: [],
    floatingBase: {
      id: 'base',
      mass: 3,
      inertia: [1, 1, 1],
      position: [2, 0, 0],
      linearVelocity: [-3, 0, 0],
    },
  });
  const scene = createMultibodyScene(world, m, new Map([['base', [ball]]]));
  stepMultibodyScene(scene, dt, options);
  // The offset rigid body has unit inverse mass at the contact point.
  // Its centre and the other two bodies have different outgoing velocities.
  const u = getLinearVelocity(world, a)[0]!,
    v = getLinearVelocity(world, b)[0]!,
    w = m.velocity[0]!;
  const spin = getAngularVelocity(world, b)[2]!;
  near([u, v, spin, w], [-1.8, -0.9, 0.9, -1.8]);
  expect(u + 2 * v + 3 * w).toBeCloseTo(-9, 9);
  expect(2 * v + 2 * spin).toBeCloseTo(0, 9);
});

it('wakes a passive stack through a stationary driven link while keeping separate islands independent', () => {
  const world = createWorld({ dims: 3, gravity: [0, -10, 0], solver: { iterations: 1 } });
  const first = body(world, -1, 1),
    second = body(world, -2, 1);
  sleepBody(world, first);
  sleepBody(world, second);
  const incoming = addBody(world, {
    type: 'dynamic',
    mass: 1,
    inertia: [0.1, 0.1, 0.1],
    position: [1, 0, 0],
    linearVelocity: [-4, 0, 0],
  });
  addCollider(world, incoming, ball);
  const other = body(world, 10, 1);
  sleepBody(world, other);
  const far = addBody(world, {
    type: 'dynamic',
    mass: 1,
    inertia: [0.1, 0.1, 0.1],
    position: [11, 0, 0],
    linearVelocity: [-2, 0, 0],
  });
  addCollider(world, far, ball);
  const end = body(world, 12, 1);
  setLinearVelocity(world, end, [-4, 0, 0]);
  const m = createMultibody({
    gravity,
    links: [{ ...slider, origin: gravity, speed: 0, mass: 1 }],
  });
  const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
  stepMultibodyScene(scene, 0.01, options);
  for (const h of [first, second, incoming]) near(getLinearVelocity(world, h), [-1, -0.1, 0]);
  near(m.velocity, [-1]);
  // The ordinary solver wakes this unrelated island after the velocity phase.
  near(getLinearVelocity(world, other), [-1, 0, 0]);
  // One ordinary sweep leaves the last two bodies at -2.5 m/s.
  near(getLinearVelocity(world, end), [-2.5, -0.1, 0]);
});

it('measures incoming speeds before the stack warm start can create a fictitious impact', () => {
  const world = createWorld({ dims: 3, gravity, solver: { warmStart: true } });
  const base = addBody(world, { type: 'static' });
  addCollider(world, base, ball);
  const shapes = [];
  for (const i of [1, 2]) {
    const h = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [i, 0, 0] });
    shapes.push(addCollider(world, h, { ...ball, hitSpeedThreshold: 1 }));
  }
  const m = createMultibody({ gravity, links: [{ ...slider, origin: [3, 0, 0], mass: 1 }] });
  const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
  const [first] = stepMultibodyScene(scene, dt, options);
  expect(first!.normalImpulse).toBeCloseTo(3, 8);
  drainEvents(world);
  for (const shape of shapes) setColliderMaterial(world, shape, { restitution: 1 });
  const [next] = stepMultibodyScene(scene, dt, options);
  expect(next!.normalImpulse).toBeCloseTo(0, 8);
  expect(drainEvents(world).filter((e) => e.type === 'hit')).toEqual([]);
});

function planarStack() {
  const world = createWorld({ dims: 2, gravity: [0, 0], solver: { frictionModel: 'compression' } });
  const disk = { ...ball, shape: { type: 'circle', radius: 0.5 }, restitution: 1 } as const;
  const bodies = [0, 1].map((x) => {
    const h = addBody(world, {
      type: 'dynamic',
      mass: 1,
      inertia: [0.1],
      position: [x, 0],
      linearVelocity: [x === 0 ? 3 : 0, 0],
    });
    addCollider(world, h, disk);
    return h;
  });
  const m = createMultibody({ gravity, links: [{ ...slider, mass: 1, speed: 0 }] });
  const scene = createMultibodyScene(world, m, new Map([['slide', [disk]]]));
  return { world, disk, bodies, m, scene };
}

it('transmits a rigid rebound into a passive planar slider while preserving energy', () => {
  const { world, bodies, m, scene } = planarStack();
  const [p] = stepMultibodyScene(scene, dt, options);
  const speeds = [...bodies.map((b) => getLinearVelocity(world, b)[0]!), m.velocity[0]!];
  near(speeds, [-1, 2, 2]);
  expect(speeds.reduce((sum, u) => sum + u * u, 0)).toBeCloseTo(9, 9);
  expect(p!.normalImpulse).toBeCloseTo(2, 9);
});

it('rolls back shared impulses, caches, events and state after a late pose failure', () => {
  const { world, disk, m, scene } = planarStack();
  const invalid = createMultibodyScene(
    world,
    createMultibody({
      gravity,
      links: [{ ...slider, origin: [5, 0, 0], axis: [0, 0, 1], speed: 1 }],
    }),
    new Map([['slide', [disk]]])
  );
  const before = checksum(world);
  expect(() => stepMultibodyScenes([scene, invalid], dt, options)).toThrow(/XY/);
  expect(checksum(world)).toBe(before);
  expect(worldCounters(world).cachedPoints).toBe(0);
  expect(drainEvents(world)).toEqual([]);
  near(m.velocity, [0]);
  near(m.position, [0]);
  expect(stepMultibodyScene(scene, dt, options)[0]!.normalImpulse).toBeCloseTo(2, 9);
});
