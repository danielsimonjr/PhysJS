import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import cfg from '../../examples/articulated-track-bushing.json' with { type: 'json' };
import {
  addBody,
  applyForce,
  applyForceAtPoint,
  applyImpulse,
  applyTorque,
  checksum,
  createArticulatedTrack,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getArticulatedTrackState,
  getLinearVelocity,
  getMass,
  getPosition,
  restore,
  setBodyEnabled,
  setBodyType,
  setPosition,
  snapshot,
  step,
  type TrackPinBushingOptions,
} from '../src/index';
const { track } = cfg;
const wasm = createWasmStepper();
const gravity = [0, 0, 0];
const rows = readFileSync(new URL('./fixtures/chrono-track-bushing.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => {
    const [integration, ...values] = s.split(',');
    return { integration, data: values.map(Number) };
  });

function stand(
  integration: 'implicit' | 'linearized',
  options: { single?: boolean; moving?: boolean; bending?: boolean; breakForce?: number } = {}
) {
  const w = createWorld({ dims: 3, gravity, solver: { iterations: 32 } });
  const t = createArticulatedTrack(w, addBody(w, { type: 'static' }), {
    ...track,
    ...(options.moving && { doublePin: { ...track.doublePin, shoeInertia: [0.22, 0.22, 0.22] } }),
    pinBushing: { ...track.pinBushing, integration },
    ...(options.bending && {
      pinBending: { stiffness: 1200, damping: 12, integration: 'sampled' },
    }),
    ...(options.breakForce && { pinBreakForce: options.breakForce }),
  });
  const bars = t.doublePin!.connectors,
    start = t.shoes[0]!;
  if (!options.moving) setBodyType(w, start, 'static');
  for (const h of [
    t.sprocket.body,
    t.idler.body,
    ...t.shoes.slice(options.single ? 1 : 3),
    ...bars.slice(options.single ? 1 : 4),
  ])
    setBodyEnabled(w, h, false);
  return { w, t, start, tip: t.shoes[2]!, bar: bars[0]!, left: bars[2]! };
}

for (const model of ['implicit', 'linearized'] as const) {
  it(
    'matches M113 lateral transfer and load reversal in ' + model + ' pin bushings',
    () => {
      const compact = rows.filter((r) => r.integration === model).map((r) => r.data);
      expect(compact).toHaveLength(9);
      for (const [mode, hz] of [
        [0, 4000],
        [1, 4000],
        [1, 16000],
      ] as const) {
        const { w, t, tip, left } = stand(model);
        const advance = hz === 4000 ? step : wasm;
        let tick = 0;
        for (const r of compact.filter((r) => r[0] === mode && r[1] === hz)) {
          for (; tick < r[2]!; tick++) {
            const x = getPosition(w, tip);
            applyForceAtPoint(w, tip, mode ? [-350, r[3]!, -400] : [-r[3]!, 0, 0], [
              x[0]! - 0.07,
              x[1]!,
              x[2]!,
            ]);
            if (mode) applyForce(w, left, [250, 600, -200]);
            advance(w, 1 / hz);
          }
          const v = getLinearVelocity(w, tip),
            spin = getAngularVelocity(w, tip);
          const measured = [-v[0]!, v[1]!, -spin[2]!, -spin[0]!, spin[1]!];
          for (const [index, value] of measured.entries())
            expect(Math.abs(value - r[4 + index]!)).toBeLessThan(index < 2 ? 0.00011 : 0.0015);
          const state = getArticulatedTrackState(w, t);
          for (const [i, pin] of state.pins.slice(0, 8).entries()) {
            const b = pin.bushing!,
              f = b.force,
              m = b.torque;
            expect(b.integration).toBe(model);
            const reading = [f[2]!, f[0]!, -f[1]!, m[2]!, -m[1]!, -b.displacement[0]!];
            const index = 9 + 6 * i;
            for (const [j, value] of reading.entries()) {
              const tolerance = j === 5 ? 3e-8 : j >= 3 ? 0.016 : j === 1 ? 0.19 : 1;
              expect(Math.abs(value - r[index + j]!)).toBeLessThan(tolerance);
            }
            if (i % 4 < 2) {
              const right = state.pins[i + 2]!.bushing!;
              const difference = f[0]! - right.force[0]!;
              expect(Math.abs(difference - (r[index + 1]! - r[index + 13]!))).toBeLessThan(0.052);
            }
          }
          if (mode && hz === 4000 && tick === 4) {
            // Only the second left bar is directly loaded, so the left
            // and right transverse reactions can even have opposite signs.
            const b = state.pins[4]!.bushing!,
              c = state.pins[6]!.bushing!;
            expect(b.force[0]!).toBeLessThan(0);
            expect(c.force[0]!).toBeGreaterThan(100);
          }
        }
      }
    },
    30000
  );

  it(
    'isolates axial and transverse responses of one ' +
      model +
      ' bearing and replays alongside sampled pitch',
    () => {
      const { w, t, bar } = stand(model, { single: true, bending: true });
      const h = 1 / 4000;
      const { stiffness: k, damping: c, tiltStiffness: kt, tiltDamping: ct } = track.pinBushing;
      const v = (1000 * h) / (2 + h * (c + h * k));
      const omega = (20 * h) / (0.1 + h * (ct + h * kt));
      applyForce(w, bar, [0, 0, -1000]);
      applyTorque(w, bar, [0, 0, 20]);
      step(w, h);
      const p = getArticulatedTrackState(w, t).pins[0]!,
        b = p.bushing!;
      expect(p.gap).toBeCloseTo(h * v, 12);
      expect(b.velocity[2]!).toBeCloseTo(-v, 10);
      expect(b.tiltSpeed).toBeCloseTo(omega, 10);
      expect(b.tilt).toBeCloseTo(h * omega, 11);
      expect(p.force[2]!).toBeCloseTo((k * h + c) * v, 7);
      expect(p.torque[2]!).toBeCloseTo(-(kt * h + ct) * omega, 8);
      expect(b.elasticEnergy).toBeCloseTo(0.5 * h ** 2 * (k * v * v + kt * omega * omega), 10);
      expect(b.dampingPower).toBeCloseTo(c * v * v + ct * omega * omega, 8);
      expect(p.bending!.torque).toBeCloseTo(0, 11);
      applyTorque(w, bar, [1, 0, 0]);
      const other = createWorld({ dims: 3, gravity });
      restore(other, snapshot(w));
      step(w, h);
      wasm(other, h);
      expect(checksum(other)).toBe(checksum(w));
      const next = getArticulatedTrackState(w, t).pins[0]!;
      expect(next).toEqual(getArticulatedTrackState(other, t).pins[0]!);
      expect(next.bending!.torque).toBeCloseTo(0, 10);
      expect(next.bending!.speed).toBeGreaterThan(0);
      const entering = model === 'linearized' ? v : 0;
      const actual = (2 * v - h * (k * h * v + c * entering)) / (2 + h * (c + h * k));
      expect(-getLinearVelocity(w, bar)[2]!).toBeCloseTo(actual, 8);
      expect(next.force[2]! - next.bushing!.force[2]!).toBeCloseTo(c * entering, 5);
    },
    20000
  );
}

it('preserves six momentum components across displaced pin anchors, including damping', () => {
  const { w, t, start, bar } = stand('linearized', { single: true, moving: true });
  const x = getPosition(w, bar);
  setPosition(w, bar, [x[0]! + 0.0001, x[1]!, x[2]!]);
  applyImpulse(w, bar, [0, 2, 1]);
  const momentum = () => {
    const total = [0, 0, 0, 0, 0, 0];
    for (const body of [start, bar]) {
      const r = getPosition(w, body),
        v = getLinearVelocity(w, body),
        spin = getAngularVelocity(w, body),
        m = getMass(w, body);
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3,
          k = (i + 2) % 3;
        total[i] = total[i]! + m * v[i]!;
        total[i + 3] =
          total[i + 3]! +
          m * (r[j]! * v[k]! - r[k]! * v[j]!) +
          (body === start ? 0.22 : 0.1) * spin[i]!;
      }
    }
    return total;
  };
  const before = momentum();
  wasm(w, 0.00025);
  const p = getArticulatedTrackState(w, t).pins[0]!;
  expect(p.bushing!.tilt).toBeGreaterThan(0);
  expect(p.bushing!.dampingPower).toBeGreaterThan(0);
  for (const [i, value] of momentum().entries()) expect(value).toBeCloseTo(before[i]!, 10);
}, 20000);

it('rejects invalid coefficients before allocation and removes the bushing when its pin fails', () => {
  const { w, t, bar } = stand('implicit', { single: true, breakForce: 100 });
  const before = checksum(w);
  const bad: Partial<TrackPinBushingOptions>[] = [
    { stiffness: 0 },
    { tiltStiffness: NaN },
    { damping: -1 },
    { tiltDamping: Infinity },
    { integration: 'bad' as 'implicit' },
  ];
  for (const change of bad) {
    expect(() =>
      createArticulatedTrack(w, t.chassis, {
        ...track,
        pinBushing: { ...track.pinBushing, ...change },
      })
    ).toThrow();
    expect(checksum(w)).toBe(before);
  }
  applyForce(w, bar, [0, 0, -1000]);
  step(w, 0.00025);
  const p = getArticulatedTrackState(w, t).pins[0]!;
  expect(p.connected).toBe(false);
  expect(p.bushing).toBeUndefined();
  expect(p.tension).toBe(0);
}, 20000);
