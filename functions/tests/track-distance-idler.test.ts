import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import sample from '../../examples/articulated-track-distance-idler.json' with { type: 'json' };
import {
  addBody,
  applyForce,
  checksum,
  createArticulatedTrack,
  createWorld,
  createWasmStepper,
  getAngularVelocity,
  getArticulatedTrackState,
  getMass,
  getLinearVelocity,
  getPosition,
  getTrackDistanceIdlerState,
  getTrackArmState,
  removeBody,
  removeJoint,
  restore,
  setJointMotor,
  setTrackIdlerDistance,
  snapshot,
  step,
  uptRotation,
  type TrackDistanceIdlerOptions,
} from '../src/index';

const rows = readFileSync(
  new URL('./fixtures/chrono-track-distance-idler.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));
const wasm = createWasmStepper();
const { track, dt } = sample;
const { distanceIdler: mount, roadArm } = track;
function stand(side = 1, extend = true, dynamic = false) {
  const w = createWorld({ ...sample.world, dims: 3 });
  const chassis = dynamic
    ? addBody(w, { type: 'dynamic', mass: 180, inertia: [130, 140, 150] })
    : addBody(w, { type: 'static' });
  const a = structuredClone(roadArm),
    b = structuredClone(mount);
  if (side === 0)
    for (const v of [
      a.pivot,
      a.center,
      a.shock.chassis,
      a.shock.arm,
      b.pivot,
      b.center,
      b.tensioner.carrier,
      b.tensioner.arm,
    ])
      v[0] = -v[0]!;
  const { carrier, arm } = b.tensioner;
  const distanceIdler: TrackDistanceIdlerOptions = extend
    ? b
    : { ...b, tensioner: { carrier, arm } };
  const t = createArticulatedTrack(w, chassis, { ...track, roadArm: a, distanceIdler });
  for (const h of [...t.shoes, t.sprocket.body]) removeBody(w, h);
  return { w, chassis, d: t.distanceIdler! };
}

it('ties the powered idler to the last road arm, matching native fixed-length and extending controls', () => {
  expect(rows).toHaveLength(45);
  for (const [side, extend] of [
    [0, false],
    [0, true],
    [1, true],
  ] as const) {
    const { w, d } = stand(side, extend);
    const advance = side ? wasm : step;
    const origin = getPosition(w, d.wheel.body);
    let tick = 0;
    for (const r of rows.filter((r) => r[1] === 800 && r[2] === side && Boolean(r[3]) === extend)) {
      for (; tick < r[4]!; tick++) {
        const i = tick + 1;
        applyForce(w, d.arm.wheel.body, [
          0,
          i <= 20 ? 30000 : i <= 40 ? 45000 : i <= 60 ? 20000 : 34000,
          0,
        ]);
        applyForce(w, d.wheel.body, [0, 0, i <= 40 ? -12000 : 4500]);
        advance(w, dt);
      }
      const s = getTrackDistanceIdlerState(w, d),
        arm = getTrackArmState(w, d.arm),
        hub = getPosition(w, d.wheel.body);
      expect(s.tensioner.prescribed).toBeCloseTo(r[14]!, 12);
      expect(Math.abs(s.tensioner.length - r[15]!)).toBeLessThan(5e-7);
      expect(Math.abs(hub[2]! - origin[2]! - r[11]!)).toBeLessThan(0.0001);
      expect(Math.abs(hub[1]! - origin[1]! - r[12]!)).toBeLessThan(0.00001);
      expect(Math.abs(arm.angle - r[7]!)).toBeLessThan(0.001);
      expect(Math.abs(s.speed - r[13]!)).toBeLessThan(0.025);
      expect(Math.abs(s.tensioner.reaction[2]! - r[17]!)).toBeLessThan(18);
      expect(Math.abs(s.tensioner.reaction[1]! - r[19]!)).toBeLessThan(18);
      if (tick === 1) {
        expect(Math.abs(s.tensioner.reaction[2]! - r[17]!)).toBeLessThan(1);
        expect(s.tensioner.armTorque).toBeGreaterThan(0);
        expect(s.tensioner.carrierTorque).toBeLessThan(0);
      }
    }
    expect(tick).toBe(80);
    const s = getTrackDistanceIdlerState(w, d);
    expect(s.tensioner.force).toBeLessThan(-4000);
    expect(s.tensioner.remaining).toBe(0);
  }
}, 30000);

it('balances the entering effective inertia of two free hinges and their four rigid bodies', () => {
  const { w, d } = stand(1, false);
  applyForce(w, d.wheel.body, [0, 0, -12000]);
  applyForce(w, d.arm.wheel.body, [0, 30000, 0]);
  step(w, dt);
  // The length Jacobian has components +0.08056 on the arm and −0.2 on the idler.
  const armInertia = 0.77 + 75.26 * (0.067 ** 2 + 0.144 ** 2) + 35.56 * (0.134 ** 2 + 0.288 ** 2);
  const idlerInertia = 0.14 + 10 * 0.1 ** 2 + 25.76 * 0.2 ** 2;
  const lever = (-0.24 * 0.484 - 0.104 * 0.406) / Math.hypot(0.484, 0.406);
  const ratio = (0.134 - 0.0534393125128106) / 0.2;
  const J = armInertia + ratio ** 2 * idlerInertia;
  const drive = 30000 * 0.288 - 10000 + 12000 * 0.2 * ratio;
  const expected = (dt * drive) / (J + dt * (500 + 100 * lever ** 2 + dt * 25000));
  const arm = getTrackArmState(w, d.arm),
    s = getTrackDistanceIdlerState(w, d);
  expect(arm.speed).toBeCloseTo(expected, 7);
  expect(s.speed).toBeCloseTo(ratio * expected, 7);
  expect(s.tensioner.reaction[2]).toBeCloseTo(12000 - (idlerInertia * s.speed) / (dt * 0.2), 6);
  expect(getAngularVelocity(w, d.wheel.body)[0]).toBeCloseTo(0, 11);
  expect(getMass(w, d.wheel.body)).toBeCloseTo(25.76, 10);
  expect(getMass(w, d.arm.wheel.body)).toBeCloseTo(35.56, 10);
}, 30000);

it('reverses the extension without a position jump and replays the motor clock between steppers', () => {
  const { w, d } = stand();
  for (let i = 0; i < 4; i++) step(w, dt);
  const pre = getTrackDistanceIdlerState(w, d);
  expect(pre.tensioner.prescribed).toBeCloseTo(0.8215, 12);
  setTrackIdlerDistance(w, d, 0.82, 3.5 * dt);
  expect(getTrackDistanceIdlerState(w, d).tensioner.length).toBe(pre.tensioner.length);
  step(w, dt);
  const saved = snapshot(w);
  const advance = (fn: typeof step) => {
    for (let i = 0; i < 4; i++) fn(w, dt);
    const s = getTrackDistanceIdlerState(w, d);
    expect(s.tensioner.prescribed).toBe(0.82);
    expect(s.tensioner.remaining).toBe(0);
    expect(s.tensioner.length).toBeCloseTo(0.82, 5);
    return snapshot(w);
  };
  const after = advance(step);
  restore(w, saved);
  expect(advance(wasm)).toEqual(after);
}, 30000);

it('exchanges momentum across the suspension, pivoted wheel and free chassis', () => {
  const { w, chassis, d } = stand(1, true, true);
  step(w, dt);
  for (let k = 0; k < 3; k++) {
    const all = [d.body, d.arm.body, d.wheel.body, d.arm.wheel.body, chassis];
    const linear = all.reduce((n, h) => n + getMass(w, h) * getLinearVelocity(w, h)[k]!, 0);
    const angular = all.reduce((n, h) => n + uptRotation(w, h).angularMomentum[k]!, 0);
    expect(linear).toBeCloseTo(0, 8);
    expect(angular).toBeCloseTo(0, 4);
  }
  expect(Math.hypot(...getAngularVelocity(w, chassis))).toBeGreaterThan(0.001);
}, 30000);

it('holds the rod with a closed powered track and multiple road arms', () => {
  const w = createWorld({ ...sample.world, dims: 3, solver: { iterations: 12 } });
  const t = createArticulatedTrack(w, addBody(w, { type: 'static' }), {
    ...track,
    straightShoes: 12,
    roadWheels: 2,
  });
  const d = t.distanceIdler!;
  expect(d.arm).toBe(t.arms![1]!);
  setJointMotor(w, t.sprocket.axle, 2, 240);
  step(w, dt);
  const state = getArticulatedTrackState(w, t);
  expect(state.angularVelocity).toBeGreaterThan(0);
  expect(state.maxPinGap).toBeLessThan(0.003);
  expect(getTrackDistanceIdlerState(w, d).tensioner.length).toBeCloseTo(0.820375, 5);
}, 30000);

it('rejects unreachable pitch ranges, toggles and invalid actuator edits atomically', () => {
  const { w, chassis, d } = stand();
  const before = checksum(w);
  const { roadArm: _, ...withoutArm } = track;
  expect(() => createArticulatedTrack(w, chassis, withoutArm)).toThrow(/road arms/);
  for (const change of [
    { limits: [-0.05, 0.05] },
    { pivot: [0, 0, 0] },
    { mass: 0 },
    { wheelMass: -1 },
    { wheelInertia: [1, 2, 0] },
    ...[{ carrier: mount.pivot }, { distance: 1.01 }, { duration: 0 }, { distance: NaN }].map(
      (p) => ({ tensioner: { ...mount.tensioner, ...p } })
    ),
  ])
    expect(() =>
      createArticulatedTrack(w, chassis, { ...track, distanceIdler: { ...mount, ...change } })
    ).toThrow();
  expect(() => setTrackIdlerDistance(w, d, d.range[0] - 0.001, 0.01)).toThrow(/reach/);
  expect(() => setTrackIdlerDistance(w, d, 0.82, 0)).toThrow();
  expect(checksum(w)).toBe(before);
  removeJoint(w, d.arm.pivot);
  expect(() => setTrackIdlerDistance(w, d, 0.82, 0.01)).toThrow(/live/);
  expect(() => getTrackDistanceIdlerState(w, d)).toThrow(/live/);
});
