import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addJoint,
  setAxisLocks,
  sleepBody,
  isSleeping,
  addCollider,
  checksum,
  createWorld,
  createMultibody,
  createMultibodyScene,
  drainEvents,
  forwardKinematics,
  getBodyType,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  multibodyEnergy,
  setKinematicTarget,
  stepMultibodyScene,
  step,
  type MultibodyLink,
  type ColliderDescriptor,
} from '../src/index';

const gravity = [0, 0, 0];
const x = [1, 0, 0];
const mass = { mass: 2, inertia: [0.2, 0.2, 0.2] };
const slider: MultibodyLink = { ...mass, id: 'slide', type: 'prismatic', axis: x };
const ball = {
  shape: { type: 'sphere', radius: 0.5 },
  density: 1,
  contributesMass: false,
  restitution: 1,
  friction: 0,
} as const;
const disk = { ...ball, shape: { type: 'circle', radius: 0.5 } } as const;

describe('coupled reduced-coordinate collisions', () => {
  it('transfers the example impact in one step with finite effective mass and conserved energy', () => {
    const input = JSON.parse(
      readFileSync(new URL('../../examples/articulation-contact.json', import.meta.url), 'utf8')
    );
    const world = createWorld(input.world);
    const m = createMultibody(input.model);
    const scene = createMultibodyScene(
      world,
      m,
      new Map(Object.entries<ColliderDescriptor[]>(input.colliders))
    );
    const body = addBody(world, input.obstacle.body);
    addCollider(world, body, input.obstacle.collider);
    const result = stepMultibodyScene(scene, 0.01);
    expect(result).toHaveLength(1);
    const point = result[0]!;
    expect(point.linkA).toBe('slide');
    expect(point.linkB).toBeUndefined();
    expect(point.normalImpulse).toBeCloseTo(4, 10);
    expect(point.normalForce).toBeCloseTo(400, 10);
    expect(point.impulse[0]).toBeCloseTo(4, 10);
    const u = m.velocity[0]!,
      v = getLinearVelocity(world, body)[0]!;
    expect(u).toBeCloseTo(1, 10);
    expect(v).toBeCloseTo(4, 10);
    expect(2 * u + v).toBeCloseTo(6, 10);
    expect(multibodyEnergy(m).kinetic + 0.5 * v * v).toBeCloseTo(9, 10);
    const proxy = scene.bodies.get('slide')!;
    expect(getBodyType(world, proxy)).toBe('kinematic-position');
    expect(getPosition(world, proxy)[0]).toBeCloseTo(0.01, 10);
    expect(getPosition(world, body)[0]).toBeCloseTo(1.04, 10);
    expect(world.steps).toBe(1);
    expect(world.time).toBe(m.time);
    expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin']);
    expect(stepMultibodyScene(scene, 0.01)).toEqual([]);
    expect(drainEvents(world).map((e) => e.type)).toEqual(['contactEnd']);
  });
  it('uses the hinge lever arm and parallel-axis inertia against a static body', () => {
    const world = createWorld({ dims: 3, gravity });
    const shape = { ...ball, restitution: 0 };
    addCollider(world, addBody(world, { type: 'static', position: [1, -1, 0] }), shape);
    const m = createMultibody({
      gravity,
      links: [{ ...mass, id: 'arm', type: 'revolute', center: x, speed: -2 }],
    });
    const scene = createMultibodyScene(world, m, new Map([['arm', [shape]]]));
    const p = stepMultibodyScene(scene, 0.01)[0]!;
    expect(p.linkB).toBe('arm');
    expect(p.normalImpulse).toBeCloseTo(2 * (2 + 0.2), 10);
    expect(m.velocity[0]).toBeCloseTo(0, 10);
    expect(m.position[0]).toBeCloseTo(0, 10);
  });
  it('solves 2D fixed and moving obstacles with relative-speed restitution', () => {
    for (const moving of [false, true]) {
      const world = createWorld({ dims: 2, gravity: [0, 0] });
      const shape = { ...disk, restitution: 0.5 };
      const m = createMultibody({ gravity, links: [{ ...slider, speed: 3 }] });
      const scene = createMultibodyScene(world, m, new Map([['slide', [shape]]]));
      const wall = addBody(world, {
        type: moving ? 'kinematic-position' : 'static',
        position: [1, 0],
      });
      addCollider(world, wall, shape);
      if (moving) setKinematicTarget(world, wall, [0.99, 0]);
      const [contact] = stepMultibodyScene(scene, 0.01);
      expect(contact!.normalImpulse).toBeCloseTo(moving ? 12 : 9, 10);
      expect(m.velocity[0]).toBeCloseTo(moving ? -3 : -1.5, 10);
      expect(getPosition(world, wall)[0]).toBeCloseTo(moving ? 0.99 : 1, 10);
    }
  });
  it('computes the stop reaction during the collision even for a heavy projectile', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({ gravity, links: [{ ...slider, limits: [0, 1] }] });
    const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
    const b = addBody(world, {
      type: 'dynamic',
      mass: 100,
      inertia: [10, 10, 10],
      position: x,
      linearVelocity: [-2, 0, 0],
    });
    addCollider(world, b, ball);
    const result = stepMultibodyScene(scene, 0.01, { iterations: 1 });
    expect(result[0]!.normalImpulse).toBeCloseTo(400, 8);
    expect(m.limitImpulse[0]).toBeCloseTo(400, 8);
    expect(getLinearVelocity(world, b)[0]).toBeCloseTo(2, 10);
    expect(m.velocity[0]).toBeCloseTo(0, 10);
  });
  it('recomputes a bounded implicit drive as a wall arrests the mechanism', () => {
    for (const maxEffort of [30, 300]) {
      const world = createWorld({ dims: 3, gravity });
      const m = createMultibody({
        gravity,
        links: [{ ...slider, drive: { target: 1, stiffness: 100, damping: 10, maxEffort } }],
      });
      const shape = { ...ball, restitution: 0 };
      const scene = createMultibodyScene(world, m, new Map([['slide', [shape]]]));
      addCollider(world, addBody(world, { type: 'static', position: x }), shape);
      const [p] = stepMultibodyScene(scene, 0.1, { efforts: [5] });
      const motor = Math.min(100, maxEffort);
      expect(m.motorEffort[0]).toBeCloseTo(motor, 10);
      expect(p!.normalImpulse).toBeCloseTo(0.1 * (motor + 5), 10);
      expect(m.velocity[0]).toBeCloseTo(0, 10);
    }
  });
  it('cancels the shared carriage velocity for a sibling impact', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({
      gravity,
      links: [
        { ...slider, id: 'base', speed: 0.5 },
        { ...slider, id: 'a', parent: 'base', speed: 2 },
        { ...slider, id: 'b', parent: 'base', origin: x, speed: -2 },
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
    const [p] = stepMultibodyScene(scene, 0.01);
    expect([p!.linkA, p!.linkB]).toEqual(['a', 'b']);
    expect(p!.normalImpulse).toBeCloseTo(8, 10);
    const frames = forwardKinematics(m);
    expect(frames[0]!.linearVelocity[0]).toBeCloseTo(0.5, 10);
    expect(frames[1]!.linearVelocity[0]).toBeCloseTo(-1.5, 10);
    expect(frames[2]!.linearVelocity[0]).toBeCloseTo(2.5, 10);
  });
  it('filters parent and child colliders by default and allows explicit adjacent impacts', () => {
    for (const selfCollision of ['nonAdjacent', 'all', 'none'] as const) {
      const world = createWorld({ dims: 3, gravity });
      const m = createMultibody({
        gravity,
        links: [
          { ...mass, id: 'fixed', type: 'fixed' },
          { ...slider, parent: 'fixed', origin: x, speed: -2 },
        ],
      });
      const scene = createMultibodyScene(
        world,
        m,
        new Map([
          ['fixed', [ball]],
          ['slide', [ball]],
        ])
      );
      const points = stepMultibodyScene(
        scene,
        0.01,
        selfCollision === 'nonAdjacent' ? {} : { selfCollision }
      );
      expect(points.length).toBe(selfCollision === 'all' ? 1 : 0);
      expect(m.velocity[0]).toBeCloseTo(selfCollision === 'all' ? 2 : -2, 10);
    }
  });
  it('limits 3D sliding friction to the Coulomb disk and imparts spin to the floating link', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({
      gravity,
      links: [],
      floatingBase: { ...mass, id: 'ball', position: [0, 0.5, 0], linearVelocity: [3, -2, 4] },
    });
    const shape = { ...ball, friction: 0.2, restitution: 0 };
    const scene = createMultibodyScene(world, m, new Map([['ball', [shape]]]));
    addCollider(world, addBody(world, { type: 'static', position: [0, -0.5, 0] }), shape);
    const [p] = stepMultibodyScene(scene, 0.01);
    expect(p!.normalImpulse).toBeCloseTo(4, 10);
    expect(Math.hypot(p!.impulse[0]!, p!.impulse[2]!)).toBeCloseTo(0.8, 10);
    for (const [i, expected] of [2.76, 0, 3.68, 1.6, 0, -1.2].entries())
      expect(m.velocity[i]).toBeCloseTo(expected, 10);
  });
  it('reports sensors while leaving the incoming link speed unchanged', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({ gravity, links: [{ ...slider, speed: 3 }] });
    const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
    addCollider(world, addBody(world, { type: 'static', position: x }), { ...ball, sensor: true });
    expect(stepMultibodyScene(scene, 0.01)).toEqual([]);
    expect(m.velocity[0]).toBe(3);
    expect(drainEvents(world).map((e) => e.type)).toEqual(['sensorBegin']);
  });
  it('rolls back both records when the final configuration leaves an XY world', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const m = createMultibody({ gravity, links: [{ ...slider, axis: [0, 0, 1], speed: 1 }] });
    const before = checksum(world);
    expect(() =>
      createMultibodyScene(
        world,
        m,
        new Map([
          ['slide', [disk]],
          ['other', [disk]],
        ])
      )
    ).toThrow(/unknown link/);
    expect(checksum(world)).toBe(before);
    const scene = createMultibodyScene(world, m, new Map([['slide', [disk]]]));
    addBody(world, { type: 'dynamic', linearVelocity: [3, 0] });
    const saved = checksum(world);
    expect(() => stepMultibodyScene(scene, 0.01)).toThrow(/XY/);
    expect(checksum(world)).toBe(saved);
    expect(m.position[0]).toBe(0);
    expect(m.time).toBe(0);
    setKinematicTarget(world, scene.bodies.get('slide')!, [0.01, 0]);
    expect(() => stepMultibodyScene(scene, 0.01)).toThrow(/target/);
  });

  it('releases an active stop during impact and caps rebound at the opposite stop', () => {
    for (const [lower, upper, expected] of [
      [0, 1, 0],
      [-0.01, 1, -1],
      [-1, 0.01, 0],
    ] as const) {
      const world = createWorld({ dims: 3, gravity });
      const m = createMultibody({
        gravity,
        links: [{ ...slider, speed: 3, limits: [lower, upper] }],
      });
      const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
      addCollider(world, addBody(world, { type: 'static', position: x }), ball);
      const [p] = stepMultibodyScene(scene, 0.01);
      // At +1 m/s the approach is below the world's bounce threshold.
      expect(m.velocity[0]).toBeCloseTo(expected, 9);
      expect(p!.normalImpulse).toBeCloseTo(2 * (3 - expected), 9);
      expect(m.limitImpulse[0]).toBeCloseTo(0, 9);
    }
  });
  it('wakes a blocked obstacle and respects world translation locks', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({ gravity, links: [{ ...slider, speed: 3 }] });
    const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
    const b = addBody(world, { type: 'dynamic', position: x, mass: 1 });
    addCollider(world, b, ball);
    setAxisLocks(world, b, { translation: [true, false, false] });
    sleepBody(world, b);
    const [p] = stepMultibodyScene(scene, 0.01);
    expect(p!.normalImpulse).toBeCloseTo(12, 10);
    expect(m.velocity[0]).toBeCloseTo(-3, 10);
    expect(getLinearVelocity(world, b)).toEqual(gravity);
    expect(isSleeping(world, b)).toBe(false);
  });
  it('closes only the available gap inside the speculative contact margin', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({ gravity, links: [{ ...slider, speed: 3 }] });
    const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
    addCollider(world, addBody(world, { type: 'static', position: [1.01, 0, 0] }), ball);
    const [p] = stepMultibodyScene(scene, 0.01);
    expect(p!.normalImpulse).toBeCloseTo(4, 10);
    expect(m.position[0]).toBeCloseTo(0.01, 10);
    expect(drainEvents(world)).toEqual([]);
  });
  it('supports a suspended 2 kg link without drift and follows a moving surface', () => {
    const g = [0, -10, 0];
    const world = createWorld({ dims: 3, gravity: g });
    const m = createMultibody({
      gravity: g,
      links: [
        { ...slider, id: 'lift', axis: [0, 1, 0], mass: 1 },
        { ...slider, parent: 'lift', mass: 1 },
      ],
    });
    const shape = { ...ball, friction: 1, restitution: 0 };
    const scene = createMultibodyScene(world, m, new Map([['slide', [shape]]]));
    addCollider(world, addBody(world, { type: 'static', position: [0, -1, 0] }), {
      ...shape,
      shape: { type: 'box', halfExtents: [100, 0.5, 1] },
      surfaceVelocity: [1, 0, 0],
    });
    for (let i = 0; i < 100; i++) {
      const [p] = stepMultibodyScene(scene, 0.01);
      expect(p!.normalForce).toBeCloseTo(20, 7);
    }
    expect(m.position[0]).toBeCloseTo(0, 9);
    expect(m.velocity[1]).toBeCloseTo(1, 9);
  });
  it('uses the world implicit normal spring and damper for compliant link contact', () => {
    const world = createWorld({
      dims: 3,
      gravity,
      solver: { contactStiffness: 100, contactDamping: 5 },
    });
    const m = createMultibody({ gravity, links: [{ ...slider, speed: 2 }] });
    const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
    addCollider(world, addBody(world, { type: 'static', position: [0.95, 0, 0] }), ball);
    const [p] = stepMultibodyScene(scene, 0.1);
    // lambda = h [ k * depth + (h k + c) * (v - lambda/m) ]
    expect(p!.normalImpulse).toBeCloseTo(2, 9);
    expect(m.velocity[0]).toBeCloseTo(1, 9);
  });
  it('rejects external joint constraints on prescribed geometry and invalid options', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({ gravity, links: [slider] });
    const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
    expect(() => stepMultibodyScene(scene, 0.01, { iterations: 0 })).toThrow(/iterations/);
    expect(() => stepMultibodyScene(scene, 0.01, { efforts: [] })).toThrow(/efforts/);
    const a = scene.bodies.get('slide')!;
    const b = addBody(world, { type: 'dynamic', position: x });
    addJoint(world, { type: 'distance', bodyA: a, bodyB: b, anchorA: gravity, anchorB: x });
    expect(() => stepMultibodyScene(scene, 0.01)).toThrow(/world joint/);
  });

  it('includes the external inertia in an off-centre impact and replays identically', () => {
    const run = () => {
      const world = createWorld({ dims: 3, gravity });
      const m = createMultibody({ gravity, links: [{ ...slider, speed: 3 }] });
      const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
      const b = addBody(world, {
        type: 'dynamic',
        mass: 1,
        inertia: [0.5, 0.5, 0.5],
        position: [1, -0.5, 0],
      });
      addCollider(world, b, { ...ball, offset: [0, 0.5, 0] });
      const [p] = stepMultibodyScene(scene, 0.01);
      const v = getLinearVelocity(world, b)[0]!,
        spin = getAngularVelocity(world, b)[2]!;
      expect(p!.normalImpulse).toBeCloseTo(3, 10);
      expect(v).toBeCloseTo(3, 10);
      expect(spin).toBeCloseTo(-3, 10);
      expect(m.velocity[0]).toBeCloseTo(1.5, 10);
      expect(multibodyEnergy(m).kinetic + 0.5 * v * v + 0.25 * spin * spin).toBeCloseTo(9, 10);
      return [checksum(world), m.position, m.velocity, p];
    };
    expect(run()).toEqual(run());
  });
  it('reduces rolling and spinning using bounded angular impulses', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({
      gravity,
      links: [],
      floatingBase: {
        ...mass,
        id: 'ball',
        position: [0, 0.5, 0],
        linearVelocity: [0, -2, 0],
        angularVelocity: [5, 5, 0],
      },
    });
    const shape = { ...ball, rollingFriction: 0.1, spinningFriction: 0.05, restitution: 0 };
    const scene = createMultibodyScene(world, m, new Map([['ball', [shape]]]));
    addCollider(world, addBody(world, { type: 'static', position: [0, -0.5, 0] }), shape);
    const [p] = stepMultibodyScene(scene, 0.01);
    expect(p!.angularImpulse[0]).toBeCloseTo(0.4, 10);
    expect(p!.angularImpulse[1]).toBeCloseTo(0.2, 10);
    expect(m.velocity[3]).toBeCloseTo(3, 10);
    expect(m.velocity[4]).toBeCloseTo(4, 10);
  });
});

describe('world solver options in articulated scenes', () => {
  for (const frictionModel of ['compression', 'cone'] as const)
    it('matches the rigid ' + frictionModel + ' response for a free base', () => {
      const settings = { dims: 3, gravity, solver: { frictionModel, broadphase: 'tree' } } as const;
      const world = createWorld(settings),
        rigid = createWorld(settings);
      const shape = { ...ball, friction: 0.3 };
      const initial = { ...mass, position: [0, 1, 0], linearVelocity: [8, -2, 0] };
      for (const w of [world, rigid]) addCollider(w, addBody(w, { type: 'static' }), shape);
      const m = createMultibody({ gravity, links: [], floatingBase: { id: 'link', ...initial } });
      const scene = createMultibodyScene(world, m, new Map([['link', [shape]]]));
      const h = addBody(rigid, { type: 'dynamic', ...initial });
      addCollider(rigid, h, shape);
      step(rigid, 0.01);
      const [pt] = stepMultibodyScene(scene, 0.01);
      const equivalent = [...getLinearVelocity(rigid, h), ...getAngularVelocity(rigid, h)];
      for (const [i, value] of equivalent.entries()) expect(m.velocity[i]).toBeCloseTo(value, 10);
      if (frictionModel === 'compression') {
        expect(pt!.normalImpulse).toBeCloseTo(8, 10);
        expect(pt!.impulse[0]).toBeCloseTo(-1.2, 10);
      } else {
        expect(pt!.normalImpulse).toBeGreaterThan(9);
        expect(pt!.impulse[0]).toBeCloseTo(-0.3 * pt!.normalImpulse, 10);
      }
    });
  it('preserves each compression impulse when neighbouring points rebound unevenly', () => {
    const simulate = (bounce: boolean) => {
      const world = createWorld({
        dims: 2,
        gravity: [0, 0],
        solver: { frictionModel: 'compression', iterations: 100 },
      });
      const m = createMultibody({
        gravity,
        links: [],
        floatingBase: {
          id: 'link',
          ...mass,
          inertia: [4, 4, 4],
          position: [0, 2.25, 0],
          linearVelocity: [10, -3, 0],
        },
      });
      const scene = createMultibodyScene(
        world,
        m,
        new Map<string, ColliderDescriptor[]>([
          [
            'link',
            [
              {
                shape: { type: 'roundedRectangle', halfExtents: [1, 2], borderRadius: 0.25 },
                friction: 0.1,
                density: 1,
                restitution: 0,
              },
            ],
          ],
        ])
      );
      for (const sign of [-1, 1])
        addCollider(world, addBody(world, { type: 'static', position: [0.5 * sign, -0.25] }), {
          shape: { type: 'circle', radius: 0.25 },
          density: 1,
          friction: 0.1,
          restitution: bounce ? (sign < 0 ? 0.95 : 0.1) : 0,
        });
      return stepMultibodyScene(scene, 1 / 120);
    };
    const compressed = simulate(false),
      rebounded = simulate(true);
    expect(rebounded).toHaveLength(2);
    for (const [i, point] of rebounded.entries()) {
      expect(compressed[i]!.normalImpulse).toBeGreaterThan(0);
      expect(point.normalImpulse).toBeGreaterThanOrEqual(compressed[i]!.normalImpulse - 1e-10);
      expect(point.impulse[0]).toBeCloseTo(compressed[i]!.impulse[0]!, 10);
    }
  });
  for (const broadphase of ['sweep', 'tree'] as const)
    it('keeps inactive neighbours asleep and filters recycled geometry with ' + broadphase, () => {
      const world = createWorld({
        dims: 3,
        gravity,
        solver: { broadphase, recycleContacts: true, warmStart: true },
      });
      const m = createMultibody({
        gravity,
        links: [slider, { ...slider, id: 'other', origin: [0, 1, 0] }],
      });
      const scene = createMultibodyScene(
        world,
        m,
        new Map([
          ['slide', [ball]],
          ['other', [ball]],
        ])
      );
      const body = addBody(world, { type: 'dynamic', position: [1.019, 0, 0], mass: 1 });
      addCollider(world, body, ball);
      sleepBody(world, body);
      addCollider(world, addBody(world, { type: 'static', position: [-1, 0, 0] }), {
        ...ball,
        solverGroups: { membership: 1, filter: 0 },
      });
      addCollider(world, addBody(world, { type: 'static', position: [0, -1, 0] }), {
        ...ball,
        collisionGroups: { membership: 1, filter: 0 },
      });
      addCollider(world, addBody(world, { type: 'dynamic', position: [5, 0, 0], mass: 1 }), ball);
      addCollider(world, addBody(world, { type: 'static', position: [6, 0, 0] }), ball);
      drainEvents(world);
      expect(stepMultibodyScene(scene, 0.01, { selfCollision: 'none' })).toHaveLength(1);
      expect(isSleeping(world, body)).toBe(true);
      expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin', 'contactBegin']);
      expect(world.solver.cache.size).toBe(1);
      expect(world.solver.manifolds!.size).toBe(4);
      expect(stepMultibodyScene(scene, 0.01)).toHaveLength(2);
      expect(isSleeping(world, body)).toBe(true);
      expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin']);
      m.velocity[0] = 3;
      const [impact] = stepMultibodyScene(scene, 0.01, { selfCollision: 'none' });
      expect(impact!.normalImpulse).toBeGreaterThan(0);
      expect(isSleeping(world, body)).toBe(false);
      expect(getLinearVelocity(world, body)[0]).toBeGreaterThan(0);
      expect(getBodyType(world, scene.bodies.get('slide')!)).toBe('kinematic-position');
    });
  it('restores caches and pending motion after an invalid final step', () => {
    const world = createWorld({
      dims: 2,
      gravity: [0, 0],
      solver: { broadphase: 'tree', recycleContacts: true },
    });
    const m = createMultibody({ gravity, links: [{ ...slider, axis: [0, 0, 1] }] });
    const scene = createMultibodyScene(world, m, new Map([['slide', [disk]]]));
    const target = addBody(world, { type: 'kinematic-position', position: [1, 0] });
    addCollider(world, target, disk);
    stepMultibodyScene(scene, 0.01);
    setKinematicTarget(world, target, [2, 0]);
    const before = checksum(world);
    m.velocity[0] = 1;
    expect(() => stepMultibodyScene(scene, 0.01)).toThrow(/XY/);
    expect(checksum(world)).toBe(before);
    m.velocity[0] = 0;
    stepMultibodyScene(scene, 0.01);
    expect(getPosition(world, target)).toEqual([2, 0]);
  });
});
