import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import cfg from '../../examples/articulated-track-paired.json' with { type: 'json' };
import {
  addBody,
  applyForce,
  applyForceAtPoint,
  applyTorque,
  checksum,
  createArticulatedTrack,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getArticulatedTrackState,
  getJoint,
  getLinearVelocity,
  getMass,
  getPosition,
  removeJoint,
  restore,
  setBodyEnabled,
  setBodyType,
  snapshot,
  step,
  velocityAtPoint,
  type ArticulatedTrackOptions,
} from '../src/index';

const { track } = cfg;
const { doublePin, pinBending, ...single } = track;
const wasm = createWasmStepper();
const gravity = [0, 0, 0];
const rows = readFileSync(new URL('./fixtures/chrono-track-paired.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));

function stand(bending: boolean | 'sampled') {
  const w = createWorld({ dims: 3, gravity, solver: { iterations: 240 } });
  const t = createArticulatedTrack(w, addBody(w, { type: 'static' }), {
    ...single,
    doublePin,
    ...(bending && {
      pinBending:
        bending === 'sampled' ? { ...pinBending, integration: 'sampled' as const } : pinBending,
    }),
  });
  const c = t.doublePin!.connectors,
    s = t.shoes;
  setBodyType(w, s[0]!, 'static');
  for (const h of [t.sprocket.body, t.idler.body, ...s.slice(3), ...c.slice(4)])
    setBodyEnabled(w, h, false);
  const chain = [c[0]!, c[1]!, s[1]!, c[2]!, c[3]!, s[2]!];
  const load = (vertical: number) => {
    const tip = s[2]!,
      x = getPosition(w, tip);
    applyForceAtPoint(w, tip, [0, vertical, -400], [x[0]! - 0.07, x[1]!, x[2]!]);
    applyForce(w, c[2]!, [0, 600, -200]);
  };
  return { w, t, chain, load };
}

it('places two independently massive connectors and four pin axes on each rotating pitch', () => {
  const w = createWorld({ dims: 3, gravity });
  const ch = addBody(w, {
    type: 'dynamic',
    mass: 100,
    inertia: [1, 2, 3],
    position: [1, 2, 3],
    rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0],
    angularVelocity: [0, 2, 0],
  });
  const t = createArticulatedTrack(w, ch, track);
  const s = getArticulatedTrackState(w, t);
  const bars = t.doublePin!.connectors;
  expect(bars).toHaveLength(t.shoes.length * 2);
  expect(t.pins).toHaveLength(t.shoes.length * 4);
  expect(s.pinPairs).toHaveLength(t.shoes.length * 2);
  expect(s.maxPinGap).toBeLessThan(1e-12);
  for (const [i, h] of bars.entries()) {
    const a = getJoint(w, t.pins[2 * i]!)!,
      b = getJoint(w, t.pins[2 * i + 1]!)!;
    const shoe = Math.floor(i / 2);
    expect([a.bodyA, a.bodyB, b.bodyA, b.bodyB]).toEqual([
      t.shoes[shoe]!,
      h,
      h,
      t.shoes[(shoe + 1) % t.shoes.length]!,
    ]);
    const offset = doublePin.spacing * (i % 2 === 0 ? -0.5 : 0.5);
    expect(a.localAnchorA[0]!).toBeCloseTo(offset, 12);
    expect(b.localAnchorB[0]!).toBeCloseTo(offset, 12);
    expect(a.localAnchorB[0]!).toBeCloseTo(0, 12);
    expect(b.localAnchorA[0]!).toBeCloseTo(0, 12);
    expect(getMass(w, h)).toBe(doublePin.mass);
    expect(getLinearVelocity(w, h)).toEqual(velocityAtPoint(w, ch, getPosition(w, h)));
  }
  expect(s.pins[0]!.bending!.elasticEnergy).toBeCloseTo(0, 12);
  const bends = s.pins.map((v) => v.bending!.deflection);
  expect(Math.abs(bends.reduce((a, b) => a + b, 0))).toBeCloseTo(4 * Math.PI, 11);
  expect(Math.max(...bends.map(Math.abs))).toBeCloseTo(Math.PI / track.teeth, 12);
});

it('matches native M113 TWO_CONNECTORS side loads and resultant wrenches in the free-pin stand', () => {
  for (const hz of [1000, 4000]) {
    const r = rows.find((row) => row[0] === 0 && row[1] === hz)!;
    const { w, t, chain, load } = stand(false);
    load(r[3]!);
    (hz === 1000 ? step : wasm)(w, 1 / hz);
    const state = getArticulatedTrackState(w, t);
    for (const [i, body] of chain.entries()) {
      expect(Math.abs(-getAngularVelocity(w, body)[0]! - r[11 + 9 * i]!)).toBeLessThan(0.00017);
      expect(Math.abs(getLinearVelocity(w, body)[1]! - r[9 + 9 * i]!)).toBeLessThan(4e-7);
    }
    for (const [i, pin] of state.pins.slice(0, 8).entries()) {
      const a = 61 + 39 * Math.floor(i / 4) + 6 * (i % 4);
      expect(pin.bending).toBeUndefined();
      expect(pin.gap).toBeLessThan(2e-8);
      expect(Math.abs(pin.force[2]! - r[a]!)).toBeLessThan(0.4);
      expect(Math.abs(-pin.force[1]! - r[a + 2]!)).toBeLessThan(0.4);
      expect(Math.abs(pin.torque[2]! - r[a + 3]!)).toBeLessThan(0.06);
    }
    for (const [i, pair] of state.pinPairs!.slice(0, 4).entries()) {
      const a = 61 + 39 * Math.floor(i / 2) + 6 * (i % 2),
        b = a + 12;
      expect(pair.activePins).toBe(2);
      expect(Math.abs(pair.force[2]! - r[a]! - r[b]!)).toBeLessThan(0.4);
      const roll = r[a + 3]! + r[b + 3]! + (doublePin.spacing / 2) * (r[a + 2]! - r[b + 2]!);
      const yaw = r[a + 5]! + r[b + 5]! - (doublePin.spacing / 2) * (r[a]! - r[b]!);
      expect(Math.abs(pair.torque[2]! - roll)).toBeLessThan(0.07);
      expect(Math.abs(-pair.torque[1]! - yaw)).toBeLessThan(0.07);
    }
    // Terminal offset 0.07 m and separate left connector force at spacing/2.
    const root = state.pinPairs![0]!;
    expect(root.tension).toBeCloseTo(600, 1);
    expect(root.torque[2]!).toBeCloseTo(0.07 * 1250 + (600 * doublePin.spacing) / 2, 1);
    expect(root.torque[1]!).toBeCloseTo(0.07 * 400 + (200 * doublePin.spacing) / 2, 1);
  }
}, 30000);

it('resists relative pitch, dissipates energy and replays the bending stand with pending loads', () => {
  let prior = Infinity;
  for (const hz of [1000, 4000, 16000]) {
    const { w, t, load } = stand(true);
    const sampled = rows.filter((row) => row[0] === 1 && row[1] === hz);
    expect(sampled.length).toBeGreaterThan(0);
    let tick = 0;
    for (const r of sampled) {
      for (; tick < r[2]!; tick++) {
        load(r[3]!);
        const advance = hz === 1000 ? step : wasm;
        if (tick === 1) {
          const other = createWorld({ dims: 3, gravity });
          restore(other, snapshot(w));
          wasm(other, 1 / hz);
          advance(w, 1 / hz);
          expect(checksum(w)).toBe(checksum(other));
          expect(getArticulatedTrackState(other, t)).toEqual(getArticulatedTrackState(w, t));
        } else advance(w, 1 / hz);
      }
      const pin = getArticulatedTrackState(w, t).pins[1]!.bending!;
      expect(pin.integration).toBe('implicit');
      if (tick === 1) {
        const error = Math.abs(pin.speed + r[89]!);
        expect(error).toBeLessThan(prior / 8);
        prior = error;
      }
      expect(pin.deflection).toBeGreaterThan(0);
      expect(pin.torque).toBeLessThan(0);
      expect(pin.dampingPower).toBeCloseTo(12 * pin.speed ** 2, 9);
      expect(pin.elasticEnergy).toBeCloseTo(600 * pin.deflection ** 2, 9);
      expect(pin.torque).toBeCloseTo(-1200 * pin.deflection - 12 * pin.speed, 3);
      expect(Math.abs(-pin.deflection - r[88]!)).toBeLessThan(hz === 1000 ? 0.0011 : 0.000006);
      expect(Math.abs(-pin.speed - r[89]!)).toBeLessThan(hz === 1000 ? 0.22 : 0.019);
      expect(Math.abs(-pin.torque - r[90]!)).toBeLessThan(hz === 1000 ? 2.8 : 0.24);
    }
  }
}, 30000);

it('samples bending from entering rates exactly once, before a pending torque and across a restart', () => {
  const { w, t, chain, load } = stand('sampled');
  const first = rows.find((r) => r[0] === 1 && r[1] === 1000 && r[2] === 1)!;
  load(first[3]!);
  step(w, 0.001);
  const report = getArticulatedTrackState(w, t);
  for (const p of report.pins.slice(0, 8)) {
    expect(p.bending!.integration).toBe('sampled');
    expect(Math.abs(p.bending!.torque)).toBeLessThan(1e-10);
  }
  const a = report.pins[1]!.bending!;
  expect(Math.abs(-a.speed - first[89]!)).toBeLessThan(0.0002);
  expect(Math.abs(-a.deflection - first[88]!)).toBeLessThan(2e-7);
  expect(Math.abs(report.pinPairs![0]!.force[1]! + first[63]! + first[75]!)).toBeLessThan(0.01);
  load(first[3]!);
  applyTorque(w, chain[0]!, [50, 0, 0]);
  const other = createWorld({ dims: 3, gravity });
  restore(other, snapshot(w));
  wasm(other, 0.001);
  step(w, 0.001);
  const b = getArticulatedTrackState(w, t).pins[1]!.bending!;
  expect(b.torque).toBeCloseTo(-1200 * a.deflection - 12 * a.speed, 8);
  expect(getArticulatedTrackState(other, t)).toEqual(getArticulatedTrackState(w, t));
  expect(checksum(other)).toBe(checksum(w));
}, 30000);

it('preserves the remaining connector after one pin detaches', () => {
  const { w, t, load } = stand(true);
  removeJoint(w, t.pins[0]!);
  load(1250);
  step(w, 0.001);
  const state = getArticulatedTrackState(w, t);
  const p = state.pinPairs![0]!;
  expect(p.activePins).toBe(1);
  expect(state.pins[0]!.connected).toBe(false);
  expect(state.pins[0]!.bending).toBeUndefined();
  expect(state.pins[0]!.tension).toBe(0);
  expect(p.tension).toBeGreaterThan(0);
  expect(p.force).toEqual(state.pins[2]!.force);
  expect(p.tension).toBe(state.pins[2]!.tension!);
  expect(state.pinPairs![1]!.activePins).toBe(2);
}, 20000);

it('validates connector count and pin resistance atomically, including the single-pin layout', () => {
  const w = createWorld({ dims: 3, gravity });
  const ch = addBody(w, { type: 'static' });
  const before = checksum(w);
  const invalid: ArticulatedTrackOptions[] = [
    ...[0, 1.5, 3].map((connectorCount) => ({
      ...track,
      doublePin: { ...doublePin, connectorCount },
    })),
    ...[
      { stiffness: 0 },
      { stiffness: 1, damping: -1 },
      { stiffness: 0, damping: 3 },
      { stiffness: NaN },
      { stiffness: 1, restAngle: Math.PI },
    ].map((pinBending) => ({ ...track, pinBending })),
  ];
  invalid.push({ ...track, pinBending: { ...pinBending, integration: 'unknown' as 'implicit' } });
  for (const config of invalid) {
    expect(() => createArticulatedTrack(w, ch, config)).toThrow();
    expect(checksum(w)).toBe(before);
  }
  const t = createArticulatedTrack(w, ch, {
    ...single,
    pinBending: { stiffness: 10, damping: 2, restAngle: 0.1 },
  });
  const s = getArticulatedTrackState(w, t);
  expect(s.pinPairs).toBeUndefined();
  expect(s.pins[0]!.bending!.deflection).toBeCloseTo(-0.1, 12);
  expect(s.pins[0]!.bending!.elasticEnergy).toBeCloseTo(0.05, 12);
});
