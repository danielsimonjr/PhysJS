import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/vehicle-leaf-axle.json' with { type: 'json' };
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
  setJointServo,
  setVehicleEnabled,
  setVehicleState,
  snapshotScenario,
  step,
  velocityAtPoint,
  worldPoint,
  type LoadedScenario,
  type VehicleOptions,
} from '../src/index';

const options = example.controllers[0]!.options as unknown as VehicleOptions;
const suspension = options.suspension!,
  beam = suspension.rearLeafAxle!;
const body = { type: 'dynamic', mass: 1200, inertia: [1100, 1100, 1100] } as const;
const command = { gear: 0, brake: 0, steering: 0, throttle: 0 };
const wasm = createWasmStepper();
const data = readFileSync(new URL('./fixtures/chrono-leaf-axle.csv', import.meta.url), 'utf8')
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
    'matches Chrono ChLeafspringAxle on ' +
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
      if (road)
        setVehicleState(car(scene), {
          ...getVehicleState(car(scene)),
          wheelSpeeds: [0, 0, 20, 30],
        });
      const rows = data.filter((r) => r[0] === road);
      expect(rows.length).toBe(10);
      const dt = 0.002;
      for (let i = 0; i < 20; i++) {
        if (i === 8) scene = restoreScenario(snapshotScenario(scene));
        const w = scene.world,
          v = car(scene);
        const t = i / 500,
          p = Math.sin((2 * Math.PI * t) / 0.32);
        for (let j = 0; j < 2; j++) {
          const f =
            (road ? 0 : 3700) +
            (j === 0 ? 1450 : -850) * p +
            850 * Math.sin((4 * Math.PI * t) / 0.32);
          applyForce(w, v.struts![j + 2]!.body, [280 * p, f, 450 * p]);
        }
        const report = applyVehicle(w, v, { ...command, gear: 1, throttle: road ? 0.8 : 0 }, dt);
        (i < 8 ? step : wasm)(w, dt);
        if (rows[0]?.[2] !== i + 1) continue;
        const states = getVehicleSuspensionState(w, v);
        for (let j = 0; j < 2; j++) {
          const r = rows.shift()!,
            s = states[j + 2]!,
            a = s.leaf!,
            d = s.damper!;
          const diff = (vec: readonly number[], k: number) =>
            Math.hypot(...vec.map((x, h) => x - r[k + h]!));
          expect(r.slice(0, 4)).toEqual([road, 500, i + 1, j]);

          expect(diff(s.center, 4)).toBeLessThan(3e-6);
          expect(diff(s.velocity, 7)).toBeLessThan(1e-4);
          expect(diff(a.center, 10)).toBeLessThan(3e-6);
          expect(diff(a.axle, 13)).toBeLessThan(4e-6);
          expect(Math.abs(d.length - r[16]!)).toBeLessThan(4e-6);
          expect(Math.abs(d.speed - r[17]!)).toBeLessThan(1e-4);
          expect(Math.abs(s.springForce - r[18]! - r[19]!)).toBeLessThan(0.5);
          expect(diff(a.guideForce, 20)).toBeLessThan(1.5);
          // Allow 0.5% of the loaded axle torque for spin transport and integration.
          // Translate the native moment from the tube centre to the chassis guide.
          const x = r[10]!,
            y = r[11]! - r[31]! + 0.3,
            z = r[12]! + 1.3;
          const [fx, fy, fz] = [r[20]!, r[21]!, r[22]!] as const;
          expect(
            diff(
              [
                a.guideTorque[0]! - y * fz + z * fy,
                a.guideTorque[1]! - z * fx + x * fz,
                a.guideTorque[2]! - x * fy + y * fx,
              ],
              23
            )
          ).toBeLessThan(road ? 0.005 * 176 : 0.6);
          const wheel = report.wheels[j + 2]!;
          expect(-wheel.angularSpeed!).toBeCloseTo(r[26]!, 9);
          expect(wheel.angularSpeed!).toBeCloseTo(r[27]!, 9);
          expect(wheel.driveTorque).toBeCloseTo(r[28]!, 10);
          expect(Math.abs(a.rollSpeed - r[29]!)).toBeLessThan(1e-4);
          expect(Math.abs(a.velocity[1]! - r[30]!)).toBeLessThan(1e-4);
          expect(a.guideGap).toBeLessThan(2e-6);
          expect(a.carrierGap).toBeLessThan(2e-6);
          expect(a.axle[1]).toBeCloseTo(Math.sin(a.roll), 7);
          expect(a.center[0]).toBeCloseTo(-a.heave * Math.sin(a.roll), 5);
          if (road) {
            expect(Math.abs(getPosition(w, v.chassis)[1]! - r[31]!)).toBeLessThan(1e-6);
            expect(Math.abs(getLinearVelocity(w, v.chassis)[1]! - r[32]!)).toBeLessThan(1e-5);
            expect(Math.abs(states[j]!.center[1]! - r[33]!)).toBeLessThan(1e-6);
            for (const k of [0, 1])
              expect(
                Math.abs(report.wheels[j + 2 * k]!.contact!.normalLoad - r[34 + k]!)
              ).toBeLessThan(0.6);
          }
        }
      }
      expect(rows).toHaveLength(0);
    },
    30000
  );

it('transfers a single wheel impulse across the sprung beam with the exact initial heave and roll inertias', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 96 } });
  const c = addBody(w, body);
  setAxisLocks(w, c, { translation: [true, true, true], rotation: true });
  const v = createVehicle(w, c, { ...options, restLength: 0.3 });
  const load = 1600,
    dt = 0.001;
  applyForce(w, v.struts![3]!.body, [0, load, 0]);
  step(w, dt);
  const rear = getVehicleSuspensionState(w, v).slice(2),
    a = rear[0]!.leaf!;
  const hub = 0.8,
    seat = 0.625;
  const impulse = dt * load,
    B = dt * (1800 + dt * 30000);
  const rise = impulse / (58 + 2 * 36 + 2 * B);
  const roll = (hub * impulse) / (14 + 2 * (0.85 + 36 * hub ** 2) + 2 * B * seat ** 2);
  expect(a.rollSpeed).toBeCloseTo(roll, 8);
  expect(a.heaveSpeed).toBeCloseTo(rise, 8);
  expect(rear[0]!.velocity[1]).toBeLessThan(0);
  let reaction = a.guideForce[1]!;
  for (const [i, state] of rear.entries()) {
    const side = i === 0 ? -1 : 1;
    const speed = rise + side * hub * roll;
    expect(state.velocity[1]).toBeCloseTo(speed, 8);
    expect(state.force[1]! + (i === 0 ? 0 : load)).toBeCloseTo((36 * speed) / dt, 6);
    expect(state.springForce).toBeCloseTo((B * (rise + side * seat * roll)) / dt, 6);
    reaction += state.damper!.force[1]! - state.leaf!.carrierForce[1]!;
  }
  expect(reaction).toBeCloseTo((58 * rise) / dt, 6);
});

it('returns drive and brake torque to the guide while the two spindles rotate at different speeds', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 64 } }),
    c = addBody(w, body);
  setAxisLocks(w, c, { translation: [true, true, true], rotation: true });
  const v = createVehicle(w, c, { ...options, restLength: 0.3 }),
    dt = 0.001;
  setVehicleState(v, { ...getVehicleState(v), wheelSpeeds: [0, 0, 20, 30] });
  let speed = 20;
  for (const torque of [88, 0, -115]) {
    const t = applyVehicle(
      w,
      v,
      { gear: 1, throttle: torque > 0 ? 0.8 : 0, brake: torque < 0 ? 1 : 0, steering: 0 },
      dt
    );
    step(w, dt);
    speed += (dt * torque) / 1.22;
    expect(t.wheels[2]!.angularSpeed!).toBeCloseTo(speed, 10);
    expect(t.wheels[3]!.angularSpeed!).toBeCloseTo(speed + 10, 10);
    const state = getVehicleSuspensionState(w, v)[2]!.leaf!;
    expect(state.guideTorque[0]).toBeCloseTo(2 * torque, 7);
    expect(state.guideForce[1]).toBeCloseTo(0, 8);
    expect(state.roll).toBeCloseTo(0, 9);
  }
});

it('runs a rolling vehicle with front wishbones, rear beam pickups, live steering, tilted tyre contact and replay', () => {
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
  expect(states[2]!.leafAxle!.body).toBe(states[3]!.leafAxle!.body);
  expect(states[2]!.leaf!.roll).toBeLessThan(0);
  t.spinTransport!.wheels[2]!.axis.forEach((x, i) =>
    expect(x).toBeCloseTo(states[2]!.leaf!.axle[i]!, 4)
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
  st.rearLeafAxle.stops = { bump: { length: 0.31, curve } };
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
  expect(x.force[1]).toBeCloseTo(x.leaf!.carrierForce[1]! - x.stopForce, 6);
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
    { springTrack: 0 },
    { springTrack: 1.65 },
    { restLength: 0 },
    { damping: -0.1 },
    { stiffness: NaN },
  ]) {
    expect(() =>
      createVehicle(w, c, {
        ...options,
        suspension: { ...suspension, rearLeafAxle: { ...beam, ...changes } },
      })
    ).toThrow();
    expect(checksum(w)).toBe(start);
  }
  expect(() =>
    createVehicle(w, c, { ...options, suspension: { ...suspension, rearTrailingArm: {} as never } })
  ).toThrow(/either/);
  expect(checksum(w)).toBe(start);
  const v = createVehicle(w, c, options),
    rear = v.struts![2]!.leafAxle!;
  expect(bodyCount(w)).toBe(6);
  expect(getPosition(w, rear.body)).toEqual(worldPoint(w, c, [0, -0.3, -1.3]));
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
  removeJoint(s.world, broken.struts![3]!.leafAxle!.carrier);
  const initial = checksum(s.world),
    wheels = getVehicleState(broken);
  expect(() => applyVehicle(s.world, broken, command, 0.001)).toThrow(/detached/);
  expect(() => snapshotScenario(s)).toThrow(/detached/);
  expect(checksum(s.world)).toBe(initial);
  expect(getVehicleState(broken)).toEqual(wheels);
});
