import { quaternionFromAxisAngle, quaternionRotate } from '@danielsimonjr/mathts-functions';
import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import rear from '../../examples/vehicle-three-link.json' with { type: 'json' };
import example from '../../examples/vehicle-macpherson.json' with { type: 'json' };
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
  strut = suspension.frontMacPherson!;
const body = { type: 'dynamic', mass: 1200, inertia: [1100, 1100, 1100] } as const;
const command = { gear: 0, brake: 0, steering: 0, throttle: 0 };
const wasm = createWasmStepper();
const data = readFileSync(new URL('./fixtures/chrono-macpherson.csv', import.meta.url), 'utf8')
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
    'matches Chrono ChMacPhersonStrut + ChRackPinion on ' +
      (road ? 'a sprung chassis supported by four tyres' : 'a fixed stand') +
      ' under asymmetric hub loads and rack motion',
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
            (road ? 0 : 3440) +
            (j === 0 ? 1450 : -850) * p +
            850 * Math.sin((4 * Math.PI * t) / 0.16);
          applyForce(w, v.struts![j]!.body, [280 * p, f, 450 * p]);
        }
        const report = applyVehicle(
          w,
          v,
          { ...command, steering: (0.018 * p) / v.rack!.travel },
          dt
        );
        (i < 4 ? step : wasm)(w, dt);
        if (rows[0]?.[2] !== i + 1) continue;
        const states = getVehicleSuspensionState(w, v);
        for (let j = 0; j < 2; j++) {
          const r = rows.shift()!,
            s = states[j]!,
            a = s.macPherson!,
            rack = getVehicleSteeringState(w, v),
            tie = j === 0 ? rack.left : rack.right,
            d = s.damper!;
          const diff = (vec: readonly number[], k: number) =>
            Math.hypot(...vec.map((x, h) => x - r[k + h]!));
          expect(r.slice(0, 4)).toEqual([road, 500, i + 1, j]);

          expect(diff(s.center, 4)).toBeLessThan(8e-6);
          expect(diff(s.velocity, 7)).toBeLessThan(8e-4);
          expect(Math.abs(a.camber - Math.asin(r[11]!))).toBeLessThan(1e-5);
          expect(Math.abs(tie.angle - Math.atan2(r[13]!, r[15]!))).toBeLessThan(2e-5);
          expect(Math.abs(d.length - r[16]!)).toBeLessThan(6e-6);
          expect(Math.abs(d.speed - r[17]!)).toBeLessThan(6e-4);
          expect(Math.abs(s.springForce - r[18]! - r[19]!)).toBeLessThan(1.2);
          expect(diff(a.armCenter, 20)).toBeLessThan(5e-6);
          expect(diff(a.sleeveCenter, 23)).toBeLessThan(3e-6);
          expect(diff(a.guideForce, 26)).toBeLessThan(1.5);
          expect(diff(tie.force, 29)).toBeLessThan(2);
          expect(Math.abs(rack.position - r[32]!)).toBeLessThan(3e-6);
          expect(Math.abs(rack.speed - r[33]!)).toBeLessThan(2e-4);
          expect(rack.target).toBeCloseTo(r[34]!, 12);
          expect(Math.abs(rack.force - r[35]!)).toBeLessThan(0.6);
          expect(
            Math.max(a.pivotGap, a.ballGap, a.topGap, a.guideGap, Math.abs(tie.error))
          ).toBeLessThan(6e-6);
          if (road) {
            expect(Math.abs(getPosition(w, v.chassis)[1]! - r[38]!)).toBeLessThan(1e-6);
            expect(Math.abs(getLinearVelocity(w, v.chassis)[1]! - r[39]!)).toBeLessThan(1e-5);
            expect(Math.abs(states[j + 2]!.center[1]! - r[40]!)).toBeLessThan(1e-6);
            expect(Math.abs(report.wheels[j + 2]!.contact!.normalLoad - r[41]!)).toBeLessThan(0.1);
            expect(Math.abs(report.wheels[j]!.contact!.normalLoad - r[42]!)).toBeLessThan(1.4);
          }
        }
      }
      expect(rows).toHaveLength(0);
    },
    30000
  );

it('calibrates rack stroke for mean heading at assembly despite toe, trail and kingpin inclination', () => {
  const world = createWorld({ dims: 3 });
  const c = addBody(world, body);
  const v = createVehicle(world, c, {
    ...options,
    suspension: { ...suspension, steering: { ...suspension.steering!, toe: 0.012 } },
  });
  const rack = getVehicleSteeringState(world, v);
  expect(rack.travel).toBeLessThan(0);
  // Hold the arm fixed. Rotate each upright independently until the
  // eye on its steering arm is one rod length from the displaced rack.
  const angles = [rack.left, rack.right].map((tie, j) => {
    const rod = 0.33;
    const inner = tie.inner.map((x, k) => x + (k === 0 ? rack.travel : 0) - tie.pivot[k]!);
    const eye = tie.outer.map((x, k) => x - tie.pivot[k]!);
    const rot = (a: number) => quaternionFromAxisAngle([...tie.axis], a);
    const dist = (a: number) =>
      Math.hypot(...quaternionRotate(rot(a), eye).map((u, k) => u - inner[k]!));
    let lo = 0,
      hi = 0.85;
    for (let k = 0; k < 55; k++) {
      const mid = (lo + hi) / 2;
      if (dist(mid) > rod === !!j) lo = mid;
      else hi = mid;
    }
    expect(dist(lo)).toBeCloseTo(rod, 12);
    const fwd = quaternionRotate(rot(lo), [Math.sin(tie.angle), 0, Math.cos(tie.angle)]);
    return Math.atan2(fwd[0]!, fwd[2]!);
  });
  expect((angles[0]! + angles[1]!) / 2).toBeCloseTo(options.maxSteer, 12);
});

it('balances the sleeve, lower arm and carrier and retains axial freedom under one-wheel loading', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 384 } });
  const c = addBody(w, body);
  setAxisLocks(w, c, { translation: [true, true, true], rotation: true });
  const length = Math.hypot(0.09, 0.295, 0.035);
  const v = createVehicle(w, c, {
    ...options,
    restLength: 0.3,
    suspension: { ...suspension, frontMacPherson: { ...strut, restLength: length } },
  });
  const load = 1400,
    dt = 0.001;
  applyForce(w, v.struts![0]!.body, [0, load, 0]);
  applyVehicle(w, v, { ...command, steering: 0.35 }, dt);
  step(w, dt);
  const state = getVehicleSuspensionState(w, v);
  for (const j of [0, 1]) {
    const s = state[j]!,
      a = s.macPherson!,
      f = s.frontStrut!,
      d = s.damper!;
    const arm = getLinearVelocity(w, f.lower.body),
      sleeve = getLinearVelocity(w, f.body);
    for (const k of [0, 1, 2]) {
      expect(a.pivotForce[k]! - a.ballForce[k]!).toBeCloseTo((6 * arm[k]!) / dt, 6);
      expect(a.topForce[k]! - a.guideForce[k]!).toBeCloseTo((5 * sleeve[k]!) / dt, 6);
      expect(s.force[k]! + (j === 0 && k === 1 ? load : 0)).toBeCloseTo(
        (36 * s.velocity[k]!) / dt,
        6
      );
    }
    expect(a.slide).toBeCloseTo(length - d.length, 7);
    expect(a.slideSpeed).toBeCloseTo(-d.speed, 5);
    const initial = [(j === 0 ? 0.09 : -0.09) / length, 0.295 / length, -0.035 / length];
    const axial = (vec: readonly number[]) => vec.reduce((r, x, k) => r + x * initial[k]!, 0);
    expect(axial(a.guideForce)).toBeCloseTo(0, 8);
    expect(axial(a.guideTorque)).toBeCloseTo(0, 8);
    if (!j) expect(a.slide).toBeGreaterThan(0);
  }
});

it('steers a rolling car through the inclined axis and restarts with lower arm bars and a rear three-link axle', () => {
  const doc = JSON.parse(JSON.stringify(example)),
    o = doc.controllers[0].options;
  doc.world.solver.iterations = 56;
  doc.assets[0].colliders[0].friction = 0.8;
  doc.assets[1].body.linearVelocity = [0, 0, 4];
  delete doc.instances[1].axisLocks;
  o.suspension.rearThreeLinkAxle = rear.controllers[0]!.options.suspension.rearThreeLinkAxle;
  o.suspension.steering.toe = 0.008;
  o.suspension.antiRoll = {
    front: {
      lever: 0.24,
      drop: 0.15,
      mass: 2,
      inertia: [0.03, 0.03, 0.01],
      stiffness: 1200,
      damping: 20,
      pickup: 0.8,
    },
  };
  const a = loadScenario(JSON.stringify(doc), 'json');
  const advance = (s: LoadedScenario, method: typeof step) => {
    const v = car(s);
    applyForce(s.world, v.struts![0]!.body, [0, 1800, 0]);
    const t = applyVehicle(s.world, v, { gear: 1, steering: 0.3, throttle: 0.5, brake: 0 }, 0.001);
    method(s.world, 0.001);
    return t;
  };
  const v = car(a);
  expect(getVehicleSteeringState(a.world, v).toe).toBeCloseTo(0.016, 10);
  for (let i = 0; i < 5; i++) advance(a, step);
  const b = restoreScenario(snapshotScenario(a));
  const states = getVehicleSuspensionState(a.world, v);
  expect(states[2]!.threeLink).toBeDefined();
  const left = getVehicleSteeringState(a.world, v).left;
  const mount = states[0]!.damper!.mount;
  const line = mount.map((x, i) => x - left.pivot[i]!);
  line.forEach((x, k) => expect(x / Math.hypot(...line)).toBeCloseTo(left.axis[k]!, 12));
  expect(left.axis[0]).toBeGreaterThan(0.2);
  expect(left.axis[2]).toBeLessThan(-0.07);
  expect(left.pivot).toEqual(worldPoint(a.world, states[0]!.body, states[0]!.tieRod!.kingpin));
  const t = advance(a, step);
  expect(advance(b, wasm)).toEqual(t);
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
  expect(getVehicleAntiRollState(a.world, v).front!.elasticEnergy).toBeGreaterThan(0);
  const wheel = t.wheels[0]!;
  expect(Math.abs(wheel.tire!.camber!)).toBeGreaterThan(1e-6);
  expect(wheel.steering).toBeCloseTo(left.angle, 10);
  expect(Math.abs(wheel.roadSteeringTorque!)).toBeGreaterThan(1);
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
    { mount: strut.seat },
    { seat: [0, 0.5, 0] },
    { lower: { ...strut.lower, front: strut.lower.back } },
    { lower: { ...strut.lower, ball: [-0.455, 0, 0] } },
    { lower: { ...strut.lower, mass: 0 } },
    { restLength: 0 },
    { damping: -0.1 },
    { stiffness: NaN },
  ]) {
    expect(() =>
      createVehicle(w, c, {
        ...options,
        suspension: { ...suspension, frontMacPherson: { ...strut, ...changes } },
      })
    ).toThrow();
    expect(checksum(w)).toBe(start);
  }
  const { steering, ...noRack } = suspension;
  expect(() => createVehicle(w, c, { ...options, suspension: noRack })).toThrow(/rack/);
  for (const edit of [
    { kingpin: [0.01, 0] },
    { arm: strut.lower.ball },
    { span: 2 },
    { toe: 2 * Math.PI },
  ]) {
    expect(() =>
      createVehicle(w, c, {
        ...options,
        suspension: { ...suspension, steering: { ...steering!, ...edit } },
      })
    ).toThrow();
  }
  expect(() => createVehicle(w, c, { ...options, maxSteer: 1.8 })).toThrow(/travel/);
  expect(checksum(w)).toBe(start);
  const v = createVehicle(w, c, options),
    f = v.struts![0]!.frontStrut!;
  expect(bodyCount(w)).toBe(10);
  for (const handle of [f.body, f.lower.body]) {
    expect(getLinearVelocity(w, handle)).toEqual(velocityAtPoint(w, c, getPosition(w, handle)));
    expect(getAngularVelocity(w, handle)).toEqual(getAngularVelocity(w, c));
    setVehicleEnabled(w, v, false);
    expect(isBodyEnabled(w, handle)).toBe(false);
    setVehicleEnabled(w, v, true);
    expect(isBodyEnabled(w, handle)).toBe(true);
  }
  setBodyEnabled(w, f.body, false);
  const saved = checksum(w);
  expect(() => applyVehicle(w, v, command, 0.001)).toThrow(/disabled/);
  expect(checksum(w)).toBe(saved);
  setVehicleEnabled(w, v, true);
  detachVehicleSuspension(w, v);
  expect(bodyCount(w)).toBe(1);
  expect(w.joints.byHandle.size).toBe(0);
  const s = loadScenario(JSON.stringify(example), 'json'),
    broken = car(s);
  removeJoint(s.world, broken.struts![1]!.frontStrut!.guide);
  const initial = checksum(s.world),
    wheels = getVehicleState(broken);
  expect(() => applyVehicle(s.world, broken, command, 0.001)).toThrow(/detached/);
  expect(() => snapshotScenario(s)).toThrow(/detached/);
  expect(checksum(s.world)).toBe(initial);
  expect(getVehicleState(broken)).toEqual(wheels);
});
