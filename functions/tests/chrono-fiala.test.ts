import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  applyVehicle,
  createWasmStepper,
  evaluateTire,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  loadFialaTireJson,
  getVehicleSuspensionState,
  getVehicleState,
  loadScenario,
  chronoFialaNormalForce,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  step,
  type LoadedScenario,
} from '../src/index';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const samples = (name: string) =>
  read('./fixtures/chrono-' + name + '.csv')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
const source = read('../../examples/vehicle-chrono-fiala.json');

const dt = 0.001;
const modelText = read('../../examples/tire-chrono-fiala.json');
const { tire, radius, tireDamping } = loadFialaTireJson(modelText);
const wasm = createWasmStepper();
function vehicle(s: LoadedScenario, name = 'road') {
  const c = s.controllers.get(name);
  if (c?.type !== 'wheeled') throw new Error('missing controller');
  return c.vehicle;
}
it('recovers native Chrono file coefficients including table interpolation, extrapolation and damping', () => {
  const rows = samples('fiala');
  for (const r of rows) {
    const deflection = r[7]!,
      elastic = chronoFialaNormalForce(tire, radius, deflection),
      damping = -tireDamping * r[10]!;
    const normalLoad = Math.max(0, elastic + damping);
    const f = evaluateTire(tire, {
      radius,
      deflection,
      normalLoad,
      friction: r[4]!,
      camber: r[5]!,
      angularSpeed: r[3]!,
      longitudinalSpeed: r[8]!,
      lateralSpeed: r[9]!,
    });
    const values = [
      elastic,
      damping,
      normalLoad,
      f.slipRatio,
      f.slipAngle,
      f.longitudinalForce,
      f.lateralForce,
      f.overturningMoment!,
      f.rollingTorque!,
      f.aligningMoment,
    ];
    values.forEach((x, i) => expect(x).toBeCloseTo(r[11 + i]!, 8));
    expect(f.effectiveRadius!).toBeCloseTo(radius - deflection, 13);
  }
  expect(rows).toHaveLength(121);
});
it('uses reference thresholds before local friction, unbounded loaded slip and a rolling arm in metres', () => {
  const m = {
    ...tire,
    longitudinalStiffness: 10000,
    lateralStiffness: 15000,
    minFriction: 1,
    maxFriction: 1,
    referenceFriction: 1,
    rollingLever: 0.007,
  };
  const input = {
    radius: 0.25,
    normalLoad: 2000,
    friction: 0.5,
    deflection: 0,
    longitudinalSpeed: 10,
    lateralSpeed: 3,
    angularSpeed: 43,
  };
  // k = .075 < .10 on the reference surface. The local transition
  // would be .05. Lateral adhesion is negative in the native cubic.
  const f = evaluateTire(m, input);
  expect(f.longitudinalForce).toBeCloseTo(750, 10);
  expect(f.lateralForce).toBeCloseTo(-1125, 10);
  expect(f.aligningMoment).toBeCloseTo(-37.5, 10);
  expect(f.rollingTorque!).toBeCloseTo(-14, 10);
  const ramp = evaluateTire(m, { ...input, longitudinalSpeed: -0.3125, angularSpeed: -4 });
  expect(ramp.rollingTorque!).toBeCloseTo(7, 10);
  expect(ramp.slipRatio).toBeCloseTo(-2.2, 12);
  const still = evaluateTire(m, { ...input, longitudinalSpeed: 0 });
  expect(
    [still.slipRatio, still.slipAngle, still.longitudinalForce, still.lateralForce].map(Math.abs)
  ).toEqual([0, 0, 0, 0]);
  for (const patch of [{ normalLoad: 0 }, { friction: 0 }]) {
    const b = evaluateTire(m, { ...input, ...patch });
    expect([b.longitudinalForce, b.lateralForce, b.rollingTorque, b.aligningMoment]).toEqual([
      0, 0, 0, 0,
    ]);
  }
});
it('imports commented JSON without following visualization paths and inverts the monotone load table', () => {
  const doc = JSON.parse(modelText);
  doc.Visualization = { 'Mesh Filename Left': 'file://unused/*mesh*/' };
  doc['Fiala Parameters']['extra'] = 1;
  delete doc['Coefficient of Friction'];
  const fit = loadFialaTireJson('/* measured */\n// wheel\n' + JSON.stringify(doc));
  expect(fit).toMatchObject({
    tire,
    radius,
    tireDamping,
    mass: 10,
    inertia: [0.25, 0.5, 0.25],
    ignored: ['extra'],
  });
  for (const d of [0, 0.002, 0.005, 0.013, 0.017, 0.04, 0.055, 0.09]) {
    const load = chronoFialaNormalForce(tire, radius, d);
    const f = evaluateTire(tire, {
      radius,
      normalLoad: load,
      friction: 0.5,
      longitudinalSpeed: 5,
      lateralSpeed: 0,
      angularSpeed: 5 / (radius - d),
    });
    expect(f.deflection!).toBeCloseTo(d, 12);
    expect(f.longitudinalForce).toBeCloseTo(0, 8);
  }
  delete doc['Fiala Parameters']['Vertical Curve Data'];
  const linear = loadFialaTireJson(JSON.stringify(doc));
  expect(chronoFialaNormalForce(linear.tire, radius, 0.01)).toBeCloseTo(2000, 12);
});
it('rejects noninvertible calibrations and malformed imports before attaching loads', () => {
  for (const curve of [
    [[0, 0]],
    [
      [0.01, 100],
      [0.02, 200],
    ],
    [
      [0, 0],
      [0, 1],
    ],
    [
      [0, 0],
      [0.01, 50],
      [0.02, 50],
    ],
    [
      [0, 0],
      [0.01, -1],
    ],
  ]) {
    const doc = JSON.parse(modelText);
    doc['Fiala Parameters']['Vertical Curve Data'] = curve;
    expect(() => loadFialaTireJson(JSON.stringify(doc))).toThrow();
  }
  for (const s of [
    '{}',
    modelText + '/*',
    modelText.replace('"CSLIP"', '"UNKNOWN"'),
    modelText.replace('FialaTire', 'OtherTire'),
  ])
    expect(() => loadFialaTireJson(s)).toThrow();
  for (const patch of [
    { minFriction: 1.2 },
    { rollingLever: -0.1 },
    { rollingResistance: 0.1 },
    { lateralStiffness: 0 },
    { width: 0 },
  ]) {
    const doc = JSON.parse(source);
    doc.controllers[0].options.tire = { ...tire, ...patch };
    expect(() => loadScenario(JSON.stringify(doc), 'json')).toThrow();
  }
  const doc = JSON.parse(source);
  doc.controllers[0].options.tireIntegration = 'implicit';
  expect(() => loadScenario(JSON.stringify(doc), 'json')).toThrow();
  doc.controllers[0].options.tireIntegration = 'explicit';
  doc.controllers[0].options.tire.rollingLever = 1e308;
  const scene = loadScenario(JSON.stringify(doc), 'json');
  const before = snapshotScenario(scene);
  expect(() =>
    applyVehicle(
      scene.world,
      vehicle(scene),
      { gear: 'auto', steering: 0, brake: 0, throttle: 1 },
      dt
    )
  ).toThrow();
  expect(snapshotScenario(scene)).toEqual(before);
});
it('matches the native two-mass drop through first contact and peak compression with no bristle state', () => {
  const rows = samples('vehicle-fiala-drop');
  for (const hz of [1000, 2000]) {
    const data = new Map(rows.filter((r) => r[0] === hz).map((r) => [r[1]!, r]));
    let s = loadScenario(read('../../examples/vehicle-chrono-fiala-drop.json'), 'json');
    expect(getVehicleState(vehicle(s, 'drop')).bristles).toBeUndefined();
    for (let i = 1; i <= 0.08 * hz; i++) {
      if (i === hz * 0.025) s = restoreScenario(snapshotScenario(s));
      const v = vehicle(s, 'drop'),
        w = s.world;
      const wheel = applyVehicle(w, v, { gear: 0, throttle: 0, steering: 0, brake: 0 }, 1 / hz)
        .wheels[0]!;
      (hz === 1000 ? step : wasm)(w, 1 / hz);
      const row = data.get(i);
      if (!row) continue;
      const a = getVehicleSuspensionState(w, v)[0]!;
      const values = [
        getPosition(w, v.chassis)[1]!,
        getLinearVelocity(w, v.chassis)[1]!,
        a.center[1]!,
        a.velocity[1]!,
        a.springForce,
        wheel.contact?.normalLoad ?? 0,
        wheel.tire?.deflection ?? 0,
      ];
      values.forEach((x, j) =>
        expect(Math.abs(x - row[2 + j]!)).toBeLessThan(
          [1e-8, 1e-7, 1e-8, 1e-7, 1e-4, 1e-4, 1e-8][j]!
        )
      );
      data.delete(i);
    }
    expect(data.size).toBe(0);
  }
}, 30000);
it('matches a loaded native Chrono Fiala car across gear release, neutral, synchronization, YAML and a Wasm restart', () => {
  const doc = loadScenario(source, 'json');
  let s = loadScenario(serializeScenario(doc.scenario, 'yaml'), 'yaml');
  const rows = new Map(samples('vehicle-fiala').map((r) => [r[0]!, r]));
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
  const s = loadScenario(read('../../examples/vehicle-chrono-fiala-turn.json'), 'json');
  const rows = new Map(samples('vehicle-fiala-turn').map((r) => [r[2]!, r]));
  const axleImpulse = new Map<LoadedScenario, number>();
  const steer = (i: number) => 0.23 * Math.sin((2 * Math.PI * i * dt) / 0.9);
  function advance(scene: LoadedScenario, i: number, method: typeof step) {
    const v = vehicle(scene);
    const t = applyVehicle(
      scene.world,
      v,
      { gear: 'auto', steering: steer(i), nextSteering: steer(i + 1), throttle: 1, brake: 0 },
      dt
    );
    const impulse = (axleImpulse.get(scene) ?? 0) + dt * t.shaftDrive!.rear!.torques[1]!;
    axleImpulse.set(scene, impulse);
    method(scene.world, dt);
    const r = rows.get(i + 1);
    if (r) {
      expect(Math.abs(impulse - r[32]!)).toBeLessThan(0.004);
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
  axleImpulse.set(copy, axleImpulse.get(s)!);
  for (let i = 60; i < 80; i++) expect(advance(copy, i, wasm)).toEqual(advance(s, i, step));
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(s));
}, 30000);

it('keeps the full brush aligning couple once when splitting a flat contact into strips', () => {
  function sample(count: number) {
    const car = JSON.parse(read('../../examples/vehicle-chrono-fiala-turn.json'));
    car.instances[1].linearVelocity = [0.2, 0, 6.4];
    const o = car.controllers[0].options;
    delete o.shaftDrive;
    o.drivetrainInertia = 0;
    o.tireContact = 'envelope';
    o.treadStrips = count;
    const s = loadScenario(JSON.stringify(car), 'json'),
      v = vehicle(s);
    const t = applyVehicle(s.world, v, { gear: 0, steering: 0, throttle: 0, brake: 0 }, dt);
    expect(getVehicleState(v).bristles).toBeUndefined();
    expect(t.wheels[0]!.tread!.strips.length).toBe(count);
    return t.wheels[0]!;
  }
  const single = sample(1),
    multi = sample(7);
  expect(Math.abs(single.tire!.aligningMoment)).toBeGreaterThan(0.05);
  for (const field of [
    'longitudinalForce',
    'lateralForce',
    'rollingTorque',
    'aligningMoment',
  ] as const)
    expect(multi.tire![field]!).toBeCloseTo(single.tire![field]!, 8);
  expect(multi.angularSpeed!).toBeCloseTo(single.angularSpeed!, 9);
  expect(multi.tread!.axleTorque).toBeCloseTo(single.tread!.axleTorque, 8);
});
