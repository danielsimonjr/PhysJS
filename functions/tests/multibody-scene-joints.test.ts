import { expect, it } from 'bun:test';
import example from '../../examples/articulation-joint.json' with { type: 'json' };
import {
  createWorld,
  createMultibody,
  createMultibodyScene,
  createMultibodySceneJoint,
  stepMultibodyScenes,
  multibodySceneJointState,
  multibodyLoopState,
  checksum,
  drainEvents,
  getPosition,
  type MultibodyLink,
  type MultibodyScene,
} from '../src/index';

const gravity = [0, 0, 0];
const slide: MultibodyLink = {
  id: 'x',
  type: 'prismatic',
  axis: [1, 0, 0],
  mass: 1,
  inertia: [1, 1, 1],
};
const ball = {
  shape: { type: 'sphere', radius: 0.5 },
  density: 1,
  friction: 0,
  restitution: 1,
} as const;
const pin = { id: 'p', type: 'point', linkA: 'x', linkB: 'x' } as const;
const rod = { ...pin, type: 'distance', length: 2 } as const;
function near(a: ArrayLike<number>, b: ArrayLike<number>, digits = 9) {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i]).toBeCloseTo(b[i]!, digits);
}
function slider(
  world: MultibodyScene['world'],
  x: number,
  settings: Partial<MultibodyLink> = {},
  collides = false
) {
  const m = createMultibody({ gravity, links: [{ ...slide, origin: [x, 0, 0], ...settings }] });
  return createMultibodyScene(world, m, collides ? new Map([['x', [ball]]]) : new Map());
}

it('conserves momentum for a distance joint across independently ordered models', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = slider(world, 0, { mass: 2, speed: 3 }),
    b = slider(world, 2);
  const j = createMultibodySceneJoint(a, b, rod);
  expect(multibodySceneJointState(j).speed).toBeCloseTo(-3, 9);
  stepMultibodyScenes([b, a], 0.01, { joints: [j] });
  near(a.multibody.velocity, [2]);
  near(b.multibody.velocity, [2]);
  const state = multibodySceneJointState(j);
  near(state.impulse, [2, 0, 0]);
  near(state.force, [200, 0, 0]);
  near(state.pointA, [0.02, 0, 0]);
  near(state.pointB, [2.02, 0, 0]);
  near([state.speed, state.error], [0, 0]);
  stepMultibodyScenes([{ ...a, efforts: [6] }, b], 0.01, { joints: [j] });
  near(a.multibody.velocity, [2.02]);
  near(b.multibody.velocity, [2.02]);
  near(multibodySceneJointState(j).force, [2, 0, 0]);
  // Omitting the connection leaves its last reaction intact.
  stepMultibodyScenes([a, { ...b, efforts: [1] }], 0.01);
  near(multibodySceneJointState(j).force, [2, 0, 0]);
  expect(multibodySceneJointState(j).speed).toBeCloseTo(0.01, 9);
});

it('couples three trees through redundant point constraints and leaves other blocks free', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = slider(world, 0, { mass: 2, speed: 4 }),
    b = slider(world, 0),
    c = slider(world, 0),
    other = slider(world, 2);
  const ab = createMultibodySceneJoint(a, b, pin),
    duplicate = createMultibodySceneJoint(a, b, { ...pin, id: 'duplicate' }),
    bc = createMultibodySceneJoint(b, c, { ...pin, id: 'next' });
  stepMultibodyScenes([c, { ...other, efforts: [50] }, a, b], 0.01, {
    joints: [ab, duplicate, bc],
    iterations: 1,
  });
  for (const s of [a, b, c]) near(s.multibody.velocity, [2]);
  for (const j of [ab, duplicate, bc]) near(multibodySceneJointState(j).impulse, [2, 0, 0]);
  near(other.multibody.velocity, [0.5]);
});

it('solves a servo against the travel stop of another tree and returns both reactions', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = slider(world, 0, {
    mass: 2,
    drive: { target: 1, stiffness: 100, damping: 10, maxEffort: 300 },
  });
  const b = slider(world, 0, { limits: [0, 0.1] });
  const joint = createMultibodySceneJoint(a, b, pin);
  stepMultibodyScenes([a, b], 0.1, { joints: [joint], iterations: 1 });
  near(a.multibody.velocity, [1]);
  near(b.multibody.velocity, [1]);
  near(a.multibody.motorEffort, [80]);
  near(b.multibody.limitImpulse, [-5]);
  near(multibodySceneJointState(joint).impulse, [6, 0, 0]);
});

it('propagates a one-sweep impact through a connection and a local closed loop', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = slider(world, 0, { mass: 2, speed: 2 }, true);
  const b = createMultibodyScene(
    world,
    createMultibody({
      gravity,
      links: [
        { ...slide, speed: 2 },
        { ...slide, id: 'payload', speed: 2 },
      ],
      loops: [{ ...pin, linkB: 'payload' }],
    }),
    new Map()
  );
  const c = slider(world, 1, { mass: 2 }, true);
  const joint = createMultibodySceneJoint(a, b, pin);
  const [p] = stepMultibodyScenes([b, c, a], 0.01, { joints: [joint], iterations: 1 });
  expect([p!.sceneA, p!.sceneB]).toEqual([2, 1]);
  near(p!.impulse, [16 / 3, 0, 0]);
  near(a.multibody.velocity, [2 / 3]);
  near(b.multibody.velocity, [2 / 3, 2 / 3]);
  near(c.multibody.velocity, [8 / 3]);
  near(multibodySceneJointState(joint).impulse, [-8 / 3, 0, 0]);
  near(multibodyLoopState(b.multibody, 'p').impulse, [-4 / 3, 0, 0]);
  near(getPosition(world, a.bodies.get('x')!), [(0.01 * 2) / 3, 0, 0]);
});

it('uses independent gravities and a fixed zero-DOF anchor to support a floating root', () => {
  const world = createWorld({ dims: 3, gravity });
  const support = createMultibodyScene(
    world,
    createMultibody({
      gravity,
      links: [{ id: 'x', mass: 1, inertia: [1, 1, 1], type: 'fixed' }],
    }),
    new Map()
  );
  const bob = createMultibodyScene(
    world,
    createMultibody({
      gravity: [0, -10, 0],
      links: [],
      floatingBase: { id: 'x', mass: 2, inertia: [1, 1, 1], position: [0, -2, 0] },
    }),
    new Map()
  );
  const joint = createMultibodySceneJoint(support, bob, rod);
  stepMultibodyScenes([support, bob], 0.01, { joints: [joint] });
  near(multibodySceneJointState(joint).force, [0, 20, 0]);
  near(bob.multibody.velocity, [0, 0, 0, 0, 0, 0]);
});

it('uses child Jacobians and local axes behind a different mechanism’s quaternion coordinates', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = createMultibodyScene(
    world,
    createMultibody({
      gravity,
      links: [],
      floatingBase: { id: 'x', mass: 2, inertia: [1, 1, 1], linearVelocity: [3, 0, 0] },
    }),
    new Map()
  );
  const b = createMultibodyScene(
    world,
    createMultibody({
      gravity,
      links: [
        {
          id: 'base',
          type: 'fixed',
          mass: 1,
          inertia: [1, 1, 1],
          origin: [0, 1, 0],
          rotation: [Math.SQRT1_2, Math.SQRT1_2, 0, 0],
        },
        {
          id: 'x',
          parent: 'base',
          type: 'spherical',
          mass: 1,
          inertia: [1, 1, 1],
          center: [0, 0, 1],
        },
      ],
    }),
    new Map()
  );
  const j = createMultibodySceneJoint(a, b, pin);
  stepMultibodyScenes([a, b], 0.001, { joints: [j] });
  // Gravity-free bob with a 1 m lever and unit central inertia has 2 kg of
  // tangential effective mass. The parent's local Y is world +Z.
  near(multibodySceneJointState(j).impulse, [3, 0, 0]);
  near(a.multibody.velocity, [1.5, 0, 0, 0, 0, 0]);
  near(b.multibody.velocity, [0, 1.5, 0]);
  near(b.multibody.position, [Math.cos(0.00075), 0, Math.sin(0.00075), 0]);
  near(a.multibody.position, [0.0015, 0, 0, 1, 0, 0, 0]);
});

it('applies the configured fraction of position correction to each step', () => {
  for (const stabilization of [0, 0.25, 1]) {
    const world = createWorld({ dims: 3, gravity });
    const a = slider(world, 0),
      b = slider(world, 2.5);
    const j = createMultibodySceneJoint(a, b, { ...rod, stabilization });
    for (let i = 1; i <= 4; i++) {
      stepMultibodyScenes([a, b], 0.01, { joints: [j] });
      expect(multibodySceneJointState(j).error).toBeCloseTo(0.5 * (1 - stabilization) ** i, 10);
      expect(a.multibody.velocity[0]! + b.multibody.velocity[0]!).toBeCloseTo(0, 10);
    }
  }
});

it('filters only the two directly joined colliders and supports explicit contact opt-in', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = slider(world, 0, {}, true),
    b = slider(world, 1, {}, true),
    c = slider(world, 2, {}, true);
  const edge = { ...rod, length: 1 };
  const first = createMultibodySceneJoint(a, b, edge);
  const [point] = stepMultibodyScenes([c, b, a], 0.01, { joints: [first] });
  expect([point!.sceneA, point!.sceneB]).toEqual([1, 0]);
  expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin']);
  const second = createMultibodySceneJoint(a, b, { ...edge, collideConnected: true });
  expect(stepMultibodyScenes([a, b, c], 0.01, { joints: [second] })).toHaveLength(2);
  expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin']);
});

it('rejects invalid bindings, inputs and degenerate distance anchors before mutating the world', () => {
  const world = createWorld({ dims: 3, gravity }),
    other = createWorld({ dims: 3, gravity });
  const a = slider(world, 0),
    b = slider(world, 2),
    c = slider(other, 2);
  const before = checksum(world);
  expect(() => createMultibodySceneJoint(a, c, rod)).toThrow(/world/);
  expect(() => createMultibodySceneJoint(a, a, rod)).toThrow(/distinct/);
  for (const edit of [
    { id: '' },
    { linkA: 'missing' },
    { stabilization: 2 },
    { anchorB: [0, 1] },
    { length: 0 },
    { length: undefined },
    { anchorA: [2, 0, 0] },
  ])
    expect(() => createMultibodySceneJoint(a, b, { ...rod, ...edit } as typeof rod)).toThrow();
  expect(() => createMultibodySceneJoint(a, b, { ...pin, length: 1 })).toThrow(/length/);
  const joint = createMultibodySceneJoint(a, b, rod);
  expect(() => stepMultibodyScenes([a, b], 0.01, { joints: [joint, joint] })).toThrow(/duplicate/);
  expect(() => stepMultibodyScenes([a], 0.01, { joints: [joint] })).toThrow(/participant/);
  b.multibody.position[0] = -2;
  expect(() => stepMultibodyScenes([a, b], 0.01, { joints: [joint] })).toThrow(/coincident/);
  expect(checksum(world)).toBe(before);
  expect(a.multibody.time).toBe(0);
  expect(b.multibody.time).toBe(0);
});

it('retains all reaction and body state when final publication fails', () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const a = slider(world, 0, { speed: 2 }),
    b = slider(world, 0);
  const joint = createMultibodySceneJoint(a, b, pin);
  stepMultibodyScenes([a, b], 0.01, { joints: [joint] });
  const invalid = slider(world, 5, { speed: 1, axis: [0, 0, 1] });
  const disk = { ...ball, shape: { type: 'circle', radius: 0.5 } } as const;
  const proxy = createMultibodyScene(world, invalid.multibody, new Map([['x', [disk]]]));
  const before = checksum(world),
    state = multibodySceneJointState(joint);
  near(state.impulse, [1, 0, 0]);
  expect(() => stepMultibodyScenes([a, b, proxy], 0.01, { joints: [joint] })).toThrow(/XY/);
  expect(checksum(world)).toBe(before);
  expect(multibodySceneJointState(joint)).toEqual(state);
  expect(a.multibody.time).toBe(0.01);
  expect(proxy.multibody.time).toBe(0);
});

it('matches independent Chrono spherical joint motion and reduces pin drift on step refinement', () => {
  // Chrono 10 NSC, ChLinkLockSpherical, step 1/240 s. See MULTIBODY.md.
  const samples = [
    [-0.4686650638140751, 0.6338788842558823, 0.4373301276281501, 0.23224223148823464],
    [-0.3832769449388209, 1.2403724374581315, 0.2665538898776415, 0.5192551250837351],
    [-0.264060354194306, 1.802414531855529, 0.02812070838861133, 0.8951709362889407],
    [-0.13299032771857539, 2.3146590108235023, -0.23401934456284995, 1.370681978352994],
  ];
  function run(hz: number) {
    const world = createWorld({ ...example.world, dims: 3 });
    const a = createMultibodyScene(world, createMultibody(example.a), new Map());
    const b = createMultibodyScene(world, createMultibody(example.b), new Map());
    const j = createMultibodySceneJoint(a, b, { ...example.joint, type: 'point' });
    let gap = 0;
    for (let i = 1; i <= hz; i++) {
      stepMultibodyScenes([a, b], 1 / hz, { joints: [j] });
      const state = multibodySceneJointState(j);
      gap = Math.max(gap, state.error);
      const u = a.multibody.velocity,
        v = b.multibody.velocity;
      if (i === 1) {
        near(state.impulse, [0, 8 / 9, 0]);
        near(u, [0, 23 / 9, 0, 0, 0, -10 / 9]);
        near(v, [0, 8 / 9, 0, 0, 0, -20 / 9]);
        expect(2 * -0.5 * u[1]! + 0.5 * v[1]! + 0.4 * u[5]! + 0.2 * v[5]!).toBeCloseTo(-3, 10);
      }
      if (hz === 240 && i % 60 === 0) {
        near([2 * u[0]! + v[0]!, 2 * u[1]! + v[1]!], [0, 6]);
        const sample = samples[i / 60 - 1]!;
        for (const [k, s] of [a, b].entries()) {
          const q = s.multibody.position;
          expect(Math.hypot(q[0]! - sample[2 * k]!, q[1]! - sample[2 * k + 1]!)).toBeLessThan(
            0.000112
          );
          expect(Math.hypot(...q.slice(3))).toBeCloseTo(1, 10);
        }
      }
    }
    return gap;
  }
  const fine = run(240);
  expect(fine).toBeLessThan(0.000107);
  expect(run(120) / fine).toBeCloseTo(4, 1);
}, 15000);
