import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import sample from '../../examples/articulated-track-arm.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyForce,
  bodyCount,
  checksum,
  createArticulatedTrack,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getArticulatedTrackState,
  getLinearVelocity,
  getMass,
  getPosition,
  getTrackArmState,
  removeBody,
  removeJoint,
  restore,
  setJointMotor,
  setTrackArmPreload,
  snapshot,
  step,
  uptRotation,
  type TrackArmOptions,
} from '../src/index';

const { track } = sample,
  bar = track.roadArm;
const rows = readFileSync(new URL('./fixtures/chrono-track-arm.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));
const wasm = createWasmStepper();
function stand(roadArm: TrackArmOptions = bar, dynamic = false) {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 96 } });
  const chassis = dynamic
    ? addBody(w, { ...sample.chassis, type: 'dynamic' })
    : addBody(w, { type: 'static' });
  const t = createArticulatedTrack(w, chassis, {
    ...track,
    roadArm,
    roadWheels: 1,
    straightShoes: 8,
  });
  for (const b of [...t.shoes, t.sprocket.body, t.idler.body]) removeBody(w, b);
  return { w, arm: t.arms![0]!, chassis };
}

it('couples the actual shock lever and both inertias to the first implicit step', () => {
  const { w, arm } = stand(),
    dt = 1 / 400;
  const s = getTrackArmState(w, arm);
  const lever = (-0.24 * 0.484 - 0.104 * 0.406) / Math.hypot(0.484, 0.406);
  const J =
    0.77 + bar.mass * (0.144 ** 2 + 0.067 ** 2) + track.wheelMass * (0.288 ** 2 + 0.134 ** 2);
  const c = bar.damping + bar.shock.damping * lever ** 2;
  const expected = (dt * (8000 * 0.288 + bar.preload)) / (J + dt * (c + dt * bar.stiffness));
  expect(arm.wheel.radius).toBeCloseTo(0.305, 12);
  expect(s.shock!.lever).toBeCloseTo(lever, 11);
  expect(s.elasticEnergy).toBeCloseTo(2000, 10);
  applyForce(w, arm.wheel.body, [0, 8000, 0]);
  step(w, dt);
  const a = getTrackArmState(w, arm);
  expect(a.speed).toBeCloseTo(expected, 5);
  expect(a.springTorque).toBeCloseTo(bar.preload - (bar.damping + dt * bar.stiffness) * a.speed, 3);
  expect(a.shock!.length).toBeGreaterThan(s.shock!.length);
  expect(a.shock!.torque).toBeGreaterThan(0);
  expect(Math.hypot(...a.shock!.reaction)).toBeCloseTo(
    Math.abs(bar.shock.damping * lever * a.speed),
    3
  );
  expect(
    a.elasticEnergy + 0.5 * J * a.speed ** 2 + dt * (a.dampingPower + a.shock!.dampingPower)
  ).toBeLessThan(s.elasticEnergy);
  expect(getAngularVelocity(w, arm.wheel.body)[0]).toBeCloseTo(0, 8);
}, 30000);

it('matches loaded M113 torsion arms with and without the linear shock, including a mirrored mounting', () => {
  expect(rows).toHaveLength(60);
  for (const [side, shock] of [
    [0, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    const copy = structuredClone(bar);
    if (side)
      for (const p of [copy.pivot, copy.center, copy.shock.arm, copy.shock.chassis]) p[0] = -p[0]!;
    const { shock: damper, ...bare } = copy;
    const { w, arm } = stand(shock ? { ...bare, shock: damper } : bare);
    const origin = getPosition(w, arm.wheel.body);
    const advance = side ? wasm : step;
    const native = rows.filter((r) => r[0] === 400 && r[1] === side && r[2] === shock);
    for (let i = 1; i <= 10; i++) {
      applyForce(w, arm.wheel.body, [0, 8000, 0]);
      advance(w, 1 / 400);
      if (i !== 1 && i !== 10) continue;
      const r = native.find((x) => x[3] === i)!;
      const s = getTrackArmState(w, arm);
      const wheel = getPosition(w, arm.wheel.body);
      expect(Math.abs(s.angle - r[5]!)).toBeLessThan(0.006);
      expect(Math.abs(s.speed - r[6]!)).toBeLessThan(0.23);
      expect(Math.abs(wheel[2]! - origin[2]! - r[7]!)).toBeLessThan(0.0007);
      expect(Math.abs(wheel[1]! - origin[1]! - r[8]!)).toBeLessThan(0.0018);
      expect(Math.abs(s.springTorque - r[13]!)).toBeLessThan(180);
      if (shock) {
        expect(Math.abs(s.shock!.length - r[14]!)).toBeLessThan(0.0015);
        expect(Math.abs(s.shock!.force - r[16]!)).toBeLessThan(5.5);
      } else expect(s.shock).toBeUndefined();
    }
  }
}, 30000);

it('brings both pitch stops into action and replays a live preload change on the other stepper', () => {
  const { w, arm } = stand({ ...bar, limits: [-0.0005, 0.0006] });
  const saved = snapshot(w);
  for (const [sign, limit] of [
    [1, 0.0006],
    [-1, -0.0005],
  ] as const) {
    const run = (advance: typeof step) => {
      restore(w, saved);
      setTrackArmPreload(w, arm, sign * 10000);
      expect(getTrackArmState(w, arm).angle).toBeCloseTo(0, 12);
      for (let i = 0; i < 4; i++) advance(w, 1 / 400);
      return getTrackArmState(w, arm);
    };
    const s = run(step);
    expect(s.angle).toBeCloseTo(limit, 5);
    expect(sign * s.stopTorque).toBeLessThan(-9000);
    const checkpoint = snapshot(w);
    expect(run(wasm)).toEqual(s);
    expect(snapshot(w)).toEqual(checkpoint);
  }
  removeJoint(w, arm.shock!);
  expect(() => getTrackArmState(w, arm)).toThrow(/damper/);
}, 30000);

it('transfers the bar, damper and journal reactions to the free chassis without net impulse', () => {
  const { w, chassis, arm } = stand(bar, true);
  step(w, 0.001);
  const bodies = [chassis, arm.body, arm.wheel.body];
  for (let d = 0; d < 3; d++) {
    const net = bodies.reduce((s, b) => s + getMass(w, b) * getLinearVelocity(w, b)[d]!, 0);
    expect(net).toBeCloseTo(0, 8);
    // uptRotation measures the end orientation, after the impulses
    // used the entering world inertia. Compare the resulting small residual.
    const angular = bodies.reduce((s, b) => s + uptRotation(w, b).angularMomentum[d]!, 0);
    expect(Math.abs(angular)).toBeLessThan(1e-5);
  }
  expect(Math.abs(getAngularVelocity(w, chassis)[0]!)).toBeGreaterThan(0.0001);
  expect(getTrackArmState(w, arm).dampingPower).toBeGreaterThan(0);
});

it('assembles independent arms, rollers and a driven closed chain on rigid ground', () => {
  const w = createWorld({ dims: 3, gravity: sample.world.gravity, solver: { iterations: 20 } });
  const ground = addBody(w, { type: 'static', position: [0, -0.2, 0] });
  addCollider(w, ground, { shape: { type: 'box', halfExtents: [8, 0.2, 8] }, density: 1 });
  const t = createArticulatedTrack(w, addBody(w, { ...sample.chassis, type: 'dynamic' }), track);
  for (const [i, arm] of t.arms!.entries()) expect(arm.wheel).toBe(t.roadWheels[i]!);
  expect(t.arms![0]!.body).not.toBe(t.arms![1]!.body);
  setJointMotor(w, t.sprocket.axle, sample.speed, sample.maxTorque);
  for (let i = 0; i < 2; i++) step(w, sample.dt);
  const s = getArticulatedTrackState(w, t);
  expect(s.angularVelocity).toBeGreaterThan(0);
  expect(s.maxPinGap).toBeLessThan(0.002);
  for (const arm of t.arms!) {
    const a = getTrackArmState(w, arm);
    expect(a.angle).toBeLessThan(0);
    expect(a.shock!.dampingPower).toBeGreaterThan(0);
  }
}, 30000);

it('rejects incompatible, singular and interfering arm sweeps atomically', () => {
  const w = createWorld({ dims: 3 });
  const b = addBody(w, { type: 'static' });
  const fixed = checksum(w);
  const theta = 0.1;
  const pivot = [0, 0.1, 0.2];
  for (const roadArm of [
    { ...bar, pivot: [0.1, 0, 0] },
    { ...bar, limits: [0.1, 0.3] },
    { ...bar, damping: -1 },
    { ...bar, mass: 0 },
    { ...bar, preload: 1e8 },
    { ...bar, pivot: [0.12, 0.8, 0.2] },
    { ...bar, shock: { ...bar.shock, damping: 0 } },
    {
      ...bar,
      pivot,
      shock: {
        arm: [0, 0.2, 0.2],
        chassis: [0, 0.1 + 0.1 * Math.cos(theta), 0.2 + 0.1 * Math.sin(theta)],
        damping: 1,
      },
    },
  ])
    expect(() => createArticulatedTrack(w, b, { ...track, roadArm })).toThrow();
  for (const input of [
    { ...track, roadWheels: 0 },
    { ...track, roadSuspension: { stiffness: 30, limits: [-0.1, 0.1] } },
    { ...track, bogie: { mass: 1, inertia: [1, 1, 1], limits: [-0.1, 0.1] } },
    { ...track, straightShoes: 9 },
  ])
    expect(() => createArticulatedTrack(w, b, input)).toThrow();
  expect(bodyCount(w)).toBe(1);
  expect(checksum(w)).toBe(fixed);
});
