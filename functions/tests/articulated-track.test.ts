import { expect, it } from 'bun:test';
import example from '../../examples/articulated-track.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyAngularImpulse,
  checksum,
  createArticulatedTrack,
  createWorld,
  getAngularVelocity,
  getArticulatedTrackState,
  getJoint,
  getJointCoordinate,
  getJointReaction,
  getLinearVelocity,
  getMass,
  getPosition,
  setJointMotor,
  restore,
  snapshot,
  step,
  uptRotation,
  velocityAtPoint,
  worldCounters,
} from '../src/index';

const { track: options, dt } = example;
const gravity = [0, 0, 0];
const compact = { ...options, straightShoes: 3, roadWheels: 0 };
function near(a: ArrayLike<number>, b: ArrayLike<number>, digits = 9) {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i]).toBeCloseTo(b[i]!, digits);
}

it('closes every pitch on a rotating chassis and derives individual shoe and axle inertia', () => {
  const world = createWorld({ dims: 3, gravity });
  const chassis = addBody(world, {
    type: 'dynamic',
    mass: 100,
    inertia: [3, 4, 5],
    position: [1, 2, 3],
    angularVelocity: [0, 1, 2],
    linearVelocity: [0, 2, 3],
    rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0],
  });
  const t = createArticulatedTrack(world, chassis, { ...options, center: [0.6, 0, 0] });
  const state = getArticulatedTrackState(world, t);
  const count = options.teeth + 2 * options.straightShoes;
  expect(t.shoes).toHaveLength(count);
  expect(worldCounters(world).joints).toBe(count + 3);
  expect(t.wheelbase).toBeCloseTo(1, 10);
  expect(t.pitchRadius).toBeCloseTo(options.pitch / (2 * Math.sin(Math.PI / options.teeth)), 12);
  expect(state.speed).toBeCloseTo(0, 11);
  expect(state.angularVelocity).toBeCloseTo(0, 11);
  expect(state.maxPinGap).toBeLessThan(1e-13);
  for (const [i, pin] of t.pins.entries()) {
    const joint = getJoint(world, pin)!;
    expect(joint.type).toBe('hinge');
    expect(joint.bodyA).toBe(t.shoes[i]!);
    expect(joint.bodyB).toBe(t.shoes[(i + 1) % count]!);
    near(joint.localAnchorA, [0, 0, -options.pitch / 2]);
    near(joint.localAnchorB, [0, 0, options.pitch / 2]);
    near(joint.localAxisA, [1, 0, 0]);
    expect(getMass(world, joint.bodyA)).toBeCloseTo(options.shoeMass, 10);
    near(
      getLinearVelocity(world, joint.bodyA),
      velocityAtPoint(world, chassis, getPosition(world, joint.bodyA))
    );
  }
  for (const w of [t.sprocket, t.idler, ...t.roadWheels])
    expect(getMass(world, w.body)).toBeCloseTo(options.wheelMass, 10);
  // +X of the tread is world -Z after a quarter turn about Y.
  const I = (options.shoeMass * (options.thickness ** 2 + (0.96 * options.pitch) ** 2)) / 12;
  applyAngularImpulse(world, t.shoes[0]!, [0, 0, -I]);
  near(getAngularVelocity(world, t.shoes[0]!), [0, 1, 1]);
  near(getAngularVelocity(world, t.shoes[1]!), [0, 1, 2]);
});

it('applies the exact torque-limited spin impulse during free travel and reacts on the chassis', () => {
  const world = createWorld({ dims: 3, gravity, solver: { iterations: 25 } });
  const chassis = addBody(world, { type: 'dynamic', mass: 20, inertia: [5, 6, 4] });
  const t = createArticulatedTrack(world, chassis, compact);
  const h = 0.001;
  const inertia = 0.5 * options.wheelMass * t.sprocket.radius ** 2;
  setJointMotor(world, t.sprocket.axle, -3, 6);
  step(world, h);
  const state = getArticulatedTrackState(world, t);
  expect(state.driveTorque).toBeCloseTo(-6, 10);
  const spin = getAngularVelocity(world, t.sprocket.body)[0]!;
  expect(spin).toBeCloseTo((-6 * h) / inertia, 10);
  // Chrono 10 NSC free axle before tooth engagement. See TRACKS.md.
  expect(spin).toBeCloseTo(-0.08158700263906743, 10);
  expect(getAngularVelocity(world, chassis)[0]).toBeGreaterThan(0);
  const total = [chassis, t.sprocket.body, t.idler.body, ...t.shoes].reduce(
    (sum, b) => sum + uptRotation(world, b).angularMomentum[0]!,
    0
  );
  expect(total).toBeCloseTo(0, 8);
  setJointMotor(world, t.sprocket.axle, 0, 10);
  step(world, h);
  expect(getArticulatedTrackState(world, t).angularVelocity).toBeCloseTo(0, 6);
}, 15000);

it('pulls the closed chain with frictionless teeth and follows the ideal pitch speed', () => {
  const world = createWorld({ dims: 3, gravity, solver: { iterations: 12 } });
  const chassis = addBody(world, { type: 'static' });
  const t = createArticulatedTrack(world, chassis, { ...compact, friction: 0, rollerFriction: 0 });
  setJointMotor(world, t.sprocket.axle, 2, 52);
  let travel = 0,
    turn = 0,
    gap = 0,
    load = 0;
  const h = 1 / 120;
  for (let i = 0; i < 35; i++) {
    step(world, h);
    const s = getArticulatedTrackState(world, t);
    travel += s.speed * h;
    turn += s.angularVelocity * h;
    gap = Math.max(gap, s.maxPinGap);
    load = Math.max(load, ...s.pins.map((p) => Math.hypot(...p.force)));
  }
  // One complete revolution advances one pitch for every tooth.
  const ideal = (turn * options.pitch * options.teeth) / (2 * Math.PI);
  expect(turn).toBeGreaterThan(0.5);
  expect(Math.abs(travel - ideal)).toBeLessThan(0.01);
  expect(getPosition(world, t.shoes[0]!)[2]).toBeLessThan(0.1);
  expect(gap).toBeLessThan(0.003);
  expect(load).toBeGreaterThan(10);
}, 30000);

it('drives the example over a rigid floor and accounts for every external impulse', () => {
  const world = createWorld({ ...example.world, dims: 3 });
  const chassis = addBody(world, { ...example.chassis, type: 'dynamic' });
  const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
  addCollider(world, ground, {
    shape: { type: 'box', halfExtents: [5, 1, 5] },
    density: 1,
    friction: 0.8,
  });
  const t = createArticulatedTrack(world, chassis, options);
  const bodies = [chassis, t.sprocket.body, t.idler.body, t.roadWheels[0]!.body, ...t.shoes];
  const mass = bodies.reduce((sum, b) => sum + getMass(world, b), 0);
  expect(mass).toBeCloseTo(47, 10);
  setJointMotor(world, t.sprocket.axle, example.speed, example.maxTorque);
  const support = [0, 0, 0];
  let gap = 0;
  for (let i = 0; i < 16; i++) {
    step(world, dt, {
      postSolve: ({ contact, impulse }) => {
        if (contact.bodyA === ground) for (let k = 0; k < 3; k++) support[k]! += impulse[k]!;
      },
    });
    const state = getArticulatedTrackState(world, t);
    gap = Math.max(gap, state.maxPinGap);
    expect(Math.abs(state.driveTorque)).toBeLessThanOrEqual(example.maxTorque + 1e-10);
  }
  const expected = support.map((j, k) => j + world.gravity[k]! * mass * world.time);
  const actual = expected.map((_, k) =>
    bodies.reduce((sum, b) => sum + getMass(world, b) * getLinearVelocity(world, b)[k]!, 0)
  );
  near(actual, expected, 8);
  expect(support[1]! / world.time).toBeGreaterThan(0.7 * 9.81 * mass);
  expect(support[2]!).toBeGreaterThan(1);
  expect(getPosition(world, chassis)[2]).toBeGreaterThan(0.003);
  expect(Math.abs(getJointCoordinate(world, t.roadWheels[0]!.axle).speed)).toBeGreaterThan(0.05);
  expect(Math.abs(getJointReaction(world, t.roadWheels[0]!.axle).force[1]!)).toBeGreaterThan(10);
  expect(gap).toBeLessThan(0.002);
}, 30000);

it('replays a pin failure from a world snapshot', () => {
  const world = createWorld({ dims: 3, gravity });
  const chassis = addBody(world, { type: 'static' });
  const t = createArticulatedTrack(world, chassis, { ...compact, pinBreakForce: 1 });
  applyAngularImpulse(world, t.shoes[0]!, [0.05, 0, 0]);
  const saved = snapshot(world);
  step(world, dt);
  const state = getArticulatedTrackState(world, t);
  expect(state.pins[0]!.connected).toBe(false);
  near(state.pins[0]!.force, [0, 0, 0]);
  const result = checksum(world);
  restore(world, saved);
  expect(getArticulatedTrackState(world, t).pins.every((p) => p.connected)).toBe(true);
  step(world, dt);
  expect(checksum(world)).toBe(result);
}, 15000);

it('rejects incompatible geometry and rolls back after an unrepresentable shoe mass', () => {
  const plane = createWorld({ dims: 2 });
  expect(() => createArticulatedTrack(plane, addBody(plane, { type: 'static' }), options)).toThrow(
    /3D/
  );
  const world = createWorld({ dims: 3 });
  const chassis = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 2, 3] });
  const before = checksum(world);
  for (const edit of [
    { pitch: 0 },
    { teeth: 7 },
    { teeth: 11 },
    { straightShoes: 1 },
    { roadWheels: 2 },
    { width: 0.02 },
    { thickness: 0.2 },
    { shoeMass: Number.MAX_VALUE },
    { center: [0, 0, 1e24] },
    { pinBreakForce: -1 },
    { friction: -1 },
  ]) {
    expect(() => createArticulatedTrack(world, chassis, { ...options, ...edit })).toThrow();
    expect(checksum(world)).toBe(before);
  }
});
