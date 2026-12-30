import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/vehicle-three-link.json' with { type: 'json' };
import {
  addBody,
  applyForce,
  applyVehicle,
  bodyCount,
  checksum,
  createVehicle,
  createWasmStepper,
  createWorld,
  detachVehicleSuspension,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  getVehicleAntiRollState,
  getVehicleState,
  getVehicleSteeringState,
  getVehicleSuspensionState,
  isBodyEnabled,
  loadScenario,
  removeJoint,
  restoreScenario,
  serializeScenario,
  setAxisLocks,
  setBodyEnabled,
  setVehicleEnabled,
  snapshotScenario,
  step,
  velocityAtPoint,
  worldPoint,
  type LoadedScenario,
  type VehicleOptions,
} from '../src/index';

const options = example.controllers[0]!.options as unknown as VehicleOptions;
const suspension = options.suspension!,
  beam = suspension.rearThreeLinkAxle!;
const body = { type: 'dynamic', mass: 1200, inertia: [1100, 1100, 1100] } as const;
const command = { gear: 0, brake: 0, steering: 0, throttle: 0 };
const wasm = createWasmStepper();
const data = readFileSync(new URL('./fixtures/chrono-three-link.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
function car(scene: LoadedScenario) {
  const c = scene.controllers.get('rig');
  if (c?.type !== 'wheeled') throw Error('missing rig');
  return c.vehicle;
}
for (const road of [0, 1])
  it(
    'matches Chrono ChSolidThreeLinkAxle on ' +
      (road ? 'a sprung chassis supported by four tyres' : 'a fixed stand') +
      ' under asymmetric axle forces',
    () => {
      const doc = structuredClone(example);
      if (!road) {
        doc.instances[1]!.axisLocks!.translation[1] = true;
        doc.instances[1]!.position[1] = 0.62;
        doc.assets[0]!.colliders = [];
      }
      const json = loadScenario(JSON.stringify(doc), 'json');
      let scene = loadScenario(serializeScenario(json.scenario, 'yaml'), 'yaml');
      const rows = data.filter((r) => r[0] === road);
      expect(rows.length).toBe(6);
      const dt = 0.002;
      for (let i = 0; i < 10; i++) {
        if (i === 4) scene = restoreScenario(snapshotScenario(scene));
        const w = scene.world,
          v = car(scene);
        const t = i / 500,
          p = Math.sin((2 * Math.PI * t) / 0.16);
        for (let j = 0; j < 2; j++) {
          const f =
            (road ? 0 : 3827.53) +
            (j === 0 ? 1450 : -850) * p +
            850 * Math.sin((4 * Math.PI * t) / 0.16);
          applyForce(w, v.struts![j + 2]!.body, [280 * p, f, 450 * p]);
        }
        const report = applyVehicle(w, v, command, dt);
        (i < 4 ? step : wasm)(w, dt);
        if (rows[0]?.[2] !== i + 1) continue;
        const states = getVehicleSuspensionState(w, v);
        for (let j = 0; j < 2; j++) {
          const r = rows.shift()!,
            s = states[j + 2]!,
            a = s.threeLink!,
            d = s.damper!;
          const diff = (vec: readonly number[], k: number) =>
            Math.hypot(...vec.map((x, h) => x - r[k + h]!));
          expect(r.slice(0, 4)).toEqual([road, 500, i + 1, j]);

          expect(diff(s.center, 4)).toBeLessThan(9e-6);
          expect(diff(s.velocity, 7)).toBeLessThan(4e-4);
          expect(diff(a.center, 10)).toBeLessThan(8e-6);
          expect(diff(a.axle, 13)).toBeLessThan(4e-6);
          expect(Math.abs(d.length - r[16]!)).toBeLessThan(4e-6);
          expect(Math.abs(d.speed - r[17]!)).toBeLessThan(2e-4);
          expect(Math.abs(s.springForce - r[18]! - r[19]!)).toBeLessThan(0.6);
          expect(diff(a.triangle.center, 20)).toBeLessThan(6e-6);
          expect(diff(a.lower.center, 23)).toBeLessThan(6e-6);
          expect(diff(a.triangle.ballForce, 26)).toBeLessThan(6);
          expect(diff(a.lower.ballForce, 29)).toBeLessThan(0.8);
          expect(diff(a.forward, 32)).toBeLessThan(3e-6);
          const omega = getAngularVelocity(w, s.body);
          const shaft = -omega.reduce((sum, x, k) => sum + x * a.axle[k]!, 0);
          expect(Math.abs(shaft - r[35]!)).toBeLessThan(2e-4);
          expect(Math.hypot(...omega.map((x, k) => x - a.angularVelocity[k]!))).toBeLessThan(4e-6);
          for (const link of [a.triangle, a.lower]) {
            expect(link.pivotGap).toBeLessThan(2e-6);
            expect(link.ballGap).toBeLessThan(2e-6);
          }
          expect(a.carrierGap).toBeLessThan(2e-6);
          if (road) {
            expect(Math.abs(getPosition(w, v.chassis)[1]! - r[37]!)).toBeLessThan(1e-6);
            expect(Math.abs(getLinearVelocity(w, v.chassis)[1]! - r[38]!)).toBeLessThan(1e-5);
            expect(Math.abs(states[j]!.center[1]! - r[39]!)).toBeLessThan(1e-6);
            for (const k of [0, 1])
              expect(
                Math.abs(report.wheels[j + 2 * k]!.contact!.normalLoad - r[40 + k]!)
              ).toBeLessThan(0.8);
          }
        }
      }
      expect(rows).toHaveLength(0);
    },
    30000
  );

it('matches the two tangent modes and balances all three links and the tube under one-wheel loading', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 896 } });
  const c = addBody(w, body);
  setAxisLocks(w, c, { translation: [true, true, true], rotation: true });
  const v = createVehicle(w, c, { ...options, restLength: 0.3 });
  const load = 1600,
    dt = 0.001;
  applyForce(w, v.struts![3]!.body, [0, load, 0]);
  step(w, dt);
  const rear = getVehicleSuspensionState(w, v).slice(2);
  const a = rear[0]!.threeLink!;
  const roll = a.angularVelocity[2]!,
    pitch = a.angularVelocity[0]!,
    rise = a.velocity[1]!;
  // The instantaneous rod length rates vanish at assembly. The upper
  // triangle's ball has no lateral velocity about its transverse hinge.
  const upperSlope = -0.015 / 0.48,
    lowerSlope = 0.05 / 0.62;
  expect(roll).toBeGreaterThan(0);
  expect(pitch).toBeCloseTo((rise * (lowerSlope - upperSlope)) / 0.3, 8);
  expect(a.velocity[2]).toBeCloseTo(-upperSlope * rise - 0.16 * pitch, 8);
  expect(a.angularVelocity[1]).toBeCloseTo(lowerSlope * roll, 8);
  expect(a.velocity[0]).toBeCloseTo(0.16 * roll, 8);
  for (const k of [0, 1, 2]) {
    const reaction = a.triangle.ballForce[k]!;
    expect(a.triangle.pivotForce[k]! - reaction).toBeCloseTo(
      (12 * a.triangle.velocity[k]!) / dt,
      6
    );
    let sum = reaction;
    for (const [side, state] of rear.entries()) {
      const t = state.threeLink!,
        r = t.lower;
      expect(r.pivotForce[k]! - r.ballForce[k]!).toBeCloseTo((7 * r.velocity[k]!) / dt, 6);
      expect(t.carrierForce[k]! + (side === 1 && k === 1 ? load : 0)).toBeCloseTo(
        (36 * state.velocity[k]!) / dt,
        6
      );
      sum += r.ballForce[k]! + state.damper!.force[k]! - t.carrierForce[k]!;
    }
    expect(sum).toBeCloseTo((58 * a.velocity[k]!) / dt, 6);
  }
});

it('runs a rolling vehicle with front wishbones, three-link roll steer, live steering, tilted tyre contact and replay', () => {
  const doc = JSON.parse(JSON.stringify(example)),
    o = doc.controllers[0].options;
  doc.world.solver.iterations = 56;
  doc.assets[0].colliders[0].friction = 0.8;
  doc.assets[1].body.linearVelocity = [0, 0, 4];
  delete doc.instances[1].axisLocks;
  const link = { span: 0.4, mass: 4, inertia: [0.02, 0.08, 0.08] };
  o.suspension.wishbone = { height: 0.32, lower: link, upper: link };
  o.suspension.shock = { offset: [-0.1, 0.32, 0], pickup: 0.8, restLength: 0.401 };
  o.suspension.antiRoll = {
    rear: {
      lever: 0.24,
      drop: 0.15,
      mass: 2,
      inertia: [0.03, 0.03, 0.01],
      stiffness: 1200,
      damping: 20,
      pickup: 0.8,
    },
  };
  o.suspension.steering = {
    span: 0.8,
    mount: [0, -0.15],
    arm: [-0.055, 0, -0.15],
    mass: 8,
    inertia: [0.1, 0.45, 0.45],
    pinionRadius: 0.02,
    stiffness: 36000,
    damping: 2300,
    maxForce: 5000,
  };
  const a = loadScenario(JSON.stringify(doc), 'json');
  const advance = (s: LoadedScenario, method: typeof step) => {
    const v = car(s);
    applyForce(s.world, v.struts![2]!.body, [0, 1800, 0]);
    const t = applyVehicle(s.world, v, { gear: 1, steering: 0.3, throttle: 0.5, brake: 0 }, 0.001);
    method(s.world, 0.001);
    return t;
  };
  for (let i = 0; i < 6; i++) advance(a, step);
  const b = restoreScenario(snapshotScenario(a));
  const v = car(a),
    states = getVehicleSuspensionState(a.world, v);
  expect(states[0]!.linkage).toBeDefined();
  expect(states[2]!.linkage).toBeUndefined();
  const t = advance(a, step);
  expect(advance(b, wasm)).toEqual(t);
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
  expect(getVehicleAntiRollState(a.world, v).rear!.elasticEnergy).toBeGreaterThan(0);
  expect(Math.abs(t.wheels[2]!.tire!.camber!)).toBeGreaterThan(1e-6);
  expect(getVehicleSteeringState(a.world, v).left.angle).toBeGreaterThan(0);
  expect(states[2]!.threeLinkAxle!.body).toBe(states[3]!.threeLinkAxle!.body);
  const t0 = states[2]!.threeLink!;
  expect(t0.camber).toBeLessThan(0);
  expect(Math.abs(t0.heading)).toBeGreaterThan(1e-8);
  expect(t.wheels[2]!.steering).toBeCloseTo(t0.heading, 5);
  t.spinTransport!.wheels[2]!.axis.forEach((x, i) => expect(x).toBeCloseTo(t0.axle[i]!, 4));
  expect(t.wheels[2]!.contact!.force[2]).not.toBe(0);
}, 30000);

it('validates geometry before creation, inherits motion and handles disable, detachment and cleanup atomically', () => {
  const w = createWorld({ dims: 3 });
  const c = addBody(w, {
    ...body,
    position: [2, 1, -3],
    rotation: [0.8, 0, 0.6, 0],
    linearVelocity: [2, -0.5, 0.2],
    angularVelocity: [0.1, 0.2, 0.3],
  });
  const start = checksum(w);
  for (const changes of [
    { mass: 0 },
    { inertia: [1, 0, 2] },
    { springTrack: 0 },
    { springTrack: 1.65 },
    { linkTrack: 0 },
    { linkTrack: Number.MIN_VALUE },
    { linkTrack: 1.8 },
    { triangle: { ...beam.triangle, mass: 0 } },
    { lower: { ...beam.lower, chassis: [0, 0] } },
    { lower: { ...beam.lower, inertia: [1, 2, -1] } },
    { lower: { ...beam.lower, axle: [0.16, 0] } },
    // Despite distinct attachment heights, the two guides share a
    // longitudinal line of action in side view and cannot resist pitch.
    { lower: { ...beam.lower, axle: [-0.14, 0.3], chassis: [-0.74, 0.9] } },
    { restLength: 0 },
    { damping: -0.1 },
    { stiffness: NaN },
  ]) {
    expect(() =>
      createVehicle(w, c, {
        ...options,
        suspension: { ...suspension, rearThreeLinkAxle: { ...beam, ...changes } },
      })
    ).toThrow();
    expect(checksum(w)).toBe(start);
  }
  expect(() =>
    createVehicle(w, c, { ...options, suspension: { ...suspension, rearLeafAxle: beam } })
  ).toThrow(/either/);
  expect(checksum(w)).toBe(start);
  const v = createVehicle(w, c, options),
    rear = v.struts![2]!.threeLinkAxle!;
  expect(bodyCount(w)).toBe(9);
  expect(getPosition(w, rear.body)).toEqual(worldPoint(w, c, [0, -0.3, -1.3]));
  expect(getLinearVelocity(w, rear.body)).toEqual(velocityAtPoint(w, c, getPosition(w, rear.body)));
  expect(getAngularVelocity(w, rear.body)).toEqual(getAngularVelocity(w, c));
  setVehicleEnabled(w, v, false);
  expect(isBodyEnabled(w, rear.body)).toBe(false);
  setVehicleEnabled(w, v, true);
  expect(isBodyEnabled(w, rear.body)).toBe(true);
  expect(isBodyEnabled(w, rear.triangle.body)).toBe(true);
  expect(isBodyEnabled(w, rear.lower.body)).toBe(true);
  expect(getLinearVelocity(w, rear.triangle.body)).toEqual(
    velocityAtPoint(w, c, getPosition(w, rear.triangle.body))
  );
  setBodyEnabled(w, rear.lower.body, false);
  const saved = checksum(w);
  expect(() => applyVehicle(w, v, command, 0.001)).toThrow(/disabled/);
  expect(checksum(w)).toBe(saved);
  setVehicleEnabled(w, v, true);
  detachVehicleSuspension(w, v);
  expect(bodyCount(w)).toBe(1);
  expect(w.joints.byHandle.size).toBe(0);
  const s = loadScenario(JSON.stringify(example), 'json'),
    broken = car(s);
  removeJoint(s.world, broken.struts![3]!.threeLinkAxle!.lower.ball);
  const initial = checksum(s.world),
    wheels = getVehicleState(broken);
  expect(() => applyVehicle(s.world, broken, command, 0.001)).toThrow(/detached/);
  expect(() => snapshotScenario(s)).toThrow(/detached/);
  expect(checksum(s.world)).toBe(initial);
  expect(getVehicleState(broken)).toEqual(wheels);
});
