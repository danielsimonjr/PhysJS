import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import input from '../../examples/articulated-track-drive.json';
import {
  addBody,
  addCollider,
  applyTrackDrive,
  checksum,
  createTrackDrive,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getArticulatedTrackState,
  getJoint,
  getLinearVelocity,
  getMass,
  getPosition,
  getTrackDriveState,
  removeBody,
  removeClutch,
  restore,
  setAxisLocks,
  setBodyEnabled,
  snapshot,
  step,
  uptRotation,
  velocityAtPoint,
  type TrackDriveOptions,
} from '../src/index';

const reference = readFileSync(
  new URL('./fixtures/chrono-track-drive.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((r) => r.split(',').map(Number));
const { drive, dt } = input;
const wasm = createWasmStepper();
const gravity = [0, 0, 0];
function shaftRig(extra: Partial<TrackDriveOptions> = {}) {
  const w = createWorld({ dims: 3, gravity, solver: { iterations: 28 } });
  const chassis = addBody(w, { type: 'static' });
  const d = createTrackDrive(w, chassis, { ...drive, ...extra });
  for (const side of [d.left, d.right]) {
    for (const shoe of side.shoes) removeBody(w, shoe);
    removeBody(w, side.idler.body);
  }
  return { w, d };
}

it('matches a Chrono planetary, locking pack and two brakes through slip, reverse torque and a held stop', () => {
  expect(reference).toHaveLength(75);
  const { w, d } = shaftRig();
  const expected = reference.filter((r) => r[0] === 0);
  expect(expected).toHaveLength(25);
  const I = (drive.track.wheelMass * d.left.sprocket.radius ** 2) / 2;
  let j = 0;
  for (const { steps, command } of input.controls) {
    for (let i = 0; i < steps; i++) {
      j++;
      applyTrackDrive(w, d, command);
      step(w, dt);
      if (expected[0]?.[1] !== j) continue;
      const s = getTrackDriveState(w, d),
        p = s.differential;
      const values = [
        ...p.positions.flatMap((a, k) => [a, p.speeds[k]!]),
        ...p.torques,
        s.lock.torques[0]!,
        s.leftBrake.torques[0]!,
        s.rightBrake.torques[0]!,
      ];
      const sample = expected.shift()!;
      for (const [k, v] of values.entries()) expect(v).toBeCloseTo(sample[k + 2]!, 8);
      expect(p.error).toBeCloseTo(0, 10);
      expect(p.speeds[0]! * p.torques[0]! + s.left.power + s.right.power + s.slipPower).toBeCloseTo(
        0,
        7
      );
      if (j === 1) {
        const acceleration = command.torque / (2 * I + drive.carrier.inertia[0]!);
        expect(s.left.speed).toBeCloseTo(acceleration * dt, 11);
        expect(s.right.torque).toBeCloseTo(I * acceleration, 10);
      }
      if (j === 60) {
        expect(s.lock.status).toBe('slipping');
        expect(s.left.speed).toBeGreaterThan(6 * s.right.speed);
        expect(s.slipPower).toBeGreaterThan(0);
      }
      if (j === 120) {
        expect(s.rightBrake.status).toBe('locked');
        expect(s.leftBrake.status).toBe('slipping');
        expect(s.right.torque).toBeCloseTo(0, 9);
        expect(s.left.speed).toBeGreaterThan(0);
      }
    }
  }
  expect(expected).toHaveLength(0);
}, 60000);

it('rolls on two complete belts and reacts each terrain impulse on the supported vehicle', () => {
  const w = createWorld({ ...input.world, dims: 3, solver: { iterations: 32 } });
  const chassis = addBody(w, { ...input.chassis, type: 'dynamic' });
  setAxisLocks(w, chassis, { rotation: [true, false, true] });
  const { position, friction, halfExtents } = input.ground;
  const ground = addBody(w, { type: 'static', position });
  addCollider(w, ground, { shape: { type: 'box', halfExtents }, friction, density: 1 });
  const d = createTrackDrive(w, chassis, drive);
  const bodies = [
    chassis,
    d.carrier,
    ...[d.left, d.right].flatMap((b) => [b.sprocket.body, b.idler.body, ...b.shoes]),
  ];
  const mass = bodies.reduce((sum, h) => sum + getMass(w, h), 0);
  expect(mass).toBeCloseTo(61, 9);
  const reaction = [0, 0, 0];
  for (let i = 1; i <= 5; i++) {
    applyTrackDrive(w, d, { torque: 36, lock: 1 });
    wasm(w, dt, {
      postSolve: ({ contact, impulse }) => {
        const sign = contact.bodyA === ground ? 1 : contact.bodyB === ground ? -1 : 0;
        for (let k = 0; k < 3; k++) reaction[k]! += sign * impulse[k]!;
      },
    });
    if (i === 1) {
      const r = reference.find((r) => r[0] === 1 && r[1] === i)!;
      const p = getTrackDriveState(w, d).differential;
      expect(p.speeds[0]).toBeCloseTo(r[3]!, 9);
      expect(p.torques[0]).toBeCloseTo(r[8]!, 8);
    }
  }
  for (let k = 0; k < 3; k++) {
    const momentum = bodies.reduce((v, h) => v + getMass(w, h) * getLinearVelocity(w, h)[k]!, 0);
    expect(momentum).toBeCloseTo(reaction[k]! + mass * 5 * dt * input.world.gravity[k]!, 8);
  }
  expect(reaction[1]!).toBeGreaterThan(0);
  expect(reaction[2]!).toBeGreaterThan(0);
  for (const belt of [d.left, d.right]) {
    const state = getArticulatedTrackState(w, belt);
    expect(state.maxPinGap).toBeLessThan(0.002);
    expect(state.driveTorque).toBe(0);
    expect(state.speed).toBeGreaterThan(0);
  }
  const r = reference.find((r) => r[0] === 1 && r[1] === 5)!;
  expect(Math.abs(getPosition(w, chassis)[2]! - r[16]!)).toBeLessThan(0.001);
}, 60000);

it('restores held brakes, pending loads, separate heat and drive reactions within a checkpoint', () => {
  const thermal = { heatCapacity: 10, cooling: 2, wearEnergy: 1e4 };
  const { w, d } = shaftRig({ lockThermal: thermal, brakeThermal: thermal });
  for (let i = 0; i < 3; i++) {
    applyTrackDrive(w, d, { torque: 36, rightBrake: 0.1 });
    wasm(w, dt);
  }
  applyTrackDrive(w, d, { torque: 24, rightBrake: 0.2, lock: 0.15 });
  const saved = snapshot(w);
  const replay = () => {
    wasm(w, dt);
    const s = getTrackDriveState(w, d);
    expect(s.lock.thermal!.generatedHeat).toBeGreaterThan(0);
    expect(s.rightBrake.thermal!.wear).toBeGreaterThan(0);
    expect(s.leftBrake.thermal!.generatedHeat).toBe(0);
    applyTrackDrive(w, d, { torque: 0 });
    step(w, dt);
    expect(getTrackDriveState(w, d).lock.status).toBe('released');
    return { hash: checksum(w), s };
  };
  const once = replay();
  restore(w, saved);
  expect(replay()).toEqual(once);
});

it('mounts on a moving chassis, uses its rotated axle and conserves angular momentum', () => {
  const w = createWorld({ dims: 3, gravity, solver: { iterations: 20 } });
  const chassis = addBody(w, {
    type: 'dynamic',
    mass: 20,
    inertia: [5, 6, 4],
    rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0],
  });
  const d = createTrackDrive(w, chassis, drive);
  expect(getPosition(w, d.left.sprocket.body)[2]).toBeCloseTo(0.6, 12);
  expect(getPosition(w, d.right.sprocket.body)[2]).toBeCloseTo(-0.6, 12);
  expect(getJoint(w, d.left.sprocket.axle)!.unwrappedAngle).toBe(0);
  applyTrackDrive(w, d, { torque: 15 });
  step(w, 0.001);
  const bodies = [
    chassis,
    d.carrier,
    ...[d.left, d.right].flatMap((b) => [b.sprocket.body, b.idler.body, ...b.shoes]),
  ];
  expect(getAngularVelocity(w, d.carrier)[2]!).toBeLessThan(0);
  expect(getAngularVelocity(w, chassis)[2]!).toBeGreaterThan(0);
  expect(bodies.reduce((sum, h) => sum + uptRotation(w, h).angularMomentum[2]!, 0)).toBeCloseTo(
    0,
    9
  );
  const moving = addBody(w, {
    type: 'dynamic',
    mass: 6,
    inertia: [1, 1, 1],
    angularVelocity: [0, 1, 0],
    linearVelocity: [1, 2, 3],
  });
  const pair = createTrackDrive(w, moving, {
    ...drive,
    id: 'moving',
    track: { ...drive.track, center: [1, 2, 3] },
  });
  expect(getLinearVelocity(w, pair.carrier)).toEqual(
    velocityAtPoint(w, moving, getPosition(w, pair.carrier))
  );
  expect(getTrackDriveState(w, pair).differential.speeds).toEqual([0, 0, 0]);
}, 30000);

it('rejects malformed mounts, late pack failures, invalid commands and missing or suspended ports atomically', () => {
  const w = createWorld({ dims: 3, gravity });
  const chassis = addBody(w, { type: 'dynamic', mass: 20, inertia: [5, 6, 4] });
  const initial = snapshot(w);
  for (const invalid of [
    { gauge: 0.2 },
    { id: ' ' },
    { brakeThermal: { heatCapacity: 0 } },
    { carrier: { mass: 1, inertia: [0, 1, 1] } },
  ]) {
    expect(() => createTrackDrive(w, chassis, { ...drive, ...invalid })).toThrow();
    expect(snapshot(w)).toEqual(initial);
  }
  const d = createTrackDrive(w, chassis, drive);
  const before = checksum(w);
  expect(() => createTrackDrive(w, chassis, drive)).toThrow(/duplicate/);
  expect(checksum(w)).toBe(before);
  for (const invalid of [
    { torque: 2, lock: 0.5, rightBrake: 2 },
    { torque: NaN },
    { torque: 4, lock: -1 },
  ]) {
    expect(() => applyTrackDrive(w, d, invalid)).toThrow();
    expect(checksum(w)).toBe(before);
  }
  setBodyEnabled(w, d.right.sprocket.body, false);
  const disabled = checksum(w);
  expect(() => applyTrackDrive(w, d, { torque: 1, lock: 1 })).toThrow(/disabled/);
  expect(checksum(w)).toBe(disabled);
  setBodyEnabled(w, d.right.sprocket.body, true);
  removeClutch(w, d.rightBrake);
  const missing = checksum(w);
  expect(() => applyTrackDrive(w, d, { torque: 1, lock: 1 })).toThrow(/coupling/);
  expect(checksum(w)).toBe(missing);
}, 30000);
