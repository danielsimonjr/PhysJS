import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/vehicle-pitman.json' with { type: 'json' };
import assisted from '../../examples/vehicle-column.json' with { type: 'json' };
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
  getJoint,
  getLinearVelocity,
  getPosition,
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
  setJointLimits,
  setVehicleEnabled,
  setVehicleSteering,
  snapshotScenario,
  step,
  velocityAtPoint,
  type LoadedScenario,
  type VehicleOptions,
} from '../src/index';

const options = example.controllers[0]!.options as unknown as VehicleOptions;
const suspension = options.suspension!,
  steering = suspension.steering!,
  pitman = steering.pitman!;
const dt = 0.001;
const body = { type: 'dynamic', mass: 1200, inertia: [1100, 1100, 1100] } as const;
const coast = { gear: 0, throttle: 0, brake: 0, steering: 0 };
const wasm = createWasmStepper();
const rows = readFileSync(new URL('./fixtures/chrono-pitman.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));
const rig = (scene: LoadedScenario, id = 'rig') => {
  const c = scene.controllers.get(id);
  if (c?.type !== 'wheeled') throw Error('missing rig');
  return c.vehicle;
};
for (const stand of [0, 1, 2])
  it(
    'compares Chrono ChPitmanArm and ChMacPhersonStrut on ' +
      ['a fixed chassis', 'a heaving chassis', 'the native locked angle motor'][stand],
    () => {
      const doc = structuredClone(example);
      if (stand !== 1) {
        doc.instances[1]!.axisLocks!.translation[1] = true;
        doc.instances[1]!.position[1] = 0.62;
        doc.assets[0]!.colliders = [];
      }
      const json = loadScenario(JSON.stringify(doc), 'json');
      let scene = loadScenario(serializeScenario(json.scenario, 'yaml'), 'yaml');
      if (stand === 2) setJointLimits(scene.world, rig(scene).rack!.joint, [0, 0]);
      const controls = rows.filter((r) => r[0] === stand);
      expect(controls.length).toBe(4);
      for (let i = 0; i < 5; i++) {
        if (i === 3) scene = restoreScenario(snapshotScenario(scene));
        const w = scene.world,
          v = rig(scene),
          angle = (2 * Math.PI * i) / 80,
          p = Math.sin(angle);
        for (const j of [0, 1]) {
          const vertical =
            (stand === 1 ? 0 : 3440) + (j === 0 ? 1450 : -850) * p + 850 * Math.sin(2 * angle);
          applyForce(w, v.struts![j]!.body, [280 * p, vertical, 450 * p]);
        }
        const input = stand === 2 ? 0 : (0.039 * p) / v.rack!.travel;
        const report = applyVehicle(w, v, { ...coast, steering: input }, 0.002);
        (i < 3 ? step : wasm)(w, 0.002);
        if (controls[0]?.[2] !== i + 1) continue;
        const s = getVehicleSteeringState(w, v),
          a = s.pitman!;
        const hubs = getVehicleSuspensionState(w, v);
        for (const j of [0, 1]) {
          const r = controls.shift()!,
            rod = j ? s.right : s.left;
          expect(r.slice(0, 4)).toEqual([stand, 500, i + 1, j]);
          const err = (x: readonly number[], k: number) =>
            Math.hypot(...x.map((u, n) => u - r[k + n]!));
          expect(err(hubs[j]!.center, 4)).toBeLessThan(5e-6);
          expect(Math.abs(rod.angle - Math.atan2(r[13]!, r[15]!))).toBeLessThan(3e-5);
          expect(err(rod.force, 29)).toBeLessThan(2.1);
          expect(Math.abs(s.position - r[32]!)).toBeLessThan(2e-6);
          expect(Math.abs(s.speed - r[33]!)).toBeLessThan(0.00035);
          expect(s.target).toBeCloseTo(r[34]!, 12);
          // The native angle motor returns chassis torque. The free
          // arm's rotary spring returns output torque.
          const torque = (stand === 2 ? -1 : 1) * r[35]! * pitman.lever;
          expect(Math.abs(a.torque + a.stopTorque - torque)).toBeLessThan(0.35);
          expect(err(a.center, 43)).toBeLessThan(3e-6);
          expect(err(a.velocity, 46)).toBeLessThan(0.0005);
          expect(err(a.armCenter, 49)).toBeLessThan(2e-6);
          expect(err(a.armVelocity, 52)).toBeLessThan(0.0003);
          expect(err(a.journalForce, 55)).toBeLessThan(2);
          expect(err(a.idlerForce, 58)).toBeLessThan(1);
          expect(
            Math.max(a.journalGap, Math.abs(a.idlerError), Math.abs(a.heightError))
          ).toBeLessThan(1e-6);
          if (stand === 1)
            expect(Math.abs(report.wheels[j]!.contact!.normalLoad - r[42]!)).toBeLessThan(0.5);
        }
      }
      expect(controls).toHaveLength(0);
    },
    30000
  );

it('calibrates mean heading from both curved eye trajectories with the arms held at nominal height', () => {
  const world = createWorld({ dims: 3 });
  const c = addBody(world, body);
  const { frontMacPherson: _, ...guided } = suspension;
  const v = createVehicle(world, c, { ...options, suspension: guided });
  const rack = getVehicleSteeringState(world, v);
  const theta = rack.travel / pitman.lever;
  const x = pitman.lever * Math.sin(theta),
    z = pitman.lever * (1 - Math.cos(theta));
  expect(z).toBeGreaterThan(0.005);
  expect(x).toBeLessThan(0);
  const angles = [-1, 1].map((side) => {
    // Independent XZ reconstruction with the eye at (-.07,-.15)
    // in (outboard,forward) coordinates about the vertical kingpin.
    const distance = (yaw: number) =>
      Math.hypot(
        side * 0.4 - 0.07 * side * Math.cos(yaw) - 0.15 * Math.sin(yaw) - x,
        0.07 * side * Math.sin(yaw) - 0.15 * Math.cos(yaw) + 0.15 - z
      );
    let lo = 0,
      hi = 0.89;
    for (let k = 0; k < 55; k++) {
      const mid = (lo + hi) / 2;
      if (distance(mid) > 0.33 === side > 0) lo = mid;
      else hi = mid;
    }
    expect(distance(lo)).toBeCloseTo(0.33, 11);
    return lo;
  });
  expect((angles[0]! + angles[1]!) / 2).toBeCloseTo(options.maxSteer, 11);
});

for (const side of ['left', 'right'] as const)
  it(
    'reflects sector inertia and upright inertia into the ' +
      side +
      ' arm while balancing both link ends',
    () => {
      const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 512 } });
      const c = addBody(w, body);
      setAxisLocks(w, c, { translation: [true, true, true], rotation: true });
      const { frontMacPherson: _, ...guided } = suspension;
      const v = createVehicle(w, c, {
        ...options,
        restLength: 0.3,
        suspension: {
          ...guided,
          steering: { ...steering, maxForce: 120, pitman: { ...pitman, side } },
        },
      });
      setVehicleSteering(w, v, 1);
      step(w, dt);
      const s = getVehicleSteeringState(w, v),
        a = s.pitman!;
      // At centre, both arms sweep transversely. Arm speed at its mass
      // centre is half the link speed. The idler has zero mass.
      const effective = 8 + 3 / 4 + 0.035 / 0.185 ** 2 + (2 * 0.85) / 0.15 ** 2;
      const speed = (-120 * dt) / effective;
      expect(s.force).toBeCloseTo(-120, 9);
      expect(s.speed).toBeCloseTo(speed, 9);
      expect(a.speed).toBeCloseTo(speed / 0.185, 8);
      expect(a.torque).toBeCloseTo(-120 * 0.185, 10);
      expect(s.pinionTorque * s.pinionSpeed).toBeCloseTo(a.torque * a.speed, 10);
      expect(s.pinionAngle).toBeCloseTo((-a.angle * 0.185) / 0.02, 10);
      for (const rod of [s.left, s.right]) expect(rod.speed).toBeCloseTo(-speed / 0.15, 8);
      for (const k of [0, 1, 2]) {
        expect(a.pivotForce[k]! - a.journalForce[k]!).toBeCloseTo((3 * a.armVelocity[k]!) / dt, 7);
        expect(
          a.journalForce[k]! + a.idlerForce[k]! - s.left.force[k]! - s.right.force[k]!
        ).toBeCloseTo((8 * a.velocity[k]!) / dt, 7);
      }
      expect(Math.sign(a.armCenter[0]!)).toBe(side === 'left' ? -1 : 1);
    }
  );

it('steers a rolling car against road forces with assist and sector clearance across a checkpoint', () => {
  const doc = structuredClone(assisted);
  doc.world.solver.iterations = 80;
  const steering = doc.controllers[0]!.options.suspension.steering;
  Object.assign(steering, { pitman });
  Object.assign(steering.column, { backlash: 1e-6 });
  const a = loadScenario(JSON.stringify(doc), 'json'),
    v = rig(a, 'controller');
  const drive = (s: LoadedScenario, f: typeof step) => {
    const car = rig(s, 'controller');
    const report = applyVehicle(
      s.world,
      car,
      { gear: 1, throttle: 0.4, brake: 0, steering: 0.5 },
      dt
    );
    f(s.world, dt);
    return report;
  };
  const gear = getJoint(a.world, v.rack!.joint)!.mimic!;
  expect(gear.multiplier).toBeCloseTo(-0.02 / 0.185, 12);
  expect(gear.backlash).toBeCloseTo(1e-6 / 0.185, 12);
  for (let i = 0; i < 8; i++) drive(a, step);
  const b = restoreScenario(snapshotScenario(a));
  const report = drive(a, step);
  expect(drive(b, wasm)).toEqual(report);
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
  const s = getVehicleSteeringState(a.world, v);
  expect(Math.abs(s.column!.meshError)).toBeLessThan(2e-6);
  expect(s.column!.assistTorque).toBeGreaterThan(0);
  expect(s.pitman!.torque).toBeLessThan(0);
  expect(s.left.angle).toBeGreaterThan(0);
  expect(s.pitman!.angle).toBeLessThan(0);
  expect(Math.abs(report.wheels[0]!.roadSteeringTorque!)).toBeGreaterThan(0);
}, 30000);

it('rejects invalid geometry and detached or disabled links, inherits chassis motion and cleans up', () => {
  const w = createWorld({ dims: 3 });
  const c = addBody(w, {
    ...body,
    position: [1, 2, -3],
    rotation: [0.8, 0.6, 0, 0],
    linearVelocity: [1, 3, 5],
    angularVelocity: [0.1, 0.2, 0.3],
  });
  const before = checksum(w);
  for (const edit of [
    { width: 0 },
    { width: Number.MIN_VALUE },
    { lever: 0.01 },
    { mass: -2 },
    { inertia: [1, 0, 2] },
    { side: 'center' },
  ]) {
    const link = { ...pitman, ...edit } as typeof pitman;
    expect(() =>
      createVehicle(w, c, {
        ...options,
        suspension: { ...suspension, steering: { ...steering, pitman: link } },
      })
    ).toThrow();
    expect(checksum(w)).toBe(before);
  }
  const v = createVehicle(w, c, options),
    p = v.rack!.pitman!;
  expect(bodyCount(w)).toBe(11);
  expect(getAngularVelocity(w, p.arm)).toEqual(getAngularVelocity(w, c));
  expect(getLinearVelocity(w, p.arm)).toEqual(velocityAtPoint(w, c, getPosition(w, p.arm)));
  setVehicleEnabled(w, v, false);
  expect(isBodyEnabled(w, p.arm)).toBe(false);
  setVehicleEnabled(w, v, true);
  expect(isBodyEnabled(w, p.arm)).toBe(true);
  setBodyEnabled(w, p.arm, false);
  const saved = checksum(w),
    wheelState = getVehicleState(v);
  expect(() => applyVehicle(w, v, coast, dt)).toThrow(/disabled/);
  expect(checksum(w)).toBe(saved);
  expect(getVehicleState(v)).toEqual(wheelState);
  setBodyEnabled(w, p.arm, true);
  detachVehicleSuspension(w, v);
  expect(bodyCount(w)).toBe(1);
  expect(w.joints.byHandle.size).toBe(0);
  const scene = loadScenario(JSON.stringify(example), 'json');
  removeJoint(scene.world, rig(scene).rack!.pitman!.plane);
  const check = checksum(scene.world);
  expect(() => snapshotScenario(scene)).toThrow(/idler/);
  expect(() => applyVehicle(scene.world, rig(scene), coast, dt)).toThrow(/idler/);
  expect(checksum(scene.world)).toBe(check);
});
