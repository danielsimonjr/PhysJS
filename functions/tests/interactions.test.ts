import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  colliderAabb,
  createScenario,
  createWasmStepper,
  createWorld,
  drainEvents,
  findContacts,
  getCollider,
  getLinearVelocity,
  getMass,
  getPosition,
  isSleeping,
  loadScenario,
  pointQuery,
  raycast,
  removeBody,
  removeCollider,
  restore,
  serializeScenario,
  setPosition,
  snapshot,
  step,
  principalCompound,
  addColliders,
  removeColliders,
  setColliderEnabled,
  setCollisionGroups,
  setSensor,
  setSolverGroups,
} from '../src/index';

const sphere = { shape: { type: 'sphere', radius: 1 }, density: 1 } as const;
const circle = { shape: { type: 'circle', radius: 1 }, density: 1 } as const;
const stop = { membership: 1, filter: 0 };

function pair() {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const support = addBody(world, { type: 'static' });
  const body = addBody(world, { type: 'dynamic', position: [1.5, 0], linearVelocity: [-1, 0] });
  const wall = addCollider(world, support, circle);
  const ball = addCollider(world, body, circle);
  return { world, support, body, wall, ball };
}

describe('sensor pairs and collision masks', () => {
  for (const advance of [step, createWasmStepper()]) {
    it('detects actual overlaps without applying impulses, replays and ends on removal', () => {
      const { world, support, body, wall, ball } = pair();
      setSensor(world, wall, true);
      advance(world, 0.1);
      expect(drainEvents(world)).toEqual([
        { type: 'sensorBegin', colliderA: wall, colliderB: ball, bodyA: support, bodyB: body },
      ]);
      expect(getLinearVelocity(world, body)).toEqual([-1, 0]);
      expect(world.solver.cache.size).toBe(0);
      const saved = snapshot(world);
      advance(world, 0.1);
      expect(drainEvents(world)).toHaveLength(0);
      removeBody(world, support);
      advance(world, 0.1);
      expect(drainEvents(world).map((x) => x.type)).toEqual(['sensorEnd']);
      const end = checksum(world);
      restore(world, saved);
      advance(world, 0.1);
      removeBody(world, support);
      advance(world, 0.1);
      expect(drainEvents(world).map((x) => x.type)).toEqual(['sensorEnd']);
      expect(checksum(world)).toBe(end);
    });
  }

  it('contacts, toggles sensor mode, disables, re-enables, then separates', () => {
    const { world, body, wall } = pair();
    setSolverGroups(world, wall, stop);
    const events = () => {
      step(world, 0.01);
      return drainEvents(world).map((x) => x.type);
    };
    expect(events()).toEqual(['contactBegin']);
    expect(getPosition(world, body)[0]).toBeCloseTo(1.49);
    setSensor(world, wall, true);
    expect(events()).toEqual(['contactEnd', 'sensorBegin']);
    setColliderEnabled(world, wall, false);
    expect(events()).toEqual(['sensorEnd']);
    expect(findContacts(world)).toHaveLength(0);
    setColliderEnabled(world, wall, true);
    expect(events()).toEqual(['sensorBegin']);
    setPosition(world, body, [3, 0]);
    expect(events()).toEqual(['sensorEnd']);
  });

  it('filters before narrowphase in both directions including the high bit', () => {
    const { world, wall, ball } = pair();
    setCollisionGroups(world, wall, { membership: 0x80000000, filter: 2 });
    const input = { membership: 2, filter: 1 };
    setCollisionGroups(world, ball, input);
    input.filter = 0x80000000;
    expect(findContacts(world)).toHaveLength(0);
    setCollisionGroups(world, ball, input);
    expect(findContacts(world)).toHaveLength(1);
    setCollisionGroups(world, wall, { membership: 0x80000000, filter: 1 });
    expect(findContacts(world)).toHaveLength(0);
    for (const filter of [-1, 4294967296, 1.5, NaN])
      expect(() => setSolverGroups(world, wall, { membership: 2, filter })).toThrow();
    setCollisionGroups(world, wall, { membership: 0x80000000, filter: 2 });
    step(world, 0.01);
    expect(world.solver.cache.size).toBe(1);
    setSolverGroups(world, wall, stop);
    step(world, 0.01);
    expect(world.solver.cache.size).toBe(0);
  });

  it('detects kinematic overlaps with static sensors and keeps sleepers asleep', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const sleeper = addBody(world, { type: 'dynamic' });
    addCollider(world, sleeper, sphere);
    for (let i = 0; i < 120; i++) step(world, 1 / 60);
    expect(isSleeping(world, sleeper)).toBe(true);
    drainEvents(world);
    const fixed = addBody(world, { type: 'static', position: [3, 0, 0] });
    const moving = addBody(world, {
      type: 'kinematic-velocity',
      position: [1.5, 0, 0],
      linearVelocity: [0.1, 0, 0],
    });
    addCollider(world, fixed, sphere);
    addCollider(world, moving, { ...sphere, sensor: true });
    step(world, 0.1);
    expect(isSleeping(world, sleeper)).toBe(true);
    expect(drainEvents(world).map((x) => x.type)).toEqual(['sensorBegin', 'sensorBegin']);
  });

  it('wakes sleeping bodies when their support is disabled', () => {
    const world = createWorld({ dims: 3 });
    const wall = addCollider(world, addBody(world, { type: 'static' }), sphere);
    const b = addBody(world, { type: 'dynamic', position: [0, 2, 0] });
    addCollider(world, b, sphere);
    for (let i = 0; i < 180; i++) step(world, 1 / 60);
    expect(isSleeping(world, b)).toBe(true);
    setColliderEnabled(world, wall, false);
    step(world, 1 / 60);
    expect(isSleeping(world, b)).toBe(false);
    expect(getLinearVelocity(world, b)[1]).toBeLessThan(0);
  });
});

describe('compound poses and mass', () => {
  it('shifts inertia by the parallel axis theorem and validates atomically', () => {
    const world = createWorld({ dims: 3 });
    const body = addBody(world, { type: 'dynamic' });
    const left = { ...sphere, offset: [-3, 0, 0] };
    const before = checksum(world);
    expect(() => addCollider(world, body, left)).toThrow(/centre/);
    expect(checksum(world)).toBe(before);
    const parts = addColliders(world, body, [left, { ...sphere, offset: [3, 0, 0] }]);
    const mass = (8 * Math.PI) / 3;
    expect(getMass(world, body)).toBeCloseTo(mass, 10);
    const inertia = world.bodies.fields.inertia;
    expect(inertia[0]).toBeCloseTo(0.4 * mass, 10);
    expect(inertia[1]).toBeCloseTo(9.4 * mass, 10);
    expect(inertia[2]).toBeCloseTo(9.4 * mass, 10);
    const full = checksum(world);
    expect(() => removeCollider(world, parts[0]!)).toThrow(/centre/);
    expect(checksum(world)).toBe(full);
    removeColliders(world, parts);
    expect(getMass(world, body)).toBe(Infinity);
  });

  it('rotates the inertia tensor and rejects non-principal mass configurations', () => {
    const world = createWorld({ dims: 3 });
    const body = addBody(world, { type: 'dynamic' });
    const box = { shape: { type: 'box', halfExtents: [1, 2, 3] }, density: 1 } as const;
    const q = Math.PI / 8;
    expect(() =>
      addCollider(world, body, { ...box, rotation: [Math.cos(q), 0, 0, Math.sin(q)] })
    ).toThrow(/principal/);
    addCollider(world, body, { ...box, rotation: [1, 0, 0, 1] });
    expect(world.bodies.fields.inertia[0]).toBeCloseTo(160, 10);
    expect(world.bodies.fields.inertia[1]).toBeCloseTo(208, 10);
    expect(world.bodies.fields.inertia[2]).toBeCloseTo(80, 10);
  });

  it('composes parent and local transforms and retains explicit mass with a massless fixture', () => {
    const world = createWorld({ dims: 2 });
    const b = addBody(world, {
      type: 'dynamic',
      mass: 12,
      inertia: [1],
      position: [1, 2],
      rotation: [Math.PI / 2],
    });
    const h = addCollider(world, b, {
      shape: { type: 'rectangle', halfExtents: [2, 0.5] },
      density: 1,
      contributesMass: false,
      offset: [3, 0],
      rotation: [Math.PI / 2],
    });
    const box = colliderAabb(world, getCollider(world, h)!);
    expect(box.min[0]).toBeCloseTo(-1, 10);
    expect(box.min[1]).toBeCloseTo(4.5, 10);
    expect(box.max[0]).toBeCloseTo(3, 10);
    expect(box.max[1]).toBeCloseTo(5.5, 10);
    expect(pointQuery(world, [2, 5])).toEqual([h]);
    expect(raycast(world, [-4, 5], [1, 0])?.distance).toBeCloseTo(3, 10);
    setColliderEnabled(world, h, false);
    expect(pointQuery(world, [2, 5])).toEqual([]);
    expect(getMass(world, b)).toBe(12);
    removeCollider(world, h);
    expect(getMass(world, b)).toBe(12);
  });

  it('supports compounds and sensor masks in both scenario encodings', () => {
    const { world, scenario } = createScenario({
      version: 1,
      world: { dims: 2 },
      assets: [
        {
          id: 'wheel',
          body: { type: 'dynamic' },
          colliders: [
            { ...circle, offset: [1, 0], sensor: true, collisionGroups: stop },
            { ...circle, offset: [-1, 0], enabled: false },
          ],
        },
      ],
      instances: [{ id: 'w', asset: 'wheel' }],
    });
    expect(world.bodies.fields.inertia[2]).toBeCloseTo(3 * Math.PI, 10);
    for (const format of ['json', 'yaml'] as const)
      expect(checksum(loadScenario(serializeScenario(scenario, format), format).world)).toBe(
        checksum(world)
      );
  });
});

it('fits an asymmetric compound without moving its surfaces or including optical sensors in mass', () => {
  const world = createWorld({ dims: 3 });
  const frame = principalCompound(world, [
    { ...sphere, offset: [-1, 2, 0] },
    { ...sphere, density: 3, offset: [3, 6, 1] },
    { ...sphere, offset: [7, 8, 2], sensor: true, contributesMass: false },
  ]);
  expect(frame.position).toEqual([2, 5, 0.75]);
  const body = addBody(world, {
    type: 'dynamic',
    position: frame.position,
    rotation: frame.rotation,
  });
  const handles = addColliders(world, body, frame.colliders);
  expect(getMass(world, body)).toBeCloseTo((16 * Math.PI) / 3, 10);
  expect(pointQuery(world, [-1, 2, 0])).toEqual([handles[0]!]);
  expect(pointQuery(world, [7, 8, 2])).toEqual([handles[2]!]);
  const first = world.bodies.fields.inertia;
  expect(first[0]).toBeCloseTo(getMass(world, body) * 0.4, 10);
  expect(first[1]).toBeCloseTo(first[2]!, 10);
});
it('re-centers 2D assets while retaining planar angles', () => {
  const world = createWorld({ dims: 2 });
  const frame = principalCompound(world, [
    { ...circle, offset: [4, 3] },
    { ...circle, offset: [8, 5] },
  ]);
  expect(frame.position).toEqual([6, 4]);
  expect(frame.rotation).toEqual([0]);
  expect(frame.colliders.map((c) => c.offset)).toEqual([
    [-2, -1],
    [2, 1],
  ]);
});
