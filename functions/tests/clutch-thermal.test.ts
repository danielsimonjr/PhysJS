import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { MessageChannel } from 'node:worker_threads';
import {
  addBody,
  addCollider,
  applyTorque,
  checksum,
  createMultibody,
  createMultibodyScene,
  createMultibodySceneJoint,
  createParallelStepper,
  createScenario,
  createWasmStepper,
  createWorld,
  getClutchState,
  loadScenario,
  multibodyClutchState,
  multibodyEnergy,
  restoreScenario,
  runPhysicsJob,
  serializeScenario,
  setAngularVelocity,
  setBodyEnabled,
  setBodySolverOptions,
  setClutch,
  setMultibodyClutch,
  snapshotScenario,
  step,
  stepContinuous,
  stepMultibody,
  stepMultibodyScene,
  stepMultibodyScenes,
  type PhysicsJob,
  type ClutchDescriptor,
  type ClutchThermalOptions,
  type ClutchState,
} from '../src/index';

const h = 1 / 120;
const zero = [0, 0, 0];
const source = () =>
  loadScenario(
    readFileSync(new URL('../../examples/thermal-clutch.yaml', import.meta.url), 'utf8'),
    'yaml'
  ).scenario;
const options: ClutchThermalOptions[] = [
  { heatCapacity: 12 },
  {
    heatCapacity: 20,
    cooling: 40,
    fade: { start: 23, end: 29, minimumFactor: 0.2 },
    wearEnergy: 1600,
  },
  {
    heatCapacity: 24,
    cooling: 10,
    initialTemperature: 50,
    fade: { start: 25, end: 35, minimumFactor: 0.25 },
    wearEnergy: 180,
    initialWear: 0.1,
  },
];
function shafts(mode: number, thermal = options[mode]!) {
  const first = [12, 40, -20][mode]!,
    second = mode === 2 ? 12 : 0;
  const config = source();
  const descriptor: ClutchDescriptor = {
    id: 'pack',
    ports: ['shaft', mode === 1 ? { fixed: true } : 'shaftB'],
    torqueLimit: mode === 0 ? 24 : mode === 1 ? 80 : [-14, 32],
    thermal,
  };
  const loaded = createScenario({
    ...config,
    assets: [...config.assets, { id: 'disk', body: { type: 'dynamic', mass: 1, inertia: [3] } }],
    instances: [
      ...config.instances.map((s) => (s.id === 'rotor' ? { ...s, angularVelocity: [first] } : s)),
      { id: 'flywheel', asset: 'disk', position: [2, 0], angularVelocity: [second] },
    ],
    joints: [
      ...config.joints!,
      { id: 'shaftB', type: 'revolute', bodyA: 'frame', bodyB: 'flywheel', anchorA: [2, 0] },
    ],
    clutches: [descriptor],
  });
  const links = [
    { id: 'shaft', type: 'revolute', inertia: [1, 1, 1], mass: 1, speed: first },
    { id: 'shaftB', type: 'revolute', inertia: [3, 3, 3], mass: 1, speed: second },
  ] as const;
  const model = createMultibody({ gravity: zero, links, clutches: [descriptor] });
  return { ...loaded, model, descriptor, links };
}
const records = readFileSync(
  new URL('./fixtures/chrono-clutch-thermal.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
function sample(state: ClutchState) {
  const { temperature, wear, capacityFactor, generatedHeat, rejectedHeat } = state.thermal!;
  return [
    ...state.positions,
    ...state.speeds,
    ...state.torques,
    temperature,
    wear,
    capacityFactor,
    generatedHeat,
    rejectedHeat,
  ];
}
function compare(actual: number[], expected: number[]) {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((a, i) => expect(a).toBeCloseTo(expected[i]!, 8));
}
for (const [mode, label] of [
  'adiabatic lock',
  'fading brake',
  'preheated asymmetric pack',
].entries())
  it('checks ' + label + ' against Chrono shafts and independent RK4 thermal balance', () => {
    const rows = records.filter((r) => r[0] === mode);
    expect(rows).toHaveLength(17);
    for (const advance of [step, createWasmStepper()]) {
      const { world, model } = shafts(mode);
      const start = multibodyEnergy(model).kinetic;
      const initial = multibodyClutchState(model, 'pack').thermal!.storedEnergy;
      for (let n = 1; n <= 300; n++) {
        if (mode === 1 && (n === 61 || n === 181)) {
          const settings = { modulation: n === 61 ? 0 : 1 };
          setClutch(world, 'pack', settings);
          setMultibodyClutch(model, 'pack', settings);
        }
        advance(world, h);
        stepMultibody(model, h);
        const row = rows.find((r) => r[1] === n);
        if (!row) continue;
        const rigid = getClutchState(world, 'pack'),
          reduced = multibodyClutchState(model, 'pack');
        compare(sample(rigid), row.slice(2));
        compare(sample(reduced), row.slice(2));
        for (const p of [rigid, reduced]) {
          const t = p.thermal!;
          expect(t.storedEnergy - initial + t.rejectedHeat).toBeCloseTo(t.generatedHeat, 9);
          expect(t.generatedHeat + multibodyEnergy(model).kinetic).toBeCloseTo(start, 9);
          expect(t.availableLimits[0]).toBeCloseTo(
            p.limits[0] * t.capacityFactor * p.modulation,
            10
          );
          expect(t.availableLimits[1]).toBeCloseTo(
            p.limits[1] * t.capacityFactor * p.modulation,
            10
          );
        }
      }
    }
  });

it('heats only for mechanical slip, including a fractional locking impulse and an overrunning pack', () => {
  const { world, model, bodies } = shafts(0);
  // At the first step the exact locking impulse is -9 N m s, below the available 10.
  setClutch(world, 'pack', { torqueLimit: 1200 });
  setMultibodyClutch(model, 'pack', { torqueLimit: 1200 });
  step(world, h);
  stepMultibody(model, h);
  for (const p of [getClutchState(world, 'pack'), multibodyClutchState(model, 'pack')]) {
    expect(p.status).toBe('locked');
    expect(p.impulses[0]).toBeCloseTo(-9, 10);
    expect(p.thermal!.generatedHeat).toBeCloseTo(54, 10);
    expect(p.thermal!.temperature).toBeCloseTo(24.5, 10);
  }
  applyTorque(world, bodies.get('rotor')!, [8]);
  step(world, h);
  stepMultibody(model, h, [8, 0]);
  for (const p of [getClutchState(world, 'pack'), multibodyClutchState(model, 'pack')]) {
    expect(p.torques[0]).toBeCloseTo(-6, 10);
    expect(p.thermal!.generatedHeat).toBeCloseTo(54, 10);
  }
  setClutch(world, 'pack', { torqueLimit: [0, 1200] });
  setAngularVelocity(world, bodies.get('rotor')!, [12]);
  step(world, h);
  expect(getClutchState(world, 'pack').status).toBe('overrunning');
  expect(getClutchState(world, 'pack').thermal!.generatedHeat).toBeCloseTo(54, 10);
});

it('recovers from complete fade by cooling, with irreversible wear and no hidden torque after wear-out', () => {
  const thermal = {
    heatCapacity: 1,
    cooling: 20,
    initialTemperature: 45,
    fade: { start: 21, end: 30, minimumFactor: 0 },
    wearEnergy: 0.1,
  };
  const { world, model } = shafts(0, thermal);
  expect(getClutchState(world, 'pack').status).toBe('released');
  const dt = 0.05;
  step(world, dt);
  stepMultibody(model, dt);
  for (const p of [getClutchState(world, 'pack'), multibodyClutchState(model, 'pack')]) {
    expect(p.thermal!.temperature).toBeCloseTo(20 + 25 / Math.E, 10);
    expect(p.thermal!.capacityFactor).toBeGreaterThan(0);
    expect(p.thermal!.generatedHeat).toBe(0);
    expect(p.status).toBe('slipping');
  }
  step(world, dt);
  stepMultibody(model, dt);
  for (const p of [getClutchState(world, 'pack'), multibodyClutchState(model, 'pack')]) {
    expect(p.thermal!.wear).toBe(1);
    expect(p.thermal!.capacityFactor).toBe(0);
    expect(p.thermal!.generatedHeat).toBeGreaterThan(0);
  }
  step(world, dt);
  stepMultibody(model, dt);
  for (const p of [getClutchState(world, 'pack'), multibodyClutchState(model, 'pack')]) {
    expect(p.status).toBe('released');
    expect(p.torques[0]).toBeCloseTo(0, 10);
  }
});

it('matches local solver substeps and cools separate and disabled bearings exactly once', () => {
  const { world, bodies } = shafts(2);
  const reference = structuredClone(world);
  const rotor = bodies.get('rotor')!,
    flywheel = bodies.get('flywheel')!;
  const dt = 4 * h;
  setBodySolverOptions(world, rotor, { additionalSolverIterations: 3 });
  setBodySolverOptions(world, flywheel, { additionalSolverIterations: 1 });
  addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
  step(world, dt);
  for (let n = 0; n < 4; n++) step(reference, h);
  compare(sample(getClutchState(world, 'pack')), sample(getClutchState(reference, 'pack')));
  const start = getClutchState(world, 'pack').thermal!;
  setClutch(world, 'pack', { modulation: 0 });
  step(world, dt);
  setClutch(world, 'pack', { modulation: 1 });
  setBodyEnabled(world, rotor, false);
  step(world, dt);
  const end = getClutchState(world, 'pack');
  expect(end.status).toBe('disabled');
  expect(end.thermal!.availableLimits).toEqual([0, 0]);
  expect(end.thermal!.temperature).toBeCloseTo(
    20 + (start.temperature - 20) * Math.exp((-10 * 2 * dt) / 24),
    10
  );
  expect(end.thermal!.generatedHeat).toBe(start.generatedHeat);
  expect(end.thermal!.wear).toBe(start.wear);
  setBodyEnabled(world, rotor, true);
  step(world, h);
  expect(getClutchState(world, 'pack').thermal!.generatedHeat).toBeGreaterThan(start.generatedHeat);
});

it('retains signed heat exchange for a cold unpowered pack and fixed-first brake orientation', () => {
  const thermal = { heatCapacity: 10, cooling: 80, initialTemperature: 0 };
  const { links } = shafts(0);
  const model = createMultibody({
    gravity: zero,
    links,
    clutches: [
      {
        id: 'pack',
        ports: [{ fixed: true }, 'shaft'],
        torqueLimit: [0, 9],
        modulation: 0,
        thermal,
      },
    ],
  });
  stepMultibody(model, 0.1, undefined, 4);
  const p = multibodyClutchState(model, 'pack');
  expect(p.thermal!.temperature).toBeCloseTo(20 * (1 - Math.exp(-0.8)), 10);
  expect(p.thermal!.rejectedHeat).toBeCloseTo(-10 * p.thermal!.temperature, 10);
  setMultibodyClutch(model, 'pack', { modulation: 1 });
  stepMultibody(model, h);
  const active = multibodyClutchState(model, 'pack');
  expect(active.torques[0]).toBeCloseTo(9, 9);
  expect(active.thermal!.generatedHeat).toBeCloseTo(0.5 * (12 ** 2 - (12 - 9 * h) ** 2), 10);
});

it('preserves live heat and wear through checkpoints and restarts the cold scenario in JSON and YAML', () => {
  for (const format of ['json', 'yaml'] as const) {
    const loaded = loadScenario(serializeScenario(source(), format), format);
    const world = loaded.world;
    expect(getClutchState(world, 'pack').thermal!.temperature).toBe(20);
    for (let i = 0; i < 60; i++) step(world, h);
    expect(getClutchState(world, 'pack').thermal!.temperature).toBeCloseTo(29.6019516675824, 9);
    const restored = restoreScenario(snapshotScenario(loaded));
    expect(getClutchState(restored.world, 'pack')).toEqual(getClutchState(world, 'pack'));
    for (const w of [restored.world, world]) {
      setClutch(w, 'pack', { modulation: 0 });
      stepContinuous(w, 4 * h, { substeps: 4 });
      setClutch(w, 'pack', { modulation: 1 });
      step(w, h);
    }
    expect(checksum(restored.world)).toBe(checksum(world));
  }
});

it('rolls back committed CCD slices and all thermal state on an exhausted impact budget', () => {
  const { links, descriptor } = shafts(2);
  const base = createMultibody({ gravity: zero, links, clutches: [descriptor] });
  const model = createMultibody({
    gravity: zero,
    links: [
      ...links,
      {
        id: 'slider',
        type: 'prismatic',
        mass: 1,
        inertia: [1, 1, 1],
        coordinate: -1,
        speed: 100,
        axis: [1, 0, 0],
      },
    ],
    clutches: [descriptor],
  });
  const w = createWorld({ dims: 3, gravity: zero });
  const ball = {
    shape: { type: 'sphere', radius: 0.05 },
    density: 1,
    contributesMass: false,
    restitution: 1,
    friction: 0,
  } as const;
  const scene = createMultibodyScene(w, model, new Map([['slider', [ball]]]));
  addCollider(w, addBody(w, { type: 'static' }), ball);
  const state = multibodyClutchState(model, 'pack');
  const saved = checksum(w);
  const dt = 0.015;
  expect(() =>
    stepMultibodyScene(scene, dt, { continuous: { substeps: 2, maxSubsteps: 2 } })
  ).toThrow(/budget/);
  expect(checksum(w)).toBe(saved);
  expect(multibodyClutchState(model, 'pack')).toEqual(state);
  expect(model.time).toBe(0);
  const [hit] = stepMultibodyScene(scene, dt, { continuous: { substeps: 2 } });
  expect(hit!.normalImpulse).toBeCloseTo(200, 7);
  const time = hit!.substep!.offset;
  // Replay only the accepted durations. Discarded full-interval predictions
  // must not enter the thermal history.
  for (const duration of [dt / 2, time - dt / 2, dt - time]) stepMultibody(base, duration);
  compare(
    sample(multibodyClutchState(model, 'pack')).slice(6),
    sample(multibodyClutchState(base, 'pack')).slice(6)
  );
});

it('discards every rigid thermal update when a later trial step fails', () => {
  const { world } = shafts(2);
  const saved = checksum(world);
  let slices = 0;
  expect(() =>
    stepContinuous(world, 3 * h, {
      substeps: 3,
      advance(w, dt) {
        step(w, dt);
        expect(getClutchState(w, 'pack').thermal!.generatedHeat).toBeGreaterThan(0);
        if (++slices === 2) throw new Error('late failure');
      },
    })
  ).toThrow(/late failure/);
  expect(slices).toBe(2);
  expect(checksum(world)).toBe(saved);
});

it('rejects invalid heat, wear and fade settings and preserves the legacy descriptor shape', () => {
  const { links, descriptor } = shafts(2);
  const cfg = source();
  const invalid = [
    { heatCapacity: 0 },
    { heatCapacity: NaN },
    { cooling: -1 },
    { initialTemperature: -274 },
    { ambientTemperature: Infinity },
    { wearEnergy: 0 },
    { wearEnergy: Infinity },
    { initialWear: 1.001 },
    { initialWear: -1 },
    { extra: true },
    { fade: { start: 0, end: 0, minimumFactor: 1 } },
    { fade: { start: 0, end: 1, minimumFactor: -1 } },
    { fade: { start: 0, end: 1, minimumFactor: 2 } },
    { fade: { start: 0, end: 1, minimumFactor: 0.5, extra: true } },
  ];
  for (const item of invalid) {
    const thermal = { ...options[0]!, ...item };
    expect(() =>
      createMultibody({ gravity: zero, links, clutches: [{ ...descriptor, thermal }] })
    ).toThrow();
    expect(() =>
      createScenario({ ...cfg, clutches: [{ ...cfg.clutches![0]!, thermal }] })
    ).toThrow();
  }
  const m = createMultibody({
    gravity: zero,
    links,
    clutches: [{ id: 'cold', ports: ['shaft', 'shaftB'], torqueLimit: 1 }],
  });
  expect('thermal' in multibodyClutchState(m, 'cold')).toBe(false);
});

it('rolls back mechanics, heat and wear of an earlier pack when the second pack overflows', () => {
  const { scenario, links, descriptor } = shafts(2);
  const bad: ClutchDescriptor = {
    id: 'tiny',
    ports: ['shaft', { fixed: true }],
    torqueLimit: 1,
    thermal: { heatCapacity: Number.MIN_VALUE },
  };
  const clutches = [descriptor, bad];
  for (const advance of [step, createWasmStepper()]) {
    const { world } = createScenario({ ...scenario, clutches });
    const before = checksum(world);
    expect(() => advance(world, h)).toThrow(/clutch thermal overflow/);
    expect(checksum(world)).toBe(before);
    expect(getClutchState(world, 'pack').thermal!.generatedHeat).toBe(0);
    setClutch(world, 'tiny', { modulation: 0 });
    advance(world, h);
    expect(getClutchState(world, 'pack').thermal!.generatedHeat).toBeGreaterThan(0);
  }
  const m = createMultibody({ gravity: zero, links, clutches });
  const before = structuredClone(m);
  expect(() => stepMultibody(m, h)).toThrow(/clutch thermal overflow/);
  expect(m).toEqual(before);
});

it('charges the final clutch impulse only once under iterative contact projection', () => {
  for (const iterations of [8, 64]) {
    const { links } = shafts(0);
    const m = createMultibody({
      gravity: zero,
      links: links.map((l) => ({ ...l, speed: -2 })),
      clutches: [
        { id: 'pack', ports: ['shaft', 'shaftB'], torqueLimit: 1, thermal: { heatCapacity: 12 } },
      ],
    });
    const world = createWorld({ dims: 3, gravity: zero });
    const ball = {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
      contributesMass: false,
      friction: 0,
      restitution: 1,
    } as const;
    const scene = createMultibodyScene(
      world,
      m,
      new Map([['shaft', [{ ...ball, offset: [1, 0, 0] }]]])
    );
    addCollider(world, addBody(world, { type: 'static', position: [1, -1, 0] }), ball);
    const before = multibodyEnergy(m).kinetic;
    stepMultibodyScene(scene, 0.01, { coupleRigidBodies: true, iterations });
    const t = multibodyClutchState(m, 'pack').thermal!;
    expect(t.generatedHeat).toBeCloseTo(0.005 * (4 - 0.01 / 3), 10);
    expect(t.storedEnergy).toBeCloseTo(before - multibodyEnergy(m).kinetic, 9);
  }
});

it('uses both shaft inertias from a connected scene group while committing the owning pack once', () => {
  const { model } = shafts(0);
  const hub = createMultibody({
    gravity: zero,
    links: [{ id: 'hub', type: 'revolute', mass: 1, inertia: [3, 3, 3], speed: 12 }],
  });
  const w = createWorld({ dims: 3, gravity: zero });
  const first = createMultibodyScene(w, hub, new Map()),
    second = createMultibodyScene(w, model, new Map());
  const joint = createMultibodySceneJoint(first, second, {
    id: 'lock',
    type: 'fixed',
    linkA: 'hub',
    linkB: 'shaft',
  });
  const energy = multibodyEnergy(hub).kinetic + multibodyEnergy(model).kinetic;
  const dt = 0.01;
  stepMultibodyScenes([first, second], dt, { joints: [joint], continuous: { substeps: 4 } });
  const state = multibodyClutchState(model, 'pack');
  const impulse = 24 * dt;
  expect(state.impulses[0]).toBeCloseTo(-impulse, 10);
  expect(state.thermal!.generatedHeat).toBeCloseTo(
    impulse * (12 - 0.5 * impulse * (0.25 + 1 / 3)),
    10
  );
  expect(state.thermal!.storedEnergy).toBeCloseTo(
    energy - multibodyEnergy(hub).kinetic - multibodyEnergy(model).kinetic,
    10
  );
});

it('publishes the same heat from independent parallel shaft islands as from the serial solve', async () => {
  const { scenario } = shafts(2);
  const clutches: ClutchDescriptor[] = ['shaft', 'shaftB'].map((id) => ({
    id,
    ports: [id, { fixed: true }],
    torqueLimit: 12,
    thermal: options[2]!,
  }));
  const { world } = createScenario({ ...scenario, clutches });
  const reference = structuredClone(world);
  const channels = [new MessageChannel(), new MessageChannel()];
  try {
    const parallel = createParallelStepper(
      channels.map(({ port1, port2 }) => {
        port2.on('message', (job: PhysicsJob) => port2.postMessage(runPhysicsJob(job)));
        return port1;
      })
    );
    step(reference, h);
    const result = await parallel(world, h);
    expect(result.jobs).toBe(2);
    expect(checksum(world)).toBe(checksum(reference));
    for (const { id } of clutches)
      expect(getClutchState(world, id).thermal!.generatedHeat).toBeGreaterThan(0);
  } finally {
    for (const { port1, port2 } of channels) {
      port1.close();
      port2.close();
    }
  }
});
