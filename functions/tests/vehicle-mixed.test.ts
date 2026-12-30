import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/vehicle-mixed.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyVehicle,
  createSoil,
  createVehicle,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  getMass,
  getPosition,
  getVehicleState,
  getVehicleSteeringState,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setColliderEnabled,
  setLinearVelocity,
  setPosition,
  setVehicleState,
  snapshotScenario,
  soilSample,
  soilUnloadedHeight,
  step,
  stepSoilWheels,
  type LoadedScenario,
  type VehicleOptions,
  type VehicleWheel,
} from '../src/index';

const dt = 0.001;
const coast = { gear: 0, throttle: 0, brake: 0, steering: 0 };
const driver = { gear: 'auto' as const, throttle: 0.8, brake: 0, steering: 0.04 };
const config = example.controllers[0]!.options;
const params = example.soils[0]!.options;
const measurements = readFileSync(
  new URL('./fixtures/chrono-mixed-terrain.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((r) => r.split(',').map(Number));
const options = () => {
  const settings = structuredClone(config);
  Reflect.deleteProperty(settings.suspension, 'steering');
  return settings as unknown as VehicleOptions;
};

function setup(side: boolean, camber = 0) {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const road = addBody(world, {
    type: 'static',
    position: side ? [1.003, -0.05, 0] : [0, -0.05, 1.003],
  });
  const pavement = addCollider(world, road, {
    density: 1,
    friction: 0.75,
    shape: { type: 'box', halfExtents: [1, 0.05, 1] },
  });
  const chassis = addBody(world, {
    type: 'dynamic',
    mass: 360,
    inertia: [120, 164, 98],
    position: [0, 2, 0],
  });
  const v = createVehicle(world, chassis, {
    ...options(),
    camber: [camber, camber, camber, camber],
  });
  const soil = createSoil(params);
  const hub = v.struts![1]!.body;
  function load(x: number, z: number, spin: number, vx = 0) {
    setPosition(world, hub, [x, 0.307, z]);
    setLinearVelocity(world, hub, [vx, 0, 4]);
    setVehicleState(v, { ...getVehicleState(v), wheelSpeeds: [0, spin, 0, 0] });
    return applyVehicle(world, v, coast, dt, soil).wheels[1]!;
  }
  return { world, v, soil, road, pavement, load };
}

function compare(t: VehicleWheel, a: number[]) {
  expect(t.tread!.strips.length).toBe(a[9]!);
  expect(t.tread!.meanDepth).toBeCloseTo(a[10]!, 12);
  const soil = t.soil!,
    combined = t.combined!;
  for (let i = 0; i < 3; i++) {
    expect(Math.abs(soil.force[i]! - a[11 + i]!)).toBeLessThan(0.17);
    expect(Math.abs(soil.torque[i]! - a[14 + i]!)).toBeLessThan(0.018);
    expect(t.contact?.force[i] ?? 0).toBeCloseTo(a[18 + i]!, 8);
    // Columns 32..34 transfer native road forces to the top edge
    // whenever Chrono projects a tread point outside the pavement.
    expect(Math.abs(t.tread!.moment[i]! - a[32 + i]!)).toBeLessThan(5e-8);
    expect(Math.abs(combined.force[i]! - a[25 + i]!)).toBeLessThan(0.17);
    expect(combined.moment[i]).toBeCloseTo(soil.torque[i]! + t.tread!.moment[i]!, 10);
  }
  expect(t.tread!.axleTorque).toBeCloseTo(a[24]!, 8);
  expect(Math.abs(combined.axleTorque - a[31]!)).toBeLessThan(0.013);
}

it('resolves partial pavement at signed camber against independent Chrono SCM and envelope wrenches', () => {
  expect(measurements).toHaveLength(76);
  const rows = measurements.filter(
    (r) => r[0] === 0 && (r[7] === 0 || r[2] === 0 || r[2] === 0.04)
  );
  for (const a of rows) {
    const rig = setup(true, a[7]);
    const t = rig.load(a[2]!, a[4]!, a[8]!, a[5]);
    compare(t, a);
    if (a[2] === 0 && a[7] === 0) {
      expect(t.tread!.strips.map((s) => s.index)).toEqual([3, 4, 5]);
      expect(t.soil!.normalForce).toBeGreaterThan(190);
      expect(t.contact!.normalLoad).toBeGreaterThan(1300);
      expect(soilSample(rig.soil, 0.02, 0)!.pressure).toBe(0);
      expect(soilSample(rig.soil, 0, 0)!.pressure).toBeGreaterThan(0);
    }
  }
});

it('crosses a road lip and reverses slip on both surfaces at constant hub speed', () => {
  const rig = setup(false);
  const rows = measurements.filter((r) => r[0] === 1);
  const signs = [];
  for (let j = 1; j <= 44; j++) {
    const t = rig.load(0, -0.155 + (j - 1) * 0.004, j < 40 ? 18 : 8);
    const a = rows.find((r) => r[1] === j);
    if (a) compare(t, a);
    if (j === 39 || j === 40) {
      signs.push(Math.sign(t.soil!.force[2]!), Math.sign(t.contact!.force[2]!));
      const hit = t.tread!.strips[0]!.envelope.hit;
      expect(hit.point[2]).toBeCloseTo(0.003, 9);
      expect(hit.point[1]).toBeCloseTo(0, 12);
      expect(Math.abs(t.tread!.moment[0]! - a![21]!)).toBeGreaterThan(100);
    }
  }
  expect(signs).toEqual([1, 1, -1, -1]);
});

it('keeps a buried slab hidden through elastic compression, then exposes it after permanent sinking', () => {
  const { world, road, pavement, soil, load, v } = setup(true);
  // 13 mm depth gives almost 13 mm permanent rut at the center.
  setPosition(world, road, [0, -0.06, 0]);
  const begin = load(0, 0, 18);
  expect(begin.contact).toBeUndefined();
  expect(begin.soil!.normalForce).toBeGreaterThan(300);
  expect(soilUnloadedHeight(soil, 0, 0)!).toBeLessThan(-0.01);
  const part = load(0, 0, 18);
  expect(part.contact!.normalLoad).toBeGreaterThan(0);
  expect(soilSample(soil, 0, 0)!.pressure).toBe(0);
  expect(load(0, 0, 18).contact!.normalLoad).toBeCloseTo(part.contact!.normalLoad, 8);
  setPosition(world, road, [0, -0.05, 0]);
  const full = load(0, 0, 18);
  expect(full.tread!.strips).toHaveLength(6);
  expect(full.soil!.normalForce).toBe(0);
  expect(soil.active.size).toBe(0);
  expect(getVehicleState(v).bristles!.some((x) => x !== 0)).toBe(true);
  setColliderEnabled(world, pavement, false);
  const left = load(0, 0, 18);
  expect(left.contact).toBeUndefined();
  expect(left.soil!.normalForce).toBeGreaterThan(300);
  expect(getVehicleState(v).bristles!.every((x) => x === 0)).toBe(true);
});

it('preserves ordinary rigid-road loads on full pavement and leaves covered subcells unmodified', () => {
  const a = setup(true);
  setPosition(a.world, a.road, [0, -0.05, 0]);
  const b = setup(true);
  setPosition(b.world, b.road, [0, -0.05, 0]);
  setPosition(b.world, b.v.struts![1]!.body, [0, 0.307, 0]);
  setLinearVelocity(b.world, b.v.struts![1]!.body, [0, 0, 4]);
  setVehicleState(b.v, { ...getVehicleState(b.v), wheelSpeeds: [0, 18, 0, 0] });
  const ordinary = applyVehicle(b.world, b.v, coast, dt).wheels[1]!;
  const covered = a.load(0, 0, 18);
  expect(covered.tread).toEqual(ordinary.tread);
  expect(covered.contact).toEqual(ordinary.contact);
  expect(covered.combined!.force).toEqual(ordinary.contact!.force);
  expect(covered.angularSpeed).toBe(ordinary.angularSpeed);
  expect(a.soil.active.size).toBe(0);
  const small = createSoil({
    ...params,
    rows: 1,
    columns: 1,
    cellSize: 0.04,
    origin: [-0.02, 0, -0.02],
    samplesPerAxis: 2,
  });
  const [r] = stepSoilWheels(
    small,
    [{ center: [0, 0.3, 0], axis: [1, 0, 0], radius: 0.32, width: 0.195, covered: (x) => x >= 0 }],
    dt
  );
  expect(r!.area).toBeCloseTo((0.04 * 0.04) / 2, 12);
  expect(r!.point[0]).toBeCloseTo(-0.01, 12);
});

it('balances soil impulse and moment across the wheel rotors, hubs, chassis and a dynamic road support', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const m = [120, 164, 98];
  const chassis = addBody(w, {
    type: 'dynamic',
    mass: 360,
    inertia: m,
    position: [0, 0.609, 0],
    linearVelocity: [0, 0, 4],
  });
  const road = addBody(w, {
    type: 'dynamic',
    mass: 500,
    inertia: [150, 150, 150],
    position: [0, -0.05, 1.723],
    linearVelocity: [0, 0, 0.25],
  });
  addCollider(w, road, {
    density: 1,
    friction: 0.75,
    contributesMass: false,
    shape: { type: 'box', halfExtents: [1, 0.05, 1] },
    surfaceVelocity: [0, 0, 0.15],
  });
  const v = createVehicle(w, chassis, { ...options(), camber: [0, 0, 0, 0] });
  const members = [chassis, road, ...v.struts!.map((t) => t.body)];
  const inertia = [m, [150, 150, 150], ...v.struts!.map(() => config.suspension.inertia)];
  const position = members.map((b) => getPosition(w, b)),
    start = members.map((b) => getLinearVelocity(w, b));
  const initial = getVehicleState(v);
  const report = applyVehicle(w, v, { ...driver, steering: 0 }, dt, createSoil(params));
  for (const t of report.wheels.slice(0, 2)) {
    expect(t.soil!.normalForce).toBeGreaterThan(10);
    expect(t.contact!.normalLoad).toBeGreaterThan(100);
  }
  step(w, dt);
  for (let d = 0; d < 3; d++) {
    const j = (d + 1) % 3,
      k = (d + 2) % 3;
    let P = 0,
      L =
        d === 0
          ? config.drivetrainInertia *
            (report.powertrain!.state.rotorSpeed! - initial.powertrain!.rotorSpeed!)
          : 0;
    for (const [i, b] of members.entries()) {
      const t = report.wheels[i - 2];
      const impulse = getLinearVelocity(w, b).map(
        (v, c) => getMass(w, b) * (v - start[i]![c]!) - dt * (t?.soil!.force[c] ?? 0)
      );
      P += impulse[d]!;
      L +=
        position[i]![j]! * impulse[k]! -
        position[i]![k]! * impulse[j]! +
        inertia[i]![d]! * getAngularVelocity(w, b)[d]!;
      if (t) {
        const spin = config.wheelInertia * (t.angularSpeed! - initial.wheelSpeeds[i - 2]!);
        expect(spin).toBeCloseTo(
          (t.combined!.axleTorque + t.driveTorque + t.brakeTorque!) * dt,
          10
        );
        L += (d === 0 ? spin : 0) - dt * t.soil!.torque[d]!;
      }
    }
    expect(P).toBeCloseTo(0, 9);
    expect(L).toBeCloseTo(0, 8);
  }
  expect(getLinearVelocity(w, road)[1]!).toBeLessThan(0);
});

function binding(s: LoadedScenario) {
  const c = s.controllers.get('controller');
  if (c?.type !== 'wheeled') throw Error('missing controller');
  return { vehicle: c.vehicle, soil: s.soils.get('bed')!.soil };
}
it('restarts a steered wheel straddling a seam on JSON, YAML, TypeScript and WASM', () => {
  const doc = structuredClone(example);
  doc.instances[0]!.position[2] = 0;
  const a = loadScenario(JSON.stringify(doc), 'json');
  let b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const wasm = createWasmStepper();
  const advance = (s: LoadedScenario) => {
    const { vehicle, soil } = binding(s);
    return applyVehicle(s.world, vehicle, driver, dt, soil);
  };
  for (let j = 0; j < 3; j++) {
    if (j === 2) b = restoreScenario(snapshotScenario(b));
    const r = advance(a);
    expect(advance(b)).toEqual(r);
    if (j === 0)
      for (const [i, t] of r.wheels.slice(0, 2).entries()) {
        const pivot = binding(a).vehicle.struts![i]!.tieRod!.kingpin;
        const x = Math.cos(t.steering) * pivot[0]! + Math.sin(t.steering) * pivot[2]!;
        const z = Math.cos(t.steering) * pivot[2]! - Math.sin(t.steering) * pivot[0]!;
        const { force, moment } = t.combined!;
        expect(t.roadSteeringTorque).toBeCloseTo(moment[1]! + x * force[2]! - z * force[0]!, 8);
        expect(t.soil!.area).toBeGreaterThan(0);
        expect(t.contact!.normalLoad).toBeGreaterThan(500);
      }
    step(a.world, dt);
    wasm(b.world, dt);
  }
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
  const rack = getVehicleSteeringState(a.world, binding(a).vehicle);
  expect(Math.abs(rack.position)).toBeGreaterThan(0);
});

it('rejects mixed mode without suspension or strips, leaving all loads and histories unchanged after failure', () => {
  for (const key of ['suspension', 'treadStrips']) {
    const doc = structuredClone(example);
    Reflect.deleteProperty(doc.controllers[0]!.options, key);
    expect(() => loadScenario(JSON.stringify(doc), 'json')).toThrow(/mixedTerrain/);
  }
  const s = loadScenario(JSON.stringify(example), 'json');
  const { vehicle, soil } = binding(s);
  expect(() =>
    stepSoilWheels(
      soil,
      [
        {
          radius: 0.32,
          width: 0.195,
          center: [0, 0.3, 0],
          axis: [1, 0, 0],
          covered: () => {
            throw Error('bad mask');
          },
        },
      ],
      dt
    )
  ).toThrow(/bad mask/);
  expect(soil.time).toBe(0);
  setVehicleState(vehicle, { ...getVehicleState(vehicle), wheelSpeeds: [1, 1, 1, 1e307] });
  const before = snapshotScenario(s);
  expect(() => applyVehicle(s.world, vehicle, coast, dt, soil)).toThrow();
  expect(snapshotScenario(s)).toEqual(before);
});
