import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  applyVehicle,
  checksum,
  createMultibody,
  createScenario,
  createWasmStepper,
  getShaftGearboxState,
  getVehicleState,
  loadScenario,
  multibodyEnergy,
  multibodyShaftGearboxState,
  multibodyShaftNetworkState,
  restoreMultibodyScenes,
  restoreScenario,
  serializeScenario,
  setBodyEnabled,
  setBodySolverOptions,
  setMultibodyShaftEngine,
  setMultibodyShaftGearbox,
  setVehicleState,
  snapshotMultibodyScenes,
  snapshotScenario,
  step,
  stepMultibody,
  stepScenarioReduced,
  type LoadedScenario,
  type MultibodyLink,
  type ShaftGearboxDescriptor,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const doc = loadScenario(read('../../examples/thermal-gearbox.yaml'), 'yaml').scenario;
const box = doc.shaftGearboxes![0]!,
  thermal = box.thermal!,
  dt = 1 / 120;
const wasm = createWasmStepper();
const samples = read('./fixtures/chrono-thermal-gearbox.csv')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
const phases = ['neutral', 'engaged', 'releasing', 'selecting', 'synchronizing', 'engaging'];

function rotor(id: string, j: number, speed = 0): MultibodyLink {
  return { id, type: 'revolute', mass: 1, inertia: [j, j, j], speed };
}
function manual(i: number) {
  return i < 16 ? 1 : i < 90 ? 2 : i < 107 ? 0 : i < 228 ? -1 : i < 260 ? 0 : 1;
}

it('matches native Chrono idlers with an independent heat balance across reversal and loaded automatic shifts', () => {
  for (const auto of [false, true]) {
    const reference = new Map(samples.filter((r) => !!r[0] === auto).map((r) => [r[1]!, r]));
    expect(reference.size).toBeGreaterThan(15);
    const model = createMultibody({
      links: [rotor('input', 0.22, auto ? 0 : 105), rotor('output', 3.4676, auto ? 0 : 30)],
      shaftGearboxes: [{ ...box, selector: auto ? 'auto' : 1 }],
      shaftEngines: doc.shaftEngines!,
    });
    for (let i = 0; i < (auto ? 720 : 320); i++) {
      const [u, v] = model.velocity;
      const p = auto ? -0.04 * u! : i < 90 ? 12 : i < 107 ? 0 : i < 228 ? 35 : 5;
      const q = auto ? -0.45 * v! - (i >= 390 && i < 600 ? 105 : 0) : -0.3 * v!;
      setMultibodyShaftEngine(model, 'motor', { throttle: auto && i < 390 ? 1 : 0 });
      setMultibodyShaftGearbox(model, 'box', auto ? 'auto' : manual(i));
      stepMultibody(model, dt, [p, q]);
      const r = reference.get(i + 1);
      if (!r) continue;
      const b = multibodyShaftGearboxState(model, 'box');
      const packs = b.packs!;
      expect(packs.map((t) => t.gear)).toEqual([1, 2, 3, -1]);
      const measured = [
        b.gear,
        phases.indexOf(b.phase),
        b.capacity,
        ...b.speeds.slice(0, 2),
        b.torques[0]!,
        b.slipWork,
        b.nominalCapacity!,
        ...packs.flatMap((t) => [t.temperature, t.wear, t.generatedHeat]),
      ];
      expect(measured).toHaveLength(r.length - 2);
      measured.forEach((x, j) => expect(x).toBeCloseTo(r[j + 2]!, 8));
      for (const t of packs)
        expect(t.storedEnergy + t.rejectedHeat).toBeCloseTo(120 + t.generatedHeat, 8);
      expect(packs.reduce((sum, t) => sum + t.generatedHeat, 0)).toBeCloseTo(b.slipWork, 8);
      reference.delete(i + 1);
    }
    expect(reference.size).toBe(0);
  }
}, 30000);

it('converts exactly the isolated slip loss to heat, cools neutral packs and keeps worn gears open', () => {
  const model = createMultibody({
    links: [rotor('input', 1, 12), rotor('output', 1)],
    shaftGearboxes: [
      {
        id: 'box',
        ports: box.ports,
        gears: [1, 0.5],
        torqueLimit: 100,
        synchronizerTorque: 80,
        thermal: {
          heatCapacity: 2,
          cooling: 4,
          fade: { start: 21, end: 30, minimumFactor: 0.3 },
          wearEnergy: 36,
        },
      },
    ],
  });
  const before = multibodyEnergy(model).kinetic;
  const state = () => multibodyShaftGearboxState(model, 'box');
  stepMultibody(model, 0.1);
  const locked = state(),
    loss = before - multibodyEnergy(model).kinetic;
  expect(loss).toBeCloseTo(36, 10);
  expect(locked.capacity).toBe(100);
  const hot = locked.packs![0]!;
  expect(hot.generatedHeat).toBeCloseTo(loss, 10);
  expect(hot.temperature).toBeCloseTo(20 + (loss / 0.4) * (1 - Math.exp(-0.2)), 10);
  expect(hot.availableLimits).toEqual([0, 0]);
  expect(hot.wear).toBe(1);
  stepMultibody(model, 0.1, [50, 0]);
  expect(state().capacity).toBe(0);
  expect(state().torques[0]).toBe(0);
  setMultibodyShaftGearbox(model, 'box', 0);
  stepMultibody(model, 0.2);
  expect(state().packs![0]!.temperature).toBeCloseTo(
    20 + (hot.temperature - 20) * Math.exp(-0.6),
    10
  );
  setMultibodyShaftGearbox(model, 'box', 2);
  stepMultibody(model, 0.02);
  const second = state();
  expect(second.gear).toBe(2);
  expect(second.capacity).toBe(80);
  expect(second.packs![1]!.generatedHeat).toBeGreaterThan(0);
  expect(second.packs![0]!.availableSynchronizerTorque).toBe(0);
});

function spinning(gearbox = box) {
  return createScenario({
    ...doc,
    instances: doc.instances.map((x) => (x.id === 'input' ? { ...x, angularVelocity: [175] } : x)),
    shaftGearboxes: [gearbox],
  });
}

it('replays hot packs through TS, Wasm and local rates and cools a disconnected bearing once', () => {
  const a = spinning(),
    ref = spinning();
  setBodySolverOptions(a.world, a.bodies.get('input')!, { additionalSolverIterations: 3 });
  step(a.world, 4 * dt);
  for (let j = 0; j < 4; j++) step(ref.world, dt);
  const state = (s: LoadedScenario) => getShaftGearboxState(s.world, 'box');
  const hot = state(a);
  expect(hot.packs![0]!.temperature).toBeGreaterThan(31);
  expect(hot.packs).toEqual(state(ref).packs);
  const b = restoreScenario(snapshotScenario(a));
  expect(state(b)).toEqual(hot);
  step(a.world, dt);
  wasm(b.world, dt);
  expect(checksum(a.world)).toBe(checksum(b.world));
  const live = state(a);
  setBodyEnabled(a.world, a.bodies.get('output')!, false);
  step(a.world, 0.75);
  const disabled = state(a);
  expect(disabled.phaseTime).toBe(live.phaseTime);
  for (const [i, t] of disabled.packs!.entries()) {
    const prev = live.packs![i]!;
    expect(t.generatedHeat).toBe(prev.generatedHeat);
    expect(t.temperature).toBeCloseTo(22 + (prev.temperature - 22) * Math.exp(-0.2), 10);
    expect(t.availableLimits).toEqual([0, 0]);
  }
  expect(disabled.packs![0]!.capacityFactor).toBeGreaterThan(live.packs![0]!.capacityFactor);
});

it('preserves pack identity across shared mechanisms and rejects impossible checkpoint heat atomically', () => {
  const source = JSON.parse(read('../../examples/reduced-gearbox.json'));
  source.reduced.shaftNetwork.shaftGearboxes[0].thermal = thermal;
  source.reduced.mechanisms[0].model.links[0].speed = 180;
  const a = loadScenario(JSON.stringify(source), 'json');
  const b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const network = (s: LoadedScenario) => s.reduced!.shaftNetwork!;
  const trees = (s: LoadedScenario) => [...s.reduced!.mechanisms.values()];
  const state = (s: LoadedScenario) =>
    multibodyShaftNetworkState(network(s)).shaftGearboxes.get('box')!;
  stepScenarioReduced(a, dt);
  expect(state(a).packs![0]!.generatedHeat).toBeGreaterThan(0);
  const packet = snapshotMultibodyScenes(trees(a), { shaftNetwork: network(a) });
  restoreMultibodyScenes(trees(b), packet, { shaftNetwork: network(b) });
  stepScenarioReduced(a, dt);
  stepScenarioReduced(b, dt);
  expect(state(b)).toEqual(state(a));
  const saved = snapshotScenario(b);
  const bad = decodeEnvelope(packet) as { reduced: { values: unknown[] } };
  const history = bad.reduced.values.find(
    (x) => x instanceof Float64Array && x.length === 20
  ) as Float64Array;
  history[8]! += 1;
  expect(() =>
    restoreMultibodyScenes(trees(b), encodeEnvelope(bad), { shaftNetwork: network(b) })
  ).toThrow(/pack history/);
  expect(snapshotScenario(b)).toEqual(saved);
});

it('feeds pack fade back into a loaded wheel driveline and validates its live history', () => {
  const source = JSON.parse(read('../../examples/vehicle-shafts.json'));
  source.controllers[0].options.shaftDrive.gearbox.thermal = thermal;
  const s = loadScenario(JSON.stringify(source), 'json');
  const vehicle = (scene: LoadedScenario) => {
    const c = scene.controllers.get('road');
    if (c?.type !== 'wheeled') throw new Error('expected road car');
    return c.vehicle;
  };
  const v = vehicle(s),
    initial = getVehicleState(v);
  setVehicleState(v, { ...initial, shaftDrive: { ...initial.shaftDrive!, speeds: [220, 210, 0] } });
  function advance(scene: LoadedScenario, advanceWorld = step) {
    const t = applyVehicle(
      scene.world,
      vehicle(scene),
      { gear: 1, steering: 0, brake: 0, throttle: 1 },
      0.004
    );
    advanceWorld(scene.world, 0.004);
    return t.shaftDrive!.gearbox;
  }
  const cold = advance(s);
  expect(cold.capacity).toBeCloseTo(280 * 0.98, 10);
  const warm = advance(s),
    saved = getVehicleState(v);
  expect(warm.packs![0]!.temperature).toBeGreaterThan(31);
  const history = Array.from(saved.shaftDrive!.gearbox);
  history[6]! += 20;
  expect(() =>
    setVehicleState(v, { ...saved, shaftDrive: { ...saved.shaftDrive!, gearbox: history } })
  ).toThrow(/slip work/);
  expect(getVehicleState(v)).toEqual(saved);
  const copy = restoreScenario(snapshotScenario(s));
  const next = advance(s);
  // A capacity below the wear-only limit demonstrates reversible fade.
  expect(next.capacity).toBeLessThan(280 * (1 - warm.packs![0]!.wear));
  expect(next.capacity).toBeCloseTo(warm.packs![0]!.availableLimits[1], 10);
  expect(advance(copy, wasm)).toEqual(next);
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(s));
});

it('rejects unphysical calibrations and rolls back overflowing heat in both solvers', () => {
  for (const option of [
    { heatCapacity: 0 },
    { ...thermal, wearEnergy: -1 },
    { ...thermal, fade: { start: 10, end: 5, minimumFactor: 1 } },
    { ...thermal, heating: 1 },
  ])
    expect(() => spinning({ ...box, thermal: option } as ShaftGearboxDescriptor)).toThrow();
  const bad = { ...box, thermal: { heatCapacity: Number.MIN_VALUE } };
  const s = spinning(bad);
  const before = snapshotScenario(s);
  expect(() => step(s.world, dt)).toThrow(/thermal overflow/);
  expect(snapshotScenario(s)).toEqual(before);
  const model = createMultibody({
    links: [rotor('input', 1, 150), rotor('output', 1)],
    shaftGearboxes: [bad],
  });
  const initial = multibodyShaftGearboxState(model, 'box');
  expect(() => stepMultibody(model, dt)).toThrow(/thermal overflow/);
  expect(multibodyShaftGearboxState(model, 'box')).toEqual(initial);
  expect(model.time).toBe(0);
});
