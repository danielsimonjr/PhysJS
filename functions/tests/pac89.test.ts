import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  applyVehicle,
  createWasmStepper,
  evaluateTire,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  getVehicleState,
  loadScenario,
  pac89NormalForce,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  step,
  stepPac89Tire,
  type LoadedScenario,
  type Pac89Model,
} from '../src/index';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const samples = (name: string) =>
  read('./fixtures/chrono-' + name + '.csv')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
const source = read('../../examples/vehicle-pac89.json');
const tire: Pac89Model = JSON.parse(source).controllers[0].options.tire;
const dt = 0.001;
const wasm = createWasmStepper();
const vehicle = (s: LoadedScenario) => {
  const c = s.controllers.get('road');
  if (c?.type !== 'wheeled') throw Error('missing car');
  return c.vehicle;
};

it('matches native PAC89 load and friction sweeps, standstill, reversal, clamped camber and both angular stops', () => {
  let state: readonly number[] = [0, 0];
  const modes = [0, 0, 0];
  for (const r of samples('pac89')) {
    const mode = r[0]!,
      deflection = r[7]!;
    modes[mode]!++;
    const normalLoad = pac89NormalForce(tire, 0.32, deflection);
    const b = stepPac89Tire(
      tire,
      {
        normalLoad,
        radius: 0.32,
        deflection,
        angularSpeed: r[3]!,
        friction: r[4]!,
        camber: r[5]!,
        longitudinalSpeed: r[19]!,
        lateralSpeed: r[20]!,
      },
      mode === 1 ? state : [0, 0],
      dt
    );
    // Native internal side slip and bristle displacement use modified SAE signs.
    const values = [
      b.camber!,
      b.deflection!,
      normalLoad,
      b.effectiveRadius!,
      b.slipRatio,
      -b.slipAngle,
      b.longitudinalForce,
      b.lateralForce,
      b.overturningMoment!,
      b.rollingTorque,
      b.aligningMoment,
      b.next[0],
      -b.next[1],
    ];
    values.forEach((value, index) => expect(value).toBeCloseTo(r[index + 6]!, 8));
    if (mode === 1) state = b.next;
  }
  expect(modes).toEqual([36, 52, 38]);
});

it('resolves independent percent-slip and degree curves with lateral offset and a separate aligning torque', () => {
  // Each curve has shape 1 and zero curvature. All three arguments
  // have unit magnitude at 10% drive slip and four degrees of side slip.
  const m: Pac89Model = {
    ...tire,
    referenceFriction: 0.5,
    longitudinal: [1, 0, 1000, 0, 100, 0, 0, 0, 0, 0, 0],
    lateral: [1, 0, 1000, 1000, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    aligning: [1, 0, 30, 0, -7.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
  const input = {
    normalLoad: 4000,
    radius: 0.32,
    friction: 0.5,
    longitudinalSpeed: 10,
    lateralSpeed: 11 * Math.tan((4 * Math.PI) / 180),
    angularSpeed: 11 / 0.3,
  };
  const f = evaluateTire(m, input);
  const force = 4000 * Math.SQRT1_2;
  expect(f.effectiveRadius).toBeCloseTo(0.3, 14);
  expect(f.longitudinalForce).toBeCloseTo(force, 9);
  expect(f.lateralForce).toBeCloseTo(-force, 9);
  expect(f.overturningMoment).toBeCloseTo((-4000 * force) / m.lateralStiffness, 9);
  expect(f.aligningMoment).toBeCloseTo(120 * Math.SQRT1_2 - force ** 2 / m.lateralStiffness, 9);
  expect(f.utilization).toBeCloseTo(Math.SQRT1_2, 9);
  const clamp = evaluateTire(
    { ...m, camberLimit: 0.02 },
    { ...input, camber: 0.4, angularSpeed: 200 }
  );
  expect(clamp.camber).toBe(0.02);
  expect(clamp.slipRatio).toBe(1);
  const locked = evaluateTire(m, { ...input, angularSpeed: 0 });
  expect(locked.slipAngle).toBe(0);
  expect(locked.slipRatio).toBe(-1);
  expect(locked.lateralForce).toBe(0);
});

it('uses backward Euler bristles and loaded-radius rolling resistance, clearing strain on loss of contact or grip', () => {
  const input = {
    radius: 0.32,
    normalLoad: 4000,
    friction: 0.5,
    longitudinalSpeed: 0.3125,
    lateralSpeed: -0.42,
    angularSpeed: 2,
  };
  const b = stepPac89Tire(tire, input, [0, 0], dt);
  const fc = (4000 * 0.5) / 0.8;
  const next = (speed: number) => (dt * speed) / (1 + (dt * 1e5 * Math.abs(speed)) / fc);
  expect(b.next[0]).toBeCloseTo(next(0.3125 - 0.6), 14);
  expect(b.next[1]).toBeCloseTo(next(-0.42), 14);
  expect(b.rollingTorque).toBeCloseTo(-0.5 * 0.015 * 4000 * 0.3, 12);
  const stop = stepPac89Tire(
    tire,
    { ...input, longitudinalSpeed: 0, lateralSpeed: 0, angularSpeed: 0 },
    b.next,
    dt
  );
  expect(stop.longitudinalForce).toBeCloseTo(-1e5 * b.next[0], 10);
  expect(stop.lateralForce).toBeCloseTo(-1e5 * b.next[1], 10);
  expect(Math.abs(stop.rollingTorque)).toBe(0);
  for (const patch of [{ normalLoad: 0 }, { friction: 0 }]) {
    const clear = stepPac89Tire(tire, { ...input, ...patch }, b.next, dt);
    expect(clear.next).toEqual([0, 0]);
    expect([clear.longitudinalForce, clear.lateralForce, clear.aligningMoment]).toEqual([0, 0, 0]);
  }
});

it('balances implicit rolling, slip, wheel inertia and the accepted tread displacement on both branches', () => {
  for (const u of [0.3125, 6.4]) {
    const doc = JSON.parse(source);
    const options = doc.controllers[0].options;
    delete options.shaftDrive;
    delete options.tireIntegration;
    delete options.frictionRule;
    doc.instances[1].linearVelocity[2] = u;
    const s = loadScenario(JSON.stringify(doc), 'json'),
      v = vehicle(s);
    const initial = getVehicleState(v).wheelSpeeds[0]!;
    const t = applyVehicle(s.world, v, { gear: 0, steering: 0, throttle: 0, brake: 0 }, dt);
    step(s.world, dt);
    const speed = getLinearVelocity(s.world, v.chassis)[2]!;
    expect(speed).toBeLessThan(u);
    const { bristles } = getVehicleState(v);
    for (const [i, wheel] of t.wheels.entries()) {
      const angularSpeed = wheel.angularSpeed!;
      const accepted = stepPac89Tire(
        tire,
        {
          normalLoad: 3000,
          radius: 0.32,
          friction: 0.8,
          longitudinalSpeed: speed,
          lateralSpeed: 0,
          angularSpeed,
        },
        [0, 0],
        dt
      );
      expect(wheel.tire!.longitudinalForce).toBeCloseTo(accepted.longitudinalForce, 5);
      expect(bristles![2 * i]!).toBeCloseTo(accepted.next[0], 12);
      expect((1.2 * (angularSpeed - initial)) / dt).toBeCloseTo(
        accepted.rollingTorque - 0.305 * accepted.longitudinalForce,
        5
      );
    }
  }
});

it('matches a loaded native PAC89 car across gear release, neutral, synchronization, YAML and a Wasm restart', () => {
  const doc = loadScenario(source, 'json');
  let s = loadScenario(serializeScenario(doc.scenario, 'yaml'), 'yaml');
  const rows = new Map(samples('vehicle-pac89').map((r) => [r[0]!, r]));
  const phases = ['neutral', 'engaged', 'releasing', 'selecting', 'synchronizing', 'engaging'];
  for (let i = 1; i <= 210; i++) {
    if (i === 180) s = restoreScenario(snapshotScenario(s));
    const v = vehicle(s);
    const t = applyVehicle(s.world, v, { gear: 'auto', steering: 0, throttle: 1, brake: 0 }, dt);
    (i < 180 ? step : wasm)(s.world, dt);
    const row = rows.get(i);
    if (!row) continue;
    const d = t.shaftDrive!,
      b = d.gearbox;
    const values = [
      i,
      b.gear,
      phases.indexOf(b.phase),
      getPosition(s.world, v.chassis)[2]!,
      getLinearVelocity(s.world, v.chassis)[2]!,
      t.wheels.reduce((sum, w) => sum + w.contact!.force[2]!, 0),
      d.engine.relativeSpeed,
      ...b.speeds.slice(0, 2),
      b.torques[0]!,
      d.rear!.torques[1]!,
      d.housingTorque,
      ...t.wheels.map((w) => w.angularSpeed!),
      ...d.roadTorques,
    ];
    expect(values.length).toBe(row.length);
    values.forEach((value, index) => expect(value).toBeCloseTo(row[index]!, 7));
    rows.delete(i);
  }
  expect(rows.size).toBe(0);
}, 30000);

it('transmits native lateral and aligning responses to the free chassis and restarts while steering', () => {
  const s = loadScenario(read('../../examples/vehicle-pac89-turn.json'), 'json');
  const rows = new Map(samples('vehicle-pac89-turn').map((r) => [r[2]!, r]));
  const steer = (i: number) => 0.23 * Math.sin((2 * Math.PI * i * dt) / 0.9);
  function advance(scene: LoadedScenario, i: number, method: typeof step) {
    const v = vehicle(scene);
    const t = applyVehicle(
      scene.world,
      v,
      { gear: 'auto', steering: steer(i), nextSteering: steer(i + 1), throttle: 1, brake: 0 },
      dt
    );
    method(scene.world, dt);
    const r = rows.get(i + 1);
    if (r) {
      const error = (vec: readonly number[], first: number) =>
        Math.hypot(...vec.map((x, j) => x - r[first + j]!));
      expect(error(getPosition(scene.world, v.chassis), 5)).toBeLessThan(1e-5);
      expect(error(getAngularVelocity(scene.world, v.chassis), 11)).toBeLessThan(5e-5);
      expect(error(t.spinTransport!.transportTorque, 17)).toBeLessThan(1);
      expect(
        error(
          t.wheels.map((w) => w.contact!.normalLoad),
          28
        )
      ).toBeLessThan(0.5);
    }
    return t;
  }
  expect(rows.size).toBe(9);
  for (let i = 0; i < 60; i++) advance(s, i, step);
  const copy = restoreScenario(snapshotScenario(s));
  for (let i = 60; i < 80; i++) expect(advance(copy, i, wasm)).toEqual(advance(s, i, step));
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(s));
}, 30000);

it('validates measured coefficient tables, units, rim geometry and zero peaks before committing vehicle loads', () => {
  const input = {
    radius: 0.32,
    normalLoad: 4000,
    friction: 0.5,
    longitudinalSpeed: 12,
    lateralSpeed: 0.9,
    angularSpeed: 43,
  };
  for (const patch of [
    { longitudinal: [1] },
    { lateral: tire.lateral.map((v, i) => (i === 4 ? 0 : v)) },
    { aligning: [0, ...tire.aligning.slice(1)] },
    { lateralStiffness: 0 },
    { camberLimit: Math.PI },
    { width: -0.2 },
    { bottoming: { radius: 0.32, stiffness: 1e6 } },
    { nominalLoad: 3000 },
  ]) {
    const doc = JSON.parse(source);
    doc.controllers[0].options.tire = { ...tire, ...patch };
    expect(() => loadScenario(JSON.stringify(doc), 'json')).toThrow();
  }
  const m = { ...tire, longitudinal: [1, -1, 4, ...tire.longitudinal.slice(3)] };
  expect(Math.abs(evaluateTire(m, input).longitudinalForce)).toBe(0);
  const doc = JSON.parse(source);
  doc.controllers[0].options.tire.longitudinal[5] = -1e6;
  const s = loadScenario(JSON.stringify(doc), 'json');
  const before = snapshotScenario(s);
  expect(() =>
    applyVehicle(s.world, vehicle(s), { gear: 'auto', steering: 0, throttle: 1, brake: 0 }, dt)
  ).toThrow(/overflow/);
  expect(snapshotScenario(s)).toEqual(before);
});

it('returns PAC89 strip traction, rolling, overturning and yaw couples to a dynamic deck', () => {
  const doc = JSON.parse(read('../../examples/vehicle-pac89-turn.json'));
  doc.world.gravity = [0, 0, 0];
  doc.assets[0].body = { type: 'dynamic', mass: 2400, inertia: [1800, 1800, 1800] };
  for (const c of doc.assets[0].colliders) c.contributesMass = false;
  doc.instances[1].linearVelocity = [0.4, 0, 6.4];
  Object.assign(doc.controllers[0].options, { tireContact: 'envelope', treadStrips: 3 });
  const s = loadScenario(JSON.stringify(doc), 'json');
  const t = applyVehicle(
    s.world,
    vehicle(s),
    { gear: 'auto', steering: 0.2, nextSteering: 0.2, throttle: 0.8, brake: 0 },
    dt
  );
  const deck = t.wheels[0]!.contact!.hit.body;
  const origin = getPosition(s.world, deck);
  const force = [0, 0, 0],
    moment = [0, 0, 0];
  for (const wheel of t.wheels) {
    const tread = wheel.tread!;
    const arm = tread.center.map((x, k) => x - origin[k]!);
    const f = wheel.contact!.force;
    expect(tread.strips).toHaveLength(3);
    for (const strip of tread.strips) {
      expect(strip.rollingTorque).toBeCloseTo(
        -0.015 * strip.normalLoad * strip.tire.effectiveRadius!,
        10
      );
      expect(Math.abs(strip.tire.aligningMoment)).toBeGreaterThan(0.1);
      expect(Math.abs(strip.tire.overturningMoment!)).toBeGreaterThan(0.1);
    }
    for (let k = 0; k < 3; k++) {
      const i = (k + 1) % 3,
        j = (k + 2) % 3;
      force[k]! += f[k]!;
      moment[k]! += tread.moment[k]! + arm[i]! * f[j]! - arm[j]! * f[i]!;
    }
  }
  step(s.world, dt);
  const u = getLinearVelocity(s.world, deck),
    w = getAngularVelocity(s.world, deck);
  for (let k = 0; k < 3; k++) {
    expect(u[k]! * 2400).toBeCloseTo(-force[k]! * dt, 9);
    expect(w[k]! * 1800).toBeCloseTo(-moment[k]! * dt, 9);
  }
});
