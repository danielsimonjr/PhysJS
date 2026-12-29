import { expect, it } from 'bun:test';
import { createWorld } from '../src/world/create-world';
import { addBody, removeBody } from '../src/world/bodies';
import { addCollider } from '../src/world/colliders';
import { step } from '../src/world/step';
import { checksum } from '../src/world/snapshot';
import { raycast } from '../src/collision/queries';
import { captureDepth, createImu, readImu, scanLidar, scanRadar } from '../src/instruments';

const q = Math.SQRT1_2;
it('measures rotated specific force on a support, zero in free fall and actual elapsed time', () => {
  const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
  const fixed = createImu(world, {
    body: addBody(world, { type: 'static' }),
    rotation: [q, 0, 0, q],
  });
  const falling = createImu(world, { body: addBody(world, { type: 'dynamic', mass: 1 }) });
  expect(() => readImu(fixed)).toThrow();
  step(world, 0.1);
  step(world, 0.15);
  const reading = readImu(fixed);
  expect(reading.interval).toBe(0.25);
  expect(reading.accelerometer[0]).toBeCloseTo(10, 10);
  expect(reading.accelerometer[1]).toBeCloseTo(0, 10);
  expect(readImu(falling).accelerometer).toEqual([0, 0, 0]);
  expect(() => readImu(falling)).toThrow();
});
it('includes offset centripetal acceleration and local angular rate', () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(world, { type: 'kinematic-velocity', angularVelocity: [0, 0, 2] });
  const imu = createImu(world, { body, offset: [2, 0, 0] });
  step(world, 0.1);
  const { accelerometer, gyroscope } = readImu(imu);
  expect(accelerometer[0]).toBeCloseTo(-8, 10);
  expect(accelerometer[1]).toBeCloseTo(0, 10);
  expect(gyroscope[2]).toBeCloseTo(2, 10);
});
it('composes lidar mount transforms, ignores own colliders and triggers, and returns sensor coordinates', () => {
  const world = createWorld({ dims: 3 });
  const body = addBody(world, { type: 'static', rotation: [q, 0, q, 0] });
  const sphere = { shape: { type: 'sphere', radius: 1 }, density: 1 } as const;
  addCollider(world, body, sphere);
  const ghost = addBody(world, { type: 'static', position: [3, 0, 0] });
  addCollider(world, ghost, { ...sphere, sensor: true });
  const front = addBody(world, { type: 'static', position: [6, 0, 0] });
  addCollider(world, front, sphere);
  const right = addBody(world, { type: 'static', position: [1, 0, -8] });
  addCollider(world, right, sphere);
  const mount = { body, offset: [0, 0, 1] };
  const before = checksum(world);
  const options = { azimuths: [0, Math.PI / 2], elevations: [0, Math.PI / 4], maxRange: 10 };
  const result = scanLidar(world, mount, options);
  expect(result.height).toBe(2);
  expect(result.width).toBe(2);
  expect(result.returns[0]!.body).toBe(front);
  expect(result.returns[0]!.range).toBeCloseTo(4, 10);
  expect(result.returns[0]!.normal[2]).toBeCloseTo(-1, 10);
  expect(result.returns[1]!.body).toBe(right);
  expect(result.returns[1]!.point[0]).toBeCloseTo(7, 10);
  expect(result.returns[2]).toBeUndefined();
  expect(result.returns[3]).toBeUndefined();
  expect(scanLidar(world, { ...mount, rotation: [q, 0, q, 0] }, options).returns[0]!.body).toBe(
    right
  );
  expect(checksum(world)).toEqual(before);
});
it('respects nearest occluders in the blind zone, collision masks and generation checks', () => {
  const world = createWorld({ dims: 3 });
  const body = addBody(world, { type: 'static' });
  const mount = { body };
  for (const z of [2, 8]) {
    const target = addBody(world, { type: 'static', position: [0, 0, z] });
    addCollider(world, target, {
      shape: { type: 'box', halfExtents: [1, 1, 1] },
      density: 1,
      collisionGroups: { membership: z, filter: 1 },
    });
  }
  const options = { azimuths: [0], maxRange: 10, minRange: 2 };
  expect(scanLidar(world, mount, options).returns[0]).toBeUndefined();
  const groups = { membership: 1, filter: 8 };
  const result = scanLidar(world, mount, { ...options, groups }).returns[0]!;
  expect(result.range).toBe(7);
  expect(result.range).toBe(raycast(world, [0, 0, 0], [0, 0, 1], 10, { groups })!.distance);
  expect(scanLidar(world, mount, { ...options, groups, maxRange: 6 }).returns[0]).toBeUndefined();
  removeBody(world, body);
  expect(() => scanLidar(world, mount, options)).toThrow();
});
it('computes monostatic Doppler with the receiver lever arm and target surface velocity', () => {
  const world = createWorld({ dims: 3 });
  const body = addBody(world, {
    type: 'kinematic-velocity',
    linearVelocity: [0, 0, 1],
    angularVelocity: [0, 2, 0],
  });
  const target = addBody(world, {
    type: 'kinematic-velocity',
    position: [1, 0, 10],
    linearVelocity: [0, 0, -2],
    angularVelocity: [0, 1, 0],
  });
  addCollider(world, target, { shape: { type: 'sphere', radius: 1 }, density: 1 });
  const scan = scanRadar(
    world,
    { body, offset: [1, 0, 0] },
    { azimuths: [0], maxRange: 30, carrierHz: 299792458 }
  );
  expect(scan.returns[0]!.range).toBeCloseTo(9, 10);
  expect(scan.returns[0]!.relativeVelocity).toEqual([-1, 0, -1]);
  expect(scan.returns[0]!.radialVelocity).toBeCloseTo(-1, 10);
  expect(scan.returns[0]!.dopplerHz).toBeCloseTo(2, 10);
});
it('measures axial depth across a frontoparallel plane, including off-axis pixels', () => {
  const world = createWorld({ dims: 3 });
  const body = addBody(world, { type: 'static' });
  const wall = addBody(world, { type: 'static', position: [0, 0, 5] });
  const collider = addCollider(world, wall, {
    shape: { type: 'box', halfExtents: [20, 20, 1] },
    density: 1,
  });
  const options = { width: 3, height: 3, verticalFov: Math.PI / 2, far: 4.1 };
  const result = captureDepth(world, { body }, options);
  for (const value of result.depth) expect(value).toBeCloseTo(4, 10);
  expect(result.colliders.every((handle) => handle === collider)).toBe(true);
  const clipped = captureDepth(world, { body }, { ...options, near: 4.01 });
  expect(clipped.depth.every((v) => v === Infinity)).toBe(true);
  expect(clipped.colliders.every((v) => v === -1)).toBe(true);
});
it('rejects invalid instrument dimensions, orientations and frequencies', () => {
  const world = createWorld({ dims: 3 });
  const body = addBody(world, { type: 'static' });
  expect(() => createImu(world, { body, rotation: [0, 0, 0, 0] })).toThrow();
  expect(() => scanRadar(world, { body }, { azimuths: [0], maxRange: 15, carrierHz: 0 })).toThrow();
  expect(() =>
    scanLidar(world, { body }, { azimuths: [0], elevations: [2], maxRange: 10 })
  ).toThrow();
  expect(() =>
    captureDepth(world, { body }, { width: 2 ** 20, height: 300, verticalFov: 1, far: 5 })
  ).toThrow();
  const planar = createWorld({ dims: 2 });
  expect(() => createImu(planar, { body: addBody(planar, { type: 'static' }) })).toThrow();
});
