import { expect, it } from 'bun:test';
import soilOptions from '../../examples/soil.json' with { type: 'json' };
import options from '../../examples/tracks.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyForce,
  applyTrackedVehicle,
  checksum,
  createSoil,
  createTrackedVehicle,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  setBodyEnabled,
  setLinearVelocity,
  step,
  stepSoil,
  trackShoePoses,
  type TrackedVehicleInput,
} from '../src/index';

const dt = 0.01;
const drive = { throttle: 0.5, steering: 0 };
const coast = { throttle: 0, steering: 0 };

function setup(height = 0.65, ground: 'rigid' | 'moving' | 'none' = 'rigid') {
  const world = createWorld({ dims: 3, gravity: ground === 'moving' ? [0, 0, 0] : [0, -10, 0] });
  const b = addBody(world, {
    type: 'dynamic',
    mass: 2000,
    inertia: [2000, 2500, 1200],
    position: [0, height, 0],
  });
  const floor =
    ground === 'moving'
      ? addBody(world, {
          type: 'dynamic',
          mass: 10000,
          inertia: [8000, 10000, 2000],
          position: [0, -1, 0],
          linearVelocity: [0.3, 0, 2],
        })
      : addBody(world, { type: 'static', position: [0, -1, 0] });
  if (ground !== 'none')
    addCollider(world, floor, {
      shape: { type: 'box', halfExtents: [20, 1, 20] },
      density: 1,
      contributesMass: false,
    });
  const v = createTrackedVehicle(world, b, options);
  const tick = (input: TrackedVehicleInput) => {
    const report = applyTrackedVehicle(world, v, input, dt);
    step(world, dt);
    return report;
  };
  return { world, v, b, floor, tick };
}

it('carries the full weight at any belt phase, including a shoe straddling the loop seam', () => {
  const { world, v, b, tick } = setup();
  v.left.distance = -v.pitch * 0.65;
  v.right.distance = 1.15 * v.loopLength;
  const result = tick(coast);
  for (const side of [result.left, result.right]) {
    expect(side.contacts.reduce((sum, p) => sum + p.length, 0)).toBeCloseTo(options.wheelbase, 10);
    expect(side.normalLoad).toBeCloseTo(10000, 9);
    expect(side.traction).toBeCloseTo(0, 10);
    for (const c of side.contacts) expect(c.compression).toBeCloseTo(0.1, 9);
  }
  for (const value of [...getLinearVelocity(world, b), ...getAngularVelocity(world, b)])
    expect(value).toBeCloseTo(0, 10);
});

it('integrates the coupled sprocket torque and slip response with the correct sign', () => {
  const { world, v, b, tick } = setup();
  const { left, right } = tick(drive);
  const torque = drive.throttle * options.maxDriveTorque;
  const w = (dt * torque) / (options.inertia + dt * options.longitudinal * options.radius ** 2);
  const load = options.longitudinal * w * options.radius;
  for (const side of [left, right]) {
    expect(side.angularVelocity).toBeCloseTo(w, 10);
    expect(side.distance).toBeCloseTo(dt * w * options.radius, 10);
    expect(side.traction).toBeCloseTo(load, 9);
    for (const c of side.contacts) expect(c.slip).toBeCloseTo(w * options.radius, 10);
  }
  expect(getLinearVelocity(world, b)[2]).toBeCloseTo((dt * 2 * load) / 2000, 10);
  expect(v.time).toBe(dt);
  const reverse = setup();
  expect(reverse.tick({ ...drive, throttle: -0.5 }).left.traction).toBeCloseTo(-load, 9);
});

it('travels continuously around both sprockets, wraps in reverse and spins freely when airborne', () => {
  const { v, world, b, tick } = setup(3);
  const first = trackShoePoses(v, 'left');
  expect(first).toHaveLength(options.shoeCount);
  for (const shoe of first) {
    expect(Math.hypot(...shoe.normal)).toBeCloseTo(1, 10);
    expect(shoe.tangent[1]! * shoe.normal[1]! + shoe.tangent[2]! * shoe.normal[2]!).toBeCloseTo(
      0,
      10
    );
    expect(shoe.position[0]).toBeCloseTo(-options.track / 2, 10);
  }
  v.left.distance = options.wheelbase + (Math.PI * options.radius) / 2 - v.pitch / 2;
  const rear = trackShoePoses(v, 'left')[0]!;
  expect(rear.position[2]).toBeCloseTo(-options.wheelbase / 2 - options.radius, 10);
  expect(rear.tangent[1]).toBeCloseTo(1, 10);
  v.left.distance = (-Math.PI * options.radius) / 2 - v.pitch / 2;
  const front = trackShoePoses(v, 'left')[0]!;
  expect(front.position[2]).toBeCloseTo(options.wheelbase / 2 + options.radius, 10);
  expect(front.tangent[1]).toBeCloseTo(-1, 10);
  v.left.distance = -v.loopLength;
  const loop = trackShoePoses(v, 'left');
  loop.forEach((p, i) => expect(p.position[2]).toBeCloseTo(first[i]!.position[2]!, 10));
  const t = tick(drive);
  expect(t.left.contacts.length).toBe(0);
  expect(t.left.angularVelocity).toBeCloseTo(
    (dt * drive.throttle * options.maxDriveTorque) / options.inertia,
    10
  );
  expect(getLinearVelocity(world, b)[2]).toBe(0);
  const stop = tick({ ...coast, brake: 1 });
  expect(stop.right.angularVelocity).toBe(0);
  expect(stop.right.brakeTorque).toBeCloseTo(-1500, 9);
});

it('steers by counter-rotation and by locking one belt without driving it backwards', () => {
  const { world, b, tick } = setup();
  const pivot = tick({ ...coast, steering: 1 });
  expect(pivot.left.traction).toBeCloseTo(-pivot.right.traction, 9);
  expect(getAngularVelocity(world, b)[1]).toBeGreaterThan(0);
  expect(getLinearVelocity(world, b)[2]).toBeCloseTo(0, 9);
  const turn = setup();
  const one = turn.tick({ ...drive, rightBrake: 1 });
  expect(one.right.angularVelocity).toBe(0);
  expect(one.right.brakeTorque).toBeCloseTo(-1500, 9);
  expect(one.left.speed).toBeGreaterThan(0);
  expect(getAngularVelocity(turn.world, turn.b)[1]).toBeGreaterThan(0);
  for (let i = 0; i < 25; i++) tick({ ...coast, steering: 1 });
  expect(getAngularVelocity(world, b)[1]).toBeGreaterThan(0.2);
  expect(getPosition(world, b)[1]).toBeCloseTo(0.65, 3);
});

it('limits combined longitudinal and lateral forces and removes normal support on rebound', () => {
  const { world, v, b, tick } = setup();
  setLinearVelocity(world, b, [40, 0, 0]);
  v.left.angularVelocity = 200;
  const { left } = tick(drive);
  for (const c of left.contacts) {
    expect(c.force[0]).toBeLessThan(0);
    expect(c.force[2]).toBeGreaterThan(0);
    expect(Math.hypot(c.force[0]!, c.force[2]!)).toBeCloseTo(options.friction * c.normalLoad, 8);
  }
  const rebound = setup();
  setLinearVelocity(rebound.world, rebound.b, [0, 3, 0]);
  const lifted = rebound.tick(drive);
  expect(lifted.left.normalLoad).toBe(0);
  expect(lifted.left.traction).toBe(0);
});

it('uses relative velocity and returns the opposite force to moving supports', () => {
  const { world, b, floor, tick } = setup(0.65, 'moving');
  const result = tick(coast);
  expect(result.left.traction).toBeGreaterThan(0);
  expect(result.left.contacts.every((c) => c.support === floor)).toBe(true);
  const bodySpeed = getLinearVelocity(world, b),
    groundSpeed = getLinearVelocity(world, floor);
  expect(bodySpeed[0]).toBeGreaterThan(0);
  for (const [i, u] of [0.3, 0, 2].entries())
    expect(bodySpeed[i]! * 2000 + groundSpeed[i]! * 10000).toBeCloseTo(10000 * u, 8);
});

it('balances suspension and soil compression and transfers the soil shear to both sprockets', () => {
  const { world, v, b } = setup(0.65, 'none');
  const soil = createSoil({
    origin: [-2, 0, -2],
    columns: 16,
    rows: 16,
    cellSize: 0.25,
    bekkerKc: 0,
    bekkerKphi: 100000,
    exponent: 1,
    elasticStiffness: 200000,
    cohesion: 0,
    frictionAngle: Math.atan(0.5),
    shearLength: 0.01,
  });
  const result = applyTrackedVehicle(world, v, drive, dt, soil);
  const spring = options.stiffness,
    terrain = 100000 * options.width * options.wheelbase;
  const normal = 0.1 / (1 / spring + 1 / terrain);
  expect(soil.time).toBe(dt);
  expect(Math.max(...soil.rut)).toBeGreaterThan(0);
  for (const side of [result.left, result.right]) {
    expect(side.normalLoad).toBeCloseTo(normal, 5);
    expect(side.traction).toBeGreaterThan(0);
    expect(side.traction).toBeCloseTo(
      normal * 0.5 * (1 - Math.exp((-side.speed * dt) / soil.options.shearLength)),
      4
    );
    expect((side.angularVelocity * options.inertia) / dt).toBeCloseTo(
      side.driveTorque - side.traction * options.radius,
      8
    );
    for (const c of side.contacts) {
      expect(c.support).toBeUndefined();
      expect(c.compression).toBeCloseTo(normal / spring, 8);
    }
  }
  step(world, dt);
  expect(getLinearVelocity(world, b)[2]).toBeCloseTo((2 * result.left.traction * dt) / 2000, 8);
  expect(getLinearVelocity(world, b)[1]).toBeCloseTo(((2 * normal) / 2000 - 10) * dt, 8);
});

it('detaches options and rejects invalid commands before changing travel or world loads', () => {
  const { world, b, v, floor } = setup();
  const authored = { ...options };
  const copied = createTrackedVehicle(world, b, authored);
  authored.stiffness = 0;
  expect(copied.options.stiffness).toBe(options.stiffness);
  expect(() => createTrackedVehicle(world, b, authored)).toThrow();
  expect(() => createTrackedVehicle(world, floor, options)).toThrow();
  expect(() => createTrackedVehicle(world, b, { ...options, shoeCount: 2.5 })).toThrow();
  expect(() => createTrackedVehicle(world, b, { ...options, width: 2 })).toThrow();
  for (const command of [
    { ...drive, leftBrake: 1.1 },
    { ...drive, throttle: NaN },
    { ...drive, steering: 2 },
  ]) {
    expect(() => applyTrackedVehicle(world, v, command, dt)).toThrow();
    expect(v.time).toBe(0);
    expect(v.left.distance).toBe(0);
  }
  expect(() => applyTrackedVehicle(world, v, drive, 0)).toThrow();
  step(world, dt);
  expect(getLinearVelocity(world, b)[1]).toBeCloseTo(-10 * dt, 10);
});

it('starts rolling at chassis speed and uses a rigid surface in preference to soil below it', () => {
  const { world, b, floor } = setup();
  setLinearVelocity(world, b, [0, 0, 1.5]);
  const v = createTrackedVehicle(world, b, options);
  expect(v.left.angularVelocity).toBeCloseTo(1.5 / options.radius, 10);
  const soil = createSoil({
    origin: [-2, 0.03, -2],
    columns: 16,
    rows: 16,
    cellSize: 0.25,
    heights: Array.from({ length: 256 }, (_, i) => (i % 16 < 8 ? 0 : -0.05)),
    bekkerKc: 0,
    bekkerKphi: 100000,
    exponent: 1,
    elasticStiffness: 200000,
    cohesion: 0,
    frictionAngle: Math.atan(0.5),
    shearLength: 0.01,
  });
  const { left, right } = applyTrackedVehicle(world, v, coast, dt, soil);
  expect(left.contacts.length).toBeGreaterThan(0);
  expect(left.contacts.every((c) => c.support === undefined)).toBe(true);
  expect(right.contacts.every((c) => c.support === floor)).toBe(true);
  expect(right.normalLoad).toBeCloseTo(10000, 9);
  expect(right.traction).toBeCloseTo(0, 9);
  expect(left.traction).toBeCloseTo(0, 6);
  expect(soil.time).toBe(dt);
});

it('matches a moving road with a rotated conveyor and ignores normal conveyor velocity', () => {
  const { world, floor, tick } = setup(0.65, 'none');
  const c = Math.SQRT1_2;
  addCollider(world, floor, {
    shape: { type: 'box', halfExtents: [20, 1, 20] },
    density: 1,
    rotation: [c, 0, c, 0],
    surfaceVelocity: [-2, 100, 0.3],
  });
  const moving = setup(0.65, 'moving').tick(coast);
  const conveyor = tick(coast);
  for (const side of ['left', 'right'] as const) {
    expect(conveyor[side].normalLoad).toBeCloseTo(10000, 8);
    expect(conveyor[side].traction).toBeCloseTo(moving[side].traction, 8);
    expect(conveyor[side].contacts[0]!.lateralSpeed).toBeCloseTo(-0.3, 9);
    expect(conveyor[side].contacts[0]!.slip).toBeCloseTo(moving[side].contacts[0]!.slip, 9);
  }
});

it('combines track and road friction independently for each support and respects rule precedence', () => {
  const { world, b, floor } = setup(0.65, 'none');
  for (const sign of [-1, 1]) {
    addCollider(world, floor, {
      shape: { type: 'box', halfExtents: [1, 1, 10] },
      density: 1,
      offset: [sign, 0, 0],
      friction: sign < 0 ? 0 : 0.4,
      ...(sign > 0 ? { combine: { friction: 'multiply' as const } } : {}),
    });
  }
  setLinearVelocity(world, b, [40, 0, 0]);
  const v = createTrackedVehicle(world, b, { ...options, frictionRule: 'min' });
  const { left, right } = applyTrackedVehicle(world, v, drive, dt);
  expect(left.traction).toBe(0);
  expect(left.angularVelocity).toBeGreaterThan(right.angularVelocity);
  for (const p of right.contacts)
    expect(Math.hypot(p.force[0]!, p.force[2]!)).toBeCloseTo(
      0.4 * options.friction * p.normalLoad,
      9
    );
  expect(() =>
    createTrackedVehicle(world, b, { ...options, frictionRule: 'custom' as never })
  ).toThrow();
});

it('transfers exactly the distributed yaw moment from differential soil shear', () => {
  const { world, b, v } = setup(0.65, 'none');
  const soil = createSoil({ ...soilOptions, origin: [-2, 0, -2], rows: 16, columns: 16 });
  const { left, right } = applyTrackedVehicle(world, v, { throttle: 0, steering: 0.5 }, dt, soil);
  const torque = [...left.contacts, ...right.contacts].reduce((sum, c) => sum + c.torque[1]!, 0);
  expect(torque).toBeGreaterThan(0);
  expect(left.traction).toBeCloseTo(-right.traction, 7);
  step(world, dt);
  expect(getAngularVelocity(world, b)[1]).toBeCloseTo((dt * torque) / 2500, 9);
  expect(getLinearVelocity(world, b)[2]).toBeCloseTo(0, 9);
  expect(soil.time).toBe(dt);
});

it('preserves terrain history and both belt states if a rigid-only torque calculation fails', () => {
  const { world, v } = setup();
  const soil = createSoil({ ...soilOptions, origin: [-1, -1, -1] });
  stepSoil(soil, [{ center: [0, -1.1, 0], width: 0.5, length: 0.5, velocity: [1, 0, 0] }], dt);
  expect(soil.active.size).toBeGreaterThan(0);
  v.right.angularVelocity = Number.MAX_VALUE;
  const terrain = structuredClone(soil),
    state = structuredClone(v),
    before = checksum(world);
  expect(() => applyTrackedVehicle(world, v, drive, dt, soil)).toThrow();
  expect(checksum(world)).toBe(before);
  expect(soil).toEqual(terrain);
  expect(v).toEqual(state);
});

it('rejects a paused belt drive before changing the moving support, tracks or soil', () => {
  const { world, b, v } = setup(0.65, 'moving');
  const soil = createSoil({ ...soilOptions, origin: [-2, 0.03, -2], rows: 16, columns: 8 });
  applyTrackedVehicle(world, v, drive, dt, soil);
  expect(soil.active.size).toBeGreaterThan(0);
  setBodyEnabled(world, b, false);
  const terrain = structuredClone(soil),
    state = structuredClone(v),
    before = checksum(world);
  for (const surface of [undefined, soil]) {
    expect(() => applyTrackedVehicle(world, v, drive, dt, surface)).toThrow(
      'disabled vehicle chassis'
    );
    expect(checksum(world)).toBe(before);
    expect(soil).toEqual(terrain);
    expect(v).toEqual(state);
  }
});

it('validates mixed rigid and deformable loads before changing the world or terrain', () => {
  const { world, b } = setup();
  const soil = createSoil({ ...soilOptions, origin: [-2, 0.03, -2], rows: 16, columns: 8 });
  const v = createTrackedVehicle(world, b, { ...options, stiffness: Number.MAX_VALUE });
  applyForce(world, b, [0, Number.MAX_VALUE, 0]);
  const terrain = structuredClone(soil),
    state = structuredClone(v),
    before = checksum(world);
  expect(() => applyTrackedVehicle(world, v, drive, dt, soil)).toThrow('body load overflow');
  expect(checksum(world)).toBe(before);
  expect(soil).toEqual(terrain);
  expect(v).toEqual(state);
});
