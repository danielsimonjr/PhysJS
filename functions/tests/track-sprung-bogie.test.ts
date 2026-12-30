import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import input from '../../examples/articulated-track-sprung.json';
import {
  addBody,
  applyForce,
  applyArticulatedTrackSoil,
  checksum,
  createArticulatedTrack,
  createSoil,
  createWorld,
  createWasmStepper,
  getAngularVelocity,
  getArticulatedTrackState,
  getJoint,
  getJointReaction,
  getLinearVelocity,
  getMass,
  getPosition,
  getTrackBogieState,
  getTrackSuspensionState,
  removeBody,
  restore,
  setJointMotor,
  setTrackBogiePreload,
  snapshot,
  step,
  type ArticulatedTrackOptions,
  type TrackBogieOptions,
} from '../src/index';

const rows = readFileSync(new URL('./fixtures/chrono-sprung-bogie.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const offsets = [0, 0.08, -0.08];
const { track } = input;
const bogie = track.bogie;
const wasm = createWasmStepper();
function bench(options: TrackBogieOptions = bogie, extra: Partial<ArticulatedTrackOptions> = {}) {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 96 } });
  const t = createArticulatedTrack(w, addBody(w, { type: 'static' }), {
    ...track,
    bogie: options,
    ...extra,
  });
  for (const shoe of t.shoes) removeBody(w, shoe);
  const p = t.bogies![0]!;
  return { w, p };
}

it('checks the two-coordinate inertia, nonlinear wheel locations and both native spring laws', () => {
  expect(rows).toHaveLength(78);
  for (const r of rows) {
    const hz = r[1]!,
      step = r[2]!,
      o = offsets[r[0]!]!,
      a = 0.3 + o,
      b = 0.3 - o;
    const initial = step <= hz / 10;
    expect(r[7]!).toBeCloseTo((initial ? 35 : 10) - 10000 * r[3]! - 220 * r[4]!, 9);
    expect(r[8]!).toBeCloseTo((initial ? -1.4 : 2.8) - 280 * r[5]! - 6 * r[6]!, 9);
    expect(r[9]!).toBeCloseTo(-r[3]! + a * Math.sin(r[5]!), 11);
    expect(r[12]!).toBeCloseTo(-r[3]! - b * Math.sin(r[5]!), 11);
    if (step !== 1) continue;
    const h = 1 / hz,
      m = 9 + 220 * h + 10000 * h * h,
      d = 3 * (b - a);
    const I = 0.1 + 3 * (a * a + b * b) + 6 * h + 280 * h * h;
    const F = (35 - 140) * h,
      M = ((a - b) * 70 - 1.4) * h;
    expect(r[4]!).toBeCloseTo((I * F - d * M) / (m * I - d * d), 9);
    expect(r[6]!).toBeCloseTo((m * M - d * F) / (m * I - d * d), 8);
  }
});

for (const hz of [240, 960]) {
  it(
    'couples heave and pitch under asymmetric loads against Chrono at ' + hz + ' Hz',
    () => {
      const dt = 1 / hz,
        advance = hz === 240 ? step : wasm;
      // The standalone reference compares 300 ms at both rates. Exercise
      // the load reversal at 240 Hz and the first pulse at 960 Hz here.
      const end = hz === 240 ? 36 : 24;
      for (const [mode, pivotOffset] of offsets.entries()) {
        const { w, p } = bench({ ...bogie, pivotOffset });
        const y0 = getPosition(w, p.body)[1]!;
        const expected = rows.filter((r) => r[0] === mode && r[1] === hz && r[2]! <= end);
        expect(expected).toHaveLength(hz === 240 ? 7 : 2);
        for (let i = 1; i <= end; i++) {
          if (i === hz / 10 + 1) setTrackBogiePreload(w, p, { force: 10, torque: 2.8 });
          const loads = i <= hz / 20 ? [70, 70] : i <= hz / 10 ? [42, -42] : [-25, 60];
          for (const [j, wheel] of p.wheels.entries()) applyForce(w, wheel.body, [0, loads[j]!, 0]);
          advance(w, dt);
          if (i !== expected[0]?.[2]) continue;
          const r = expected.shift()!,
            s = getTrackBogieState(w, p),
            q = s.suspension!,
            t = s.torsion!;
          expect(Math.abs(q.travel - r[3]!)).toBeLessThan(1e-6);
          expect(Math.abs(q.speed - r[4]!)).toBeLessThan(3e-5);
          expect(Math.abs(s.angle - r[5]!)).toBeLessThan(2.5e-5);
          expect(Math.abs(s.speed - r[6]!)).toBeLessThan(0.0006);
          expect(Math.abs(q.springForce - r[7]!)).toBeLessThan(0.01);
          expect(Math.abs(t.springTorque - r[8]!)).toBeLessThan(0.008);
          expect(q.preload).toBeCloseTo(i <= hz / 10 ? 35 : 10, 10);
          expect(t.preload).toBeCloseTo(i <= hz / 10 ? -1.4 : 2.8, 10);
          expect(q.stopForce).toBeCloseTo(0, 10);
          expect(t.stopTorque).toBeCloseTo(0, 10);
          expect(q.elasticEnergy).toBeCloseTo(5000 * (q.travel - q.preload / 10000) ** 2, 11);
          expect(t.elasticEnergy).toBeCloseTo(140 * (s.angle - t.preload / 280) ** 2, 11);
          expect(q.dampingPower).toBeCloseTo(220 * q.speed ** 2, 10);
          expect(t.dampingPower).toBeCloseTo(6 * s.speed ** 2, 10);
          for (const [j, wheel] of p.wheels.entries()) {
            const y = getPosition(w, wheel.body)[1]! - y0,
              force = getJointReaction(w, wheel.axle).force[1]!;
            expect(Math.abs(y - r[9 + 3 * j]!)).toBeLessThan(1e-5);
            expect(Math.abs(force - r[11 + 3 * j]!)).toBeLessThan(0.02);
            expect(getAngularVelocity(w, wheel.body)[0]!).toBeCloseTo(0, 9);
          }
          if (i !== 1) continue;
          // From rest, backward Euler dissipates one extra quadratic
          // increment of kinetic and elastic energy in this first step.
          const a = 0.3 + pivotOffset,
            b = 0.3 - pivotOffset;
          const v = q.speed,
            u = s.speed;
          const twiceK = 3 * (v * v + (v - a * u) ** 2 + (v + b * u) ** 2) + 0.1 * u * u;
          const work = (-105 * v + (70 * (a - b) - 1.4) * u) * dt;
          expect(work).toBeCloseTo(
            twiceK +
              dt * (q.dampingPower + t.dampingPower) +
              dt ** 2 * (10000 * v * v + 280 * u * u),
            10
          );
        }
        expect(expected).toHaveLength(0);
      }
    },
    90000
  );
}

it('crosses both travel ranges, separates limit reactions and replays live preload on Wasm', () => {
  const { w, p } = bench({
    ...bogie,
    pivotOffset: 0,
    limits: [-0.001, 0.002],
    suspension: { ...bogie.suspension, limits: [-0.001, 0.002] },
  });
  const run = (advance: typeof step) => {
    for (const dir of [1, -1]) {
      setTrackBogiePreload(w, p, { force: 25, torque: dir * 2 });
      for (let j = 1; j <= 8; j++) {
        for (const [k, wheel] of p.wheels.entries())
          applyForce(w, wheel.body, [0, -dir * (k ? 240 : 60), 0]);
        advance(w, 1 / 240);
      }
      const s = getTrackBogieState(w, p),
        q = s.suspension!,
        t = s.torsion!;
      expect(s.angle).toBeCloseTo(dir > 0 ? 0.002 : -0.001, 6);
      expect(q.travel).toBeCloseTo(dir > 0 ? 0.002 : -0.001, 6);
      expect(q.stopForce * dir).toBeLessThan(-200);
      expect(t.stopTorque * dir).toBeLessThan(-40);
      expect(s.force[1]!).toBeCloseTo(-q.springForce - q.stopForce, 9);
      expect(s.torque[0]!).toBeCloseTo(t.springTorque + t.stopTorque, 9);
    }
    return [checksum(w), getTrackBogieState(w, p)] as const;
  };
  const start = snapshot(w);
  const expected = run(step);
  const loaded = snapshot(w);
  setTrackBogiePreload(w, p, { torque: 3 });
  restore(w, loaded);
  expect(getTrackBogieState(w, p)).toEqual(expected[1]);
  restore(w, start);
  expect(run(wasm)).toEqual(expected);
}, 30000);

it('supports independent pitch or heave and nested wheel springs without extra carriage mass', () => {
  const { suspension, torsion, ...base } = bogie;
  for (const cfg of [{ ...base, suspension }, { ...base, torsion }, base]) {
    const { w, p } = bench(cfg, {
      roadSuspension: { stiffness: 5000, damping: 100, preload: 20, limits: [-0.01, 0.02] },
    });
    applyForce(w, p.wheels[0].body, [0, 60, 0]);
    step(w, 1 / 240);
    const r = getTrackBogieState(w, p);
    expect(!!r.torsion).toBe('torsion' in cfg);
    expect(!!r.suspension).toBe('suspension' in cfg);
    expect(getJoint(w, p.pivot)!.type).toBe(cfg === base ? 'hinge' : 'generic');
    for (const [i, wheel] of p.wheels.entries()) {
      const support = getTrackSuspensionState(w, wheel);
      // The wheel slider and the beam may move almost together. Measure
      // the actual load transfer instead of requiring large relative motion.
      const applied = i === 0 ? 60 : 0;
      const speed = getLinearVelocity(w, wheel.body)[1]!;
      expect(3 * 240 * speed).toBeCloseTo(applied - support.springForce, 8);
      expect(support.preload).toBeCloseTo(20, 10);
      expect(support.stopForce).toBeCloseTo(0, 10);
    }
    const before = checksum(w);
    expect(() => setTrackBogiePreload(w, p, { force: 60, torque: 2 })).toThrow(/spring/);
    expect(checksum(w)).toBe(before);
  }
}, 30000);

it('rejects invalid lever arms, springs, offsets and live loads atomically', () => {
  const w = createWorld({ dims: 3 });
  const chassis = addBody(w, { type: 'static' }),
    initial = snapshot(w);
  for (const patch of [
    { pivotOffset: 0.3 },
    { pivotOffset: -0.4 },
    { pivotOffset: NaN },
    { suspension: { stiffness: 100, limits: [-0.9, 0.02] } },
    { torsion: { stiffness: 0 } },
    { torsion: { stiffness: 1, damping: -1 } },
    { torsion: { stiffness: 1e-300, preload: 1e300 } },
  ]) {
    expect(() =>
      createArticulatedTrack(w, chassis, { ...track, bogie: { ...bogie, ...patch } })
    ).toThrow();
    expect(snapshot(w)).toEqual(initial);
  }
  const p = createArticulatedTrack(w, chassis, track).bogies![0]!,
    before = checksum(w);
  expect(() => setTrackBogiePreload(w, p, { force: 100, torque: Infinity })).toThrow();
  expect(() => setTrackBogiePreload(w, p, { force: -1 })).toThrow();
  expect(() => setTrackBogiePreload(w, p, {})).toThrow();
  expect(checksum(w)).toBe(before);
  removeBody(w, p.body);
  expect(() => getTrackBogieState(w, p)).toThrow(/live/);
});

it('carries sprung bogie reactions through the complete belt and soil', () => {
  const w = createWorld({ ...input.world, dims: 3 });
  const ch = addBody(w, { ...input.chassis, type: 'dynamic' });
  const t = createArticulatedTrack(w, ch, track),
    p = t.bogies![0]!,
    soil = createSoil(input.soil);
  const bodies = [
    ch,
    p.body,
    ...[t.sprocket, t.idler, ...t.roadWheels].map((x) => x.body),
    ...t.shoes,
  ];
  const mass = bodies.reduce((sum, b) => sum + getMass(w, b), 0);
  expect(mass).toBeCloseTo(61, 9);
  setJointMotor(w, t.sprocket.axle, input.speed, input.maxTorque);
  const impulse = [0, 0, 0];
  for (let i = 0; i < 5; i++) {
    const [r] = applyArticulatedTrackSoil(w, soil, [t], input.dt);
    for (let k = 0; k < 3; k++) impulse[k]! += input.dt * r!.force[k]!;
    step(w, input.dt);
    expect(getArticulatedTrackState(w, t).maxPinGap).toBeLessThan(0.0003);
  }
  for (let k = 0; k < 3; k++) {
    const momentum = bodies.reduce(
      (sum, b) => sum + getMass(w, b) * getLinearVelocity(w, b)[k]!,
      0
    );
    expect(momentum).toBeCloseTo(impulse[k]! + mass * w.gravity[k]! * w.time, 8);
  }
  const state = getTrackBogieState(w, p);
  expect(Math.abs(state.angle)).toBeGreaterThan(0.00001);
  expect(state.suspension!.travel).toBeLessThan(0);
}, 60000);
