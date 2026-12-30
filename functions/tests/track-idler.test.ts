import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import sample from '../../examples/articulated-track-idler.json' with { type: 'json' };
import {
  addBody,
  applyForce,
  checksum,
  createArticulatedTrack,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getArticulatedTrackState,
  getLinearVelocity,
  getMass,
  getTrackIdlerState,
  getTrackSuspensionState,
  removeBody,
  removeJoint,
  restore,
  setAngularVelocity,
  setJointMotor,
  setTrackIdlerPreload,
  snapshot,
  step,
  uptRotation,
  type TrackIdlerOptions,
} from '../src/index';

const { track, dt } = sample;
const { idlerCarrier: mount, ...base } = track;
const rows = readFileSync(new URL('./fixtures/chrono-track-idler.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));
const wasm = createWasmStepper();

function stand(idlerCarrier: TrackIdlerOptions = mount, dynamic = false) {
  const w = createWorld({ ...sample.world, dims: 3 });
  const chassis = dynamic
    ? addBody(w, { type: 'dynamic', mass: 120, inertia: [15, 16, 17] })
    : addBody(w, { type: 'static' });
  const t = createArticulatedTrack(w, chassis, { ...base, idlerCarrier });
  for (const h of [...t.shoes, t.sprocket.body]) removeBody(w, h);
  return { w, chassis, idler: t.idlerCarrier!, wheel: t.idler };
}

it('includes the carrier in the implicit idler mass and resolves the large offset bearing torque', () => {
  expect(rows).toHaveLength(44);
  const { w, idler, wheel } = stand();
  const bare = createWorld({ ...sample.world, dims: 3 });
  const { stiffness: k, damping: c, preload } = mount.tensioner;
  const t = createArticulatedTrack(bare, addBody(bare, { type: 'static' }), {
    ...base,
    idlerTensioner: { stiffness: k, damping: c, preload, limits: mount.limits },
  });
  for (const h of [...t.shoes, t.sprocket.body]) removeBody(bare, h);
  const loaded = snapshot(w),
    guided = snapshot(bare);
  for (const r of rows.filter((s) => !s[2] && s[3] === 1)) {
    restore(w, loaded);
    restore(bare, guided);
    const h = 1 / r[0]!;
    applyForce(w, wheel.body, [0, 0, -r[4]!]);
    applyForce(bare, t.idler.body, [0, 0, -r[4]!]);
    step(w, h);
    step(bare, h);
    const s = getTrackIdlerState(w, idler);
    const speed = (m: number) => (h * (preload - r[4]!)) / (m + h * (c + h * k));
    const mass = track.wheelMass + mount.mass;
    expect(s.speed).toBeCloseTo(speed(mass), 10);
    expect(s.speed).toBeCloseTo(-r[8]!, 9);
    expect(s.travel).toBeCloseTo(-r[7]!, 11);
    expect(s.torque[1]).toBeCloseTo(r[16]!, 4);
    expect(s.bearing.force[2]).toBeCloseTo(-r[17]!, 4);
    expect(s.tensioner.reaction[2]).toBeCloseTo(r[12]!, 4);
    expect(s.tensioner.dampingPower).toBeCloseTo(c * s.speed ** 2, 9);
    const end =
      s.tensioner.elasticEnergy + 0.5 * mass * s.speed ** 2 + h * s.tensioner.dampingPower;
    expect(end).toBeLessThan((0.5 * preload ** 2) / k - r[4]! * s.travel);
    const unladen = getTrackSuspensionState(bare, t.idler);
    expect(unladen.speed).toBeCloseTo(speed(track.wheelMass), 10);
    expect(Math.abs(unladen.speed - s.speed)).toBeGreaterThan(0.01);
  }
}, 30000);

it('matches both M113 idler mountings through the load reversal and brake onset on TS and Wasm', () => {
  for (const side of [0, 1]) {
    const copy = structuredClone(mount);
    if (side)
      for (const v of [copy.center, copy.guide, copy.tensioner.chassis, copy.tensioner.carrier])
        v[0] = -v[0]!;
    const { w, idler, wheel } = stand(copy);
    setAngularVelocity(w, wheel.body, [sample.speed, 0, 0]);
    let tick = 0;
    const advance = side ? wasm : step;
    for (const r of rows.filter((s) => s[1] === side && s[2] && s[3]! > 0 && s[3]! <= 81)) {
      while (tick < r[3]!) {
        if (++tick === 81) setJointMotor(w, wheel.axle, 0, sample.brake);
        applyForce(w, wheel.body, [0, r[5]!, -r[4]!]);
        advance(w, dt);
      }
      const s = getTrackIdlerState(w, idler);
      expect(s.travel).toBeCloseTo(-r[7]!, 10);
      expect(s.speed).toBeCloseTo(-r[8]!, 8);
      expect(s.spinSpeed).toBeCloseTo(-r[9]!, 9);
      expect(s.tensioner.length).toBeCloseTo(r[10]!, 11);
      expect(s.tensioner.speed).toBeCloseTo(r[11]!, 9);
      expect(s.tensioner.force).toBeCloseTo(r[12]!, 4);
      expect(s.force[1]).toBeCloseTo(r[13]!, 5);
      expect(s.torque[0]).toBeCloseTo(-r[15]!, 5);
      expect(s.torque[1]).toBeCloseTo(r[16]!, 4);
      expect(s.torque[2]).toBeCloseTo(-r[14]!, 5);
      expect(s.bearing.force[1]).toBeCloseTo(r[18]!, 5);
      expect(s.bearing.torque[0]).toBeCloseTo(-r[6]!, 5);
      expect(s.stopForce).toBe(0);
    }
    expect(tick).toBe(81);
  }
}, 30000);

it('replays signed preload changes and both stroke stops across steppers', () => {
  const { w, idler } = stand({ ...mount, limits: [-0.00001, 0.00001] });
  const before = snapshot(w);
  for (const sign of [1, -1]) {
    restore(w, before);
    setTrackIdlerPreload(w, idler, sign * 4000);
    const changed = getTrackIdlerState(w, idler);
    expect(changed.tensioner.preload).toBeCloseTo(sign * 4000, 9);
    expect(changed.speed).toBe(0);
    step(w, dt);
    const saved = snapshot(w);
    step(w, dt);
    const after = snapshot(w);
    const state = getTrackIdlerState(w, idler);
    expect(state.travel).toBeCloseTo(sign * 0.00001, 10);
    expect(sign * state.stopForce).toBeLessThan(-3900);
    restore(w, saved);
    wasm(w, dt);
    expect(snapshot(w)).toEqual(after);
    expect(getTrackIdlerState(w, idler)).toEqual(state);
  }
}, 30000);

it('projects offset eye loads along the pitched guide and conserves free chassis momentum', () => {
  const pitch = 0.17;
  const { w, idler, wheel, chassis } = stand(
    { ...mount, pitch, tensioner: { ...mount.tensioner, carrier: [0.2, 0.1, 0], preload: 2500 } },
    true
  );
  const s = getTrackIdlerState(w, idler);
  const ratio = (0.1 * Math.sin(pitch) + 0.5 * Math.cos(pitch)) / Math.hypot(0.1, 0.5);
  expect(s.tensioner.ratio).toBeCloseTo(ratio, 11);
  expect(s.tensioner.alongGuide).toBeCloseTo(2500 * ratio, 9);
  setAngularVelocity(w, wheel.body, [sample.speed, 0, 0]);
  setJointMotor(w, wheel.axle, 0, sample.brake);
  step(w, dt);
  const bodies = [chassis, idler.body, wheel.body];
  for (let d = 0; d < 3; d++) {
    const p = bodies.reduce((s, b) => s + getMass(w, b) * getLinearVelocity(w, b)[d]!, 0);
    const L = bodies.reduce((s, b) => s + uptRotation(w, b).angularMomentum[d]!, 0);
    expect(p).toBeCloseTo(0, 9);
    expect(L).toBeCloseTo(d === 0 ? 1.12 * sample.speed : 0, 4);
  }
  expect(Math.hypot(...getAngularVelocity(w, chassis))).toBeGreaterThan(0.0001);
  const after = getTrackIdlerState(w, idler);
  expect(after.stopForce).toBe(0);
  expect(after.speed).toBeGreaterThan(0);
  expect(after.tensioner.speed).toBeCloseTo(after.tensioner.ratio * after.speed, 5);
}, 30000);

it('keeps the massive idler, split wheel rims and powered closed belt in a single world', () => {
  const w = createWorld({ ...sample.world, dims: 3, solver: { iterations: 16 } });
  const t = createArticulatedTrack(w, addBody(w, { type: 'static' }), track);
  expect(t.idlerCarrier!.wheel).toBe(t.idler);
  expect(getMass(w, t.idler.body)).toBeCloseTo(track.wheelMass, 10);
  setTrackIdlerPreload(w, t.idlerCarrier!, 100);
  setJointMotor(w, t.sprocket.axle, 1, 60);
  for (let i = 0; i < 3; i++) step(w, dt);
  const state = getArticulatedTrackState(w, t);
  expect(state.angularVelocity).toBeGreaterThan(0);
  expect(state.maxPinGap).toBeLessThan(0.001);
  const loaded = getTrackIdlerState(w, t.idlerCarrier!);
  expect(loaded.travel).toBeGreaterThan(0);
  expect(loaded.tensioner.dampingPower).toBeGreaterThan(0);
}, 30000);

it('rejects invalid idler geometry, conflicting guides and failed preload edits atomically', () => {
  const { w, idler, chassis } = stand();
  const before = checksum(w);
  for (const patch of [
    { pitch: Math.PI / 2 },
    { mass: 0 },
    { wheelInertia: [1, 0, 2] },
    { inertia: [1, 2, Infinity] },
    { limits: [0, 0] },
    { limits: [0.1, 0.2] },
    { guide: [0, 1] },
    { limits: [-0.5, 0.05] },
    ...[{ damping: -2 }, { preload: -500000 }, { stiffness: 0 }, { chassis: [0.2, 0, 0] }].map(
      (x) => ({ tensioner: { ...mount.tensioner, ...x } })
    ),
  ])
    expect(() =>
      createArticulatedTrack(w, chassis, { ...track, idlerCarrier: { ...mount, ...patch } })
    ).toThrow();
  expect(() =>
    createArticulatedTrack(w, chassis, {
      ...track,
      idlerTensioner: { limits: mount.limits, stiffness: 100 },
    })
  ).toThrow(/replaces/);
  expect(() => setTrackIdlerPreload(w, idler, -600000)).toThrow();
  expect(checksum(w)).toBe(before);
  removeJoint(w, idler.guide);
  expect(() => getTrackIdlerState(w, idler)).toThrow(/live/);
  expect(() => setTrackIdlerPreload(w, idler, 10)).toThrow(/live/);
});
