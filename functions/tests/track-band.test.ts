import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import cfg from '../../examples/articulated-track-band.json' with { type: 'json' };
import terrain from '../../examples/articulated-track-soil.json' with { type: 'json' };
import {
  addBody,
  addJoint,
  applyArticulatedTrackSoil,
  applyForce,
  applyForceAtPoint,
  applyImpulse,
  checksum,
  createArticulatedTrack,
  createParallelStepper,
  createSoil,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getArticulatedTrackState,
  getJoint,
  getLinearVelocity,
  getMass,
  getPosition,
  getRotation,
  restore,
  runPhysicsJob,
  setAxisLocks,
  setBodyEnabled,
  setBodyType,
  setJointMotor,
  snapshot,
  step,
  type SolverWorker,
  type TrackBandOptions,
} from '../src/index';

const { track, dt } = cfg;
const wasm = createWasmStepper();
const gravity = [0, 0, 0];
type Timing = 'implicit' | 'linearized';
const data = readFileSync(new URL('./fixtures/chrono-track-band.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => {
    const [integration, count, ...row] = line.split(',');
    return { integration, n: Number(count), values: row.map(Number) };
  });
function stand(n: number, integration: Timing = 'implicit', iterations = 4, free = false) {
  const w = createWorld({ dims: 3, gravity, solver: { iterations } });
  const t = createArticulatedTrack(w, addBody(w, { type: 'static' }), {
    ...track,
    band: { ...track.band, segments: n },
    pinBushing: { ...track.pinBushing, integration },
  });
  const c = t.band!.segments,
    s = t.shoes;
  if (!free) setBodyType(w, s[0]!, 'static');
  for (const h of [t.sprocket.body, t.idler.body, ...s.slice(3), ...c.slice(2 * n)])
    setBodyEnabled(w, h, false);
  return { w, t, tip: s[2]!, bar: c[n]!, chain: [...s.slice(0, 3), ...c.slice(0, 2 * n)] };
}
const xyz = (x: ArrayLike<number>) => [-x[2]!, -x[0]!, x[1]!];

for (const integration of ['implicit', 'linearized'] as const)
  it(
    'transmits native M113 web loads and reversals in ' + integration + ' Euler',
    () => {
      const samples = data.filter((r) => r.integration === integration);
      expect(samples.length).toBe(integration === 'implicit' ? 12 : 8);
      for (const n of [1, 2])
        for (const mode of [0, 1])
          for (const hz of [4000, 16000]) {
            const control = samples.filter(
              (r) => r.n === n && r.values[0] === mode && r.values[1] === hz
            );
            if (!control.length) continue;
            const { w, t, tip, bar } = stand(n, integration, mode ? 4 : 1);
            const advance = hz === 4000 ? step : wasm;
            let tick = 0;
            for (const { values: r } of control) {
              for (; tick < r[2]!; tick++) {
                const force = tick < hz / 500 ? 1250 : -1750;
                if (mode) {
                  const x = getPosition(w, tip);
                  applyForceAtPoint(w, tip, [-350, force, -400], [x[0]! - 0.07, x[1]!, x[2]!]);
                  applyForce(w, bar, [250, 600, -200]);
                } else applyForce(w, tip, [0, 0, -force]);
                advance(w, 1 / hz);
              }
              const motion = [
                ...xyz(getLinearVelocity(w, bar)),
                -getAngularVelocity(w, bar)[2]!,
                ...xyz(getLinearVelocity(w, tip)),
                ...xyz(getAngularVelocity(w, tip)),
              ];
              for (const [j, x] of motion.entries()) {
                const tol = !mode ? 1e-7 : j === 3 || j >= 7 ? 0.005 : 0.0006;
                expect(Math.abs(x - r[4 + j]!)).toBeLessThan(tol);
              }
              const { pins } = getArticulatedTrackState(w, t);
              const end = 2 * (n + 1) - 1;
              for (const [k, i] of [0, end].entries()) {
                const pin = pins[i]!,
                  load = pin.bushing!,
                  bend = pin.bending!;
                const body = getJoint(w, t.pins[i]!)!.bodyA;
                const q = getRotation(w, body),
                  a = q[0]!,
                  b = q[1]!,
                  c = q[2]!,
                  d = q[3]!;
                const axis = [1 - 2 * (c * c + d * d), 2 * (b * c + a * d), 2 * (b * d - a * c)];
                const pitch =
                  -track.pinBending.stiffness * bend.deflection -
                  track.pinBending.damping * bend.speed;
                const torque = load.torque.map((x, j) => x + pitch * axis[j]!);
                const reaction = [...xyz(load.force), ...xyz(torque)];
                for (const [j, x] of reaction.entries()) {
                  const tol = !mode ? 0.001 : j < 3 ? (integration === 'implicit' ? 1 : 56) : 0.32;
                  expect(Math.abs(x + r[16 + 6 * k + j]!)).toBeLessThan(tol);
                }
              }
              if (!mode) {
                for (const [i, j] of [0, n + 1].entries()) {
                  const pin = pins[j]!;
                  expect(pin.bushing!.force[2]!).toBeCloseTo(r[14 + i]!, 5);
                  if (integration === 'implicit') expect(pin.tension!).toBeCloseTo(r[14 + i]!, 5);
                }
              }
            }
          }
    },
    30000
  );

it('refines the rotating-arm correction without changing the axial solution', () => {
  const error = (sweeps: number) => {
    const { w, t, tip, bar } = stand(1, 'implicit', sweeps);
    const x = getPosition(w, tip);
    applyForceAtPoint(w, tip, [-350, 1250, -400], [x[0]! - 0.07, x[1]!, x[2]!]);
    applyForce(w, bar, [250, 600, -200]);
    step(w, dt);
    const pin = getArticulatedTrackState(w, t).pins[0]!;
    return Math.abs(pin.bushing!.force[2]! - pin.force[2]!);
  };
  const coarse = error(1),
    fine = error(4);
  expect(coarse).toBeGreaterThan(1);
  expect(fine).toBeLessThan(0.0001);
}, 15000);

it('closes the band at the common pitch circle, transmits drive and replays the loaded web', () => {
  const w = createWorld({ ...cfg.world, dims: 3 });
  const t = createArticulatedTrack(w, addBody(w, { type: 'static' }), track);
  const band = t.band!,
    n = track.band.segments;
  expect(t.doublePin).toBeUndefined();
  expect(band.segments).toHaveLength(t.shoes.length * n);
  expect(t.pins).toHaveLength(t.shoes.length * (1 + n));
  expect(getMass(w, band.segments[0]!)).toBeCloseTo(track.band.mass / n, 14);
  const r = t.pitchRadius;
  expect(
    Math.asin((track.pitch - band.length) / (2 * r)) + n * Math.asin(band.length / (2 * r * n))
  ).toBeCloseTo(Math.PI / track.teeth, 14);
  const initial = getArticulatedTrackState(w, t);
  expect(initial.maxPinGap).toBeLessThan(1e-14);
  expect(initial.pins.reduce((s, p) => s + p.bending!.elasticEnergy, 0)).toBeGreaterThan(0);
  expect(initial.pins[0]!.bending!.elasticEnergy).toBeCloseTo(0, 12);
  setJointMotor(w, t.sprocket.axle, cfg.speed, cfg.maxTorque);
  step(w, dt);
  const after = getArticulatedTrackState(w, t);
  expect(after.pins.some((p) => p.bushing!.dampingPower > 0)).toBe(true);
  expect(after.maxPinGap).toBeLessThan(0.00001);
  applyForce(w, band.segments[1]!, [0, 0, -20]);
  const saved = snapshot(w);
  const other = createWorld({ dims: 3 });
  restore(other, saved);
  step(w, dt);
  wasm(other, dt);
  expect(checksum(other)).toBe(checksum(w));
  expect(getArticulatedTrackState(other, t)).toEqual(getArticulatedTrackState(w, t));
}, 30000);

it('balances linear and angular momentum through web rotation and locked worker partitions', async () => {
  const { w, t, chain, tip, bar } = stand(2, 'linearized', 4, true);
  const moments = () => {
    let p = 0,
      l = 0,
      j = 0;
    for (const h of chain) {
      const x = getPosition(w, h),
        v = getLinearVelocity(w, h),
        mass = getMass(w, h);
      p += mass * v[1]!;
      l += mass * (x[1]! * v[2]! - x[2]! * v[1]!) + getAngularVelocity(w, h)[0]! * 0.001;
      j += mass * v[2]!;
    }
    return [p, l, j];
  };
  applyImpulse(w, bar, [0, 1, 0]);
  const initial = moments();
  step(w, dt);
  for (const [i, v] of moments().entries()) expect(v).toBeCloseTo(initial[i]!, 10);
  // Create another independent island to exercise dispatch and row cloning.
  setAxisLocks(w, tip, { rotation: [false, true, false], translation: [true, false, false] });
  const free = addBody(w, { type: 'dynamic', mass: 2, inertia: [1, 1, 1], position: [4, 0, 0] });
  addJoint(w, {
    type: 'hinge',
    bodyA: t.chassis,
    bodyB: free,
    axis: [1, 0, 0],
    anchorA: [4, 0, 0],
  });
  const worker = (): SolverWorker => {
    const listeners = new Set<(event: { data: unknown }) => void>();
    return {
      addEventListener(_type, listener) {
        listeners.add(listener);
      },
      removeEventListener(_type, listener) {
        listeners.delete(listener);
      },
      postMessage(job) {
        const data = runPhysicsJob(structuredClone(job));
        for (const notify of listeners) notify({ data });
      },
    };
  };
  const concurrent = structuredClone(w);
  step(w, dt);
  const report = await createParallelStepper([worker(), worker()])(concurrent, dt);
  expect(report.jobs).toBe(2);
  expect(checksum(concurrent)).toBe(checksum(w));
}, 20000);

it('includes exposed web in soil support and rejects invalid layouts before mutation', () => {
  const w = createWorld({ dims: 3, gravity });
  const chassis = addBody(w, { type: 'static' });
  const t = createArticulatedTrack(w, chassis, track);
  const before = checksum(w);
  const bad: Partial<TrackBandOptions>[] = [
    { segments: 0 },
    { segments: 1.2 },
    { segments: 10 },
    { length: track.pitch },
    { mass: -1 },
    { segmentInertia: [1, 0, 1] },
    { shoeInertia: [1, 1, NaN] },
    { padLength: track.pitch },
    { padThickness: 0 },
  ];
  for (const v of bad)
    expect(() =>
      createArticulatedTrack(w, chassis, { ...track, band: { ...track.band, ...v } })
    ).toThrow();
  const { pinBushing, pinBending, ...missing } = track;
  expect(() => createArticulatedTrack(w, chassis, { ...missing, pinBending })).toThrow();
  expect(() => createArticulatedTrack(w, chassis, { ...missing, pinBushing })).toThrow();
  expect(() =>
    createArticulatedTrack(w, chassis, {
      ...track,
      pinBending: { ...pinBending, integration: 'sampled' },
    })
  ).toThrow();
  expect(checksum(w)).toBe(before);
  const soil = createSoil({
    ...terrain.soil,
    cellSize: 0.008,
    columns: 40,
    rows: 40,
    origin: [-0.16, -t.pitchRadius - 0.005, -0.16],
  });
  const report = applyArticulatedTrackSoil(w, soil, [t], dt)[0]!;
  expect(report.web).toHaveLength(t.band!.segments.length);
  expect(report.shoes).toHaveLength(t.shoes.length);
  const support = report.web!.reduce((sum, x) => sum + x.normalForce, 0);
  expect(support).toBeGreaterThan(0);
  expect(report.force[1]!).toBeCloseTo(
    support + report.shoes.reduce((sum, x) => sum + x.normalForce, 0),
    8
  );
}, 20000);
