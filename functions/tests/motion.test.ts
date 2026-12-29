import { quaternionRotate, quaternionConjugate } from '@danielsimonjr/mathts-functions';
import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  setAxisLocks,
  applyForce,
  applyImpulse,
  applyForceAtPoint,
  applyAngularImpulse,
  applyDrag,
  applyBuoyancy,
  explode,
  getPosition,
  getLinearVelocity,
  getAngularVelocity,
  getRotation,
  velocityAtPoint,
  worldPoint,
  localPoint,
  createWorld,
  createWasmStepper,
  step,
  setKinematicTarget,
  snapshot,
  restore,
  checksum,
  stepContinuous,
  shapeCast,
  raycastAll,
  queryAabb,
  projectPoint,
  pointQuery,
  moveCharacter,
  applyRayWheel,
  frustumHull,
  getMass,
  type World,
} from '../src/index';

function wall(w: World, x: number, sensor = false) {
  const b = addBody(w, { type: 'static', position: [x, 0] });
  return addCollider(w, b, {
    shape: { type: 'rectangle', halfExtents: [0.1, 5] },
    sensor,
    density: 1,
  });
}
const circle = { type: 'circle', radius: 0.25 } as const;

it('filters and sorts queries and advances convex casts up to a separating plane', () => {
  const w = createWorld({ dims: 2 });
  const far = wall(w, 4),
    near = wall(w, 2),
    sensor = wall(w, 1, true);
  expect(raycastAll(w, [0, 0], [1, 0]).map((h) => h.collider)).toEqual([sensor, near, far]);
  expect(queryAabb(w, [0, -1], [3, 1], { excludeSensors: true })).toEqual([near]);
  expect(pointQuery(w, [2, 0], { excludeCollider: near })).toEqual([]);
  expect(projectPoint(w, [0, 0], { excludeSensors: true })!.distance).toBeCloseTo(1.9);
  expect(projectPoint(w, [2, 0])!.inside).toBe(true);
  const hit = shapeCast(w, circle, [0, 0], [10, 0], { excludeSensors: true })!;
  expect(hit.distance).toBeCloseTo(1.65, 7);
  expect(hit.normal[0]).toBeCloseTo(-1, 7);
  expect(shapeCast(w, circle, [0, 0], [-1, 0])).toBeUndefined();
  expect(shapeCast(w, circle, [2, 0], [0, 0])!.initialOverlap).toBe(true);
  expect(shapeCast(w, circle, [0, 0], [1, 0], { types: ['dynamic'] })).toBeUndefined();
});

it('slides a character along a wall and snaps to the walkable floor', () => {
  const w = createWorld({ dims: 2 });
  wall(w, 2);
  const floor = addBody(w, { type: 'static', position: [0, -1] });
  addCollider(w, floor, { shape: { type: 'rectangle', halfExtents: [10, 1] }, density: 1 });
  const move = moveCharacter(w, circle, [0, 1], [3, -0.5], { skin: 0.01, snapToGround: 0.5 });
  expect(move.position[0]).toBeCloseTo(1.64, 5);
  expect(move.position[1]).toBeCloseTo(0.26, 5);
  expect(move.grounded).toBe(true);
});

it('transforms points and applies angular and linear impulses in the plane', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const b = addBody(w, {
    type: 'dynamic',
    mass: 2,
    inertia: [4],
    rotation: [Math.PI / 2],
    position: [2, 0],
  });
  const point = worldPoint(w, b, [1, 0]);
  expect(point[1]).toBeCloseTo(1);
  expect(localPoint(w, b, point)[0]).toBeCloseTo(1);
  applyImpulse(w, b, [4, 0], point);
  expect(getAngularVelocity(w, b)[0]).toBeCloseTo(-1);
  expect(velocityAtPoint(w, b, point)[0]).toBeCloseTo(3);
  applyAngularImpulse(w, b, [4]);
  applyForceAtPoint(w, b, [4, 0], point);
  step(w, 0.5);
  expect(getLinearVelocity(w, b)[0]).toBeCloseTo(3);
  expect(getAngularVelocity(w, b)[0]).toBeCloseTo(-0.5);
});

it('replays kinematic targets and clears them on restore and after a step', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'kinematic-position' });
  const before = snapshot(w);
  setKinematicTarget(w, b, [5, 2], [1]);
  const after = snapshot(w);
  restore(w, before);
  step(w, 0.1);
  expect(getPosition(w, b)).toEqual([0, 0]);
  restore(w, after);
  createWasmStepper()(w, 0.1);
  expect(getPosition(w, b)).toEqual([5, 2]);
  expect(getRotation(w, b)[0]).toBeCloseTo(1);
  expect(getLinearVelocity(w, b)).toEqual([0, 0]);
  expect(w.targets).toBeUndefined();
});

it('prevents fast crossing, rolls back exhausted budgets and preserves loads across substeps', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const b = addBody(w, { type: 'dynamic', linearVelocity: [1000, 0] });
  addCollider(w, b, { shape: circle, density: 1 });
  wall(w, 5);
  const before = checksum(w);
  expect(() => stepContinuous(w, 0.01, { maxSubsteps: 1 })).toThrow();
  expect(checksum(w)).toBe(before);
  expect(stepContinuous(w, 0.01)).toBe(2);
  expect(getPosition(w, b)[0]).toBeCloseTo(4.65, 5);
  expect(Math.abs(getLinearVelocity(w, b)[0]!)).toBeLessThan(1e-5);
  const c = addBody(w, { type: 'dynamic', mass: 2, position: [0, 10] });
  applyForceAtPoint(w, c, [0, 4], [0, 10]);
  stepContinuous(w, 0.25, { substeps: 4, advance: createWasmStepper() });
  expect(getLinearVelocity(w, c)[1]).toBeCloseTo(0.5, 8);
});

it('supports hull mass, support queries and clipping rays', () => {
  const w = createWorld({ dims: 3 });
  const b = addBody(w, { type: 'dynamic' });
  addCollider(w, b, { shape: frustumHull(1, 1, 2, 4), density: 2 });
  expect(getMass(w, b)).toBeCloseTo(8);
  expect(raycastAll(w, [0, 4, 0], [0, -1, 0])[0]!.distance).toBeCloseTo(3);
  expect(pointQuery(w, [0, 0, 0])).toHaveLength(1);
  expect(pointQuery(w, [2, 0, 0])).toHaveLength(0);
  expect(
    shapeCast(w, { type: 'sphere', radius: 0.2 }, [0, 4, 0], [0, -5, 0])!.distance
  ).toBeCloseTo(2.8, 6);
});

it('limits tyre forces and applies drag, hydrostatic lift and attenuated radial impulse', () => {
  const w = createWorld({ dims: 3, gravity: [0, -10, 0] });
  const b = addBody(w, { type: 'dynamic', position: [0, 1, 0], mass: 10 });
  const floor = addBody(w, { type: 'static', position: [0, -1, 0] });
  addCollider(w, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
  const contact = applyRayWheel(w, b, {
    anchor: [0, 0, 0],
    direction: [0, -1, 0],
    forward: [1, 0, 0],
    radius: 0.25,
    restLength: 1,
    stiffness: 400,
    damping: 10,
    friction: 0.5,
    cornering: 20,
    drive: 100,
  })!;
  expect(contact.force).toEqual([50, 100, 0]);
  step(w, 0.1);
  expect(getLinearVelocity(w, b)[0]).toBeCloseTo(0.5);
  applyBuoyancy(w, b, getPosition(w, b), 1000, 0.01);
  applyDrag(w, b, getPosition(w, b), [0, 0, 0], 2, 1, 1);
  step(w, 0.1);
  expect(getLinearVelocity(w, b)[1]).toBeCloseTo(0);
  expect(getLinearVelocity(w, b)[0]).toBeCloseTo(0.4975);
  expect(explode(w, [0, 1, 0], 2, 10)).toEqual([b]);
  expect(getLinearVelocity(w, b)[0]).toBeGreaterThan(1);
});

it('keeps world angular momentum while a torque-free asymmetric body precesses', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], integrator: 'angular-momentum' });
  const b = addBody(w, {
    type: 'dynamic',
    mass: 1,
    inertia: [1, 2, 3],
    angularVelocity: [1, 2, 3],
  });
  for (let i = 0; i < 500; i++) step(w, 0.001);
  const rotation = getRotation(w, b);
  const velocity = getAngularVelocity(w, b);
  expect(velocity[0]).not.toBeCloseTo(1, 2);
  const bodyOmega = quaternionRotate(quaternionConjugate(rotation), velocity);
  const momentum = quaternionRotate(
    rotation,
    bodyOmega.map((x, k) => x * (k + 1))
  );
  [1, 4, 9].forEach((x, k) => expect(momentum[k]).toBeCloseTo(x, 8));
  const energy = momentum.reduce((e, p, k) => e + 0.5 * p * velocity[k]!, 0);
  expect(energy).toBeCloseTo(18, 3);
});

it('supports contact filtering, per-step material overrides and measured impulses on both backends', () => {
  for (const advance of [step, createWasmStepper()]) {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const b = addBody(w, { type: 'dynamic', linearVelocity: [2, 0] });
    addCollider(w, b, { shape: circle, density: 1 });
    wall(w, 0.35);
    const original = snapshot(w);
    advance(w, 0.1, { filter: () => false });
    expect(getLinearVelocity(w, b)[0]).toBe(2);
    restore(w, original);
    advance(w, 0.1, { preSolve: () => false });
    expect(getLinearVelocity(w, b)[0]).toBe(2);
    restore(w, original);
    let normal = 0;
    advance(w, 0.1, {
      preSolve: () => ({ restitution: 1 }),
      postSolve: (r) => {
        normal += r.normalImpulse;
      },
    });
    expect(getLinearVelocity(w, b)[0]).toBeCloseTo(-2, 6);
    expect(normal).toBeCloseTo(4 * getMass(w, b), 6);
  }
});

it('rolling resistance opposes relative rotation only under normal load', () => {
  const w = createWorld({ dims: 2, gravity: [0, -10] });
  const b = addBody(w, { type: 'dynamic', position: [0, 0.25], angularVelocity: [10] });
  addCollider(w, b, { shape: circle, density: 1, friction: 0, rollingFriction: 0.1 });
  const floor = addBody(w, { type: 'static', position: [0, -1] });
  addCollider(w, floor, { shape: { type: 'rectangle', halfExtents: [10, 1] }, density: 1 });
  step(w, 0.05);
  expect(getAngularVelocity(w, b)[0]).toBeGreaterThan(0);
  expect(getAngularVelocity(w, b)[0]).toBeLessThan(10);
});

it('takes the exact requested number of free substeps without accumulating residual time', () => {
  const w = createWorld({ dims: 2 });
  for (const n of [90, 120, 720])
    expect(stepContinuous(w, 1, { substeps: n, maxSubsteps: n })).toBe(n);
  expect(w.time).toBe(3);
});

it('solves an implicit compliant normal force at the end of the time interval', () => {
  const w = createWorld({
    dims: 2,
    gravity: [0, 0],
    solver: { contactStiffness: 100, contactDamping: 5 },
  });
  const b = addBody(w, { type: 'dynamic', position: [0, 0.2] });
  addCollider(w, b, { shape: circle, density: 1 });
  const floor = addBody(w, { type: 'static', position: [0, -1] });
  addCollider(w, floor, { shape: { type: 'rectangle', halfExtents: [10, 1] }, density: 1 });
  const dt = 0.01;
  step(w, dt);
  const speed = getLinearVelocity(w, b)[1]!;
  expect(speed).toBeCloseTo((dt * 100 * 0.05) / (getMass(w, b) + dt * 5 + dt * dt * 100), 7);
  expect(() => createWorld({ dims: 2, solver: { contactDamping: 1 } })).toThrow();
});

it('detects resting ground without a snap and bounds friction using the current normal impulse', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0], solver: { iterations: 1, warmStart: false } });
  const floor = addBody(w, { type: 'static', position: [0, -1] });
  addCollider(w, floor, {
    shape: { type: 'rectangle', halfExtents: [10, 1] },
    density: 1,
    friction: 1,
  });
  expect(moveCharacter(w, circle, [0, 0.25], [0, 0]).grounded).toBe(true);
  const b = addBody(w, { type: 'dynamic', position: [0, 0.25], linearVelocity: [5, -1] });
  addCollider(w, b, { shape: circle, density: 1, friction: 1 });
  step(w, 0.01);
  expect(getLinearVelocity(w, b)[0]).toBeCloseTo(4, 6);
});

it('honors locked axes in the CCD predictor', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const b = addBody(w, { type: 'dynamic', linearVelocity: [1000, 0] });
  addCollider(w, b, { shape: circle, density: 1 });
  wall(w, 5);
  setAxisLocks(w, b, { translation: [false, true] });
  applyForce(w, b, [0, 1e9]);
  stepContinuous(w, 0.01);
  expect(getPosition(w, b)[0]).toBeCloseTo(4.65, 5);
});

it('caps the magnitude of diagonal Coulomb friction in 3D', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const floor = addBody(w, { type: 'static', position: [0, -1, 0] });
  addCollider(w, floor, {
    shape: { type: 'box', halfExtents: [10, 1, 10] },
    density: 1,
    friction: 1,
  });
  const b = addBody(w, { type: 'dynamic', position: [0, 0.25, 0], linearVelocity: [5, -1, 5] });
  addCollider(w, b, { shape: { type: 'sphere', radius: 0.25 }, density: 1, friction: 1 });
  let ratio = 0;
  step(w, 0.01, {
    postSolve: ({ impulse, normalImpulse }) => {
      ratio = Math.hypot(impulse[0]!, impulse[2]!) / normalImpulse;
    },
  });
  expect(ratio).toBeCloseTo(1, 7);
});

it('checks for secondary impacts after the solver reverses motion', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  for (const x of [-5, 5]) {
    const side = addBody(w, { type: 'static', position: [x, 0] });
    addCollider(w, side, {
      shape: { type: 'rectangle', halfExtents: [0.1, 2] },
      density: 1,
      restitution: 1,
    });
  }
  const b = addBody(w, { type: 'dynamic', linearVelocity: [1000, 0] });
  addCollider(w, b, { shape: circle, density: 1, restitution: 1 });
  expect(stepContinuous(w, 0.02)).toBe(3);
  expect(getPosition(w, b)[0]).toBeCloseTo(1.4, 5);
  expect(getLinearVelocity(w, b)[0]).toBeCloseTo(1000, 5);
});
