import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  addShaftGearbox,
  addBody,
  addJoint,
  createWorld,
  applyTorque,
  checksum,
  createMultibody,
  createScenario,
  createWasmStepper,
  getJointReaction,
  getShaftGearboxState,
  loadScenario,
  multibodyClutchState,
  multibodyEnergy,
  multibodyShaftGearboxState,
  multibodyShaftNetworkState,
  multibodyTorqueConverterState,
  removeJoint,
  removeShaftGearbox,
  restoreMultibodyScenes,
  restoreScenario,
  serializeScenario,
  setBodyEnabled,
  setBodySolverOptions,
  setMultibodyShaftEngine,
  setMultibodyShaftGearbox,
  setMultibodyShaftNetworkGearbox,
  setShaftGearbox,
  snapshotMultibodyScenes,
  snapshotScenario,
  step,
  stepMultibody,
  stepScenarioReduced,
  type MultibodyLink,
  type ShaftGearboxDescriptor,
  type ShaftGearboxState,
  type LoadedScenario,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const doc = loadScenario(read('../../examples/shaft-gearbox.yaml'), 'yaml').scenario;
const json = read('../../examples/reduced-gearbox.json');
const rows = read('./fixtures/chrono-shaft-gearbox.csv')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));
const box = doc.shaftGearboxes![0]!,
  dt = 1 / 120;
const fixed = { fixed: true } as const;
const wasm = createWasmStepper();
const phases = [
  'neutral',
  'engaged',
  'releasing',
  'selecting',
  'synchronizing',
  'engaging',
] as const;
function rotor(id: string, j: number, speed = 0): MultibodyLink {
  return { id, type: 'revolute', mass: 1, inertia: [j, j, j], speed };
}
function command(i: number) {
  return i < 16 ? 1 : i < 90 ? 2 : i < 107 ? 0 : i < 228 ? -1 : i < 260 ? 0 : 1;
}

function check(b: ShaftGearboxState, row: number[]) {
  expect(b.gear).toBe(row[6]!);
  expect(b.target).toBe(row[7]!);
  expect(b.phase).toBe(phases[row[8]!]!);
  expect(b.shiftCount).toBe(row[9]!);
  expect(b.capacity).toBeCloseTo(row[10]!, 10);
  for (const [i, x] of [
    ...b.positions.slice(0, 2),
    ...b.speeds.slice(0, 2),
    ...b.torques,
    b.slipWork,
  ].entries()) {
    expect(x).toBeCloseTo(row[11 + i]!, 8);
  }
  expect(Math.abs(b.torques[0]!)).toBeLessThanOrEqual(b.capacity + 1e-9);
  expect(b.torques.reduce((a, x) => a + x, 0)).toBeCloseTo(0, 10);
}

for (const automatic of [false, true]) {
  it(
    'matches the native Chrono four-idler rig during ' +
      (automatic ? 'loaded upshifts and downshifts' : 'manual shifts, neutral and reversal'),
    () => {
      const samples = rows.filter((r) => !!r[0] === automatic);
      expect(samples.length).toBeGreaterThan(40);
      const reflected = 0.04 * [...box.gears, -box.reverseRatio!].reduce((a, g) => a + g * g, 0);
      const m = createMultibody({
        links: [
          rotor('input', 0.22, automatic ? 0 : 105),
          rotor('output', 2.4 + reflected, automatic ? 0 : 30),
        ],
        shaftGearboxes: [{ ...box, selector: automatic ? 'auto' : 1 }],
        shaftEngines: doc.shaftEngines!,
      });
      for (let i = 0; i < (automatic ? 720 : 320); i++) {
        const u = m.velocity[0]!,
          v = m.velocity[1]!;
        const p = automatic ? -0.04 * u : i < 90 ? 12 : i < 107 ? 0 : i < 228 ? 35 : 5;
        const q = automatic ? -0.45 * v - (i >= 390 && i < 600 ? 105 : 0) : -0.3 * v;
        setMultibodyShaftGearbox(m, 'box', automatic ? 'auto' : command(i));
        setMultibodyShaftEngine(m, 'motor', { throttle: automatic && i < 390 ? 1 : 0 });
        stepMultibody(m, dt, [p, q]);
        const row = samples.find((r) => r[1] === i + 1);
        if (!row) continue;
        const b = multibodyShaftGearboxState(m, 'box');
        check(b, row);
        // Undo the output inertia reduction to compare raw physical housing reactions.
        const accel = (b.speeds[1]! - v) / dt;
        const caseCorrection =
          0.04 * [...box.gears, -box.reverseRatio!].reduce((a, g) => a + g * (1 - g), 0);
        expect(b.torques[1]! - reflected * accel).toBeCloseTo(row[20]!, 8);
        expect(b.torques[2]! - caseCorrection * accel).toBeCloseTo(row[21]!, 8);
      }
    },
    30000
  );
}

it('matches native rigid upshift phases across a sync checkpoint and a Wasm handoff', () => {
  const scene = createScenario(doc);
  let copy: LoadedScenario | undefined;
  for (let i = 0; i < 108; i++) {
    for (const s of copy ? [scene, copy] : [scene]) {
      const b = getShaftGearboxState(s.world, 'box');
      applyTorque(s.world, s.bodies.get('input')!, [-0.04 * b.speeds[0]!]);
      applyTorque(s.world, s.bodies.get('output')!, [-0.45 * b.speeds[1]!]);
      (s === scene ? step : wasm)(s.world, dt);
    }
    const b = getShaftGearboxState(scene.world, 'box');
    const row = rows.find((r) => r[0] === 1 && r[1] === i + 1);
    if (row) check(b, row);
    expect(
      getJointReaction(scene.world, scene.joints.get('output')!, 'shaftGearbox').torque[0]!
    ).toBeCloseTo(b.torques[1]!, 9);
    if (i === 87) {
      expect(b.phase).toBe('synchronizing');
      copy = restoreScenario(snapshotScenario(scene));
    }
    if (copy) expect(checksum(copy.world)).toBe(checksum(scene.world));
  }
}, 30000);

it('matches free-case effective inertia, momentum and dissipated energy in direct, reduction and reverse', () => {
  for (const g of [1, 2, -3]) {
    const coords = ['input', 'output', 'case'];
    const inertia = [1, 2, 4],
      rates = [11, -7, 2],
      j = [1, -g, g - 1];
    const m = createMultibody({
      links: coords.map((name, i) => rotor(name, inertia[i]!, rates[i]!)),
      shaftGearboxes: [
        {
          id: 'b',
          ports: coords,
          gears: [Math.abs(g)],
          reverseRatio: 3,
          selector: g > 0 ? 1 : -1,
          torqueLimit: 160,
          synchronizerTorque: 20,
        },
      ],
    });
    const before = multibodyEnergy(m).kinetic;
    const slip = j.reduce((a, v, i) => a + v * rates[i]!, 0),
      mobility = j.reduce((a, v, i) => a + (v * v) / inertia[i]!, 0);
    stepMultibody(m, 0.1);
    const b = multibodyShaftGearboxState(m, 'b');
    for (const [i, p] of b.impulses.entries()) {
      expect(p).toBeCloseTo((-j[i]! * slip) / mobility, 10);
      expect(m.velocity[i]!).toBeCloseTo(rates[i]! + p / inertia[i]!, 10);
    }
    expect(b.slipSpeed).toBeCloseTo(0, 10);
    expect(b.impulses.reduce((s, v) => s + v, 0)).toBeCloseTo(0, 11);
    expect(b.slipWork).toBeCloseTo((0.5 * slip ** 2) / mobility, 10);
    expect(before - multibodyEnergy(m).kinetic).toBeCloseTo(b.slipWork, 10);
    for (const advance of [step, wasm]) {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const ground = addBody(world, { type: 'static' });
      const ports = rates.map((rate, i) => {
        const value = inertia[i]!;
        const body = addBody(world, {
          type: 'dynamic',
          mass: 1,
          inertia: [value, value, value],
          angularVelocity: [0, 0, rate],
        });
        return addJoint(world, {
          type: 'hinge',
          axis: [0, 0, 1],
          anchorA: [0, 0, 0],
          bodyA: ground,
          bodyB: body,
          continuousAngle: true,
        });
      });
      addShaftGearbox(world, {
        id: 'b',
        ports,
        gears: [Math.abs(g)],
        reverseRatio: 3,
        selector: g > 0 ? 1 : -1,
        torqueLimit: 160,
        synchronizerTorque: 20,
      });
      advance(world, 0.1);
      const physical = getShaftGearboxState(world, 'b');
      for (const [i, p] of physical.impulses.entries()) {
        expect(p).toBeCloseTo(b.impulses[i]!, 10);
        expect(physical.speeds[i]!).toBeCloseTo(b.speeds[i]!, 10);
        expect(getJointReaction(world, ports[i]!, 'shaftGearbox').torque[2]!).toBeCloseTo(
          p / 0.1,
          10
        );
      }
      expect(physical.slipWork).toBeCloseTo(b.slipWork, 10);
    }
  }
});

it('transmits converter stall torque through a reduction and a simultaneous brake or joint stop', () => {
  for (const stop of [true, false]) {
    const output = rotor('output', 2);
    const m = createMultibody({
      links: [
        rotor('pump', 1, 100),
        rotor('input', 1),
        stop ? { ...output, limits: [-1, 0] } : output,
      ],
      shaftGearboxes: [{ ...box, torqueLimit: 250 }],
      clutches: stop ? [] : [{ id: 'brake', ports: ['output', fixed], torqueLimit: 900 }],
      torqueConverters: [
        {
          id: 'fluid',
          ports: ['pump', 'input', fixed],
          capacityFactor: [
            [0, 10],
            [1, 20],
          ],
          torqueRatio: [
            [0, 2],
            [1, 1],
          ],
        },
      ],
    });
    stepMultibody(m, dt);
    expect(multibodyTorqueConverterState(m, 'fluid').torques[1]!).toBeCloseTo(200, 9);
    const b = multibodyShaftGearboxState(m, 'box');
    expect(b.torques[0]!).toBeCloseTo(-200, 9);
    expect(b.torques[1]!).toBeCloseTo(700, 9);
    expect(
      stop ? m.limitImpulse[2]! / dt : multibodyClutchState(m, 'brake').torques[0]!
    ).toBeCloseTo(-700, 9);
    expect(m.velocity[2]!).toBeCloseTo(0, 9);
  }
});

it('holds the old reduction at an exact threshold and waits for residence time and actual synchronization', () => {
  const m = createMultibody({
    links: [rotor('input', 1, 60), rotor('output', 2, 60 / 3.5)],
    shaftGearboxes: [{ ...box, minimumHold: 2 * dt, synchronizerTorque: 5 }],
  });
  const sample = () => {
    stepMultibody(m, dt);
    return multibodyShaftGearboxState(m, 'box');
  };
  expect(sample().gear).toBe(1);
  expect(sample().phase).toBe('engaged');
  m.velocity.set([55, 55 / 3.5]);
  expect(sample().phase).toBe('engaged');
  m.velocity.set([56, 56 / 3.5]);
  expect(sample().phase).toBe('releasing');
  for (let i = 0; i < 55; i++) stepMultibody(m, dt, [50, 0]);
  const sync = multibodyShaftGearboxState(m, 'box');
  expect(sync.phase).toBe('synchronizing');
  expect(sync.torques[0]!).toBeCloseTo(-5, 9);
  expect(sync.slipSpeed).toBeGreaterThan(20);
  setMultibodyShaftGearbox(m, 'box', 0);
  expect(sample()).toMatchObject({ gear: 0, target: 0, phase: 'neutral', capacity: 0 });
  setMultibodyShaftGearbox(m, 'box', -1);
  expect(sample()).toMatchObject({ phase: 'selecting', target: -1 });
  setMultibodyShaftGearbox(m, 'box', 1);
  expect(sample()).toMatchObject({ phase: 'selecting', target: 1 });
});

const network = (s: LoadedScenario) => s.reduced!.shaftNetwork!;
const trees = (s: LoadedScenario) => [...s.reduced!.mechanisms.values()];
const state = (s: LoadedScenario) =>
  multibodyShaftNetworkState(network(s)).shaftGearboxes.get('box')!;
it('replays all pressure phases in JSON and YAML shared shaft networks and rejects corrupt history atomically', () => {
  const scene = loadScenario(json, 'json');
  const copy = loadScenario(serializeScenario(scene.scenario, 'yaml'), 'yaml');
  const seen = new Set<string>();
  for (let i = 0; i < 48; i++) {
    if (i === 15) setMultibodyShaftNetworkGearbox(network(scene), 'box', 2);
    stepScenarioReduced(scene, dt);
    const b = state(scene);
    if (seen.has(b.phase)) continue;
    seen.add(b.phase);
    const trial = restoreScenario(snapshotScenario(scene));
    const packet = snapshotMultibodyScenes(trees(scene), { shaftNetwork: network(scene) });
    restoreMultibodyScenes(trees(copy), packet, { shaftNetwork: network(copy) });
    expect(state(trial)).toEqual(b);
    expect(state(copy)).toEqual(b);
    stepScenarioReduced(copy, dt);
    stepScenarioReduced(trial, dt);
    expect(state(copy)).toEqual(state(trial));
    if (b.phase === 'synchronizing') {
      const bytes = new Uint8Array(snapshotScenario(copy));
      const broken = decodeEnvelope(packet) as { reduced: { values: unknown[] } };
      const history = broken.reduced.values.find(
        (x) => x instanceof Float64Array && x.length === 7
      ) as Float64Array;
      history[2] = 19;
      expect(() =>
        restoreMultibodyScenes(trees(copy), encodeEnvelope(broken), { shaftNetwork: network(copy) })
      ).toThrow(/history/);
      expect(new Uint8Array(snapshotScenario(copy))).toEqual(bytes);
    }
  }
  expect([...seen]).toEqual(['engaged', 'releasing', 'selecting', 'synchronizing', 'engaging']);
}, 30000);

it('isolates shared bearing loads through disabled shafts, release, removal and island substeps', () => {
  const { world, bodies, joints } = createScenario(doc);
  const a = joints.get('input')!,
    b = joints.get('output')!;
  addShaftGearbox(world, {
    ...box,
    id: 'extra',
    ports: [a, b, fixed],
    selector: 1,
    torqueLimit: 2,
    synchronizerTorque: 1,
  });
  setBodySolverOptions(world, bodies.get('output')!, { additionalSolverIterations: 3 });
  step(world, dt);
  const first = getShaftGearboxState(world, 'box');
  expect(first.phaseTime).toBeCloseTo(dt, 12);
  removeShaftGearbox(world, 'extra');
  expect(getJointReaction(world, a, 'shaftGearbox').torque[0]!).toBeCloseTo(first.torques[0]!, 9);
  setShaftGearbox(world, 'box', 2);
  step(world, dt);
  const releasing = getShaftGearboxState(world, 'box');
  const out = bodies.get('output')!;
  setBodyEnabled(world, out, false);
  step(world, dt);
  expect(getShaftGearboxState(world, 'box')).toMatchObject({
    enabled: false,
    phaseTime: releasing.phaseTime,
    capacity: 0,
    torques: [0, 0, 0],
  });
  setBodyEnabled(world, out, true);
  step(world, dt);
  expect(getShaftGearboxState(world, 'box').phaseTime).toBeGreaterThan(releasing.phaseTime);
  removeJoint(world, b);
  expect(() => getShaftGearboxState(world, 'box')).toThrow(/unknown/);
});

it('validates ratios, shift hysteresis, selectors and bounds and rolls back overflow', () => {
  for (const invalid of [
    { gears: [] },
    { gears: [2, 2] },
    {
      gears: [3, 2, 1.5],
      shiftBands: [
        [0, 60],
        [41, 70],
        [50, 120],
      ],
    },
    { reverseRatio: -1 },
    { ports: [fixed, 'output', 'input'] },
    { selector: 1.1 },
    { selector: 4 },
    { selector: 'auto', shiftBands: undefined },
    { neutralTime: -1 },
    { synchronizerTorque: 0 },
    { synchronizerTorque: 161 },
    { syncTolerance: NaN },
    { gear: 2 },
  ]) {
    expect(() =>
      createScenario({ ...doc, shaftGearboxes: [{ ...box, ...invalid } as ShaftGearboxDescriptor] })
    ).toThrow();
  }
  const { world } = createScenario(doc);
  const hash = checksum(world);
  expect(() => setShaftGearbox(world, 'box', 5)).toThrow(/selector/);
  expect(checksum(world)).toBe(hash);
  const broken = { ...box, id: 'huge', torqueLimit: Number.MAX_VALUE };
  const fail = createScenario({ ...doc, shaftGearboxes: [box, broken] });
  const before = checksum(fail.world);
  expect(() => step(fail.world, 1)).toThrow();
  expect(checksum(fail.world)).toBe(before);
  const m = createMultibody({
    links: [rotor('input', 1), rotor('output', 1)],
    shaftGearboxes: [box, broken],
  });
  expect(() => stepMultibody(m, 1)).toThrow();
  expect(m.time).toBe(0);
  expect(multibodyShaftGearboxState(m, 'box').phaseTime).toBe(0);
});
