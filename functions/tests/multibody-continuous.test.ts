import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import {
  applyForce,
  addBody,
  addCollider,
  checksum,
  createMultibodySceneJoint,
  multibodySceneJointState,
  setKinematicTarget,
  setBodyEnabled,
  sleepBody,
  isSleeping,
  createMultibody,
  createMultibodyScene,
  createWorld,
  drainEvents,
  forwardKinematics,
  getLinearVelocity,
  getPosition,
  stepMultibodyScene,
  stepMultibodyScenes,
  type MultibodyLink,
  type World,
} from '../src/index';

const gravity = [0, 0, 0];
const mass = { mass: 1, inertia: [0.001, 0.001, 0.001] };
const slider: MultibodyLink = { ...mass, id: 'slider', type: 'prismatic', axis: [1, 0, 0] };
const ball = {
  shape: { type: 'sphere', radius: 0.05 },
  density: 1,
  contributesMass: false,
  friction: 0,
  restitution: 1,
} as const;
const disk = { ...ball, shape: { type: 'circle', radius: 0.05 } } as const;
const continuous = { continuous: true };
const dt = 0.02;
function slide(world: World, x: number, v: number, restitution = 1) {
  const m = createMultibody({ gravity, links: [{ ...slider, origin: [x, 0, 0], speed: v }] });
  return createMultibodyScene(
    world,
    m,
    new Map([['slider', [{ ...(world.dims === 2 ? disk : ball), restitution }]]])
  );
}

describe('adaptive multibody scene steps', () => {
  it('resolves a thin wall before consuming the remainder of the example step', () => {
    const input = JSON.parse(
      readFileSync(new URL('../../examples/articulation-continuous.json', import.meta.url), 'utf8')
    );
    for (const enabled of [false, true]) {
      const world = createWorld(input.world);
      const scene = createMultibodyScene(
        world,
        createMultibody(input.model),
        new Map([['slider', [input.collider]]])
      );
      addCollider(world, addBody(world, { type: 'static' }), input.wall);
      const contacts = stepMultibodyScene(scene, input.dt, enabled ? input.options : {});
      const x = forwardKinematics(scene.multibody)[0]!.position[0]!;
      expect(world.time).toBe(dt);
      expect(scene.multibody.time).toBe(dt);
      if (!enabled) {
        expect(contacts).toEqual([]);
        expect(x).toBe(1);
        continue;
      }
      expect(world.steps).toBe(2);
      expect(contacts).toHaveLength(1);
      const p = contacts[0]!;
      expect(p.substep!.offset).toBeCloseTo(0.0094, 9);
      expect(p.normalForce * p.substep!.dt).toBeCloseTo(200, 9);
      expect(x).toBeCloseTo(-1.12, 7);
      expect(scene.multibody.velocity[0]).toBeCloseTo(-100, 9);
      expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin']);
    }
  });
  for (const dims of [2, 3] as const) {
    it(
      'exchanges momentum between independent ' + dims + 'D mechanisms crossing at 200 m/s',
      () => {
        const world = createWorld({
          dims,
          gravity: gravity.slice(0, dims),
          solver: { broadphase: 'tree' },
        });
        const a = slide(world, -1, 100),
          b = slide(world, 1, -100);
        const result = stepMultibodyScenes([b, a], dt, continuous);
        expect(result).toHaveLength(1);
        const p = result[0]!;
        expect([p.sceneA, p.sceneB]).toEqual([1, 0]);
        expect(p.substep!.offset).toBeCloseTo(0.0095, 9);
        expect(p.normalImpulse).toBeCloseTo(200, 8);
        for (const [i, s] of [a, b].entries()) {
          const sign = i === 0 ? -1 : 1;
          expect(s.multibody.velocity[0]).toBeCloseTo(sign * 100, 9);
          const x = forwardKinematics(s.multibody)[0]!.position[0]!;
          expect(x).toBeCloseTo(sign * 1.1, 7);
          // Independent 800-step reduced-joint references from both Rapier builds.
          expect(Math.abs(sign * x - 1.1000003814697266)).toBeLessThan(1e-6);
          expect(Math.abs(sign * s.multibody.velocity[0]! - 100.00001525878906)).toBeLessThan(2e-5);
        }
      }
    );
  }
  for (const x of [-1, -0.11]) {
    it('preserves rebound against an incoming free body at x = ' + x, () => {
      const world = createWorld({ dims: 3, gravity, solver: { contactMargin: 0.03 } });
      const a = slide(world, x, 100);
      const b = addBody(world, { type: 'dynamic', ...mass, linearVelocity: [-20, 0, 0] });
      addCollider(world, b, ball);
      const [p] = stepMultibodyScene(a, dt, continuous);
      expect(p!.normalImpulse).toBeCloseTo(120, 8);
      expect(p!.substep!.offset).toBeCloseTo((-x - 0.1) / 120, 9);
      expect(a.multibody.velocity[0]).toBeCloseTo(-20, 8);
      expect(getLinearVelocity(world, b)[0]).toBeCloseTo(100, 8);
      expect(getPosition(world, b)[0]).toBeCloseTo(2 + x + 0.1, 7);
    });
  }
  for (const compound of [false, true]) {
    it(
      'follows the full orbit of ' +
        (compound ? 'two moving axes' : 'a single hinge') +
        ' with identical endpoint poses',
      () => {
        const world = createWorld({ dims: 3, gravity });
        const speed = (compound ? Math.PI : 2 * Math.PI) / dt;
        const hinge: MultibodyLink = { ...mass, id: 'root', type: 'revolute', speed };
        const links: MultibodyLink[] = [
          ...(compound ? [hinge] : []),
          { ...hinge, id: 'arm', center: [1, 0, 0], ...(compound && { parent: 'root' }) },
        ];
        const m = createMultibody({ gravity, links });
        const scene = createMultibodyScene(world, m, new Map([['arm', [ball]]]));
        addCollider(world, addBody(world, { type: 'static', position: [0, 1, 0] }), ball);
        const contacts = stepMultibodyScene(scene, dt, continuous);
        expect(contacts[0]!.substep!.offset).toBeCloseTo(
          ((Math.PI / 2 - 2 * Math.asin(0.05)) / (2 * Math.PI)) * dt,
          9
        );
        expect(m.velocity.reduce((a, b) => a + b, 0)).toBeCloseTo((-2 * Math.PI) / dt, 6);
      }
    );
  }
});

it('interpolates a moving target and reapplies queued loads across impact and regular splits', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = slide(world, 0, 0);
  const b = addBody(world, { type: 'kinematic-position', position: [1, 0, 0] });
  addCollider(world, b, ball);
  setKinematicTarget(world, b, [-1, 0, 0]);
  const free = addBody(world, { type: 'dynamic', ...mass, position: [0, 2, 0] });
  applyForce(world, free, [50, 0, 0]);
  const [p] = stepMultibodyScene(a, dt, { continuous: { substeps: 2 } });
  expect(p!.substep!.offset).toBeCloseTo(0.009, 9);
  expect(p!.normalImpulse).toBeCloseTo(200, 7);
  expect(a.multibody.velocity[0]).toBeCloseTo(-200, 7);
  expect(a.multibody.position[0]).toBeCloseTo(-2.2, 7);
  expect(getPosition(world, b)).toEqual([-1, 0, 0]);
  expect(getLinearVelocity(world, free)[0]).toBeCloseTo(1, 10);
  expect(world.steps).toBe(3);
  expect(world.targets).toBeUndefined();
});

it('wakes and solves a rigid stack with a fast slider and warm starts the next slice', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = slide(world, -1, 100, 0);
  const b = addBody(world, { type: 'dynamic', ...mass });
  addCollider(world, b, { ...ball, restitution: 0 });
  addCollider(world, addBody(world, { type: 'static', position: [0.1, 0, 0] }), {
    ...ball,
    restitution: 0,
  });
  sleepBody(world, b);
  const result = stepMultibodyScene(a, dt, {
    continuous: { substeps: 2 },
    coupleRigidBodies: true,
    iterations: 60,
  });
  expect(result).toHaveLength(2);
  expect(result[0]!.normalImpulse).toBeCloseTo(100, 8);
  expect(result[1]!.persisted).toBe(true);
  expect(result[1]!.normalImpulse).toBeCloseTo(0, 8);
  expect(isSleeping(world, b)).toBe(false);
  expect(getLinearVelocity(world, b)[0]).toBeCloseTo(0, 8);
  expect(a.multibody.velocity[0]).toBeCloseTo(0, 8);
});

it('rolls back a late failure including clocks, targets, controls and joint reactions', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = slide(world, -1, 100),
    b = slide(world, -2, 100);
  const rod = createMultibodySceneJoint(a, b, {
    id: 'rod',
    type: 'distance',
    length: 1,
    linkA: 'slider',
    linkB: 'slider',
  });
  const target = addBody(world, { type: 'kinematic-position' });
  addCollider(world, target, ball);
  setKinematicTarget(world, target, [0, 0, 0]);
  const free = addBody(world, { type: 'dynamic', ...mass, position: [0, 2, 0] });
  applyForce(world, free, [50, 0, 0]);
  const before = checksum(world),
    state = multibodySceneJointState(rod);
  const options = { joints: [rod], continuous: { substeps: 2, maxSubsteps: 2 } };
  expect(() => stepMultibodyScenes([a, b], dt, options)).toThrow(/budget/);
  expect(checksum(world)).toBe(before);
  expect(multibodySceneJointState(rod)).toEqual(state);
  for (const { multibody: m } of [a, b]) {
    expect(m.time).toBe(0);
    expect(m.position[0]).toBe(0);
    expect(m.velocity[0]).toBe(100);
  }
  const [p] = stepMultibodyScenes([a, b], dt, { ...options, continuous: { substeps: 2 } });
  expect(p!.normalImpulse).toBeCloseTo(400, 7);
  const { impulse, force } = multibodySceneJointState(rod);
  expect(impulse[0]).toBeCloseTo(-200, 7);
  expect(force[0]).toBeCloseTo(-200 / dt, 7);
  expect(getLinearVelocity(world, free)[0]).toBeCloseTo(1, 9);
});

it('ignores sensors, excluded pairs and inactive bodies when selecting splits', () => {
  const world = createWorld({ dims: 3, gravity });
  const a = slide(world, -1, 100);
  const inactive = addBody(world, { type: 'static' });
  addCollider(world, inactive, ball);
  setBodyEnabled(world, inactive, false);
  addCollider(world, addBody(world, { type: 'static' }), { ...ball, sensor: true });
  addCollider(world, addBody(world, { type: 'static' }), {
    ...ball,
    solverGroups: { membership: 1, filter: 0 },
  });
  addCollider(world, addBody(world, { type: 'static' }), {
    ...ball,
    collisionGroups: { membership: 1, filter: 0 },
  });
  expect(stepMultibodyScene(a, dt, { continuous: { maxSubsteps: 1 } })).toEqual([]);
  expect(a.multibody.position[0]).toBe(2);
  expect(world.steps).toBe(1);
  expect(() => stepMultibodyScene(a, dt, { continuous: { maxSubsteps: 0 } })).toThrow(
    /invalid continuous/
  );
  expect(() => stepMultibodyScene(a, dt, { continuous: { substeps: 0.5 } })).toThrow(
    /invalid continuous/
  );
});

it('sweeps non-adjacent self contacts and honors the same exclusion policy at impact', () => {
  for (const selfCollision of ['none', 'nonAdjacent'] as const) {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({
      gravity,
      links: [
        { ...slider, id: 'a', origin: [-1, 0, 0], speed: 100 },
        { ...slider, id: 'b', origin: [1, 0, 0], speed: -100 },
      ],
    });
    const scene = createMultibodyScene(
      world,
      m,
      new Map([
        ['a', [ball]],
        ['b', [ball]],
      ])
    );
    const points = stepMultibodyScene(scene, dt, { continuous: true, selfCollision });
    expect(points.length).toBe(selfCollision === 'none' ? 0 : 1);
    expect(world.steps).toBe(selfCollision === 'none' ? 1 : 2);
    expect(m.velocity[0]).toBe(selfCollision === 'none' ? 100 : -100);
  }
});

it('adapts to actual constrained velocity and integrates a bounded drive across splits', () => {
  const world = createWorld({ dims: 3, gravity });
  const m = createMultibody({
    gravity,
    links: [
      { ...slider, speed: 100, limits: [0, 0.4] },
      { ...slider, id: 'motor', drive: { target: 10, stiffness: 100, damping: 0, maxEffort: 2 } },
    ],
  });
  const scene = createMultibodyScene(world, m, new Map([['slider', [ball]]]));
  addCollider(world, addBody(world, { type: 'static', position: [0.6, 0, 0] }), ball);
  expect(stepMultibodyScene(scene, dt, { continuous: { substeps: 2, maxSubsteps: 2 } })).toEqual(
    []
  );
  expect(m.position[0]).toBeCloseTo(0.4, 8);
  expect(m.velocity[0]).toBeCloseTo(0, 8);
  expect(m.limitImpulse[0]).toBeCloseTo(-100, 8);
  expect(m.velocity[1]).toBeCloseTo(0.04, 8);
  expect(m.motorEffort[1]).toBeCloseTo(2, 8);
});

it('distinguishes a tiny closing clearance from a resting contact at zero detection margin', () => {
  const world = createWorld({ dims: 3, gravity, solver: { contactMargin: 0 } });
  const scene = slide(world, -0.1000000001, 100);
  addCollider(world, addBody(world, { type: 'static' }), ball);
  const [p] = stepMultibodyScene(scene, dt, continuous);
  expect(p!.substep!.offset).toBeGreaterThan(0);
  expect(p!.substep!.offset).toBeLessThan(1e-10);
  expect(scene.multibody.velocity[0]).toBeCloseTo(-100, 9);
});

it('tracks a rotating elbow with a counterrotating offset tool whose absolute orientation stays fixed', () => {
  const world = createWorld({ dims: 3, gravity }),
    speed = (2 * Math.PI) / dt;
  const hinge: MultibodyLink = { ...mass, type: 'revolute', id: 'root', speed, center: [1, 0, 0] };
  const child: MultibodyLink = {
    ...hinge,
    id: 'end',
    parent: 'root',
    speed: -speed,
    center: [0.35, 0, 0],
  };
  const m = createMultibody({ gravity, links: [hinge, child] });
  const scene = createMultibodyScene(
    world,
    m,
    new Map([['end', [{ ...ball, offset: [0.15, 0, 0] }]]])
  );
  addCollider(world, addBody(world, { type: 'static', position: [0.5, -1, 0] }), ball);
  const [p] = stepMultibodyScene(scene, dt, continuous);
  // Tool centre follows [0.5 + cos(w t), sin(w t), 0].
  expect(p!.substep!.offset).toBeCloseTo((1.5 * Math.PI - 2 * Math.asin(0.05)) / speed, 9);
});

it('matches elastic wall timing and the fine-step Rapier reduced joints', () => {
  // Independent Rapier JS 0.21 captures, maxCcdSubsteps 16. See MULTIBODY.md.
  for (const dims of [2, 3] as const) {
    const world = createWorld({ dims, gravity: gravity.slice(0, dims) });
    const scene = slide(world, -1, 100);
    addCollider(world, addBody(world, { type: 'static' }), {
      ...ball,
      shape:
        dims === 2
          ? { type: 'rectangle', halfExtents: [0.01, 1] }
          : { type: 'box', halfExtents: [0.01, 1, 1] },
    });
    const [p] = stepMultibodyScene(scene, dt, { continuous: { maxSubsteps: 16 } });
    expect(p!.substep!.offset).toBeCloseTo(0.0094, 9);
    const x = getPosition(world, scene.bodies.get('slider')!)[0]!,
      v = scene.multibody.velocity[0]!;
    expect(x).toBeCloseTo(-1.12, 7);
    expect(v).toBeCloseTo(-100, 8);
    expect(Math.abs(x - -1.1200006008148193)).toBeLessThan(1e-6);
  }
});

it('repeats elastic impacts in time order and counts only committed solves', () => {
  const world = createWorld({ dims: 3, gravity });
  const scene = slide(world, 0, 100);
  for (const x of [-0.35, 0.35])
    addCollider(world, addBody(world, { type: 'static', position: [x, 0, 0] }), ball);
  const points = stepMultibodyScene(scene, dt, { continuous: { maxSubsteps: 5 } });
  expect(world.steps).toBe(5);
  expect(points.length).toBe(4);
  points.forEach((point, i) => {
    expect(point.substep!.offset).toBeCloseTo(0.0025 + 0.005 * i, 8);
    expect(point.normalImpulse).toBeCloseTo(200, 7);
  });
  expect(scene.multibody.position[0]).toBeCloseTo(0, 7);
  expect(scene.multibody.velocity[0]).toBeCloseTo(100, 7);
});

it('sweeps a collider offset through a full floating-base rotation and applies angular reaction', () => {
  const world = createWorld({ dims: 3, gravity });
  const speed = (2 * Math.PI) / dt;
  const m = createMultibody({
    gravity,
    links: [],
    floatingBase: { id: 'rotor', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, speed] },
  });
  const scene = createMultibodyScene(
    world,
    m,
    new Map([['rotor', [{ ...ball, offset: [1, 0, 0] }]]])
  );
  addCollider(world, addBody(world, { type: 'static', position: [0, 1, 0] }), ball);
  const [p] = stepMultibodyScene(scene, dt, continuous);
  expect(p!.substep!.offset).toBeCloseTo((Math.PI / 2 - 2 * Math.asin(0.05)) / speed, 9);
  const arm = Math.sqrt(1 - 0.05 ** 2);
  const impulse = (2 * speed * arm) / (1 + arm * arm);
  expect(p!.normalImpulse).toBeCloseTo(impulse, 5);
  expect(m.velocity[5]).toBeCloseTo(speed - arm * impulse, 5);
});
