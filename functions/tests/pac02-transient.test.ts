import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  applyVehicle,
  createWasmStepper,
  evaluateTire,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  loadPac02Tir,
  loadScenario,
  pac02RelaxationLengths,
  getVehicleState,
  setVehicleState,
  setPosition,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  step,
  stepPac02Tire,
  type LoadedScenario,
  type Pac02Model,
} from '../src/index';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const samples = (name: string) =>
  read('./fixtures/chrono-' + name + '.csv')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
const source = read('../../examples/vehicle-pac02-transient.json');
const tir = read('../../examples/vehicle-pac02-transient.tir');
const dt = 0.001;
const wasm = createWasmStepper();
const vehicle = (s: LoadedScenario) => {
  const c = s.controllers.get('road');
  if (c?.type !== 'wheeled') throw Error('missing car');
  return c.vehicle;
};

const { tire, radius } = loadPac02Tir(tir, {
  interpretation: 'chrono10',
  relaxation: 'backwardEuler',
});
const input = {
  radius,
  normalLoad: 4200,
  friction: 0.8,
  longitudinalSpeed: 12,
  lateralSpeed: 0.9,
  angularSpeed: 41,
};
it('reproduces both native PAC02 relaxation lengths versus load and clipped camber', () => {
  const plain = loadPac02Tir(tir).tire;
  const rows = samples('pac02-lengths');
  expect(rows.length).toBe(84);
  for (const r of rows) {
    const lengths = pac02RelaxationLengths(plain, radius, r[0]!, r[1]!);
    expect(lengths.longitudinal).toBeCloseTo(r[3]!, 13);
    expect(lengths.lateral).toBeCloseTo(r[4]!, 13);
  }
  expect(pac02RelaxationLengths(plain, radius, 0)).toEqual({ longitudinal: 0, lateral: 0 });
  expect(JSON.parse(source).controllers[0].options.tire).toEqual(tire);
  // Merely reading coefficients must not opt in to transient dynamics.
  expect(evaluateTire(plain, input).relaxedSlipRatio).toBeUndefined();
  expect(stepPac02Tire(plain, input, [0, 0], dt).nextSlip).toBeUndefined();
});
it('matches native PAC02 combined with Chrono ODE transport through braking, standstill, reversal and loss of support', () => {
  for (const hz of [1000, 2000]) {
    const rows = new Map(
      samples('pac02-transient')
        .filter((r) => r[0] === hz)
        .map((r) => [r[1]!, r])
    );
    let slip: readonly [number, number] = [0, 0],
      z: readonly number[] = [0, 0];
    for (let i = 0; i < hz * 0.6; i++) {
      const t = i * (1 / hz);
      const u =
        t < 0.26 ? 12 : t < 0.32 ? 2 : t < 0.36 ? 0.25 : t < 0.4 ? 0 : t < 0.45 ? -0.35 : -9;
      const v = t < 0.06 ? 0 : t < 0.18 ? 0.9 : t < 0.26 ? -0.5 : t < 0.4 ? 0.05 : -0.3;
      const w =
        t < 0.1
          ? 41
          : t < 0.22
            ? 31
            : t < 0.26
              ? 32
              : t < 0.32
                ? 8
                : t < 0.36
                  ? 0
                  : t < 0.4
                    ? 0.04
                    : -25;
      const load = t < 0.1 ? 4200 : t < 0.26 ? 2800 : t < 0.52 ? 5400 : t < 0.53 ? 0 : 3600;
      const deflection = radius - (radius - load / 2e5);
      const b = stepPac02Tire(
        tire,
        {
          radius,
          normalLoad: deflection * 2e5,
          deflection,
          friction: t < 0.16 ? 0.8 : 0.6,
          side: 'right',
          longitudinalSpeed: u,
          lateralSpeed: v,
          angularSpeed: w,
        },
        z,
        1 / hz,
        slip
      );
      if (!u) expect(b.nextSlip).toEqual(slip);
      if (!load) expect([...b.next, ...b.nextSlip!].map(Math.abs)).toEqual([0, 0, 0, 0]);
      if (t === 0.1) {
        expect(b.slipRatio).toBeLessThan(0);
        expect(b.relaxedSlipRatio!).toBeGreaterThan(0);
      }
      if (t === 0.36) expect(b.next).not.toEqual(z);
      slip = b.nextSlip!;
      z = b.next;
      if (i === hz * 0.38) [slip, z] = JSON.parse(JSON.stringify([slip, z]));
      const r = rows.get(i + 1);
      if (!r) continue;
      const values = [
        b.longitudinalRelaxationLength!,
        b.lateralRelaxationLength!,
        load ? b.slipRatio : 0,
        load ? b.slipAngle : 0,
        ...slip,
        b.longitudinalForce,
        b.lateralForce,
        b.overturningMoment!,
        b.rollingTorque,
        b.aligningMoment,
        ...z,
      ];
      values.forEach((value, j) => expect(value).toBeCloseTo(r[j + 8]!, 8));
      rows.delete(i + 1);
    }
    expect(rows.size).toBe(0);
  }
}, 30000);
it('integrates ratio and lateral slope over distance with an exact exponential option and converging backward Euler', () => {
  const m: Pac02Model = { ...tire, relaxation: 'exponential' };
  const interval = 0.12;
  const { longitudinal: x, lateral: y } = pac02RelaxationLengths(m, radius, input.normalLoad);
  const a = stepPac02Tire(m, input, [0, 0], interval, [0, 0]);
  const road = interval * input.longitudinalSpeed;
  const expected = [
    a.slipRatio * (1 - Math.exp(-road / x)),
    Math.atan(Math.tan(a.slipAngle) * (1 - Math.exp(-road / y))),
  ];
  expect(a.relaxedSlipRatio!).toBeCloseTo(expected[0]!, 14);
  expect(a.relaxedSlipAngle!).toBeCloseTo(expected[1]!, 14);
  const error = (model: Pac02Model, n: number) => {
    let prior: readonly number[] = [0, 0];
    for (let i = 0; i < n; i++)
      prior = stepPac02Tire(model, input, [0, 0], interval / n, prior).nextSlip!;
    return Math.hypot(...prior.map((v, i) => v - expected[i]!));
  };
  expect(error(m, 20)).toBeLessThan(1e-14);
  const coarse = error(tire, 20),
    fine = error(tire, 40);
  expect(coarse).toBeGreaterThan(1e-5);
  expect(fine).toBeLessThan(0.55 * coarse);
});
it('holds both transported states at standstill, preserves opposite lateral signs and clears grip on a frictionless road', () => {
  const x = stepPac02Tire(tire, input, [0, 0], dt, [0, 0]);
  const y = stepPac02Tire(
    tire,
    { ...input, side: 'right', lateralSpeed: -input.lateralSpeed },
    [0, 0],
    dt,
    [0, 0]
  );
  expect(y.relaxedSlipAngle).toEqual(-x.relaxedSlipAngle!);
  expect(y.relaxedSlipRatio).toEqual(x.relaxedSlipRatio);
  const held = stepPac02Tire(tire, { ...input, longitudinalSpeed: 0 }, x.next, dt, x.nextSlip);
  expect(held.nextSlip).toEqual(x.nextSlip);
  expect(held.next).not.toEqual(x.next);
  const released = stepPac02Tire(tire, { ...input, friction: 0 }, held.next, dt, held.nextSlip);
  expect(released.nextSlip).toEqual([0, 0]);
  expect(released.next).toEqual([0, 0]);
  expect(released.longitudinalForce).toBe(0);
  expect(released.lateralForce).toBe(0);
  expect(stepPac02Tire(tire, input, released.next, dt, released.nextSlip)).toEqual(x);
});

it('preserves independent strip histories, releases only unloaded strips and validates checkpoint ranges atomically', () => {
  const doc = JSON.parse(source);
  const o = doc.controllers[0].options;
  o.tireContact = 'envelope';
  o.treadStrips = 4;
  doc.instances[1].axisLocks.translation[0] = false;
  doc.instances[1].linearVelocity = [0.25, 0, 6.4];
  doc.assets[0].colliders = [
    { shape: { type: 'box', halfExtents: [0.9, 0.5, 100] }, density: 1, friction: 0.8 },
  ];
  const s = loadScenario(JSON.stringify(doc), 'json');
  const v = vehicle(s);
  const command = { gear: 'auto', throttle: 0.4, steering: 0, brake: 0 } as const;
  const first = applyVehicle(s.world, v, command, dt);
  step(s.world, dt);
  expect(first.wheels[0]!.tread!.strips).toHaveLength(4);
  const before = getVehicleState(v);
  expect(before.relaxedSlip).toHaveLength(32);
  expect(before.relaxedSlip!.every((x) => x !== 0)).toBe(true);
  for (const bad of [
    undefined,
    [0, 0],
    ...[2, NaN, Infinity].map((x) => [x, ...before.relaxedSlip!.slice(1)]),
    [0, Math.PI / 2, ...before.relaxedSlip!.slice(2)],
  ]) {
    const invalid = { ...before, wheelAngles: [1, 2, 3, 4], relaxedSlip: bad } as typeof before;
    expect(() => setVehicleState(v, invalid)).toThrow();
    expect(getVehicleState(v)).toEqual(before);
  }
  setPosition(s.world, v.chassis, [-0.06, 0.62, 0]);
  const copy = restoreScenario(snapshotScenario(s));
  const advance = (scene: LoadedScenario, method: typeof step) => {
    const t = applyVehicle(scene.world, vehicle(scene), command, dt);
    method(scene.world, dt);
    return t;
  };
  const next = advance(s, step);
  expect(advance(copy, wasm)).toEqual(next);
  expect(snapshotScenario(s)).toEqual(snapshotScenario(copy));
  const sampled = next.wheels[0]!.tread!.strips;
  expect(sampled.map((s) => s.index)).toEqual([1, 2, 3]);
  const history = getVehicleState(v).relaxedSlip!;
  expect(history.slice(0, 2)).toEqual([0, 0]);
  for (const strip of sampled)
    expect(history.slice(2 * strip.index, 2 * strip.index + 2)).toEqual([
      strip.tire.relaxedSlipRatio!,
      strip.tire.relaxedSlipAngle!,
    ]);
  setPosition(s.world, v.chassis, [0, 1.4, 0]);
  advance(s, step);
  expect(getVehicleState(v).relaxedSlip).toEqual(Array(32).fill(0));
});
it('rejects missing lengths or transport history, bad methods, load-induced negative lengths and invalid axle states without writing loads', () => {
  for (const patch of [
    { relaxation: 'unknown' },
    { useMode: 1 },
    { coefficients: { ...tire.coefficients, PTY1: 0 } },
    { coefficients: { ...tire.coefficients, LSGKP: -1 } },
  ]) {
    const doc = JSON.parse(source);
    doc.controllers[0].options.tire = { ...tire, ...patch };
    expect(() => loadScenario(JSON.stringify(doc), 'json')).toThrow();
  }
  expect(() => evaluateTire(tire, input)).toThrow(/stepPac02Tire/);
  expect(() => stepPac02Tire(tire, input, [0, 0], dt)).toThrow();
  expect(() => stepPac02Tire(tire, input, [0, 0], dt, [0, Math.PI])).toThrow();
  expect(() => stepPac02Tire(loadPac02Tir(tir).tire, input, [0, 0], dt, [0, 0])).toThrow();
  expect(() =>
    loadPac02Tir(read('../../examples/vehicle-pac02.tir'), { relaxation: 'backwardEuler' })
  ).toThrow();
  const doc = JSON.parse(source);
  doc.controllers[0].options.tire.coefficients.PTX2 = 8;
  const s = loadScenario(JSON.stringify(doc), 'json'),
    before = snapshotScenario(s);
  expect(() =>
    applyVehicle(s.world, vehicle(s), { gear: 'auto', steering: 0, throttle: 1, brake: 0 }, dt)
  ).toThrow(/relaxation length/);
  expect(snapshotScenario(s)).toEqual(before);
});
it('matches a loaded composed transient PAC02 car across gear release, neutral, synchronization, YAML and a Wasm restart', () => {
  const doc = loadScenario(source, 'json');
  let s = loadScenario(serializeScenario(doc.scenario, 'yaml'), 'yaml');
  const rows = new Map(samples('vehicle-pac02-transient').map((r) => [r[0]!, r]));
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
  const s = loadScenario(read('../../examples/vehicle-pac02-transient-turn.json'), 'json');
  const rows = new Map(samples('vehicle-pac02-transient-turn').map((r) => [r[2]!, r]));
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
