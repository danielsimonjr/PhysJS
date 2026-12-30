import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/vehicle-trailing-arm.json' with { type: 'json' };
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
  getVehicleSuspensionState,
  isBodyEnabled,
  loadScenario,
  removeJoint,
  restoreScenario,
  serializeScenario,
  setAxisLocks,
  setBodyEnabled,
  setVehicleEnabled,
  setJointServo,
  snapshotScenario,
  step,
  velocityAtPoint,
  worldPoint,
  type LoadedScenario,
  type VehicleOptions,
  type VehicleTrailingArmOptions,
} from '../src/index';

const options = example.controllers[0]!.options as unknown as VehicleOptions;
const suspension = options.suspension!,
  arm = suspension.rearTrailingArm!;
const body = { type: 'dynamic', mass: 1200, inertia: [1100, 1100, 1100] } as const;
const command = { gear: 0, brake: 0, steering: 0, throttle: 0 };
const wasm = createWasmStepper();
const data = readFileSync(new URL('./fixtures/chrono-trailing-arm.csv', import.meta.url), 'utf8')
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
    'matches Chrono ChSemiTrailingArm on ' +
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
      expect(rows.length).toBe(10);
      const dt = 0.002;
      for (let i = 0; i < 20; i++) {
        if (i === 8) scene = restoreScenario(snapshotScenario(scene));
        const w = scene.world,
          v = car(scene);
        const t = i / 500,
          p = Math.sin((2 * Math.PI * t) / 0.4);
        for (let j = 0; j < 2; j++) {
          const f =
            (road ? 0 : 2300) +
            (j === 0 ? 1400 : -900) * p +
            500 * Math.sin((6 * Math.PI * t) / 0.4);
          applyForce(w, v.struts![j + 2]!.body, [280 * p, f, 450 * p]);
        }
        const report = applyVehicle(w, v, command, dt);
        (i < 8 ? step : wasm)(w, dt);
        if (rows[0]?.[2] !== i + 1) continue;
        const states = getVehicleSuspensionState(w, v);
        for (let j = 0; j < 2; j++) {
          const r = rows.shift()!,
            s = states[j + 2]!,
            a = s.trailing!,
            d = s.damper!;
          const diff = (vec: readonly number[], k: number) =>
            Math.hypot(...vec.map((x, h) => x - r[k + h]!));
          expect(r.slice(0, 4)).toEqual([road, 500, i + 1, j]);
          expect(diff(s.center, 4)).toBeLessThan(3.1e-5);
          expect(diff(s.velocity, 7)).toBeLessThan(5e-4);
          expect(diff(a.center, 10)).toBeLessThan(2e-5);
          expect(diff(a.axle, 13)).toBeLessThan(3e-5);
          expect(Math.abs(d.length - r[16]!)).toBeLessThan(3e-5);
          expect(Math.abs(d.speed - r[17]!)).toBeLessThan(4e-4);
          expect(Math.abs(s.springForce - r[18]! - r[19]!)).toBeLessThan(2);
          expect(diff(a.pivotForce, 20)).toBeLessThan(3.2);
          expect(a.pivotGap).toBeLessThan(5e-6);
          expect(a.carrierGap).toBeLessThan(5e-6);
          // The parked axle follows the negative projection of the carrier's angular velocity.
          const shaft = -getAngularVelocity(w, s.body).reduce((q, x, k) => q + x * a.axle[k]!, 0);
          expect(Math.abs(shaft - r[23]!)).toBeLessThan(0.0015);
          if (road) {
            expect(Math.abs(getPosition(w, v.chassis)[1]! - r[25]!)).toBeLessThan(4e-6);
            expect(Math.abs(getLinearVelocity(w, v.chassis)[1]! - r[26]!)).toBeLessThan(1e-4);
            expect(Math.abs(states[j]!.center[1]! - r[27]!)).toBeLessThan(2e-6);
            for (const k of [0, 1])
              expect(
                Math.abs(report.wheels[j + 2 * k]!.contact!.normalLoad - r[28 + k]!)
              ).toBeLessThan(0.8);
          }
        }
      }
      expect(rows).toHaveLength(0);
    },
    30000
  );

it('balances inertia, hinge and hub reactions about both mirrored pivots and projects the resulting alignment onto the road', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 240 } });
  const c = addBody(w, body);
  setAxisLocks(w, c, { translation: [true, true, true], rotation: true });
  const a: VehicleTrailingArmOptions = {
    ...arm,
    shock: { ...arm.shock, damping: 0, restLength: Math.hypot(0.055, 0.345, 0.065) },
  };
  const v = createVehicle(w, c, { ...options, suspension: { ...suspension, rearTrailingArm: a } });
  const dt = 0.001,
    load = 5000;
  for (const s of v.struts!.slice(2)) applyForce(w, s.body, [0, load, 0]);
  step(w, dt);
  const rear = getVehicleSuspensionState(w, v).slice(2);
  const x = 3 / Math.sqrt(10),
    z = -1 / Math.sqrt(10);
  // In the right half frame, each body's hinge inertia includes its squared
  // perpendicular distance from the line. The reflected left body has the same inertia.
  const lever = 0.28 * z + 0.46 * x;
  const inertia =
    0.55 +
    1.22 * x * x +
    0.85 * z * z +
    12 * (0.02 ** 2 + (0.13 * z + 0.25 * x) ** 2) +
    36 * (0.04 ** 2 + lever ** 2);
  const pickupSpeed = [0.01 * z, 0.17 * z + 0.38 * x, -0.01 * x];
  const ratio =
    (-0.055 * pickupSpeed[0]! + 0.345 * pickupSpeed[1]! + 0.065 * pickupSpeed[2]!) /
    a.shock.restLength;
  const speed = (dt * load * lever) / (inertia + 46000 * (dt * ratio) ** 2);
  const report = applyVehicle(w, v, command, dt);
  for (const [index, s] of rear.entries()) {
    const t = s.trailing!,
      d = s.damper!;
    expect(t.speed).toBeCloseTo(speed, 5);
    expect(s.velocity[1]).toBeCloseTo(lever * speed, 5);
    expect(-d.speed).toBeCloseTo(ratio * speed, 4);
    expect(d.elasticEnergy).toBeGreaterThan(0);
    expect(d.dampingPower).toBe(0);
    expect(s.force).toEqual(t.carrierForce);
    const armV = getLinearVelocity(w, s.trailingArm!.body);
    for (const k of [0, 1, 2]) {
      expect(s.force[k]! + (k === 1 ? load : 0)).toBeCloseTo((36 * s.velocity[k]!) / dt, 6);
      expect(t.pivotForce[k]! + d.force[k]! - s.force[k]!).toBeCloseTo((12 * armV[k]!) / dt, 6);
    }
    expect(report.wheels[index + 2]!.steering).toBe(t.heading);
  }
  expect(rear[0]!.trailing!.camber).toBeGreaterThan(0);
  expect(rear[0]!.trailing!.camber).toBeCloseTo(-rear[1]!.trailing!.camber, 7);
  expect(rear[0]!.trailing!.heading).toBeCloseTo(-rear[1]!.trailing!.heading, 7);
});

it('runs a rolling vehicle with front wishbones, rear arm bar pickups, live steering, tilted tyre contact and replay', () => {
  const doc = JSON.parse(JSON.stringify(example)),
    o = doc.controllers[0].options;
  doc.world.solver.iterations = 28;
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
  o.spinTransport = true;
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
  expect(t.wheels[2]!.steering).toEqual(states[2]!.trailing!.heading);
  t.spinTransport!.wheels[2]!.axis.forEach((x, i) =>
    expect(x).toBeCloseTo(states[2]!.trailing!.axle[i]!, 14)
  );
  expect(t.wheels[2]!.contact!.force[2]).not.toBe(0);
}, 30000);

it('separates coilover and projected travel buffers and restores a live preload change', () => {
  const doc = JSON.parse(JSON.stringify(example));
  const st = doc.controllers[0].options.suspension;
  const curve = [
    [0, 0],
    [0.02, 3200],
  ];
  st.stops = { bump: { length: 0.305, curve } };
  st.rearTrailingArm.shock.stops = { bump: { length: 0.365, curve } };
  const s = loadScenario(JSON.stringify(doc), 'json'),
    v = car(s);
  setJointServo(s.world, v.struts![2]!.shock!, 0.412, 46000, 2600, 1e5);
  step(s.world, 0.001);
  const states = getVehicleSuspensionState(s.world, v);
  const x = states[2]!;
  expect(x.stops!.engaged).toBe('bump');
  expect(x.stopForce).toBeCloseTo(x.stops!.force, 6);
  expect(x.damper!.stops!.engaged).toBe('bump');
  expect(x.damper!.stops!.force).toBeGreaterThan(0);
  expect(x.damper!.compression + x.damper!.length).toBeCloseTo(0.412, 13);
  expect(x.springForce).toBeGreaterThan(states[3]!.springForce);
  expect(x.force[1]).toBeCloseTo(x.trailing!.carrierForce[1]! - x.stopForce, 6);
  const copy = restoreScenario(snapshotScenario(s));
  expect(getVehicleSuspensionState(copy.world, car(copy))).toEqual(states);
});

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
    { outer: arm.inner },
    { inner: [-0.5, 0, -0.1] },
    { outer: [0.1, 0, NaN] },
    { shock: { ...arm.shock, mount: arm.shock.pickup } },
    { shock: { ...arm.shock, pickup: [-0.28, 0.04, 0.46] } },
    { shock: { ...arm.shock, damping: -0.1 } },
  ]) {
    expect(() =>
      createVehicle(w, c, {
        ...options,
        suspension: { ...suspension, rearTrailingArm: { ...arm, ...changes } },
      })
    ).toThrow();
    expect(checksum(w)).toBe(start);
  }
  const v = createVehicle(w, c, options),
    rear = v.struts![2]!.trailingArm!;
  expect(bodyCount(w)).toBe(7);
  expect(getPosition(w, rear.body)).toEqual(worldPoint(w, c, [-0.65, -0.28, -1.09]));
  expect(getLinearVelocity(w, rear.body)).toEqual(velocityAtPoint(w, c, getPosition(w, rear.body)));
  expect(getAngularVelocity(w, rear.body)).toEqual(getAngularVelocity(w, c));
  setVehicleEnabled(w, v, false);
  expect(isBodyEnabled(w, rear.body)).toBe(false);
  setVehicleEnabled(w, v, true);
  expect(isBodyEnabled(w, rear.body)).toBe(true);
  setBodyEnabled(w, rear.body, false);
  const saved = checksum(w);
  expect(() => applyVehicle(w, v, command, 0.001)).toThrow(/disabled/);
  expect(checksum(w)).toBe(saved);
  setVehicleEnabled(w, v, true);
  detachVehicleSuspension(w, v);
  expect(bodyCount(w)).toBe(1);
  expect(w.joints.byHandle.size).toBe(0);
  const s = loadScenario(JSON.stringify(example), 'json'),
    broken = car(s);
  removeJoint(s.world, broken.struts![3]!.trailingArm!.carrier);
  const initial = checksum(s.world),
    wheels = getVehicleState(broken);
  expect(() => applyVehicle(s.world, broken, command, 0.001)).toThrow(/detached/);
  expect(() => snapshotScenario(s)).toThrow(/detached/);
  expect(checksum(s.world)).toBe(initial);
  expect(getVehicleState(broken)).toEqual(wheels);
});
