import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  applyVehicle,
  checksum,
  createMultibody,
  createScenario,
  createVehicle,
  createWorld,
  createWasmStepper,
  evaluateTorqueConverter,
  getLinearVelocity,
  getPosition,
  getTorqueConverterState,
  getVehicleState,
  loadScenario,
  multibodyEnergy,
  multibodyShaftNetworkState,
  multibodyTorqueConverterState,
  restoreScenario,
  serializeScenario,
  setBodyEnabled,
  setBodySolverOptions,
  setMultibodyClutch,
  setVehicleState,
  snapshotScenario,
  step,
  stepMultibody,
  stepScenarioReduced,
  type LoadedScenario,
  type VehicleOptions,
} from '../src/index';

const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');
const rig = loadScenario(read('../../examples/converter-oil.yaml'), 'yaml').scenario;
const fluid = rig.torqueConverters![0]!,
  thermal = fluid.thermal!;
const source = read('../../examples/vehicle-oil.json');
const samples = (name: string) =>
  read('./fixtures/chrono-' + name + '-oil.csv')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
const wasm = createWasmStepper();
const ids = ['pump', 'output', 'stator'];

function rotors(speeds: number[]) {
  return speeds.map((speed, i) => ({
    type: 'revolute' as const,
    id: ids[i]!,
    speed,
    mass: 1,
    inertia: Array(3).fill(2 ** i),
  }));
}

it('matches the native converter with independent oil feedback through overrun, a free stator and bypass engagement', () => {
  const initial = [
    [100, 0, 0],
    [60, 120, 0],
    [80, -20, 0],
    [120, 35, 20],
    [100, 40, 0],
  ];
  const loads = [
    [16, -6, 0],
    [-10, -8, 0],
    [0, 0, 0],
    [0, 0, 0],
    [120, -30, 0],
  ];
  const rows = samples('converter');
  for (const [mode, speeds] of initial.entries()) {
    const model = createMultibody({
      links: rotors(speeds),
      clutches: mode === 4 ? rig.clutches! : [],
      torqueConverters: [mode === 3 ? { ...fluid, ports: ids } : fluid],
    });
    const reference = new Map(rows.filter((x) => x[0] === mode).map((row) => [row[1]!, row]));
    expect(reference.size).toBe(9);
    for (let i = 1; i <= 120; i++) {
      if (mode === 4 && i === 21) setMultibodyClutch(model, 'lockup', { modulation: 1 });
      stepMultibody(model, 1 / 240, loads[mode]!);
      const target = reference.get(i);
      if (!target) continue;
      const c = multibodyTorqueConverterState(model, 'fluid'),
        oil = c.thermal!;
      const data = [
        ...c.speeds,
        ...c.torques,
        oil.generatedHeat,
        oil.rejectedHeat,
        oil.temperature,
        oil.capacityScale,
      ];
      data.forEach((x, j) => expect(x).toBeCloseTo(target[j + 2]!, 8));
      expect(oil.gearboxHeat).toBe(0);
      expect(oil.storedEnergy).toBeCloseTo(6720 + oil.generatedHeat - oil.rejectedHeat, 9);
    }
  }
}, 30000);

it('heats the oil only with the bounded impulse work at large steps', () => {
  // With a mobile stator the three equal and opposite shaft impulses must
  // include the stator in the work balance, even on a partial impulse.
  const m = createMultibody({
    links: rotors([100, 0, 20]),
    torqueConverters: [{ ...fluid, ports: ids, thermal: { heatCapacity: 100 } }],
  });
  const old = multibodyEnergy(m).kinetic;
  const power = multibodyTorqueConverterState(m, 'fluid').powerLoss;
  stepMultibody(m, 1);
  const c = multibodyTorqueConverterState(m, 'fluid'),
    loss = old - multibodyEnergy(m).kinetic;
  expect(loss).toBeGreaterThan(0);
  expect(loss).toBeLessThan(power);
  expect(c.thermal!.generatedHeat).toBeCloseTo(loss, 9);
  expect(c.thermal!.temperature).toBeCloseTo(20 + loss / 100, 10);
  expect(c.speeds[0]! + 2 * c.speeds[1]! + 4 * c.speeds[2]!).toBeCloseTo(180, 9);
});

it('replays a rigid thermal assembly at island rates and keeps cooling while disconnected or stalled', () => {
  const scene = createScenario(rig),
    ref = createScenario(rig);
  const state = (s: LoadedScenario) => getTorqueConverterState(s.world, 'fluid');
  const pump = scene.bodies.get('pump')!;
  setBodySolverOptions(scene.world, pump, { additionalSolverIterations: 3 });
  step(scene.world, 1 / 60);
  for (let i = 0; i < 4; i++) step(ref.world, 1 / 240);
  expect(state(scene)).toEqual(state(ref));
  const copy = restoreScenario(snapshotScenario(scene));
  wasm(copy.world, 1 / 60);
  step(scene.world, 1 / 60);
  expect(checksum(copy.world)).toBe(checksum(scene.world));
  const prev = state(scene).thermal!;
  setBodyEnabled(scene.world, pump, false);
  step(scene.world, 0.3);
  const disabled = state(scene);
  expect(disabled.enabled).toBe(false);
  expect(disabled.thermal!.generatedHeat).toBe(prev.generatedHeat);
  expect(disabled.thermal!.temperature).toBeCloseTo(
    22 + (prev.temperature - 22) * Math.exp((-18 * 0.3) / 240),
    9
  );
  const model = createMultibody({ links: rotors([0, 0]), torqueConverters: [fluid] });
  stepMultibody(model, 0.3, undefined, 4);
  const idle = multibodyTorqueConverterState(model, 'fluid').thermal!;
  expect(idle.generatedHeat).toBe(0);
  expect(idle.temperature).toBeCloseTo(22 + 28 * Math.exp((-18 * 0.3) / 240), 9);
});

it('retains oil history across a shared reduced network checkpoint and JSON to YAML conversion', () => {
  const graph = JSON.parse(read('../../examples/reduced-gearbox.json'));
  const network = graph.reduced.shaftNetwork;
  delete network.shaftGearboxes;
  network.torqueConverters = [{ ...fluid, ports: ['input', 'output', { fixed: true }] }];
  graph.reduced.mechanisms[0].model.links[0].speed = 150;
  const scene = loadScenario(JSON.stringify(graph), 'json');
  const s = loadScenario(serializeScenario(scene.scenario, 'yaml'), 'yaml');
  const oil = (a: LoadedScenario) =>
    multibodyShaftNetworkState(a.reduced!.shaftNetwork!).torqueConverters.get('fluid')!.thermal!;
  stepScenarioReduced(s, 1 / 240);
  expect(oil(s).generatedHeat).toBeGreaterThan(0);
  const copy = restoreScenario(snapshotScenario(s));
  stepScenarioReduced(s, 1 / 240);
  stepScenarioReduced(copy, 1 / 240);
  expect(oil(copy)).toEqual(oil(s));
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(s));
});

const neutral = { gear: 0, throttle: 0, brake: 0, steering: 0 };
const vehicle = (s: LoadedScenario) => {
  const c = s.controllers.get('road');
  if (c?.type !== 'wheeled') throw new Error('missing wheeled controller');
  return c.vehicle;
};
it('matches the coupled Chrono car and independent RK4 temperatures while shifting and restarting under load', () => {
  let s = loadScenario(source, 'json');
  const rows = new Map(samples('vehicle').map((r) => [r[0]!, r]));
  const phases = ['neutral', 'engaged', 'releasing', 'selecting', 'synchronizing', 'engaging'];
  const loaded = { ...neutral, gear: 'auto' as const, throttle: 1 };
  for (let i = 1; i <= 210; ++i) {
    if (i === 180) s = restoreScenario(snapshotScenario(s));
    const v = vehicle(s),
      t = applyVehicle(s.world, v, loaded, 0.001);
    (i < 180 ? step : wasm)(s.world, 0.001);
    const row = rows.get(i);
    if (!row) continue;
    const d = t.shaftDrive!,
      b = d.gearbox,
      oil = d.converter.thermal!;
    const data = [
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
      oil.capacityScale,
      oil.generatedHeat,
      oil.temperature,
      ...b.packs!.map((p) => p.temperature),
      oil.gearboxHeat,
      oil.rejectedHeat,
      ...b.packs!.map((p) => p.generatedHeat),
    ];
    expect(data).toHaveLength(row.length);
    data.forEach((x, j) => expect(x).toBeCloseTo(row[j]!, 7));
    expect(oil.storedEnergy + oil.gearboxHeat + oil.rejectedHeat).toBeCloseTo(
      6720 + oil.generatedHeat,
      8
    );
    for (const p of b.packs!)
      expect(p.storedEnergy + p.rejectedHeat).toBeCloseTo(220 + p.generatedHeat, 8);
    rows.delete(i);
  }
  expect(rows.size).toBe(0);
  const v = vehicle(s);
  const current = getVehicleState(v),
    shaft = current.shaftDrive!,
    oil = Array.from(shaft.oil!);
  oil[3]! += 1;
  expect(() => setVehicleState(v, { ...current, shaftDrive: { ...shaft, oil } })).toThrow(
    /oil history/
  );
  expect(getVehicleState(v)).toEqual(current);
}, 30000);

it('solves the insulated two-temperature decay exactly for cold, hot and disconnected oil', () => {
  for (const [temp, flow] of [
    [50, 0.12],
    [0, 0.12],
    [50, 0],
    [50, 84],
    [50, 1e10],
  ] as const) {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(w, { type: 'dynamic', mass: 1000, inertia: [500, 500, 500] });
    const o = JSON.parse(source).controllers[0].options;
    const d = o.shaftDrive;
    d.initialSpeed = 0;
    d.oilCirculation.massFlow = flow;
    d.gearbox.thermal.cooling = 0;
    d.converter.thermal.cooling = 0;
    d.converter.thermal.initialTemperature = temp;
    const v = createVehicle(w, body, o as VehicleOptions);
    const t = applyVehicle(w, v, neutral, 1).shaftDrive!;
    const oil = t.converter.thermal!;
    const inverse = 1 / 240 + 1 / 220,
      energy = ((temp - 26) / inverse) * -Math.expm1(-flow * 2000 * 0.55 * inverse);
    expect(oil.generatedHeat).toBe(0);
    expect(oil.temperature).toBeCloseTo(temp - energy / 240, 8);
    expect(oil.gearboxHeat).toBeCloseTo(energy, 7);
    for (const pack of t.gearbox.packs!) {
      expect(pack.temperature).toBeCloseTo(26 + energy / 220, 8);
      expect(pack.rejectedHeat).toBeCloseTo(-energy / 4, 8);
    }
  }
});

it('validates temperature scaling and rejects bad circuit settings before load application', () => {
  const base = { capacityFactor: fluid.capacityFactor, torqueRatio: fluid.torqueRatio };
  for (const [temperature, k] of [
    [10, 9.6],
    [35, 9.8],
    [130, 10.9],
  ] as const) {
    const report = evaluateTorqueConverter(
      { ...base, thermal: { ...thermal, initialTemperature: temperature } },
      [100, 0, 0]
    );
    expect(report.capacityFactor).toBeCloseTo(k, 12);
    expect(report.flowTorques[0]!).toBeCloseTo(-((100 / k) ** 2), 10);
  }
  for (const capacityScale of [
    [],
    [[0, 1]],
    [
      [0, 1],
      [0, 2],
    ],
    [
      [0, 1],
      [1, 0],
    ],
    [
      [-300, 1],
      [1, 1],
    ],
  ])
    expect(() =>
      evaluateTorqueConverter({ ...base, thermal: { ...thermal, capacityScale } }, [1, 0, 0])
    ).toThrow();
  for (const patch of [
    { massFlow: -1 },
    { specificHeat: 0 },
    { effectiveness: 2 },
    { effectiveness: null },
    { pump: 2 },
  ]) {
    const config = JSON.parse(source);
    Object.assign(config.controllers[0].options.shaftDrive.oilCirculation, patch);
    expect(() => loadScenario(JSON.stringify(config), 'json')).toThrow();
  }
  const missing = JSON.parse(source);
  delete missing.controllers[0].options.shaftDrive.converter.thermal;
  expect(() => loadScenario(JSON.stringify(missing), 'json')).toThrow(/thermal/);
});

it('rolls back rigid and reduced motion if accepted shaft work would overflow oil temperature', () => {
  const bad = { ...fluid, thermal: { heatCapacity: Number.MIN_VALUE } };
  for (const advance of [step, wasm]) {
    const s = createScenario({ ...rig, torqueConverters: [bad] });
    const bytes = snapshotScenario(s);
    expect(() => advance(s.world, 1 / 240)).toThrow(/thermal overflow/);
    expect(snapshotScenario(s)).toEqual(bytes);
  }
  const m = createMultibody({ links: rotors([100, 30]), torqueConverters: [bad] });
  const initial = multibodyTorqueConverterState(m, 'fluid');
  expect(() => stepMultibody(m, 1 / 240)).toThrow(/thermal overflow/);
  expect(multibodyTorqueConverterState(m, 'fluid')).toEqual(initial);
  expect(m.time).toBe(0);
});
