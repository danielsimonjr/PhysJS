import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  addShaftEngine,
  applyTorque,
  checksum,
  createMultibody,
  createScenario,
  createWasmStepper,
  getJointCoordinate,
  getJointReaction,
  getShaftEngineState,
  getTorqueConverterState,
  isSleeping,
  loadScenario,
  multibodyClutchState,
  multibodyShaftEngineState,
  multibodyShaftNetworkState,
  multibodyTorqueConverterState,
  removeJoint,
  removeShaftEngine,
  restoreMultibodyScenes,
  restoreScenario,
  serializeScenario,
  setBodyEnabled,
  setAxisLocks,
  setBodySolverOptions,
  setMultibodyClutch,
  setMultibodyShaftEngine,
  setMultibodyShaftNetworkEngine,
  setShaftEngine,
  sleepBody,
  snapshotMultibodyScenes,
  snapshotScenario,
  step,
  stepMultibody,
  stepScenarioReduced,
  type Scenario,
  type MultibodyLink,
  type ShaftEngineDescriptor,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const source = read('../../examples/shaft-engine.yaml');
const doc = loadScenario(source, 'yaml').scenario;
const reference = read('./fixtures/chrono-shaft-engine.csv')
  .trim()
  .split('\n')
  .slice(1)
  .map((l) => l.split(',').map(Number));
const ids = ['crank', 'turbine', 'block'],
  dt = 1 / 240;
const shafts = ids.map((id, i): MultibodyLink => ({
  id,
  type: 'revolute',
  mass: 1,
  inertia: Array(3).fill([0.28, 4, 1.8][i]!),
}));
const fixed = { fixed: true } as const;
const engine = doc.shaftEngines![0]!;
const { governor, starter: _starter, ...simple } = engine;
const wasm = createWasmStepper();
function controls(i: number) {
  return {
    ignition: i < 384 || i >= 516,
    starter: i < 72 || (i >= 516 && i < 600),
    throttle: i >= 108 && i < 264 ? 0.8 : i >= 264 && i < 312 ? 0.35 : 0,
  };
}
it('matches the two Chrono 10 thermal engine maps on a free block through throttle lift and reapplication', () => {
  const m = createMultibody({
    links: shafts.map((s, i) => ({ ...s, speed: [120, 0, 15][i]! })),
    shaftEngines: [simple],
  });
  for (let i = 0; i < 144; i++) {
    setMultibodyShaftEngine(m, 'diesel', { throttle: i < 48 ? 0.6 : i < 96 ? 0 : 0.35 });
    stepMultibody(m, dt);
    const e = multibodyShaftEngineState(m, 'diesel');
    expect(e.torques[0]! + e.torques[1]!).toBe(0);
    expect(0.28 * m.velocity[0]! + 1.8 * m.velocity[2]!).toBeCloseTo(0.28 * 120 + 1.8 * 15, 9);
    const row = reference.find((r) => !r[0] && r[1] === i + 1);
    if (!row) continue;
    expect(e.relativeSpeed).toBeCloseTo(row[4]! - row[8]!, 9);
    expect(e.positions[0]!).toBeCloseTo(row[3]!, 9);
    expect(e.combustionTorque).toBeCloseTo(row[12]!, 9);
    expect(e.lossTorque).toBeCloseTo(row[13]!, 9);
  }
});

for (const mode of [1, 2])
  it(
    'tracks native converter startup, braking, shutdown, overrun and restart with ' +
      (mode === 1 ? 'fixed' : 'moving') +
      ' stator',
    () => {
      const mount = mode === 1 ? fixed : 'block';
      const m = createMultibody({
        links: shafts,
        shaftEngines: [{ ...engine, ports: ['crank', mount] }],
        torqueConverters: [{ ...doc.torqueConverters![0]!, ports: ['crank', 'turbine', mount] }],
        clutches: [{ ...doc.clutches![0]!, ports: ['crank', mount] }],
      });
      let count = 0;
      for (let i = 0; i < 648; i++) {
        setMultibodyShaftEngine(m, 'diesel', controls(i));
        setMultibodyClutch(m, 'brake', { modulation: i >= 432 && i < 510 ? 1 : 0 });
        stepMultibody(m, dt, [0, -4 * m.velocity[1]!, -8 * m.velocity[2]!]);
        const row = reference.find((r) => r[0] === mode && r[1] === i + 1);
        if (!row) continue;
        count++;
        const e = multibodyShaftEngineState(m, 'diesel'),
          c = multibodyTorqueConverterState(m, 'fluid');
        const close = (k: number, x: number, eps: number) =>
          expect(Math.abs(x - row[k]!)).toBeLessThan(i < 460 ? 1e-7 : eps);
        for (let j = 0; j < 3; j++) {
          close(3 + 2 * j, m.position[j]!, 0.003);
          close(4 + 2 * j, m.velocity[j]!, 0.0084);
          close(15 + j, c.torques[j]!, 0.43);
        }
        expect(+e.running).toBe(row[9]!);
        close(10, e.opening, 0.000032);
        close(12, e.combustionTorque, 0.005);
        close(13, e.lossTorque, 0.0015);
        close(14, e.starterTorque, 0.0061);
        close(18, multibodyClutchState(m, 'brake').torques[0]!, 0.42);
      }
      expect(count).toBeGreaterThan(70);
    },
    30000
  );

it('loads a complete rigid engine without a vehicle controller and replays through both steppers', () => {
  const scene = loadScenario(source, 'yaml'),
    { world, bodies, joints } = scene;
  const crank = joints.get('crank')!;
  expect(scene.controllers.size).toBe(0);
  for (const id of ids) sleepBody(world, bodies.get(id)!);
  let copy: typeof scene | undefined;
  for (let i = 0; i < 51; i++) {
    for (const s of copy ? [scene, copy] : [scene]) {
      for (const [id, k] of [
        ['turbine', 4],
        ['block', 8],
      ] as const) {
        const w = getJointCoordinate(s.world, s.joints.get(id)!).speed;
        applyTorque(s.world, s.bodies.get(id)!, [-k * w]);
      }
      (s === scene ? step : wasm)(s.world, dt);
    }
    expect(isSleeping(world, bodies.get('crank')!)).toBe(false);
    const e = getShaftEngineState(world, 'diesel');
    const row = reference.find((r) => r[0] === 2 && r[1] === i + 1);
    if (row) {
      expect(e.starterTorque).toBeCloseTo(row[14]!, 8);
      expect(e.opening).toBeCloseTo(row[10]!, 8);
      expect(e.speeds[0]!).toBeCloseTo(row[4]!, 8);
      expect(getTorqueConverterState(world, 'fluid').torques[1]!).toBeCloseTo(row[16]!, 8);
    }
    expect(getJointReaction(world, crank, 'shaftEngine').torque[0]!).toBeCloseTo(e.torques[0]!, 9);
    if (i === 31) {
      expect(e.running).toBe(true);
      setShaftEngine(world, 'diesel', { throttle: 0.1 });
      copy = restoreScenario(snapshotScenario(scene));
    }
    if (copy) expect(checksum(copy.world)).toBe(checksum(world));
  }
}, 30000);

function reduced(): Scenario {
  return {
    version: 1,
    world: { dims: 3, gravity: [0, 0, 0] },
    assets: [],
    instances: [],
    reduced: {
      mechanisms: shafts.map((s) => ({ id: s.id, model: { links: [s] } })),
      shaftNetwork: {
        ports: ids.map((id) => ({ id, scene: id, link: id })),
        shaftEngines: [engine],
        torqueConverters: doc.torqueConverters!,
        clutches: doc.clutches!,
      },
    },
  };
}
it('keeps intake history, command, latch, clutch and signed shaft loads across JSON, YAML and coupled restore', () => {
  const start = loadScenario(serializeScenario(reduced(), 'json'), 'json');
  const network = start.reduced!.shaftNetwork!;
  const trees = [...start.reduced!.mechanisms.values()];
  for (let i = 0; i < 32; i++) stepScenarioReduced(start, dt);
  setMultibodyShaftNetworkEngine(network, 'diesel', { throttle: 0.93, starter: false });
  stepScenarioReduced(start, dt);
  const state = multibodyShaftNetworkState(network);
  const e = state.shaftEngines.get('diesel')!;
  expect(e.running).toBe(true);
  expect(e.opening).toBeGreaterThan(0);
  expect(e.opening).toBeLessThan(0.93);
  expect([...state.torques.values()].reduce((sum, x) => sum + x, 0)).toBeCloseTo(0, 10);
  const packet = snapshotMultibodyScenes(trees, { shaftNetwork: network });
  const saved = snapshotScenario(start);
  const other = restoreScenario(saved);
  expect(multibodyShaftNetworkState(other.reduced!.shaftNetwork!)).toEqual(state);
  const yaml = loadScenario(serializeScenario(reduced(), 'yaml'), 'yaml');
  restoreMultibodyScenes([...yaml.reduced!.mechanisms.values()], packet, {
    shaftNetwork: yaml.reduced!.shaftNetwork!,
  });
  for (const scene of [start, other, yaml]) stepScenarioReduced(scene, dt);
  for (const scene of [other, yaml])
    expect(multibodyShaftNetworkState(scene.reduced!.shaftNetwork!)).toEqual(
      multibodyShaftNetworkState(network)
    );
  expect(new Uint8Array(snapshotScenario(other))).toEqual(new Uint8Array(snapshotScenario(start)));
  const now = new Uint8Array(snapshotScenario(start));
  const broken = decodeEnvelope(packet) as { reduced: { values: unknown[] } };
  const command = broken.reduced.values.findIndex(
    (v) => !!v && typeof v === 'object' && 'throttle' in v
  );
  (broken.reduced.values[command + 1] as Float64Array)[1] = 2;
  expect(() =>
    restoreMultibodyScenes(trees, encodeEnvelope(broken), { shaftNetwork: network })
  ).toThrow(/engine/);
  expect(new Uint8Array(snapshotScenario(start))).toEqual(now);
}, 30000);

it('isolates crank reactions across engines, suspension of a disabled block, substeps and shaft removal', () => {
  const { world, bodies, joints } = createScenario(doc);
  const crank = joints.get('crank')!,
    block = bodies.get('block')!;
  addShaftEngine(world, { ...simple, id: 'secondary', ports: [crank, fixed], throttle: 0.4 });
  setBodySolverOptions(world, block, { additionalSolverIterations: 1 });
  step(world, dt);
  const aux = getShaftEngineState(world, 'secondary'),
    main = getShaftEngineState(world, 'diesel');
  expect(aux.speeds[0]).toBe(main.speeds[0]!);
  expect(main.starterTorque).toBeLessThan(90);
  expect(getJointReaction(world, crank, 'shaftEngine').torque[0]!).toBeCloseTo(
    aux.torques[0]! + main.torques[0]!,
    9
  );
  removeShaftEngine(world, 'secondary');
  expect(getJointReaction(world, crank, 'shaftEngine').torque[0]!).toBeCloseTo(main.torques[0]!, 9);
  setBodyEnabled(world, block, false);
  step(world, dt);
  expect(getShaftEngineState(world, 'diesel')).toMatchObject({
    enabled: false,
    starterTorque: 0,
    lossTorque: 0,
    opening: main.opening,
  });
  setBodyEnabled(world, block, true);
  removeJoint(world, crank);
  expect(() => getShaftEngineState(world, 'diesel')).toThrow(/unknown/);
});

it('handles firing hysteresis, overspeed fuel cut, hard stops and both directions of dissipative drag', () => {
  const make = (w: number, s: ShaftEngineDescriptor, limits?: number[]) =>
    createMultibody({
      links: [{ ...shafts[0]!, speed: w, ...(limits && { limits }) }],
      shaftEngines: [{ ...s, ports: ['crank', fixed] }],
    });
  const m = make(25, {
    ...engine,
    starter: false,
    governor: { ...governor!, cutoffSpeed: 180 },
    throttle: 0.7,
  });
  const sample = (w: number) => {
    m.velocity[0] = w;
    stepMultibody(m, dt);
    return multibodyShaftEngineState(m, 'diesel');
  };
  expect(sample(25).running).toBe(false);
  expect(sample(26).combustionTorque).toBeGreaterThan(0);
  expect(sample(20).running).toBe(true);
  expect(sample(11).running).toBe(false);
  expect(sample(20).running).toBe(false);
  expect(sample(180).combustionTorque).toBe(0);
  expect(sample(179).combustionTorque).toBeGreaterThan(0);
  setMultibodyShaftEngine(m, 'diesel', { ignition: false });
  expect(sample(50).combustionTorque).toBe(0);
  for (const speed of [-3, 3]) {
    const drag = make(speed, {
      ...simple,
      ignition: false,
      lossCurve: [
        [0, 0],
        [1, -1e7],
      ],
    });
    stepMultibody(drag, 0.1);
    expect(drag.velocity[0]!).toBeCloseTo(0, 8);
    expect(multibodyShaftEngineState(drag, 'diesel').lossTorque).toBeCloseTo(
      (-speed * 0.28) / 0.1,
      8
    );
  }
  const stop = make(0, { ...simple, throttle: 1 }, [-1, 0]);
  stepMultibody(stop, dt);
  expect(stop.velocity[0]!).toBeCloseTo(0, 10);
  expect(stop.limitImpulse[0]!).toBeCloseTo(-100 * dt, 10);
});

it('rejects bad maps, commands and governor settings and rolls back failed rigid and reduced steps', () => {
  for (const invalid of [
    { throttle: 2 },
    { starter: true, governor: undefined },
    { governor: { ...governor, stallSpeed: 28 } },
    {
      lossCurve: [
        [0, 0],
        [1, 2],
      ],
    },
    {
      torqueCurve: [
        [0, 2],
        [0, 3],
      ],
    },
    { ports: [fixed, 'block'] },
    { ports: ['crank', 'crank'] },
    { governor: { ...governor, extra: true } },
  ]) {
    expect(() =>
      createScenario({ ...doc, shaftEngines: [{ ...engine, ...invalid } as ShaftEngineDescriptor] })
    ).toThrow();
  }
  const { world } = createScenario(doc);
  const before = checksum(world);
  expect(() => setShaftEngine(world, 'diesel', { throttle: NaN, ignition: false })).toThrow();
  expect(checksum(world)).toBe(before);
  const huge = {
    ...simple,
    id: 'broken',
    throttle: 1,
    torqueCurve: [
      [0, Number.MAX_VALUE],
      [10, 0],
    ],
  };
  const fail = createScenario({ ...doc, shaftEngines: [engine, huge] });
  const hash = checksum(fail.world);
  expect(() => step(fail.world, 2)).toThrow();
  expect(checksum(fail.world)).toBe(hash);
  const m = createMultibody({ links: shafts, shaftEngines: [engine, huge] });
  expect(() => stepMultibody(m, 2)).toThrow();
  expect(m.time).toBe(0);
  expect(multibodyShaftEngineState(m, 'diesel').starterTorque).toBe(0);
});

it('retains the starter couple at locked bearings without inventing drag', () => {
  const { world, bodies, joints } = createScenario(doc);
  for (const id of ['crank', 'block']) setAxisLocks(world, bodies.get(id)!, { rotation: true });
  step(world, dt);
  const e = getShaftEngineState(world, 'diesel');
  expect(e.relativeSpeed).toBe(0);
  expect(e.starterTorque).toBe(90);
  expect(e.lossTorque).toBe(0);
  expect(e.torques).toEqual([90, -90]);
  expect(getJointReaction(world, joints.get('block')!, 'shaftEngine').torque).toEqual([-90]);
});
