import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  createMultibody,
  createMultibodyScene,
  createWorld,
  drainEvents,
  getAngularVelocity,
  getLinearVelocity,
  multibodyLoopState,
  setAxisLocks,
  stepMultibodyScene,
  stepMultibodyScenes,
  worldCounters,
  type MultibodyLink,
  type MultibodyScene,
} from '../src/index';

const gravity = [0, 0, 0];
const ball = {
  shape: { type: 'sphere', radius: 0.5 },
  density: 1,
  contributesMass: false,
  restitution: 0,
  friction: 0,
  hitSpeedThreshold: 1,
  contactForceThreshold: 10,
} as const;
const slide: MultibodyLink = {
  id: 'slide',
  type: 'prismatic',
  axis: [1, 0, 0],
  mass: 1,
  inertia: [1, 1, 1],
};

function slider(world: MultibodyScene['world'], x: number, speed: number) {
  const model = createMultibody({
    gravity,
    links: [{ ...slide, origin: [x, 0, 0], speed }],
  });
  return createMultibodyScene(world, model, new Map([['slide', [ball]]]));
}

it('transmits a slider impact through a closed loop to an angularly locked tilted body', () => {
  const world = createWorld({ dims: 3, gravity, integrator: 'angular-momentum' });
  const driver = slider(world, -1, 4);
  const m = createMultibody({
    gravity,
    links: [
      { ...slide, mass: 2 },
      { ...slide, id: 'payload' },
    ],
    loops: [{ id: 'pin', type: 'point', linkA: 'slide', linkB: 'payload' }],
  });
  const carriage = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
  const rotor = addBody(world, {
    type: 'dynamic',
    mass: 2,
    inertia: [2, 3, 4],
    position: [1, -1, -1],
    rotation: [Math.cos(Math.PI / 8), Math.sin(Math.PI / 8), 0, 0],
  });
  addCollider(world, rotor, { ...ball, offset: [0, Math.SQRT2, 0] });
  setAxisLocks(world, rotor, { rotation: [true, true, false] });
  const points = stepMultibodyScenes([driver, carriage], 0.01, { iterations: 40 });
  // A unit +X impulse creates torque [0, 1, -1]. The lock eliminates Y
  // before rotating into the principal axes and after rotating back.
  const inverseZ = (1 / 3 + 1 / 4) / 2;
  const inversePoint = 1 / 2 + inverseZ;
  const speed = 4 / (1 + 3 + 1 / inversePoint);
  const impulse = speed / inversePoint;
  expect(driver.multibody.velocity[0]).toBeCloseTo(speed, 10);
  for (const u of m.velocity) expect(u).toBeCloseTo(speed, 10);
  expect(multibodyLoopState(m, 'pin').impulse[0]).toBeCloseTo(speed, 10);
  expect(getLinearVelocity(world, rotor)[0]).toBeCloseTo(impulse / 2, 10);
  const spin = getAngularVelocity(world, rotor);
  expect(spin.slice(0, 2)).toEqual([0, 0]);
  expect(spin[2]).toBeCloseTo(-inverseZ * impulse, 10);
  expect(points).toHaveLength(2);
  expect(points.find((p) => p.contact.bodyB === rotor)!.normalImpulse).toBeCloseTo(impulse, 10);
  // The second pair initially has zero relative speed, but later carries force.
  const reports = drainEvents(world);
  const hits = reports.filter((e) => e.type === 'hit');
  expect(hits).toHaveLength(1);
  expect(hits[0]!.approachSpeed).toBeCloseTo(4, 10);
  expect(hits[0]!.normalImpulse).toBeCloseTo(4 - speed, 10);
  const forces = reports.filter((e) => e.type === 'contactForce');
  expect(forces).toHaveLength(2);
  expect(forces.find((e) => e.bodyB === rotor)!.totalForce[0]).toBeCloseTo(100 * impulse, 8);
});

it('shares the warm cache and suppresses stale reports after the last responsive axis locks', () => {
  const world = createWorld({
    dims: 3,
    gravity,
    solver: { warmStart: true, broadphase: 'tree', recycleContacts: true },
  });
  const pair = [slider(world, 0, 3), slider(world, 1, 0)];
  const rotor = addBody(world, {
    type: 'dynamic',
    mass: 1,
    inertia: [1, 1, 1],
    position: [4, 0, 0],
    angularVelocity: [0, 0, -3],
  });
  addCollider(world, rotor, { ...ball, offset: [0, 1, 0] });
  addCollider(world, addBody(world, { type: 'static', position: [5, 1, 0] }), ball);
  const translation = [true, true, true];
  setAxisLocks(world, rotor, { translation, rotation: [true, true, false] });
  stepMultibodyScenes(pair, 0.01);
  expect(worldCounters(world).cachedPoints).toBe(2);
  const reports = drainEvents(world);
  expect(reports.filter((e) => e.type === 'hit')).toHaveLength(2);
  const forces = reports.filter((e) => e.type === 'contactForce');
  expect(forces).toHaveLength(2);
  expect(forces.find((e) => e.bodyA === rotor)!.totalForceMagnitude).toBeCloseTo(300, 9);
  setAxisLocks(world, rotor, { translation, rotation: [false, false, true] });
  expect(worldCounters(world).cachedPoints).toBe(1); // Only the unaffected link pair.
  const [p] = stepMultibodyScenes([{ ...pair[0]!, efforts: [40] }, pair[1]!], 0.01);
  expect(p!.persisted).toBe(true);
  expect(p!.normalImpulse).toBeCloseTo(0.2, 10);
  expect(worldCounters(world).cachedPoints).toBe(2);
  expect(getAngularVelocity(world, rotor)).toEqual([0, 0, 0]);
  const fresh = drainEvents(world);
  expect(fresh.map((e) => e.type)).toEqual(['contactForce']);
  if (fresh[0]?.type !== 'contactForce') throw new Error('missing load');
  expect(fresh[0].bodyA).toBe(pair[0]!.bodies.get('slide')!);
  expect(fresh[0].totalForceMagnitude).toBeCloseTo(20, 9);
});

it('reports a single-scene compression rebound and rolls back reports on failed publication', () => {
  const world = createWorld({ dims: 2, gravity: [0, 0], solver: { frictionModel: 'compression' } });
  const m = createMultibody({ gravity, links: [{ ...slide, speed: 3, mass: 2 }] });
  const elastic = { ...ball, shape: { type: 'circle', radius: 0.5 }, restitution: 1 } as const;
  const scene = createMultibodyScene(world, m, new Map([['slide', [elastic]]]));
  const rotor = addBody(world, { type: 'dynamic', mass: 2, inertia: [2], position: [1, -1] });
  setAxisLocks(world, rotor, { translation: [false, true], rotation: [false] });
  addCollider(world, rotor, { ...elastic, offset: [0, 1] });
  const invalid = createMultibodyScene(
    world,
    createMultibody({
      gravity,
      links: [{ ...slide, origin: [8, 0, 0], axis: [0, 0, 1], speed: 1 }],
    }),
    new Map([['slide', [elastic]]])
  );
  const before = checksum(world);
  expect(() => stepMultibodyScenes([scene, invalid], 0.01)).toThrow(/XY/);
  expect(checksum(world)).toBe(before);
  expect(drainEvents(world)).toEqual([]);
  const [p] = stepMultibodyScene(scene, 0.01);
  expect(p!.normalImpulse).toBeCloseTo(4, 10);
  const reports = drainEvents(world);
  expect(reports.map((e) => e.type)).toEqual(['contactBegin', 'hit', 'contactForce']);
  const hit = reports[1],
    force = reports[2];
  if (hit?.type !== 'hit' || force?.type !== 'contactForce') throw new Error('missing impact');
  expect(hit.approachSpeed).toBeCloseTo(3, 10);
  expect(hit.normalImpulse).toBeCloseTo(4, 10);
  expect(force.totalForce[0]).toBeCloseTo(400, 9);
});
