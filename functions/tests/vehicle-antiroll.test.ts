import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import document from '../../examples/vehicle-antiroll.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  addJoint,
  applyForce,
  applyVehicle,
  bodyCount,
  checksum,
  createVehicle,
  createWasmStepper,
  createWorld,
  detachVehicleSuspension,
  getAngularVelocity,
  getJointCoordinate,
  getJointReaction,
  getLinearVelocity,
  getMass,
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
  setJointAxisMotor,
  setJointServo,
  setVehicleEnabled,
  snapshotScenario,
  step,
  type LoadedScenario,
  type VehicleOptions,
  type VehicleStrut,
  type VehicleSuspensionOptions,
  velocityAtPoint,
} from '../src/index';

const example = document.controllers[0]!.options as unknown as VehicleOptions;
const options = { ...example, stiffness: 30000, damping: 1800 };
const coast = { throttle: 0, brake: 0, steering: 0, gear: 0 };
const bar = {
  lever: 0.22,
  drop: 0.17,
  mass: 2,
  inertia: [0.025, 0.025, 0.006],
  stiffness: 950,
  damping: 24,
};
const strut = {
  unsprungMass: 40,
  inertia: [2, 1.5, 1.2],
  initialLength: 0.3,
  limits: [0.12, 0.48],
};
const arm = { span: 0.4, mass: 4, inertia: [0.02, 0.08, 0.08] };
const wishbone = { upper: arm, lower: arm, height: 0.32 };
const shock = { offset: [-0.15, 0.36, 0], pickup: 0.75 };
const mass = { type: 'dynamic', mass: 1200, inertia: [800, 1500, 600] } as const;
const zero = [0, 0, 0];
const wasm = createWasmStepper();
function members(s: VehicleStrut) {
  return [
    s.body,
    ...(s.wishbone ? [s.wishbone.upper.body, s.wishbone.lower.body] : []),
    ...(s.antiRoll ? [s.antiRoll.body] : []),
  ];
}
function bench(suspension: VehicleSuspensionOptions, iterations = 32) {
  const w = createWorld({ dims: 3, gravity: zero, solver: { iterations } });
  const c = addBody(w, { ...mass, position: [0, 0.3, 0] });
  setAxisLocks(w, c, { translation: [true, true, true], rotation: true });
  const v = createVehicle(w, c, { ...options, restLength: 0.3, suspension });
  return { w, v, c };
}
const rows = readFileSync(new URL('./fixtures/chrono-antiroll.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
for (const [mode, label] of ['heave', 'one-wheel bump', 'inclined shocks on lower arms'].entries())
  for (const hz of [1000, 2000])
    it(
      'compares a Chrono axle with ' + label + ' at ' + hz + ' Hz',
      () => {
        const spec =
          mode === 2
            ? { ...strut, wishbone, shock, antiRoll: { front: { ...bar, pickup: 0.65 } } }
            : { ...strut, antiRoll: { front: bar } };
        const { w, v } = bench(spec);
        const targets = v.struts!.slice(0, 2);
        for (const s of v.struts!.slice(2)) for (const b of members(s)) setBodyEnabled(w, b, false);
        const advance = hz === 1000 ? step : wasm;
        const data = rows.filter((r) => r[0] === mode && r[1] === hz);
        expect(data).toHaveLength(13);
        const bound =
          mode === 2
            ? [2.2e-5, 5.1e-4, 6.4e-5, 0.0016, 0.28, 1.6e-5, 0.0004, 0.9]
            : [7e-7, 2e-5, 3.1e-6, 0.000097, 0.057, 7e-7, 2e-5, 0.051];
        const limits = [
          ...bound,
          ...bound,
          ...(mode === 2 ? [4.9e-5, 0.0014, 0.063] : [2.6e-6, 0.00009, 0.0038]),
        ];
        for (let i = 1; i <= hz * 0.24; i++) {
          const loads =
            i <= hz * 0.06
              ? [mode === 0 ? 1600 : 0, 1600]
              : i <= hz * 0.12
                ? [700, mode === 0 ? 700 : -700]
                : [0, 0];
          const before = targets.map((s) => getLinearVelocity(w, s.body));
          for (const [k, s] of targets.entries()) applyForce(w, s.body, [0, loads[k]!, 0]);
          advance(w, 1 / hz);
          const sample = data.find((r) => r[2] === i);
          if (!sample) continue;
          const hubs = getVehicleSuspensionState(w, v).slice(0, 2);
          const b = getVehicleAntiRollState(w, v).front!;
          const actual = [
            ...hubs.flatMap((h, k) => {
              const a = k ? b.right : b.left;
              expect(Math.abs(a.linkError)).toBeLessThan(6e-8);
              for (let d = 0; d < 3; d++)
                expect(h.force[d]! + (d === 1 ? loads[k]! : 0)).toBeCloseTo(
                  40 * hz * (h.velocity[d]! - before[k]![d]!),
                  7
                );
              return [
                h.center[1]!,
                h.velocity[1]!,
                a.angle,
                a.speed,
                a.force[1]!,
                h.damper?.length ?? h.length,
                h.damper?.speed ?? h.speed,
                h.springForce,
              ];
            }),
            b.twist,
            b.speed,
            b.torque,
          ];

          for (const [k, x] of actual.entries())
            expect(Math.abs(x - sample[k + 3]!)).toBeLessThan((1000 / hz) * limits[k]!);
          expect(b.twist).toBeCloseTo(b.right.angle - b.left.angle, 11);
          expect(b.speed).toBeCloseTo(b.right.speed - b.left.speed, 11);
          if (mode === 0) expect(b.torque).toBeCloseTo(0, 10);
        }
      },
      120000
    );

it('recovers the two coupled vertical modes and balances backward Euler work and losses', () => {
  const { w, v } = bench({ ...strut, antiRoll: { front: bar } }, 64);
  const right = v.struts![1]!;
  const dt = 0.001,
    F = 1600,
    r = bar.lever;
  // At the horizontal starting pose each rigid crank adds J / r² to its hub.
  // Only the difference mode sees the torsion spring.
  const J = bar.inertia[0]! + bar.mass * (r / 2) ** 2;
  const M = strut.unsprungMass + J / r ** 2;
  const A = M + dt * (options.damping + dt * options.stiffness);
  const B = (dt * (bar.damping + dt * bar.stiffness)) / r ** 2;
  const sum = (F * dt) / A,
    difference = (F * dt) / (A + 2 * B);
  applyForce(w, right.body, [0, F, 0]);
  step(w, dt);
  const [l, h] = getVehicleSuspensionState(w, v);
  const { front: b, rear } = getVehicleAntiRollState(w, v);
  expect(rear).toBeUndefined();
  expect(-l!.speed).toBeCloseTo((sum - difference) / 2, 12);
  expect(-h!.speed).toBeCloseTo((sum + difference) / 2, 12);
  expect(b!.speed).toBeCloseTo(-difference / r, 11);
  expect(b!.left.force[1]).toBeGreaterThan(0);
  expect(b!.right.force[1]).toBeLessThan(0);
  expect(b!.torque).toBeCloseTo(-(bar.stiffness * b!.twist + bar.damping * b!.speed), 10);
  expect(b!.elasticEnergy).toBeCloseTo(0.5 * bar.stiffness * ((dt * difference) / r) ** 2, 13);
  expect(b!.dampingPower).toBeCloseTo(bar.damping * (difference / r) ** 2, 10);
  const sum2 = l!.speed ** 2 + h!.speed ** 2;
  const kinetic = 0.5 * M * sum2;
  const stored = 0.5 * options.stiffness * dt ** 2 * sum2 + b!.elasticEnergy;
  const loss = dt * (options.damping * sum2 + b!.dampingPower);
  // Backward Euler also dissipates half the quadratic norm of Δv and Δx.
  expect(-F * dt * h!.speed).toBeCloseTo(2 * (kinetic + stored) + loss, 12);
  for (const a of [b!.left, b!.right]) {
    const velocity = getLinearVelocity(w, a.body);
    for (let d = 0; d < 3; d++)
      expect(a.pivotForce[d]! - a.force[d]!).toBeCloseTo((bar.mass * velocity[d]!) / dt, 8);
    const shaft = a === b!.right ? b!.torque : -b!.torque;
    expect(shaft + r * a.force[1]!).toBeCloseTo((J * a.speed) / dt, 8);
  }
});

it('reflects both shock and drop link leverage and reads back live force tuning', () => {
  const { w, v } = bench(
    { ...strut, wishbone, shock, antiRoll: { front: { ...bar, pickup: 0.65 } } },
    64
  );
  const target = v.struts![1]!;
  const s = getVehicleSuspensionState(w, v)[1]!;
  expect(s.damper!.length).toBeCloseTo(0.39, 12);
  expect(s.damper!.motionRatio).toBeUndefined();
  expect(s.damper!.pickup[0]).toBeCloseTo(0.7, 12);
  expect(s.damper!.mount[0]).toBeCloseTo(0.55, 12);
  const initial = getVehicleAntiRollState(w, v).front!;
  expect(initial.right.momentArm).toBeCloseTo(0.22, 12);
  expect(initial.right.pickup[0]).toBeCloseTo(0.66, 12);
  setJointServo(w, target.shock!, 0.4, 20000, 900, 10000);
  setJointAxisMotor(w, target.antiRoll!.torsion, 'AngX', {
    target: 0,
    stiffness: 600,
    damping: 14,
    maxEffort: 500,
  });
  applyForce(w, target.body, [0, 2000, 0]);
  step(w, 0.0001);
  const corner = getVehicleSuspensionState(w, v)[1]!;
  const d = corner.damper!;
  const b = getVehicleAntiRollState(w, v).front!;
  expect(d.compression).toBeCloseTo(0.4 - d.length, 12);
  expect(d.motionRatio).toBeCloseTo((0.75 * 0.36) / 0.39, 5);
  expect(b.right.speed).toBeCloseTo((corner.speed * 0.65) / 0.22, 7);
  expect(d.dampingPower).toBeCloseTo(900 * d.speed ** 2, 12);
  expect(d.elasticEnergy).toBeCloseTo(0.5 * 20000 * d.compression ** 2, 12);
  expect(corner.springForce).toBeCloseTo(20000 * d.compression - 900 * d.speed, 4);
  expect(corner.compression).toBeCloseTo(0.3 - corner.length, 12);
  expect(b.torque).toBeCloseTo(-600 * b.twist - 14 * b.speed, 8);
  expect(b.dampingPower).toBeCloseTo(14 * b.speed ** 2, 12);
});

it('balances free-vehicle linear and angular impulses through arms, axle bearings and offset dampers', () => {
  const w = createWorld({ dims: 3, gravity: zero, solver: { iterations: 48 } });
  const c = addBody(w, mass);
  const v = createVehicle(w, c, example);
  const bodies = [c, ...v.struts!.flatMap(members)];
  const locations = bodies.map((b) => getPosition(w, b));
  const inertia = [
    mass.inertia,
    ...v.struts!.flatMap(() => [strut.inertia, arm.inertia, arm.inertia, bar.inertia]),
  ];
  const dt = 0.001;
  const target = v.struts![1]!.body;
  applyForce(w, target, [0, 1600, 0]);
  step(w, dt);
  const P = [0, 0, 0],
    L = [0, 0, 0];
  for (const [i, b] of bodies.entries()) {
    const p = locations[i]!,
      momentum = getLinearVelocity(w, b).map((x) => getMass(w, b) * x);
    const omega = getAngularVelocity(w, b);
    for (let d = 0; d < 3; d++) {
      const j = (d + 1) % 3,
        k = (d + 2) % 3;
      P[d] = P[d]! + momentum[d]!;
      L[d] = L[d]! + p[j]! * momentum[k]! - p[k]! * momentum[j]! + omega[d]! * inertia[i]![d]!;
    }
  }
  for (let d = 0; d < 3; d++) {
    expect(P[d]).toBeCloseTo([0, 1.6, 0][d]!, 9);
    expect(L[d]).toBeCloseTo([-2.08, 0, 1.28][d]!, 9);
  }
  expect(Math.abs(getAngularVelocity(w, c)[2]!)).toBeGreaterThan(0);
});

it('projects a 2D distance servo on the actual anchor line with an independent force cap', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const bodyA = addBody(w, { type: 'static' });
  const bodyB = addBody(w, { type: 'dynamic', mass: 2, inertia: [1], position: [3, 4] });
  const link = {
    type: 'distance',
    bodyA,
    bodyB,
    anchorA: [0, 0],
    anchorB: [3, 4],
    motorTarget: 4,
    motorStiffness: 100,
    motorDamping: 20,
    maxMotorForce: 10,
  } as const;
  expect(() => addJoint(w, { ...link, motorTarget: -1 })).toThrow();
  const j = addJoint(w, link);
  step(w, 0.01);
  expect(getJointCoordinate(w, j).speed).toBeCloseTo(-0.05, 12);
  expect(getJointReaction(w, j, 'motor').force[0]).toBeCloseTo(-6, 12);
  expect(getJointReaction(w, j, 'motor').force[1]).toBeCloseTo(-8, 12);
  const before = checksum(w);
  expect(() => setJointServo(w, j, -1, 100, 20, 10)).toThrow();
  expect(checksum(w)).toBe(before);
  setJointServo(w, j, 6, 100, 20, 1000);
  step(w, 0.01);
  const { position, speed } = getJointCoordinate(w, j);
  expect(Math.hypot(...getJointReaction(w, j).force)).toBeCloseTo(
    100 * (6 - position) - 20 * speed,
    10
  );
});

it('separates guided stops from offset shocks and couples only the selected axle', () => {
  const { w, v } = bench({
    ...strut,
    shock: { offset: [-0.15, 0.36, 0] },
    antiRoll: { rear: bar },
    limits: [0.299, 0.32],
  });
  for (let i = 0; i < 12; i++) {
    for (const target of [v.struts![1]!, v.struts![3]!]) applyForce(w, target.body, [0, 2500, 0]);
    step(w, 0.001);
  }
  const hubs = getVehicleSuspensionState(w, v);
  const bars = getVehicleAntiRollState(w, v);
  expect(bars.front).toBeUndefined();
  expect(hubs[0]!.compression).toBeCloseTo(0, 12);
  expect(hubs[2]!.compression).toBeGreaterThan(0);
  expect(hubs[1]!.length).toBeCloseTo(0.299, 8);
  expect(hubs[1]!.stopForce).toBeGreaterThan(2000);
  expect(hubs[1]!.springForce).toBeCloseTo(30000 * (0.39 - Math.hypot(0.15, 0.359)), 7);
  expect(hubs[1]!.force[1]).toBeCloseTo(-2500, 6);
  expect(hubs[1]!.force[0]).toBeCloseTo(0, 6);
  expect(bars.rear!.torque).toBeGreaterThan(0);
  const plain = bench(strut);
  expect(getVehicleAntiRollState(plain.w, plain.v)).toEqual({});
  expect(bodyCount(plain.w)).toBe(5);
  expect(plain.w.joints.byHandle.size).toBe(4);
});

it('owns its cranks, ignores their colliders in support queries, and rejects stale joints before loading', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const c = addBody(w, {
    ...mass,
    position: [0, 0.604, 0],
    linearVelocity: [1, 0, 0],
    angularVelocity: [0.2, 0.1, 0.35],
  });
  const spec = { ...strut, shock: { offset: [0, 0.3, 0] }, antiRoll: { front: bar, rear: bar } };
  const v = createVehicle(w, c, {
    ...options,
    tireContact: 'ray',
    restLength: 0.3,
    suspension: spec,
  });
  expect(bodyCount(w)).toBe(9);
  expect(w.joints.byHandle.size).toBe(18);
  const arm = v.struts![1]!.antiRoll!;
  expect(v.options.suspension!.antiRoll!.front!.inertia).not.toBe(bar.inertia);
  expect(Object.isFrozen(v.options.suspension!.shock!.offset)).toBe(true);
  expect(getLinearVelocity(w, arm.body)).toEqual(velocityAtPoint(w, c, getPosition(w, arm.body)));
  expect(getAngularVelocity(w, arm.body)).toEqual(getAngularVelocity(w, c));
  const road = addBody(w, { type: 'static' });
  addCollider(w, road, { density: 1, shape: { type: 'halfSpace', normal: [0, 1, 0] } });
  addCollider(w, arm.body, {
    density: 1,
    contributesMass: false,
    offset: [0, -0.2, 0.11],
    shape: { type: 'box', halfExtents: [0.05, 0.01, 0.05] },
  });
  expect(applyVehicle(w, v, coast, 0.001).wheels[1]!.contact!.hit.body).toBe(road);
  setVehicleEnabled(w, v, false);
  expect(v.struts!.flatMap(members).every((b) => !isBodyEnabled(w, b))).toBe(true);
  setVehicleEnabled(w, v, true);
  setBodyEnabled(w, arm.body, false);
  const before = checksum(w),
    state = getVehicleState(v);
  expect(() => applyVehicle(w, v, coast, 0.001)).toThrow(/disabled/);
  expect(checksum(w)).toBe(before);
  expect(getVehicleState(v)).toEqual(state);
  setVehicleEnabled(w, v, true);
  detachVehicleSuspension(w, v);
  expect(bodyCount(w)).toBe(2);
  expect(w.joints.byHandle.size).toBe(0);
  expect(() => getVehicleAntiRollState(w, v)).toThrow(/detached/);
});

it('replays the asymmetric cleats and live bar settings through scenario checkpoints and YAML', () => {
  // Start over the leading edge so both bars load before the checkpoint.
  const loaded = structuredClone(document);
  loaded.instances[1]!.position[2] = -0.1;
  const a = loadScenario(JSON.stringify(loaded), 'json');
  const b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const car = (s: LoadedScenario) => {
    const item = s.controllers.get('controller');
    if (item?.type !== 'wheeled') throw Error('missing car');
    return item.vehicle;
  };
  const advance = (scene: LoadedScenario, n: number) => {
    for (let i = 0; i < n; i++) {
      applyVehicle(scene.world, car(scene), coast, 0.001);
      step(scene.world, 0.001);
    }
  };
  advance(a, 1);
  advance(b, 1);
  expect(checksum(a.world)).toBe(checksum(b.world));
  const v = car(a);
  const torsion = v.struts![1]!.antiRoll!.torsion;
  setJointAxisMotor(a.world, torsion, 'AngX', {
    target: 0,
    stiffness: 850,
    damping: 20,
    maxEffort: 1000,
  });
  advance(a, 3);
  const replay = restoreScenario(snapshotScenario(a));
  advance(a, 2);
  advance(replay, 2);
  const bars = getVehicleAntiRollState(a.world, v);
  expect(Math.abs(bars.front!.torque)).toBeGreaterThan(10);
  expect(Math.abs(bars.rear!.torque)).toBeGreaterThan(10);
  expect(getVehicleAntiRollState(replay.world, car(replay))).toEqual(bars);
  expect(getVehicleSuspensionState(replay.world, car(replay))).toEqual(
    getVehicleSuspensionState(a.world, v)
  );
  expect(checksum(a.world)).toBe(checksum(replay.world));
  expect(getVehicleState(car(replay))).toEqual(getVehicleState(v));
  removeJoint(a.world, torsion);
  removeJoint(replay.world, car(replay).struts![0]!.shock!);
  removeJoint(b.world, car(b).struts![3]!.antiRoll!.link);
  for (const scene of [a, replay, b]) {
    const saved = checksum(scene.world),
      state = getVehicleState(car(scene));
    expect(() => snapshotScenario(scene)).toThrow(/detached/);
    expect(() => applyVehicle(scene.world, car(scene), coast, 0.001)).toThrow(/detached/);
    expect(checksum(scene.world)).toBe(saved);
    expect(getVehicleState(car(scene))).toEqual(state);
  }
}, 60000);

it('rejects malformed or unsupported mount data and rolls back a late assembly failure', () => {
  const w = createWorld({ dims: 3 });
  const c = addBody(w, { ...mass, angularVelocity: [10, 0, 0] });
  const saved = checksum(w);
  const mount = (part: Partial<VehicleSuspensionOptions>) =>
    createVehicle(w, c, { ...options, suspension: { ...strut, ...part } });
  for (const bad of [
    { lever: 0 },
    { drop: -1 },
    { mass: 0 },
    { inertia: [0.1, 0, 0.1] },
    { stiffness: -1 },
    { damping: NaN },
    { extra: 1 },
    { pickup: 0 },
    { pickup: 1.01 },
  ])
    expect(() => mount({ wishbone, antiRoll: { front: { ...bar, ...bad } } })).toThrow();
  expect(() => mount({ antiRoll: {} })).toThrow();
  expect(() => mount({ antiRoll: { rear: { ...bar, pickup: 0.5 } } })).toThrow(/wishbone/);
  expect(() => mount({ shock })).toThrow(/wishbone/);
  for (const bad of [
    { offset: [0, 0, 0] },
    { offset: [0, 1] },
    { restLength: 0 },
    { pickup: -0.1 },
    { other: 1 },
  ]) {
    expect(() => mount({ wishbone, shock: { ...shock, ...bad } })).toThrow();
  }
  expect(checksum(w)).toBe(saved);
  // Initial velocity at the second axle's far-away pivot overflows only
  // after all four shocks and the complete front bar have been added.
  expect(() =>
    mount({ wishbone, shock, antiRoll: { front: bar, rear: { ...bar, lever: 1e308 } } })
  ).toThrow();
  expect(checksum(w)).toBe(saved);
});
