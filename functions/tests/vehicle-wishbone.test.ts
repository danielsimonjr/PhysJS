import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import document from '../../examples/vehicle-wishbone.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyForce,
  applyVehicle,
  bodyCount,
  checksum,
  createVehicle,
  createWorld,
  createWasmStepper,
  detachVehicleSuspension,
  getAngularVelocity,
  getLinearVelocity,
  getMass,
  getPosition,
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
  setVehicleEnabled,
  snapshotScenario,
  step,
  velocityAtPoint,
  worldPoint,
  type LoadedScenario,
  type VehicleOptions,
  type VehicleWishboneOptions,
  type VehicleStrut,
  type TMeasyModel,
} from '../src/index';

const options = document.controllers[0]!.options as unknown as VehicleOptions;
const suspension = options.suspension!;
const geometry = suspension.wishbone!;
const zero = [0, 0, 0],
  dt = 0.001;
const mass = { type: 'dynamic', mass: 1200, inertia: [800, 1500, 600] } as const;
const coast = { gear: 0, throttle: 0, brake: 0, steering: 0 };
const wasm = createWasmStepper();
const rows = readFileSync(new URL('./fixtures/chrono-wishbone.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));

function car(scene: LoadedScenario) {
  const item = scene.controllers.get('controller');
  if (item?.type !== 'wheeled') throw Error('missing car');
  return item.vehicle;
}
function members(s: VehicleStrut) {
  return [s.body, s.wishbone!.upper.body, s.wishbone!.lower.body];
}
function bench(
  wishbone: VehicleWishboneOptions = geometry,
  overrides: Partial<VehicleOptions> = {},
  limits = [0.16, 0.4]
) {
  const w = createWorld({ dims: 3, gravity: zero, solver: { iterations: 32 } });
  const c = addBody(w, { ...mass, position: [0, 0.604, 0] });
  setAxisLocks(w, c, { translation: [true, true, true], rotation: true });
  const v = createVehicle(w, c, {
    ...options,
    ...overrides,
    restLength: 0.3,
    suspension: { ...suspension, initialLength: 0.3, limits, wishbone },
  });
  return { w, c, v };
}

const { bushing: _b, ...pins } = geometry;
for (const [mode, name] of ['pinned arms', 'flexible pivots', 'three-axis bushing loads'].entries())
  for (const hz of [1000, 2000])
    it(
      'tracks native Chrono ' + name + ' at ' + hz + ' Hz',
      () => {
        const { w, v } = bench(mode === 0 ? pins : geometry);
        const target = v.struts![1]!;
        for (const s of v.struts!)
          if (s !== target) for (const b of members(s)) setBodyEnabled(w, b, false);
        const data = rows.filter((r) => r[0] === mode && r[1] === hz);
        expect(data).toHaveLength(17);
        const scale = 1000 / hz;
        const advance = hz === 1000 ? step : wasm;
        for (let i = 1; i <= hz * 0.32; i++) {
          const f =
            i <= hz * 0.08 ? [0, 2200, 0] : i <= hz * 0.16 ? [700, 0, mode === 2 ? 300 : 0] : zero;
          const before = getLinearVelocity(w, target.body);
          applyForce(w, target.body, f);
          advance(w, 1 / hz);
          const row = data.find((r) => r[2] === i);
          if (!row) continue;
          const a = getVehicleSuspensionState(w, v)[1]!;
          const { camber, upper, lower } = a.linkage!;
          const actual = [
            a.center[0]! - 0.8,
            a.center[1]! - 0.304,
            a.center[2]! - 1.3,
            ...a.velocity,
            camber,
            ...upper.deflection,
            ...(mode ? upper.pivotForce : zero),
            ...lower.deflection,
            ...(mode ? lower.pivotForce : zero),
          ];
          const triple = (x: number) => [x, x, x];
          const pivot = [...triple(9e-6), ...triple(1.3)];
          const tolerances = [...triple(3e-5), ...triple(6.5e-4), 3e-5, ...pivot, ...pivot];
          for (const [k, value] of actual.entries())
            expect(Math.abs(value - row[k + 3]!)).toBeLessThan(scale * tolerances[k]!);
          for (const [k, force] of a.force.entries())
            expect(force + f[k]!).toBeCloseTo(
              suspension.unsprungMass * hz * (a.velocity[k]! - before[k]!),
              7
            );
          for (const arm of [upper, lower]) {
            expect(arm.ballGap).toBeLessThan(1e-5);
            expect(arm.elasticEnergy).toBeGreaterThanOrEqual(0);
            expect(arm.dampingPower).toBeGreaterThanOrEqual(0);
          }
        }
      },
      30000
    );

it('guides parallel equal arms through a circular arc and keeps zero camber', () => {
  const arm = { ...geometry.upper, rise: 0 };
  const { w, v } = bench({ upper: arm, lower: arm, height: geometry.height });
  for (let i = 0; i < 50; i++) {
    for (const s of v.struts!) applyForce(w, s.body, [0, 2200, 0]);
    step(w, dt);
  }
  for (const [i, s] of getVehicleSuspensionState(w, v).entries()) {
    expect(s.compression).toBeGreaterThan(0.02);
    const side = i % 2 === 0 ? -1 : 1;
    const offset = side * s.center[0]! - 0.8;
    expect(offset).toBeLessThan(0);
    expect(Math.hypot(arm.span + offset, s.compression)).toBeCloseTo(arm.span, 5);
    expect(s.linkage!.camber).toBeCloseTo(0, 6);
    expect(s.linkage!.upper.angle).toBeCloseTo(side * Math.asin(s.compression / arm.span), 5);
    expect(s.linkage!.upper.elasticEnergy).toBe(0);
  }
});

it('transfers moving bushing reactions and computes elastic energy and losses in chassis coordinates', () => {
  const { w, v } = bench();
  const corner = v.struts![1]!;
  const arm = corner.wishbone!.upper;
  const b = geometry.bushing!;
  for (let i = 0; i < 18; i++) {
    const before = getLinearVelocity(w, arm.body);
    applyForce(w, corner.body, [700, 0, 300]);
    step(w, dt);
    const a = getVehicleSuspensionState(w, v)[1]!.linkage!.upper;
    const after = getLinearVelocity(w, arm.body);
    for (let k = 0; k < 3; k++)
      expect(a.pivotForce[k]! - a.ballForce[k]!).toBeCloseTo(
        (geometry.upper.mass * (after[k]! - before[k]!)) / dt,
        7
      );
    expect(a.elasticEnergy).toBeCloseTo(
      a.deflection.reduce((s, x, k) => s + 0.5 * b.stiffness[k]! * x * x, 0),
      12
    );
    expect(a.dampingPower).toBeCloseTo(
      a.deflectionRate.reduce((s, x, k) => s + b.damping[k]! * x * x, 0),
      10
    );
    if (i === 17) {
      expect(a.deflection[0]).toBeGreaterThan(0.0001);
      expect(a.deflection[2]).toBeGreaterThan(0.0001);
    }
  }
});

it('enforces suspension stops and reads the current spring setting after live edits', () => {
  const { w, v } = bench(geometry, {}, [0.29, 0.31]);
  const target = v.struts![1]!;
  setJointAxisMotor(w, target.joint, 'LinX', {
    target: 0.301,
    stiffness: 30000,
    damping: 1800,
    maxEffort: 5000,
  });
  for (let i = 0; i < 24; i++) {
    applyForce(w, target.body, [0, 10000, 0]);
    step(w, dt);
  }
  const s = getVehicleSuspensionState(w, v)[1]!;
  expect(s.length).toBeCloseTo(0.29, 5);
  expect(s.compression).toBeCloseTo(0.011, 5);
  expect(s.stopForce).toBeGreaterThan(5000);
  expect(s.springForce).toBeCloseTo(30000 * s.compression - 1800 * s.speed, 1);
});

for (const tireContact of ['ray', 'envelope'] as const)
  it(
    'uses the steered upright frame and ignores arm colliders for ' + tireContact + ' support',
    () => {
      // Isolate camber response from the example's prescribed startup ramp.
      const { startup: _startup, ...tire } = options.tire as TMeasyModel;
      const { w, v } = bench(geometry, { tire, tireContact, camber: [0, 0.015, 0, 0] });
      const target = v.struts![1]!;
      const road = addBody(w, { type: 'static' });
      addCollider(w, road, { density: 1, shape: { type: 'halfSpace', normal: [0, 1, 0] } });
      // Fit an arm collider in the path of the tyre query.
      addCollider(w, target.wishbone!.lower.body, {
        density: 1,
        contributesMass: false,
        shape: { type: 'box', halfExtents: [0.3, 0.005, 0.06] },
      });
      for (let i = 0; i < 20; i++) {
        applyForce(w, target.body, [0, 2200, 0]);
        step(w, dt);
      }
      const state = getVehicleSuspensionState(w, v)[1]!;
      const phi = state.linkage!.camber;
      const sample = rows.find((r) => r[0] === 1 && r[1] === 1000 && r[2] === 20)!;
      expect(Math.abs(phi - sample[9]!)).toBeLessThan(3e-5);
      const report = applyVehicle(w, v, { ...coast, steering: 0.8 }, dt).wheels[1]!;
      expect(report.contact!.hit.body).toBe(road);
      expect(report.contact!.compression).toBeCloseTo(state.compression, 10);
      const angle = Math.asin(
        Math.sin(phi) * Math.cos(report.steering) * Math.cos(0.015) +
          Math.cos(phi) * Math.sin(0.015)
      );
      expect(report.tire!.camber).toBeCloseTo(angle, 10);
      const radial = tire.radialStiffness + 2 * tire.radialQuadratic! * report.tire!.deflection!;
      expect(report.tire!.overturningMoment).toBeCloseTo(
        (-angle * tire.width! ** 2 * radial) / 12,
        8
      );
    }
  );

it('balances tyre impulses on a moving road and an otherwise free body, carriers and arms', () => {
  const w = createWorld({ dims: 3, gravity: zero, solver: { iterations: 32 } });
  const c = addBody(w, { ...mass, position: [0, 0.606, 0] });
  const { startup: _startup, ...tire } = options.tire as TMeasyModel;
  const v = createVehicle(w, c, { ...options, tire });
  const road = addBody(w, {
    type: 'dynamic',
    mass: 5000,
    inertia: [5000, 5000, 5000],
    position: [0, -0.1, 0],
    linearVelocity: [0, 0, -1],
  });
  addCollider(w, road, {
    density: 1,
    contributesMass: false,
    shape: { type: 'box', halfExtents: [4, 0.1, 4] },
    friction: 0.75,
  });
  const result = applyVehicle(w, v, { ...coast, gear: 1, throttle: 1 }, dt);
  expect(result.wheels.every((a) => a.contact?.normalLoad! > 1000)).toBe(true);
  step(w, dt);
  const bodies = [c, ...v.struts!.flatMap(members)];
  for (let i = 0; i < 3; i++) {
    const impulse = result.wheels.reduce((s, wheel) => s + wheel.contact!.force[i]! * dt, 0);
    const momentum = bodies.reduce((s, b) => s + getMass(w, b) * getLinearVelocity(w, b)[i]!, 0);
    expect(momentum).toBeCloseTo(impulse, 9);
    expect(5000 * (getLinearVelocity(w, road)[i]! + (i === 2 ? 1 : 0))).toBeCloseTo(-impulse, 9);
  }
});

it('mirrors arm geometry, initializes a rotating chassis and owns all attached bearings', () => {
  const w = createWorld({ dims: 3 });
  const c = addBody(w, {
    ...mass,
    rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0],
    position: [3, 4, 5],
    angularVelocity: [0.1, 0.2, 0.3],
    linearVelocity: [4, 1, 2],
  });
  const copy = structuredClone(options);
  const v = createVehicle(w, c, copy);
  expect(bodyCount(w)).toBe(13);
  expect(w.joints.byHandle.size).toBe(20);
  const bodies = [c, ...v.struts!.flatMap(members)];
  expect(v.options.suspension!.wishbone!.upper).not.toBe(copy.suspension!.wishbone!.upper);
  expect(Object.isFrozen(v.options.suspension!.wishbone!.bushing!.damping)).toBe(true);
  for (const [i, s] of v.struts!.entries()) {
    const center = worldPoint(w, c, [
      (i % 2 === 0 ? -1 : 1) * (0.8 - 0.17),
      -0.302 + 0.16 - 0.03,
      i < 2 ? 1.3 : -1.3,
    ]);
    expect(getPosition(w, s.wishbone!.upper.body)).toEqual(center);
    for (const b of members(s)) {
      expect(getLinearVelocity(w, b)).toEqual(velocityAtPoint(w, c, getPosition(w, b)));
      expect(getAngularVelocity(w, b)).toEqual(getAngularVelocity(w, c));
    }
  }
  setVehicleEnabled(w, v, false);
  expect(bodies.every((b) => !isBodyEnabled(w, b))).toBe(true);
  setVehicleEnabled(w, v, true);
  expect(bodies.every((b) => isBodyEnabled(w, b))).toBe(true);
  setBodyEnabled(w, v.struts![1]!.wishbone!.upper.body, false);
  const saved = checksum(w);
  expect(() => applyVehicle(w, v, coast, dt)).toThrow(/disabled/);
  expect(checksum(w)).toBe(saved);
  setVehicleEnabled(w, v, true);
  detachVehicleSuspension(w, v);
  expect(bodyCount(w)).toBe(1);
  expect(w.joints.byHandle.size).toBe(0);
  expect(() => applyVehicle(w, v, coast, dt)).toThrow(/detached/);
});

it('restarts the complete wishbone scenario and detects a detached ball before loading any wheel', () => {
  const a = loadScenario(JSON.stringify(document), 'json');
  const b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const advance = (s: LoadedScenario, count: number) => {
    for (let i = 0; i < count; i++) {
      applyVehicle(s.world, car(s), coast, dt);
      step(s.world, dt);
    }
  };
  advance(a, 15);
  advance(b, 15);
  expect(checksum(a.world)).toBe(checksum(b.world));
  const restored = restoreScenario(snapshotScenario(a));
  advance(a, 5);
  advance(restored, 5);
  expect(getVehicleSuspensionState(a.world, car(a))).toEqual(
    getVehicleSuspensionState(restored.world, car(restored))
  );
  expect(getVehicleState(car(a))).toEqual(getVehicleState(car(restored)));
  expect(checksum(a.world)).toBe(checksum(restored.world));
  const v = car(a);
  removeJoint(a.world, v.struts![3]!.wishbone!.lower.ball);
  const old = checksum(a.world),
    wheels = getVehicleState(v);
  expect(() => applyVehicle(a.world, v, coast, dt)).toThrow(/detached/);
  expect(checksum(a.world)).toBe(old);
  expect(getVehicleState(v)).toEqual(wheels);
  expect(() => snapshotScenario(a)).toThrow(/detached/);
});

it('validates masses, geometry, bearing coefficients and tyre width before assembly, rolling back partial creation', () => {
  const w = createWorld({ dims: 3 });
  const c = addBody(w, mass);
  const saved = checksum(w);
  const u = geometry.upper;
  for (const spec of [
    { height: 0 },
    { height: 0.02 },
    { additional: 2 },
    { upper: { ...u, span: NaN } },
    { upper: { ...u, span: 0 } },
    { lower: { ...u, mass: -1 } },
    { lower: { ...u, inertia: [1, 2, 0] } },
    { upper: { ...u, offset: true } },
    { bushing: { stiffness: [1, 1, 1], damping: [-1, 0, 0] } },
    { bushing: { stiffness: [1, 1], damping: zero } },
    { bushing: { stiffness: [1, 1, 0], damping: zero } },
  ]) {
    expect(() =>
      createVehicle(w, c, {
        ...options,
        suspension: { ...suspension, wishbone: { ...geometry, ...spec } },
      })
    ).toThrow();
  }
  const { width: _width, ...tire } = options.tire as TMeasyModel;
  expect(() => createVehicle(w, c, { ...options, tireContact: 'ray', tire })).toThrow(/width/);
  expect(checksum(w)).toBe(saved);
  const fast = addBody(w, {
    ...mass,
    angularVelocity: [0, 1e308, 0],
    linearVelocity: [0, 0, -1.4e308],
  });
  const before = checksum(w);
  expect(() => createVehicle(w, fast, options)).toThrow();
  expect(checksum(w)).toBe(before);
});
