import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  createMultibody,
  createMultibodyScene,
  createWorld,
  drainEvents,
  forwardKinematics,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  multibodyEnergy,
  multibodyLoopState,
  setKinematicTarget,
  step,
  stepMultibodyScene,
  stepMultibodyScenes,
  type MultibodyDescriptor,
  type MultibodyLink,
  type MultibodyScene,
} from '../src/index';

const gravity = [0, 0, 0];
const mass = { mass: 2, inertia: [0.2, 0.2, 0.2] };
const slider: MultibodyLink = { ...mass, id: 'slide', type: 'prismatic', axis: [1, 0, 0] };
const ball = {
  shape: { type: 'sphere', radius: 0.5 },
  density: 1,
  contributesMass: false,
  restitution: 1,
  friction: 0,
} as const;
const disk = { ...ball, shape: { type: 'circle', radius: 0.5 } } as const;

function near(a: ArrayLike<number>, b: ArrayLike<number>) {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i]).toBeCloseTo(b[i]!, 9);
}

function slide(
  world: MultibodyScene['world'],
  x: number,
  config: Partial<MultibodyLink> = {},
  restitution = 1
) {
  const model = createMultibody({
    gravity,
    links: [{ ...slider, origin: [x, 0, 0], ...config }],
  });
  const collider = { ...(world.dims === 2 ? disk : ball), restitution };
  return createMultibodyScene(world, model, new Map([['slide', [collider]]]));
}

describe('contact between mechanisms sharing a world', () => {
  it('transfers momentum between distinct trees with repeated link IDs and advances each clock once', () => {
    const world = createWorld({ dims: 3, gravity });
    const a = slide(world, 0, { speed: 3 });
    const b = slide(world, 1, { mass: 1 });
    const free = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [0, 1, 0] });
    const scenes = [b, { ...a, selfCollision: 'none' }] as const;
    const contacts = stepMultibodyScenes(scenes, 0.01);
    expect(contacts).toHaveLength(1);
    const p = contacts[0]!;
    expect([p.sceneA, p.sceneB]).toEqual([1, 0]);
    expect([p.linkA, p.linkB]).toEqual(['slide', 'slide']);
    near(p.impulse, [4, 0, 0]);
    expect(p.normalForce).toBeCloseTo(400, 9);
    const u = a.multibody.velocity[0]!,
      v = b.multibody.velocity[0]!;
    near([u, v, 2 * u + v], [1, 4, 6]);
    expect(multibodyEnergy(a.multibody).kinetic + multibodyEnergy(b.multibody).kinetic).toBeCloseTo(
      9,
      10
    );
    near(getPosition(world, a.bodies.get('slide')!), [0.01, 0, 0]);
    near(getPosition(world, b.bodies.get('slide')!), [1.04, 0, 0]);
    near(getPosition(world, free), [0, 0.01, 0]);
    expect(world.steps).toBe(1);
    expect([world.time, a.multibody.time, b.multibody.time]).toEqual([0.01, 0.01, 0.01]);
    expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin']);
    expect(stepMultibodyScenes(scenes, 0.01)).toEqual([]);
    expect(drainEvents(world).map((e) => e.type)).toEqual(['contactEnd']);
  });

  it('solves the pair of spherical pendulums at the contact configuration', () => {
    const input = JSON.parse(
      readFileSync(new URL('../../examples/articulation-pair.json', import.meta.url), 'utf8')
    );
    // Independent first-step COM speeds in Chrono 10 NSC and Rapier 3D 0.21.
    // Rapier reports a different spin after restitution (see MULTIBODY.md).
    for (const [e, chrono, rapier] of [
      [0, [2.00000447, 1.99999106], [1.98921466, 2.02139235]],
      [0.5, [1.5, 3], [1.49994051, 2.99994063]],
      [1, [1, 4], [0.99994051, 3.99994063]],
    ] as const) {
      const world = createWorld(input.world);
      const collider = { ...input.collider, restitution: e };
      const scenes = (input.models as MultibodyDescriptor[]).map((model) =>
        createMultibodyScene(world, createMultibody(model), new Map([['bob', [collider]]]))
      );
      const [p] = stepMultibodyScenes(scenes, input.dt);
      // Inertias about the pivots are 2.2 and 1.1 kg m². The lever arms are one metre.
      near(p!.impulse, [2.2 * (1 + e), 0, 0]);
      const rates = [2 - e, 2 + 2 * e];
      for (const [i, scene] of scenes.entries()) {
        const rate = rates[i]!;
        const bob = forwardKinematics(scene.multibody)[0]!;
        near(bob.angularVelocity, [0, 0, rate]);
        const vx = bob.linearVelocity[0]!;
        expect(vx).toBeCloseTo(rate * Math.cos(rate * input.dt), 10);
        expect(Math.abs(vx - chrono[i]!)).toBeLessThan(0.00056);
        expect(Math.abs(vx - rapier[i]!)).toBeLessThan(e === 0 ? 0.022 : 0.0005);
      }
    }
  });

  it('propagates a planar load through a chain of three independent trees within a single step', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const scenes = [0, 1, 2].map((x) => slide(world, x, { mass: 1 }, 0));
    const contacts = stepMultibodyScenes(
      [{ ...scenes[0]!, efforts: [30] }, ...scenes.slice(1)],
      0.1,
      { iterations: 50 }
    );
    near(
      scenes.map((s) => s.multibody.velocity[0]!),
      [1, 1, 1]
    );
    near(
      contacts.map((c) => c.normalImpulse),
      [2, 1]
    );
    expect(world.steps).toBe(1);
  });

  it('reports the reaction from a loop transmitting an impact to an unmapped link', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({
      gravity,
      links: [
        { ...slider, speed: 2 },
        { ...slider, id: 'other', mass: 1, speed: 2 },
      ],
      loops: [{ id: 'pin', type: 'point', linkA: 'slide', linkB: 'other' }],
    });
    const a = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
    const b = slide(world, 1, { mass: 1 });
    const [p] = stepMultibodyScenes([a, b], 0.01);
    near(m.velocity, [1, 1]);
    near(b.multibody.velocity, [3]);
    near(p!.impulse, [3, 0, 0]);
    const pin = multibodyLoopState(m, 'pin');
    near(pin.impulse, [-1, 0, 0]);
    near(pin.force, [-100, 0, 0]);
  });

  it('resolves a servo on A and the upper travel stop on B in a single contact sweep', () => {
    const world = createWorld({ dims: 3, gravity });
    const a = slide(
      world,
      0,
      { drive: { target: 1, stiffness: 100, damping: 10, maxEffort: 300 } },
      0
    );
    const b = slide(world, 1, { mass: 1, limits: [0, 0.1] }, 0);
    const [p] = stepMultibodyScenes([a, b], 0.1, { iterations: 1 });
    near(a.multibody.velocity, [1]);
    near(b.multibody.velocity, [1]);
    near(a.multibody.motorEffort, [80]);
    near(p!.impulse, [6, 0, 0]);
    near(b.multibody.limitImpulse, [-5]);
  });

  it('applies the minimum impulse reaching a separation speed bounded by stops on both sides', () => {
    const world = createWorld({ dims: 3, gravity });
    const a = slide(world, 0, { limits: [0, 1] });
    const b = slide(world, 1, { mass: 100, speed: -2, limits: [-1, 0.1] });
    const [p] = stepMultibodyScenes([a, b], 0.1, { iterations: 1 });
    near(a.multibody.velocity, [0]);
    near(b.multibody.velocity, [1]);
    near(p!.impulse, [300, 0, 0]);
    near(a.multibody.limitImpulse, [300]);
    near(b.multibody.limitImpulse, [0]);
  });

  it('recognizes a joint stop felt indirectly through a closed loop during rebound', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({
      gravity,
      links: [
        { ...slider, speed: 3 },
        { ...slider, id: 'other', mass: 1, speed: 3, limits: [0, 1] },
      ],
      loops: [{ id: 'pin', type: 'point', linkA: 'slide', linkB: 'other' }],
    });
    const a = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
    const b = slide(world, 1, { mass: 1, limits: [0, 0.1] });
    const [p] = stepMultibodyScenes([a, b], 0.1, { iterations: 1 });
    near(m.velocity, [0, 0]);
    near(b.multibody.velocity, [1]);
    near(p!.impulse, [9, 0, 0]);
    near(m.limitImpulse, [0, 0]);
    near(b.multibody.limitImpulse, [-8]);
    near(multibodyLoopState(m, 'pin').impulse, [-3, 0, 0]);
  });

  for (const frictionModel of ['compression', 'cone'] as const)
    it('matches two ordinary free bodies under ' + frictionModel + ' friction', () => {
      const settings = { dims: 3, gravity, solver: { frictionModel, broadphase: 'tree' } } as const;
      const world = createWorld(settings),
        rigid = createWorld(settings);
      const collider = { ...ball, friction: 0.3 };
      const bodies = [
        { ...mass, position: [0, 1, 0], linearVelocity: [8, -2, 0] },
        { ...mass, position: [0, 0, 0], linearVelocity: [0, 0, 0] },
      ];
      const scenes = bodies.map((initial) =>
        createMultibodyScene(
          world,
          createMultibody({ gravity, links: [], floatingBase: { id: 'base', ...initial } }),
          new Map([['base', [collider]]])
        )
      );
      const handles = bodies.map((initial) => {
        const h = addBody(rigid, { type: 'dynamic', ...initial });
        addCollider(rigid, h, collider);
        return h;
      });
      step(rigid, 0.01);
      const [p] = stepMultibodyScenes(scenes, 0.01);
      for (const [i, h] of handles.entries())
        near(scenes[i]!.multibody.velocity, [
          ...getLinearVelocity(rigid, h),
          ...getAngularVelocity(rigid, h),
        ]);
      if (frictionModel === 'compression') near(p!.impulse, [0.6, -4, 0]);
    });
});

describe('shared scene ownership and rollback', () => {
  it('preserves the single-scene result and identifies an ordinary body by an absent scene index', () => {
    function impact() {
      const world = createWorld({ dims: 3, gravity });
      const scene = slide(world, 0, { speed: 3 });
      const handle = addBody(world, { type: 'dynamic', ...mass, position: [1, 0, 0] });
      addCollider(world, handle, ball);
      return scene;
    }
    const a = impact(),
      b = impact();
    const single = stepMultibodyScene(a, 0.01, { efforts: [-1], iterations: 5 });
    const shared = stepMultibodyScenes([{ ...b, efforts: [-1] }], 0.01, { iterations: 5 });
    const { sceneA, sceneB, ...point } = shared[0]!;
    expect([sceneA, sceneB]).toEqual([0, undefined]);
    expect(single).toEqual([point]);
    expect(checksum(a.world)).toEqual(checksum(b.world));
    expect(a.multibody).toEqual(b.multibody);
  });

  it('applies each self-contact policy independently, including static root ownership', () => {
    const world = createWorld({ dims: 3, gravity });
    const a = slide(world, 0, { speed: -2 });
    const b = slide(world, 1, { speed: 0 });
    const root = addBody(world, { type: 'static', position: [-1, 0, 0] });
    addCollider(world, root, ball);
    const contacts = stepMultibodyScenes(
      [
        { ...a, root, selfCollision: 'all' },
        { ...b, selfCollision: 'none' },
      ],
      0.01
    );
    expect(contacts).toHaveLength(2);
    const floor = contacts.find((p) => p.contact.bodyB === root)!;
    expect([floor.sceneA, floor.sceneB, floor.linkA, floor.linkB]).toEqual([
      0,
      0,
      'slide',
      undefined,
    ]);
    const shared = contacts.find((p) => p.sceneB === 1)!;
    expect(shared.normalImpulse).toBeGreaterThan(0);
  });

  it('rejects ambiguous ownership, incompatible worlds and invalid inputs without advancing', () => {
    const world = createWorld({ dims: 3, gravity });
    const a = slide(world, 0),
      b = slide(world, 1);
    const other = slide(createWorld({ dims: 3, gravity }), 1);
    const before = checksum(world);
    expect(() => stepMultibodyScenes([], 0.01)).toThrow(/at least one/);
    expect(() => stepMultibodyScenes([a, other], 0.01)).toThrow(/share one world/);
    expect(() => stepMultibodyScenes([a, { ...a, bodies: new Map() }], 0.01)).toThrow(/distinct/);
    expect(() => stepMultibodyScenes([a, { ...b, bodies: a.bodies }], 0.01)).toThrow(/multiple/);
    expect(() => stepMultibodyScenes([a, { ...b, efforts: [] }], 0.01)).toThrow(/efforts/);
    expect(() => stepMultibodyScenes([a, b], 0.01, { iterations: 0 })).toThrow(/iterations/);
    expect(checksum(world)).toBe(before);
    expect(a.multibody.time).toBe(0);
    expect(b.multibody.time).toBe(0);
  });

  it('restores all mechanisms, world events and pending motion if a later pose leaves the plane', () => {
    const world = createWorld({
      dims: 2,
      gravity: [0, 0],
      solver: { broadphase: 'tree', recycleContacts: true },
    });
    const a = slide(world, 0, { speed: 3 });
    const b = slide(world, 1, { mass: 1 });
    const c = slide(world, 4, { axis: [0, 0, 1], speed: 1 });
    const target = addBody(world, { type: 'kinematic-position', position: [6, 0] });
    setKinematicTarget(world, target, [7, 0]);
    const scenes = [a, b, c];
    const states = scenes.map((s) => structuredClone(s.multibody));
    const before = checksum(world);
    expect(() => stepMultibodyScenes(scenes, 0.01)).toThrow(/XY/);
    expect(checksum(world)).toBe(before);
    expect(drainEvents(world)).toEqual([]);
    expect(scenes.map((s) => s.multibody)).toEqual(states);
    c.multibody.velocity[0] = 0;
    const [p] = stepMultibodyScenes(scenes, 0.01);
    near(p!.impulse, [4, 0, 0]);
    expect(getPosition(world, target)).toEqual([7, 0]);
  });

  it('validates even the last clock before publishing earlier participants', () => {
    const world = createWorld({ dims: 3, gravity });
    const a = slide(world, 0),
      b = slide(world, 3);
    b.multibody.time = Number.MAX_VALUE;
    const before = checksum(world);
    expect(() => stepMultibodyScenes([a, b], Number.MAX_VALUE)).toThrow(/time/);
    expect(checksum(world)).toBe(before);
    expect(a.multibody.time).toBe(0);
    expect(b.multibody.time).toBe(Number.MAX_VALUE);
  });
});
