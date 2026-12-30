import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/vehicle-soil.json' with { type: 'json' };
import steeringExample from '../../examples/vehicle-steering.json' with { type: 'json' };
import {
  applyVehicle,
  createSoil,
  createWasmStepper,
  getAngularVelocity,
  getLinearVelocity,
  getMass,
  getPosition,
  getVehicleState,
  loadScenario,
  previewSoilWheels,
  restoreScenario,
  serializeScenario,
  setVehicleState,
  snapshotScenario,
  soilSample,
  step,
  stepSoil,
  stepSoilWheels,
  type LoadedScenario,
  type SoilWheel,
} from '../src/index';

const dt = 0.001;
const input = { throttle: 0.8, gear: 'auto' as const, steering: 0.4, brake: 0 };
const car = (scene: LoadedScenario) => {
  const c = scene.controllers.get('controller');
  if (c?.type !== 'wheeled') throw Error('missing controller');
  return c.vehicle;
};
const soil = (scene: LoadedScenario) => scene.soils.get('bed')!.soil;
const config = example.controllers[0]!.options;
const base = {
  origin: [-0.62, 0, -0.62],
  rows: 31,
  columns: 31,
  cellSize: 0.04,
  exponent: 1,
  bekkerKphi: 2e6,
  bekkerKc: 0,
  elasticStiffness: 2e8,
  cohesion: 350,
  frictionAngle: Math.PI / 6,
  shearLength: 0.01,
};
const wheel = { axis: [1, 0, 0], center: [0, 0.295, 0], radius: 0.32, width: 0.2 };

const captures = readFileSync(new URL('./fixtures/chrono-soil-wheels.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((r) => r.split(',').map(Number));
for (const [mode, h, nsteps] of [
  [0, 0.04, 1],
  [0, 0.02, 1],
  [0, 0.01, 1],
  [1, 0.04, 24],
  [2, 0.04, 24],
  [3, 0.02, 6],
] as const)
  it(`reproduces Chrono SCM reactions for four wheel hubs in mode ${mode} at ${h} m spacing`, () => {
    const n = 1 + Math.round(3.2 / h);
    const terrain = createSoil({
      ...base,
      origin: [(-n * h) / 2, 0, (-n * h) / 2],
      cellSize: h,
      rows: n,
      columns: n,
      exponent: 1.1,
    });
    const rows = captures.filter((a) => a[0] === mode && a[1] === h);
    const treads = rows.slice(0, 4).map((a, i) => {
      const yaw = a[4]!,
        tilt = a[5]!;
      const axis = [
        Math.cos(yaw) * Math.cos(tilt),
        Math.sin(tilt),
        -Math.sin(yaw) * Math.cos(tilt),
      ];
      return {
        axis,
        center: [i % 2 ? 0.48 : -0.48, 0.32 - a[6]!, i < 2 ? 0.72 : -0.72],
        radius: 0.32,
        width: 0.195,
        velocity: [0, 0, mode ? 1.4 : 0],
        angularVelocity: axis.map((x) => x * a[7]!),
        shear: { ...config.soilShear, areaRatio: a[8]! },
      } satisfies SoilWheel;
    });
    expect(treads).toHaveLength(4);
    for (let j = 1; j <= nsteps; j++) {
      if (j > 1 && mode === 3) for (const t of treads) t.center[2]! += dt * 1.4;
      const contacts = stepSoilWheels(terrain, treads, dt);
      for (const row of rows.filter((a) => a[2] === j)) {
        const i = row[3]!,
          c = contacts[i]!,
          t = treads[i]!;
        const node = soilSample(terrain, t.center[0]!, t.center[2]!)!;
        const spinMoment = t.axis.reduce((v, u, k) => v + u * c.torque[k]!, 0);
        const response = [...c.force, ...c.torque, spinMoment, node.pressure, node.rut];
        const error =
          mode === 3
            ? [0.05, 1.3, 0.21, 0.075, 0.008, 0.021, 0.075, 310, 1.6e-6]
            : [0.08, 0.42, 0.24, 0.08, 0.005, 0.025, 0.08, 14, 4e-8];
        for (const [k, x] of response.entries())
          expect(Math.abs(x - row[9 + k]!)).toBeLessThan(error[k]!);
      }
    }
  });

it('resolves a cylinder to its analytic vertical load under subcell refinement, including both end disks', () => {
  const { radius: r, width } = wheel,
    d = 0.025;
  const l = Math.sqrt(d * (2 * r - d));
  const load = width * base.bekkerKphi * (r * r * Math.asin(l / r) - (r - d) * l);
  const errors = [1, 4, 8].map((samplesPerAxis) => {
    const s = createSoil({ ...base, samplesPerAxis });
    const [a, b] = previewSoilWheels(s, [wheel, { ...wheel, axis: [-3, 0, 0] }], dt);
    expect(b!.area).toBe(0);
    expect(Math.hypot(...a!.torque)).toBeLessThan(1e-10);
    expect(s.time).toBe(0);
    expect(s.active.size).toBe(0);
    return Math.abs(a!.normalForce / load - 1);
  });
  expect(errors[2]!).toBeLessThan(0.0005);
  expect(errors[2]!).toBeLessThan(errors[0]! / 4);
  const s = createSoil(base);
  const vertical = { ...wheel, center: [0, 0.08, 0], axis: [0, -1, 0] };
  const cap = stepSoilWheels(s, [vertical], dt)[0]!;
  expect(cap.pressure).toBeCloseTo(0.02 * base.bekkerKphi, 8);
  expect(cap.area).toBeGreaterThan(0.3);
  expect(cap.area).toBeLessThan(0.34);
  // A tiny tilt admits a sliver of contact even when the vertical
  // component of the normalized axis rounds to exactly one.
  const grazing = createSoil({
    ...base,
    rows: 1,
    columns: 1,
    cellSize: 0.02,
    origin: [0.19, 0, -0.01],
  });
  const rim = { ...wheel, center: [0, 0.1 + 1e-10, 0], axis: [2e-9, 1, 0] };
  expect(previewSoilWheels(grazing, [rim], dt)[0]!.pressure).toBeCloseTo(
    3e-10 * base.bekkerKphi,
    9
  );
  stepSoilWheels(s, [], dt);
  expect(soilSample(s, 0, 0)!.pressure).toBe(0);
  expect(soilSample(s, 0, 0)!.rut).toBeGreaterThan(0.019);
});

it('mixes two complete shear curves and opposes the current slip after a direction change', () => {
  const s = createSoil(base);
  const grip = config.soilShear;
  const model = (areaRatio: number) => ({
    ...wheel,
    velocity: [0, 0, 1],
    shear: { ...grip, areaRatio },
  });
  const load = (x: number) => previewSoilWheels(s, [model(x)], dt)[0]!;
  const soil = load(0),
    solid = load(1),
    blend = load(0.6);
  expect(soil.force[2]!).toBeLessThan(solid.force[2]!);
  expect(blend.force[2]).toBeCloseTo(0.4 * soil.force[2]! + 0.6 * solid.force[2]!, 10);
  expect(blend.normalForce).toEqual(soil.normalForce);
  expect(stepSoilWheels(s, [model(0.6)], dt)[0]).toEqual(blend);
  const reversed = stepSoilWheels(s, [{ ...model(0.6), velocity: [0, 0, -1] }], dt)[0]!;
  expect(reversed.force[2]!).toBeGreaterThan(-blend.force[2]!);
  expect(soilSample(s, 0, 0)!.shear[2]).toBeCloseTo(-2 * dt, 12);
  const stop = stepSoilWheels(s, [wheel], dt)[0]!;
  expect(stop.force[2]).toBe(0);
  expect(soilSample(s, 0, 0)!.shear[2]).toBeCloseTo(-2 * dt, 12);
  const rect = { center: [0, -0.02, 0], velocity: [1, 0, 0], width: 0.4, length: 0.4, shear: grip };
  const r = stepSoil(createSoil(base), [rect], dt)[0]!;
  const tau = (o: typeof grip | typeof base) =>
    (o.cohesion + r.pressure * Math.tan(o.frictionAngle)) * (1 - Math.exp(-dt / o.shearLength));
  expect(r.force[0]).toBeCloseTo(
    -0.16 * ((1 - grip.areaRatio) * tau(base) + grip.areaRatio * tau(grip)),
    9
  );
});

it('balances all soil impulses against the free chassis, struts, wheel inertia and flywheel', () => {
  const scene = loadScenario(JSON.stringify(example), 'json'),
    w = scene.world,
    v = car(scene);
  const start = getVehicleState(v);
  const hubs = v.struts!.map((t) => t.body);
  const bodies = [v.chassis, ...hubs];
  const p = bodies.map((b) => getPosition(w, b));
  const u = bodies.map((b) => getLinearVelocity(w, b));
  const q = applyVehicle(w, v, input, dt, soil(scene));
  expect(q.powertrain!.state.rotorSpeed).not.toBe(start.powertrain!.rotorSpeed);
  const forces = q.wheels.map((x) => x.soil!.force);
  step(w, dt);
  for (let d = 0; d < 3; d++) {
    const j = (d + 1) % 3,
      k = (d + 2) % 3;
    let P = 0,
      L =
        d === 0
          ? config.drivetrainInertia *
            (q.powertrain!.state.rotorSpeed! - start.powertrain!.rotorSpeed!)
          : 0;
    for (const [i, b] of bodies.entries()) {
      const impulse = getLinearVelocity(w, b).map(
        (x, m) =>
          getMass(w, b) * (x - u[i]![m]! - dt * example.world.gravity[m]!) -
          (i ? dt * forces[i - 1]![m]! : 0)
      );
      P += impulse[d]!;
      const inertia = i ? config.suspension.inertia : example.assets[0]!.body.inertia;
      L +=
        p[i]![j]! * impulse[k]! -
        p[i]![k]! * impulse[j]! +
        inertia[d]! * getAngularVelocity(w, b)[d]!;
      if (i) {
        const t = q.wheels[i - 1]!,
          a = t.steering,
          c = config.camber[i - 1]!;
        const axle = [Math.cos(a) * Math.cos(c), Math.sin(c), -Math.sin(a) * Math.cos(c)];
        const spin = config.wheelInertia * (t.angularSpeed! - start.wheelSpeeds[i - 1]!);
        expect(spin).toBeCloseTo((t.driveTorque + t.brakeTorque! + t.soilTorque!) * dt, 10);
        L += axle[d]! * spin - dt * t.soil!.torque[d]!;
        expect(t.soil!.normalForce).toBeGreaterThan(500);
        expect(t.contact).toBeUndefined();
        expect(t.tire).toBeUndefined();
      }
    }
    expect(P).toBeCloseTo(0, 9);
    expect(L).toBeCloseTo(0, 8);
  }
  expect(soil(scene).time).toBe(dt);
  expect(soilSample(soil(scene), 0.48, 0.72)!.materialIndex).toBe(1);
});

it('restarts a driven and braked pass across layered terrain identically on TS and WASM', () => {
  const a = loadScenario(JSON.stringify(example), 'json');
  let b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const wasm = createWasmStepper();
  for (let i = 0; i < 6; i++) {
    if (i === 3) b = restoreScenario(snapshotScenario(b));
    const control = i < 4 ? input : { ...input, gear: 0, brake: 1, throttle: 0 };
    const report = applyVehicle(a.world, car(a), control, dt, soil(a));
    expect(applyVehicle(b.world, car(b), control, dt, soil(b))).toEqual(report);
    if (i >= 4) expect(report.wheels[0]!.brakeTorque!).toBeLessThan(0);
    step(a.world, dt);
    wasm(b.world, dt);
  }
  expect(soil(a).time).toBeCloseTo(6 * dt, 15);
  expect(soil(a).active.size).toBeGreaterThan(50);
  expect(getPosition(a.world, car(a).chassis)[2]!).toBeGreaterThan(0.005);
  expect(snapshotScenario(b)).toEqual(snapshotScenario(a));
});

it('feeds actual steered spindle contact and moments back to both kingpins', () => {
  const doc = structuredClone(example);
  const steering = steeringExample.controllers[0]!.options.suspension.steering;
  Object.assign(doc.controllers[0]!.options.suspension, { steering: { ...steering, span: 0.4 } });
  const scene = loadScenario(JSON.stringify(doc), 'json'),
    v = car(scene);
  const q = applyVehicle(scene.world, v, input, dt, soil(scene));
  for (const [i, w] of q.wheels.slice(0, 2).entries()) {
    const angle = i ? -steering.toe : steering.toe;
    expect(w.steering).toBeCloseTo(angle, 10);
    const pivot = v.struts![i]!.tieRod!.kingpin,
      contact = w.soil!;
    const x = Math.cos(angle) * pivot[0]! + Math.sin(angle) * pivot[2]!,
      z = Math.cos(angle) * pivot[2]! - Math.sin(angle) * pivot[0]!;
    expect(w.roadSteeringTorque).toBeCloseTo(
      contact.torque[1]! + x * contact.force[2]! - z * contact.force[0]!,
      9
    );
    expect(Math.abs(w.roadSteeringTorque!)).toBeGreaterThan(0.0001);
  }
});

it('rejects bad treads and late wheel overflow without committing shaft state, ruts or body loads', () => {
  const a = loadScenario(JSON.stringify(example), 'json'),
    v = car(a);
  const bad = structuredClone(example);
  bad.controllers[0]!.options.soilShear.areaRatio = 1.1;
  expect(() => loadScenario(JSON.stringify(bad), 'json')).toThrow();
  const s = soil(a);
  expect(() => stepSoilWheels(s, [wheel, { ...wheel, axis: [0, 0, 0] }], dt)).toThrow();
  expect(() =>
    stepSoilWheels(s, [wheel], dt, () => {
      throw Error('reject');
    })
  ).toThrow(/reject/);
  expect(s.active.size).toBe(0);
  expect(s.time).toBe(0);
  setVehicleState(v, { ...getVehicleState(v), wheelSpeeds: [1, 1, 1, 1e307] });
  const before = snapshotScenario(a);
  expect(() => applyVehicle(a.world, v, { ...input, gear: 0 }, dt, s)).toThrow();
  expect(snapshotScenario(a)).toEqual(before);
});
