import { expect, it } from 'bun:test';
import input from '../../examples/articulated-track-bogie.json';
import native from './fixtures/chrono-bogie.json';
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
  getLinearVelocity,
  getMass,
  getPosition,
  getTrackBogieState,
  getTrackSuspensionState,
  removeBody,
  restore,
  setJointMotor,
  setTrackPreload,
  snapshot,
  step,
  velocityAtPoint,
  type ArticulatedTrackOptions,
} from '../src/index';

const wasm = createWasmStepper();
const { track, dt } = input;
const gravity = [0, 0, 0];
function rig(options: ArticulatedTrackOptions = track) {
  const w = createWorld({ dims: 3, gravity, solver: { iterations: 120 } });
  const t = createArticulatedTrack(w, addBody(w, { type: 'static' }), options);
  for (const shoe of t.shoes) removeBody(w, shoe);
  const pair = t.bogies![0]!;
  const [a, b] = pair.wheels;
  return { w, pair, a, b };
}
for (const hz of [240, 960]) {
  it(
    'checks opposing, common and single wheel loads against Chrono at ' + hz + ' Hz',
    () => {
      for (const ref of native.filter((sample) => sample.hz === hz && sample.steps > 1)) {
        const { w, pair, a, b } = rig();
        const y = getPosition(w, a.body)[1]!;
        const first = native.find(
          (sample) =>
            sample.hz === hz &&
            sample.steps === 1 &&
            sample.rear === ref.rear &&
            sample.front === ref.front
        )!;
        const advance = hz === 240 ? step : wasm;
        for (let i = 1; i <= ref.steps; i++) {
          applyForce(w, a.body, [0, ref.rear, 0]);
          applyForce(w, b.body, [0, ref.front, 0]);
          advance(w, 1 / hz);
          if (i !== 1 && i !== ref.steps) continue;
          const state = getTrackBogieState(w, pair);
          const expected = i === 1 ? first : ref;
          if (i === 1) {
            const effective = 0.1 + 2 * 3 * 0.3 ** 2;
            expect(state.speed).toBeCloseTo(((ref.rear - ref.front) * 0.3) / (hz * effective), 8);
          }
          expect(Math.abs(state.angle - expected.angle)).toBeLessThan(3e-7);
          expect(Math.abs(state.speed - expected.omega)).toBeLessThan(1.2e-5);
          expect(state.force[1]).toBeCloseTo(expected.force, 7);
          expect(getPosition(w, a.body)[1]! - y).toBeCloseTo(expected.y, 7);
          expect(getPosition(w, b.body)[1]! - y).toBeCloseTo(-expected.y, 7);
          expect(getAngularVelocity(w, a.body)[0]).toBeCloseTo(0, 10);
        }
      }
    },
    30000
  );
}
it('supports both beam stops, restores reactions, and replays through WASM', () => {
  const { w, pair, a, b } = rig({ ...track, bogie: { ...track.bogie, limits: [-0.001, 0.002] } });
  const start = snapshot(w);
  const run = (advance: typeof step) => {
    for (const [sign, limit] of [
      [1, 0.002],
      [-1, -0.001],
    ] as const) {
      for (let i = 0; i < 28; i++) {
        applyForce(w, a.body, [0, sign * 60, 0]);
        applyForce(w, b.body, [0, -sign * 60, 0]);
        advance(w, dt);
      }
      const state = getTrackBogieState(w, pair);
      expect(state.angle).toBeCloseTo(limit, 6);
      expect(state.speed).toBeCloseTo(0, 5);
      expect(state.torque[0]).toBeCloseTo(-sign * 36 * Math.cos(limit), 4);
    }
    return checksum(w);
  };
  const result = run(step);
  restore(w, start);
  expect(getTrackBogieState(w, pair).torque).toEqual([0, 0, 0]);
  expect(run(wasm)).toBe(result);
  removeBody(w, pair.body);
  expect(() => getTrackBogieState(w, pair)).toThrow(/live/);
}, 30000);
it('pairs four wheels on two rotating beams with independent spring preload', () => {
  const w = createWorld({ dims: 3, gravity });
  const ch = addBody(w, {
    type: 'dynamic',
    mass: 20,
    inertia: [5, 6, 4],
    rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
    linearVelocity: [4, 5, 6],
    angularVelocity: [1, 2, 3],
  });
  const t = createArticulatedTrack(w, ch, {
    ...track,
    straightShoes: 15,
    roadWheels: 4,
    roadSuspension: { stiffness: 1200, limits: [-0.02, 0.01], preload: 20 },
  });
  expect(t.bogies).toHaveLength(2);
  expect(t.bogies!.flatMap((pair) => pair.wheels)).toEqual([...t.roadWheels]);
  for (const pair of t.bogies!) {
    const pivot = getJoint(w, pair.pivot)!;
    expect(pivot.bodyA).toBe(ch);
    expect(getTrackBogieState(w, pair).speed).toBeCloseTo(0, 10);
    expect(getMass(w, pair.body)).toBe(3);
    expect(getLinearVelocity(w, pair.body)).toEqual(
      velocityAtPoint(w, ch, getPosition(w, pair.body))
    );
    for (const wheel of pair.wheels) {
      expect(getJoint(w, wheel.axle)!.bodyA).toBe(pair.body);
      expect(getTrackSuspensionState(w, wheel).speed).toBeCloseTo(0, 10);
    }
  }
  setTrackPreload(w, t.roadWheels[0]!, 40);
  expect(t.roadWheels.map((x) => getTrackSuspensionState(w, x).preload)).toEqual([40, 20, 20, 20]);
});
it('conserves total linear momentum including the beam in a driven soil run', () => {
  const w = createWorld({ ...input.world, dims: 3 });
  const ch = addBody(w, { ...input.chassis, type: 'dynamic' });
  const t = createArticulatedTrack(w, ch, track);
  const pair = t.bogies![0]!;
  const soil = createSoil(input.soil);
  const bodies = [
    ch,
    pair.body,
    ...[t.sprocket, t.idler, ...t.roadWheels].map((x) => x.body),
    ...t.shoes,
  ];
  const mass = bodies.reduce((sum, h) => sum + getMass(w, h), 0);
  expect(mass).toBeCloseTo(61, 10);
  const impulse = [0, 0, 0];
  setJointMotor(w, t.sprocket.axle, input.speed, input.maxTorque);
  for (let i = 0; i < input.steps; i++) {
    const [r] = applyArticulatedTrackSoil(w, soil, [t], dt);
    for (let k = 0; k < 3; k++) impulse[k]! += dt * r!.force[k]!;
    step(w, dt);
    expect(getArticulatedTrackState(w, t).maxPinGap).toBeLessThan(0.0003);
  }
  for (let k = 0; k < 3; k++) {
    const momentum = bodies.reduce(
      (sum, h) => sum + getMass(w, h) * getLinearVelocity(w, h)[k]!,
      0
    );
    expect(momentum).toBeCloseTo(impulse[k]! + mass * w.gravity[k]! * w.time, 8);
  }
  expect(getTrackBogieState(w, pair).angle).toBeGreaterThan(0.005);
  expect(getPosition(w, ch)[2]).toBeGreaterThan(0.005);
}, 60000);
it('rejects invalid beam geometry and inertia atomically', () => {
  const w = createWorld({ dims: 3 });
  const ch = addBody(w, { type: 'static' });
  const prior = snapshot(w);
  for (const variation of [
    { roadWheels: 0 },
    { roadWheels: 1 },
    { bogie: { ...track.bogie, mass: -1 } },
    { bogie: { ...track.bogie, inertia: [0, 1, 2] } },
    { bogie: { ...track.bogie, limits: [0, 0] } },
    { bogie: { ...track.bogie, limits: [-2, 0] } },
    { bogie: { ...track.bogie, limits: [0.1, 0.2] } },
    { straightShoes: 30, bogie: { ...track.bogie, limits: [-1, 1] } },
  ]) {
    expect(() => createArticulatedTrack(w, ch, { ...track, ...variation })).toThrow();
    expect(snapshot(w)).toEqual(prior);
  }
});
