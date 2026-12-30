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
  pac02NormalForce,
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
const source = read('../../examples/vehicle-pac02.json');
const tir = read('../../examples/vehicle-pac02.tir');
const tire: Pac02Model = JSON.parse(read('../../examples/vehicle-pac02-turn.json')).controllers[0]
  .options.tire;
const nativeTire: Pac02Model = JSON.parse(source).controllers[0].options.tire;
const dt = 0.001;
const wasm = createWasmStepper();
const vehicle = (s: LoadedScenario) => {
  const c = s.controllers.get('road');
  if (c?.type !== 'wheeled') throw Error('missing car');
  return c.vehicle;
};

it('matches native PAC02 coefficients, pressures, mounting sides, all five use modes and both combined-slip rules', () => {
  let memory: readonly number[] = [0, 0];
  const groups = new Set<string>();
  for (const r of samples('pac02')) {
    const model: Pac02Model = {
      ...(r[0] === 5 ? nativeTire : tire),
      useMode: r[2] as 0 | 1 | 2 | 3 | 4,
      combination: r[3] ? 'ellipse' : 'weighted',
    };
    groups.add([r[0], r[1]].join('/'));
    const deflection = r[10]!;
    const normalLoad = pac02NormalForce(model, 0.32, deflection);
    const b = stepPac02Tire(
      model,
      {
        radius: 0.32,
        normalLoad,
        deflection,
        side: r[1] ? 'right' : 'left',
        friction: r[7]!,
        camber: r[8]!,
        angularSpeed: r[6]!,
        longitudinalSpeed: r[22]!,
        lateralSpeed: r[23]!,
      },
      r[0] === 1 ? memory : [0, 0],
      dt
    );
    // Native internal side slip and lateral bristle state use modified SAE signs.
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
      r[22]!,
      r[23]!,
      b.longitudinalSaturation!,
      b.lateralSaturation!,
    ];
    values.forEach((value, i) => expect(value).toBeCloseTo(r[9 + i]!, 8));
    memory = r[0] === 1 ? b.next : [0, 0];
  }
  expect(groups.size).toBe(12);
});
it('loads both file interpretations and reports unused calibration fields', () => {
  const fit = loadPac02Tir(tir);
  expect(fit.radius).toBe(0.32);
  expect(fit.tireDamping).toBe(850);
  expect(fit.tire).toEqual(tire);
  expect(fit.ignored).toContain('OVERTURNING_COEFFICIENTS.QSX6');
  const raw = loadPac02Tir(tir, { interpretation: 'chrono10' });
  expect(raw.tire).toEqual(nativeTire);
  expect(raw.ignored).toContain('LONGITUDINAL_COEFFICIENTS.PDX3');
  expect(raw.ignored).toContain('ROLLING_COEFFICIENTS.QSY1');
  const mm = tir
    .replace("'meter'", "'MM'")
    .replace(/UNLOADED_RADIUS.*/, 'UNLOADED_RADIUS=320')
    .replace(/\nWIDTH.*/, '\nWIDTH=2D2')
    .replace(/VERTICAL_STIFFNESS.*/, 'VERTICAL_STIFFNESS=200')
    .replace(/VERTICAL_DAMPING.*/, 'VERTICAL_DAMPING=.85')
    .replaceAll('\n', '\r\n');
  expect(loadPac02Tir(mm)).toEqual(fit);
  const table = loadPac02Tir(
    tir +
      '\n[DEFLECTION_LOAD_CURVE]\n{deflection force}\n0 0\n0.01 1050\n0.02 2200\n0.03 3450\n[BOTTOMING_CURVE]\n0.01, 0\n0.03, 2000'
  );
  expect(pac02NormalForce(table.tire, 0.32, 0.02)).toBeCloseTo(3200, 8);
  expect(pac02NormalForce(table.tire, 0.32, 0.04)).toBeCloseTo(6800, 8);
  const vertical = loadPac02Tir(
    tir
      .replace('[VERTICAL]', '[VERTICAL]\nQFZ1=16\nQFZ2=2.56\nQPFZ1=.5')
      .replace('[SCALING_COEFFICIENTS]', '[SCALING_COEFFICIENTS]\nLCZ=.9')
  );
  expect(pac02NormalForce(vertical.tire, 0.32, 0.02)).toBeCloseTo(
    0.9 * 4040 * (1 + 0.5 * (220 / 240 / 1.005 - 1)),
    9
  );
});
it('rejects ambiguous units, unsupported files, unexpected coefficients, malformed curves and invalid mode selections', () => {
  for (const text of [
    tir.replace("'radian'", "'degree'"),
    tir.replace("= 'PAC2002'", "= 'PAC2012'"),
    tir.replace(/IP_NOM.*/, ''),
    tir.replace(/PCX1.*/, 'PCX1 = 1.1+1'),
    tir + '\n[MODEL]',
    tir + '\nQPZ1 = 0',
    tir + '\n[DEFLECTION_LOAD_CURVE]\n0 0\n0.03 3000',
    tir + '\n[BOTTOMING_CURVE]\n0 0\n0 1',
    tir.replace(/RBX1.*/, ''),
    tir.replace(/FNOMIN.*/, 'FNOMIN=1e800'),
  ])
    expect(() => loadPac02Tir(text)).toThrow();
  for (const patch of [
    { pressureRatio: 0 },
    { useMode: 5 },
    { measuredSide: 'centre' },
    { combination: 'radial' },
    { camberLimit: 2 },
    { coefficients: { ...tire.coefficients, PKZ1: 1 } },
    { coefficients: { ...tire.coefficients, LCZ: 0 } },
  ]) {
    const doc = JSON.parse(source);
    doc.controllers[0].options.tire = { ...tire, ...patch };
    expect(() => loadScenario(JSON.stringify(doc), 'json')).toThrow();
  }
  const doc = JSON.parse(source);
  doc.controllers[0].options.tireIntegration = 'implicit';
  expect(() => loadScenario(JSON.stringify(doc), 'json')).toThrow();
});
it('has finite ellipse limits on each pure axis, releases both bristles and rolls back nonfinite wheel loads', () => {
  const m: Pac02Model = {
    ...tire,
    combination: 'ellipse',
    coefficients: {
      ...tire.coefficients,
      PHX1: 0,
      PHX2: 0,
      PVX1: 0,
      PVX2: 0,
      PHY1: 0,
      PHY2: 0,
      PVY1: 0,
      PVY2: 0,
    },
  };
  const input = {
    radius: 0.25,
    deflection: 0,
    normalLoad: 4200,
    friction: 0.8,
    longitudinalSpeed: 10,
    lateralSpeed: 0,
    angularSpeed: 40,
  };
  for (const patch of [{}, { lateralSpeed: 0.9 }, { angularSpeed: 44 }]) {
    const f = evaluateTire(m, { ...input, ...patch });
    const pure = evaluateTire({ ...m, useMode: 3 }, { ...input, ...patch });
    expect(f.longitudinalForce).toBeCloseTo(pure.longitudinalForce, 8);
    expect(f.lateralForce).toBeCloseTo(pure.lateralForce, 8);
    expect(Number.isFinite(f.aligningMoment)).toBe(true);
  }
  for (const patch of [{ normalLoad: 0 }, { friction: 0 }]) {
    const b = stepPac02Tire(tire, { ...input, ...patch }, [0.01, 0.02], dt);
    expect(b.next).toEqual([0, 0]);
    expect([b.longitudinalForce, b.lateralForce, b.aligningMoment, b.rollingTorque]).toEqual([
      0, 0, 0, 0,
    ]);
  }
  const doc = JSON.parse(source);
  doc.controllers[0].options.tire.coefficients.QSY1 = 1e308;
  const s = loadScenario(JSON.stringify(doc), 'json');
  const before = snapshotScenario(s);
  expect(() =>
    applyVehicle(s.world, vehicle(s), { gear: 'auto', steering: 0, throttle: 1, brake: 0 }, dt)
  ).toThrow();
  expect(snapshotScenario(s)).toEqual(before);
});
it('matches a loaded native PAC02 car across gear release, neutral, synchronization, YAML and a Wasm restart', () => {
  const doc = loadScenario(source, 'json');
  let s = loadScenario(serializeScenario(doc.scenario, 'yaml'), 'yaml');
  const rows = new Map(samples('vehicle-pac02').map((r) => [r[0]!, r]));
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
  const s = loadScenario(read('../../examples/vehicle-pac02-turn.json'), 'json');
  const rows = new Map(samples('vehicle-pac02-turn').map((r) => [r[2]!, r]));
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

it('returns PAC02 strip traction, rolling, overturning and yaw couples to a dynamic deck', () => {
  const doc = JSON.parse(read('../../examples/vehicle-pac02-turn.json'));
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
      expect(strip.rollingTorque).toBe(strip.tire.rollingTorque!);
      expect(Math.abs(strip.rollingTorque)).toBeGreaterThan(0.1);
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

it('balances the signed rolling couple against spin inertia without a geared shaft network', () => {
  for (const speed of [6.4, -6.4]) {
    const doc = JSON.parse(source);
    const o = doc.controllers[0].options;
    o.tire = tire;
    delete o.shaftDrive;
    delete o.tireIntegration;
    delete o.frictionRule;
    doc.instances[1].linearVelocity[2] = speed;
    const s = loadScenario(JSON.stringify(doc), 'json');
    const v = vehicle(s);
    const result = applyVehicle(s.world, v, { gear: 0, steering: 0, throttle: 0, brake: 0 }, dt);
    for (const [i, wheel] of result.wheels.entries()) {
      const initial = speed / 0.32;
      const patch = stepPac02Tire(
        tire,
        {
          radius: 0.32,
          normalLoad: 3000,
          friction: 0.8,
          angularSpeed: initial,
          longitudinalSpeed: speed,
          lateralSpeed: 0,
          side: i % 2 ? 'right' : 'left',
        },
        [0, 0],
        dt
      );
      expect(patch.rollingTorque).toBeLessThan(-1);
      expect(wheel.tire!.rollingTorque!).toBeCloseTo(patch.rollingTorque, 8);
      expect(wheel.tire!.lateralForce).toBeCloseTo(patch.lateralForce, 8);
      expect((1.2 * (wheel.angularSpeed! - initial)) / dt).toBeCloseTo(
        patch.rollingTorque - 0.315 * patch.longitudinalForce,
        8
      );
    }
  }
});
