import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import cfg from '../../examples/articulated-track-double-pin.json' with { type: 'json' };
import {
  addBody,
  applyAngularImpulse,
  applyForce,
  checksum,
  createArticulatedTrack,
  createTrackDrive,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getArticulatedTrackState,
  getJoint,
  getLinearVelocity,
  getMass,
  getPosition,
  restore,
  setBodyEnabled,
  setBodyType,
  setJointMotor,
  snapshot,
  step,
  velocityAtPoint,
  type DoublePinTrackOptions,
} from '../src/index';

const { track } = cfg;
const connector: DoublePinTrackOptions = track.doublePin;
const shoeSpan = track.pitch - connector.length;
const gravity = [0, 0, 0];
const wasm = createWasmStepper();
const reference = readFileSync(
  new URL('./fixtures/chrono-track-double-pin.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));

function stand(breakForce?: number) {
  const w = createWorld({ dims: 3, gravity, solver: { iterations: 144 } });
  const ch = addBody(w, { type: 'static' });
  const t = createArticulatedTrack(w, ch, {
    ...track,
    ...(breakForce && { pinBreakForce: breakForce }),
  });
  const connectors = t.doublePin!.connectors;
  // Chrono clamps the first shoe. Only the first two connectors
  // and following shoes are active in this four-hinge stand.
  setBodyType(w, t.shoes[0]!, 'static');
  for (const h of [t.sprocket.body, t.idler.body, ...t.shoes.slice(3), ...connectors.slice(2)])
    setBodyEnabled(w, h, false);
  return {
    w,
    t,
    tip: t.shoes[2]!,
    chain: [connectors[0]!, t.shoes[1]!, connectors[1]!, t.shoes[2]!],
  };
}

it('closes unequal arcs on a rotating chassis with independent pin offsets and inertial bodies', () => {
  const w = createWorld({ dims: 3, gravity });
  const ch = addBody(w, {
    type: 'dynamic',
    mass: 100,
    inertia: [1, 2, 3],
    position: [1, 2, 3],
    rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0],
    linearVelocity: [1, 0, 2],
    angularVelocity: [0, 2, 0],
  });
  const t = createArticulatedTrack(w, ch, track);
  const connectors = t.doublePin!.connectors;
  const R = t.pitchRadius;
  expect(Math.asin(shoeSpan / (2 * R)) + Math.asin(connector.length / (2 * R))).toBeCloseTo(
    Math.PI / track.teeth,
    12
  );
  expect(R).toBeCloseTo(0.19562181051011834, 12);
  expect(t.sprocket.radius).toBeCloseTo(
    Math.sqrt(R * R - (shoeSpan * shoeSpan) / 4) - track.thickness / 2,
    12
  );
  expect(t.pins).toHaveLength(2 * t.shoes.length);
  const state = getArticulatedTrackState(w, t);
  expect(state.maxPinGap).toBeLessThan(1e-12);
  expect(state.speed).toBeCloseTo(0, 12);
  for (const [i, bar] of connectors.entries()) {
    const a = getJoint(w, t.pins[2 * i]!)!,
      b = getJoint(w, t.pins[2 * i + 1]!)!;
    expect([a.bodyA, a.bodyB, b.bodyA, b.bodyB]).toEqual([
      t.shoes[i]!,
      bar,
      bar,
      t.shoes[(i + 1) % t.shoes.length]!,
    ]);
    expect(a.localAnchorA[2]!).toBeCloseTo(-shoeSpan / 2, 12);
    expect(a.localAnchorB[2]!).toBeCloseTo(connector.length / 2, 12);
    expect(b.localAnchorA[2]!).toBeCloseTo(-connector.length / 2, 12);
    expect(b.localAnchorB[2]!).toBeCloseTo(shoeSpan / 2, 12);
    expect(getMass(w, bar)).toBe(connector.mass);
    expect(getLinearVelocity(w, bar)).toEqual(velocityAtPoint(w, ch, getPosition(w, bar)));
  }
  for (const [body, J] of [
    [connectors[0]!, track.doublePin.inertia[0]!],
    [t.shoes[0]!, track.doublePin.shoeInertia[0]!],
  ] as const) {
    applyAngularImpulse(w, body, [0, 0, -J]);
    expect(getAngularVelocity(w, body)[2]!).toBeCloseTo(-1, 11);
  }
});

it('reproduces the reversing M113 double-pin stand at both time steps and reads each pin reaction', () => {
  expect(reference).toHaveLength(20);
  for (const hz of [1000, 4000]) {
    const { w, t, tip, chain } = stand();
    const initial = getPosition(w, t.shoes[0]!);
    let tick = 0;
    const advance = hz === 1000 ? step : wasm;
    for (const r of reference.filter((row) => row[0] === hz && row[1]! <= (hz === 1000 ? 15 : 1))) {
      for (; tick < r[1]!; tick++) {
        applyForce(w, tip, [0, r[2]!, -400]);
        advance(w, 1 / hz);
      }
      const state = getArticulatedTrackState(w, t);
      const pins = state.pins.slice(0, 4);
      for (const [i, h] of chain.entries()) {
        const pos = getPosition(w, h),
          v = getLinearVelocity(w, h);
        const measured = [
          initial[2]! - pos[2]! - 0.027,
          pos[1]! - initial[1]!,
          -v[2]!,
          v[1]!,
          -getAngularVelocity(w, h)[0]!,
        ];
        for (const [k, x] of measured.entries()) {
          const error = Math.abs(x - r[3 + 5 * i + k]!);
          expect(error).toBeLessThan(k < 2 ? 1.2e-5 : k < 4 ? 0.00045 : 0.008);
        }
        const p = pins[i]!;
        const index = 26 + 7 * Math.floor(i / 2) + 2 * (i % 2);
        expect(p.gap).toBeLessThan(0.000001);
        expect(Math.abs(p.force[2]! - r[index]!)).toBeLessThan(1.7);
        expect(Math.abs(-p.force[1]! - r[index + 1]!)).toBeLessThan(1.7);
        if (i % 2 === 0) expect(Math.abs(p.tension! - r[index - 3]!)).toBeLessThan(1.7);
      }
    }
  }
}, 30000);

it('transmits frictionless drive through the outboard pin ends with the belt closed', () => {
  const w = createWorld({ dims: 3, gravity, solver: { iterations: 12 } });
  const t = createArticulatedTrack(w, addBody(w, { type: 'static' }), track);
  const pins = t.doublePin!.connectors;
  setJointMotor(w, t.sprocket.axle, cfg.speed, cfg.maxTorque);
  step(w, cfg.dt);
  expect(getArticulatedTrackState(w, t).speed).toBeCloseTo(0, 10);
  let total = 0;
  wasm(w, cfg.dt, {
    postSolve: ({ contact, impulse }) => {
      const { bodyA, bodyB } = contact;
      if (
        (bodyA === t.sprocket.body && pins.includes(bodyB)) ||
        (bodyB === t.sprocket.body && pins.includes(bodyA))
      )
        total += Math.hypot(...impulse);
    },
  });
  const state = getArticulatedTrackState(w, t);
  expect(total).toBeGreaterThan(1);
  expect(state.speed).toBeGreaterThan(0);
  expect(state.maxPinGap).toBeLessThan(0.001);
  expect(state.pins.every((p) => p.connected)).toBe(true);
}, 30000);

it('replays double-pin failure after a pending load and clears the detached tension', () => {
  const { w, t, tip } = stand(100);
  applyForce(w, tip, [0, 0, -400]);
  const other = createWorld({ dims: 3, gravity });
  restore(other, snapshot(w));
  step(w, 0.001);
  wasm(other, 0.001);
  expect(checksum(w)).toBe(checksum(other));
  for (const pin of getArticulatedTrackState(w, t).pins.slice(0, 4)) {
    expect(pin.connected).toBe(false);
    expect(pin.tension).toBe(0);
  }
}, 20000);

it('rejects impossible connectors, tooth clearance and conflicting gauge atomically', () => {
  const w = createWorld({ dims: 3, gravity });
  const ch = addBody(w, { type: 'static' });
  const before = checksum(w);
  for (const change of [
    { length: 0 },
    { length: track.pitch },
    { radius: 0.04 },
    { spacing: track.width },
    { inertia: [1, -1, 1] },
    { mass: 0 },
    { shoeInertia: [1, 1, 0] },
    { length: 0.01, radius: 0.004 },
  ]) {
    expect(() =>
      createArticulatedTrack(w, ch, { ...track, doublePin: { ...connector, ...change } })
    ).toThrow();
    expect(checksum(w)).toBe(before);
  }
  expect(() =>
    createTrackDrive(w, ch, {
      track,
      gauge: 0.3,
      id: 'crowded',
      carrier: { mass: 2, inertia: [1, 2, 2] },
      brakeTorque: 2,
      lockTorque: 1,
    })
  ).toThrow(/gauge/);
  expect(checksum(w)).toBe(before);
});
