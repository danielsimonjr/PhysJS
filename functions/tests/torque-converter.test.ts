import { readFileSync } from 'node:fs';
import { MessageChannel } from 'node:worker_threads';
import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  addTorqueConverter,
  applyTorque,
  checksum,
  createMultibody,
  createMultibodyScene,
  createScenario,
  createWasmStepper,
  createWorld,
  createMultibodySceneJoint,
  createParallelStepper,
  runPhysicsJob,
  setBodySolverOptions,
  setAngularVelocity,
  stepMultibodyScenes,
  type PhysicsJob,
  evaluateTorqueConverter,
  getAngularVelocity,
  getClutchState,
  getJointReaction,
  getTorqueConverterState,
  loadScenario,
  multibodyClutchState,
  multibodyEnergy,
  multibodyTorqueConverterState,
  removeJoint,
  removeTorqueConverter,
  restoreScenario,
  serializeScenario,
  setBodyEnabled,
  setClutch,
  setMultibodyClutch,
  snapshotScenario,
  step,
  stepMultibody,
  stepMultibodyScene,
  type MultibodyLink,
  type TorqueConverterFlow,
  type TorqueConverterState,
} from '../src/index';

const curves = {
  capacityFactor: [
    [0, 10],
    [0.5, 12],
    [1, 22],
  ],
  torqueRatio: [
    [0, 2],
    [0.5, 1.4],
    [0.9, 1],
    [1, 1],
  ],
};
const ids = ['pump', 'output', 'stator'];
const fixed = { fixed: true } as const;
const fluid = { id: 'fluid', ports: ['pump', 'output', fixed], ...curves };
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
const dt = 1 / 240;
const zero = [0, 0, 0];
const example = () =>
  loadScenario(
    readFileSync(new URL('../../examples/torque-converter.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
const captures = (name: string) =>
  readFileSync(new URL('./fixtures/chrono-converter-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(',').map(Number));
function links(speeds: number[]): MultibodyLink[] {
  return speeds.map((speed, i) => {
    const j = 2 ** i;
    return { id: ids[i]!, mass: 1, inertia: [j, j, j], type: 'revolute', speed };
  });
}
function values(flow: TorqueConverterFlow) {
  return [
    flow.speedRatio,
    flow.slippage,
    ...flow.flowTorques,
    +flow.reverseFlow,
    +flow.wrongImpellerDirection,
  ];
}

it('matches Chrono 10 converter curves, reverse flow, stall and wrong-direction suppression', () => {
  const rows = captures('map');
  expect(rows).toHaveLength(22);
  for (const row of rows) {
    const speeds = row.slice(0, 3);
    const f = evaluateTorqueConverter(curves, speeds);
    values(f).forEach((x, i) => expect(x).toBeCloseTo(row[i + 3]!, 11));
    expect(f.flowTorques.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 12);
    expect(f.powerLoss).toBeCloseTo(-f.flowTorques.reduce((a, t, i) => a + t * speeds[i]!, 0), 8);
    expect(f.powerLoss).toBeGreaterThanOrEqual(0);
  }
});

function exercise(mode: number, advance: typeof step) {
  const s = example().scenario;
  const speeds = initial[mode]!;
  const moving = mode === 3;
  const torqueConverters = [moving ? { ...fluid, ports: ids } : fluid];
  const clutches = mode === 4 ? s.clutches! : [];
  const { world, bodies, joints } = createScenario({
    ...s,
    assets: [...s.assets, { id: 'stator', body: { type: 'dynamic', mass: 1, inertia: [4] } }],
    instances: [...s.instances, { id: 'stator', asset: 'stator' }].map((b) =>
      b.id === 'housing' ? b : { ...b, angularVelocity: [speeds[ids.indexOf(b.id)]!] }
    ),
    joints: [
      ...s.joints!,
      { id: 'stator', type: 'revolute', bodyA: 'housing', bodyB: 'stator', anchorA: [0, 0] },
    ],
    torqueConverters,
    clutches,
  });
  const m = createMultibody({ gravity: zero, links: links(speeds), torqueConverters, clutches });
  const results: { k: number; rigid: number[]; reduced: number[] }[] = [];
  const data = (c: TorqueConverterState, pack: number) => [
    ...c.positions,
    ...c.speeds,
    ...values(c),
    pack,
    ...c.torques.slice(0, 2),
  ];
  const tau = loads[mode]!;
  for (let k = 1; k <= 120; k++) {
    if (mode === 4 && k === 21) {
      setClutch(world, 'lockup', { modulation: 1 });
      setMultibodyClutch(m, 'lockup', { modulation: 1 });
    }
    tau.forEach((x, i) => {
      if (x) applyTorque(world, bodies.get(ids[i]!)!, [x]);
    });
    advance(world, dt);
    stepMultibody(m, dt, tau);
    const c = getTorqueConverterState(world, 'fluid');
    const b = multibodyTorqueConverterState(m, 'fluid');
    if (moving) {
      expect(c.speeds[0]! + 2 * c.speeds[1]! + 4 * c.speeds[2]!).toBeCloseTo(270, 9);
      expect(b.speeds[0]! + 2 * b.speeds[1]! + 4 * b.speeds[2]!).toBeCloseTo(270, 9);
    }
    const axis = joints.get('pump')!;
    expect(getJointReaction(world, axis, 'torqueConverter').torque[0]).toBeCloseTo(
      c.torques[0]!,
      10
    );
    expect(c.torques.reduce((x, y) => x + y, 0)).toBeCloseTo(0, 10);
    expect(b.impulses.reduce((x, y) => x + y, 0)).toBeCloseTo(0, 10);
    results.push({
      k,
      rigid: data(c, mode === 4 ? getClutchState(world, 'lockup').torques[0]! : 0),
      reduced: data(b, mode === 4 ? multibodyClutchState(m, 'lockup').torques[0]! : 0),
    });
  }
  return results;
}

const wasm = createWasmStepper();
for (const [mode, kind] of [
  'launch',
  'overrun',
  'counter rotation',
  'moving stator',
  'clutch lockup',
].entries()) {
  it(
    'tracks the Chrono 10 ' +
      kind +
      ' trajectory and shaft torques on both rigid steppers and reduced shafts',
    () => {
      const samples = captures('motion').filter((s) => s[0] === mode);
      expect(samples).toHaveLength(9);
      for (const advance of [step, wasm]) {
        const data = exercise(mode, advance);
        for (const row of samples) {
          const sample = data[row[1]! - 1]!;
          for (const result of [sample.rigid, sample.reduced]) {
            result.forEach((x, i) => expect(x).toBeCloseTo(row[i + 2]!, 8));
          }
        }
      }
    },
    30000
  );
}

it('uses the stator speed for both maps on request and rejects interior power generation', () => {
  const relative = { ...curves, speedReference: 'stator' } as const;
  const first = evaluateTorqueConverter(relative, [100, 50, 10]);
  const second = evaluateTorqueConverter(relative, [400, 350, 310]);
  expect(first).toEqual(second);
  const stopped = evaluateTorqueConverter(curves, [50, 130, 50]);
  expect(Math.hypot(...stopped.flowTorques)).toBe(0);
  expect(stopped.powerLoss).toBe(0);
  expect(() =>
    evaluateTorqueConverter(
      {
        ...curves,
        torqueRatio: [
          [0, 3],
          [1, 1],
        ],
      },
      zero
    )
  ).toThrow(/interpolated/);
  for (const bad of [
    {
      capacityFactor: [
        [0, 0],
        [1, 1],
      ],
    },
    {
      capacityFactor: [
        [0, 1],
        [0.7, 3],
        [0.6, 2],
        [1, 3],
      ],
    },
    { capacityFactor: [[0, 1]] },
    {
      torqueRatio: [
        [0, 1],
        [0.5, 2.5],
        [1, 1],
      ],
    },
    {
      torqueRatio: [
        [0, 2],
        [1, 0.5],
      ],
    },
    {
      torqueRatio: [
        [0, 2],
        [0.9, 1],
      ],
    },
    {
      torqueRatio: [
        [0.1, 2],
        [1, 1],
      ],
    },
    {
      torqueRatio: [
        [0, Infinity],
        [1, 1],
      ],
    },
  ])
    expect(() => evaluateTorqueConverter({ ...curves, ...bad }, [1, 0, 0])).toThrow();
  const { world, joints } = example();
  const before = checksum(world);
  const p = joints.get('pump')!,
    t = joints.get('output')!;
  for (const ports of [
    [p, t],
    [p, t, t],
    [p, t, fixed, fixed],
    [p, fixed, fixed],
  ]) {
    expect(() => addTorqueConverter(world, { ...fluid, id: 'bad', ports })).toThrow();
    expect(checksum(world)).toBe(before);
  }
  expect(() => addTorqueConverter(world, { ...fluid, ports: [p, t, fixed] })).toThrow(/duplicate/);
  expect(checksum(world)).toBe(before);
});

it('bounds a stiff map by effective inertia and dissipates exactly the relative kinetic energy', () => {
  const stiff = {
    ...fluid,
    capacityFactor: [
      [0, 1e-9],
      [1, 1e-9],
    ],
  };
  for (const speed of [99, 100, 101]) {
    const m = createMultibody({
      gravity: zero,
      links: links([100, speed]),
      torqueConverters: [stiff],
    });
    const src = example().scenario;
    const { world, bodies } = createScenario({ ...src, torqueConverters: [stiff] });
    setAngularVelocity(world, bodies.get('output')!, [speed]);
    const before = multibodyEnergy(m).kinetic;
    stepMultibody(m, 0.01);
    step(world, 0.01);
    const mean = (100 + 2 * speed) / 3;
    for (const state of [
      getTorqueConverterState(world, 'fluid'),
      multibodyTorqueConverterState(m, 'fluid'),
    ]) {
      expect(state.speeds[0]).toBeCloseTo(mean, 10);
      expect(state.speeds[1]).toBeCloseTo(mean, 10);
      expect(state.impulses[0]).toBeCloseTo(mean - 100, 10);
      expect(state.impulses[2]).toBeCloseTo(0, 10);
    }
    expect(before - multibodyEnergy(m).kinetic).toBeCloseTo((100 - speed) ** 2 / 3, 8);
  }
});

it('transmits the full stall load to a wall and leaves the accepted reactions on rollback', () => {
  const world = createWorld({ dims: 3, gravity: zero });
  const m = createMultibody({ gravity: zero, links: links([100, 0]), torqueConverters: [fluid] });
  const sphere = {
    shape: { type: 'sphere', radius: 0.5 },
    density: 1,
    contributesMass: false,
    friction: 0,
    restitution: 0,
  } as const;
  const scene = createMultibodyScene(
    world,
    m,
    new Map([['output', [{ ...sphere, offset: [1, 0, 0] }]]])
  );
  addCollider(world, addBody(world, { type: 'static', position: [1, 1, 0] }), sphere);
  const [hit] = stepMultibodyScene(scene, 0.01, { coupleRigidBodies: true });
  expect(hit!.normalImpulse).toBeCloseTo(2, 10);
  expect(m.velocity[0]).toBeCloseTo(99, 10);
  expect(m.velocity[1]).toBeCloseTo(0, 10);
  const state = multibodyTorqueConverterState(m, 'fluid');
  expect(state.impulses).toEqual([-1, 2, -1]);
  expect(state.torques).toEqual([-100, 200, -100]);
  expect(state.flowTorques[0]).toBeCloseTo(-98.01, 11);
  const saved = checksum(world);
  expect(() => stepMultibodyScene(scene, 0.01, { efforts: [Infinity, 0] })).toThrow();
  expect(checksum(world)).toBe(saved);
  expect(multibodyTorqueConverterState(m, 'fluid')).toEqual(state);
});

it('shares load with an open differential and transmits a remote stop through its planetary', () => {
  const wheel = { mass: 1, inertia: [1, 1, 1], type: 'revolute' } as const;
  const m = createMultibody({
    gravity: zero,
    links: [
      ...links([100, 0]),
      { ...wheel, id: 'left' },
      { ...wheel, id: 'right', limits: [-10, 0] },
    ],
    planetaries: [{ id: 'axle', ports: ['output', 'left', 'right'] }],
    torqueConverters: [fluid],
  });
  stepMultibody(m, 0.01);
  // The right shaft is blocked. The left runs at 2x carrier speed.
  // Reflected inertia on the carrier is 2+2^2*1 = 6 kg m².
  expect(m.velocity[1]).toBeCloseTo(2 / 6, 11);
  expect(m.velocity[2]).toBeCloseTo(4 / 6, 11);
  expect(m.velocity[3]).toBeCloseTo(0, 11);
  expect(m.limitImpulse[3]).toBeCloseTo(-4 / 6, 11);
  expect(multibodyTorqueConverterState(m, 'fluid').torques[1]).toBeCloseTo(200, 10);
});

it('accumulates converter reactions through continuous scene subdivisions with another mechanism', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const engine = createMultibody({
    gravity: zero,
    links: links([100, 0]),
    torqueConverters: [fluid],
  });
  const output = createMultibody({
    gravity: zero,
    links: [{ id: 'flywheel', type: 'revolute', mass: 1, inertia: [2, 2, 2] }],
  });
  const a = createMultibodyScene(w, engine, new Map()),
    b = createMultibodyScene(w, output, new Map());
  const lock = createMultibodySceneJoint(a, b, {
    id: 'lock',
    type: 'fixed',
    linkA: 'output',
    linkB: 'flywheel',
  });
  stepMultibodyScenes([b, a], 0.025, { joints: [lock], continuous: { substeps: 5 } });
  const state = multibodyTorqueConverterState(engine, 'fluid');
  expect(engine.velocity[1]).toBeGreaterThan(0);
  expect(engine.velocity[1]).toBeCloseTo(output.velocity[0]!, 11);
  expect(state.impulses[1]).toBeCloseTo(4 * output.velocity[0]!, 10);
  expect(state.impulses[0]).toBeCloseTo(engine.velocity[0]! - 100, 10);
  expect(state.torques[1]! * 0.025).toBeCloseTo(state.impulses[1]!, 10);
});

it('preserves named maps and signed reaction channels across pause, removal and checkpoint replay', () => {
  const source = example().scenario;
  for (const format of ['json', 'yaml'] as const) {
    const loaded = loadScenario(serializeScenario(source, format), format);
    const { world, joints, bodies } = loaded;
    const pump = joints.get('pump')!,
      turbine = joints.get('output')!;
    const added = { id: 'second', ports: [pump, turbine, fixed], ...structuredClone(curves) };
    addTorqueConverter(world, added);
    added.torqueRatio[0]![1] = 99;
    setClutch(world, 'lockup', { modulation: 0.1 });
    step(world, dt);
    const first = getTorqueConverterState(world, 'fluid');
    expect(first).toEqual(getTorqueConverterState(world, 'second'));
    const get = () => getJointReaction(world, pump, 'torqueConverter').torque[0]!;
    expect(get()).toBeCloseTo(2 * first.torques[0]!, 10);
    const clutch = getJointReaction(world, pump, 'clutch').torque[0]!;
    expect(clutch).toBeCloseTo(-18, 10);
    removeTorqueConverter(world, 'second');
    expect(get()).toBeCloseTo(first.torques[0]!, 10);
    expect(getJointReaction(world, pump).torque[0]).toBeCloseTo(first.torques[0]! + clutch, 10);
    const copy = restoreScenario(snapshotScenario(loaded));
    expect(getTorqueConverterState(copy.world, 'fluid')).toEqual(first);
    step(copy.world, dt);
    step(world, dt);
    expect(checksum(world)).toBe(checksum(copy.world));
    const shaft = bodies.get('output')!;
    setBodyEnabled(world, shaft, false);
    expect(get()).toBe(0);
    expect(getTorqueConverterState(world, 'fluid').enabled).toBe(false);
    step(world, dt);
    expect(getTorqueConverterState(world, 'fluid').torques).toEqual(zero);
    setBodyEnabled(world, shaft, true);
    step(world, dt);
    expect(get()).toBeLessThan(0);
    removeJoint(world, turbine);
    expect(() => getTorqueConverterState(world, 'fluid')).toThrow(/unknown/);
    expect(get()).toBe(0);
  }
});

it('transfers equal and opposite couples to six moving bodies on workers and local island steps', async () => {
  const world = createWorld({ dims: 3, gravity: zero });
  const pairs = [100, 0, 0].map((spin) => {
    const body = (w: number) =>
      addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, w] });
    const a = body(0),
      b = body(spin);
    const joint = addJoint(world, {
      type: 'hinge',
      axis: [0, 0, 1],
      anchorA: zero,
      bodyA: a,
      bodyB: b,
      continuousAngle: true,
    });
    return { a, b, joint };
  });
  addTorqueConverter(world, { ...fluid, ports: pairs.map((p) => p.joint) });
  const channels = [new MessageChannel(), new MessageChannel()];
  try {
    const run = createParallelStepper(
      channels.map(({ port1, port2 }) => {
        port2.on('message', (job: PhysicsJob) => port2.postMessage(runPhysicsJob(job)));
        return port1;
      })
    );
    const serial = structuredClone(world);
    step(serial, dt);
    expect((await run(world, dt)).islands).toBe(1);
    expect(checksum(world)).toBe(checksum(serial));
    const c = getTorqueConverterState(world, 'fluid');
    for (const [i, { a, b }] of pairs.entries()) {
      const x = getAngularVelocity(world, a)[2]!,
        y = getAngularVelocity(world, b)[2]!;
      expect(x).toBeCloseTo(-c.impulses[i]!, 11);
      expect(x + y).toBeCloseTo(i === 0 ? 100 : 0, 10);
    }
    setBodySolverOptions(world, pairs[1]!.b, { additionalSolverIterations: 2 });
    step(world, dt);
    for (let i = 0; i < 3; i++) step(serial, dt / 3);
    expect(getTorqueConverterState(world, 'fluid')).toEqual(
      getTorqueConverterState(serial, 'fluid')
    );
  } finally {
    for (const c of channels) {
      c.port1.close();
      c.port2.close();
    }
  }
}, 30000);

it('cannot create kinetic energy in free shafts over a sweep of speeds and time scales', () => {
  for (const ratio of [-1, -0.1, 0, 0.25, 0.5, 0.75, 0.9, 0.9999, 1, 1.0001, 1.5, 2, 3]) {
    for (const stator of [-35, 0, 20])
      for (const h of [0.001, 0.05, 1, 100]) {
        const speeds = [100 + stator, 100 * ratio + stator, stator];
        const m = createMultibody({
          gravity: zero,
          links: links(speeds),
          torqueConverters: [{ ...fluid, ports: ids, speedReference: 'stator' }],
        });
        const energy = multibodyEnergy(m).kinetic;
        const momentum = speeds[0]! + 2 * speeds[1]! + 4 * speeds[2]!;
        stepMultibody(m, h);
        const state = multibodyTorqueConverterState(m, 'fluid');
        const work = state.impulses.reduce(
          (sum, x, i) => sum + (x * (speeds[i]! + state.speeds[i]!)) / 2,
          0
        );
        expect(work).toBeLessThanOrEqual(1e-9);
        expect(multibodyEnergy(m).kinetic - energy).toBeCloseTo(work, 8);
        expect(m.velocity[0]! + 2 * m.velocity[1]! + 4 * m.velocity[2]!).toBeCloseTo(momentum, 9);
      }
  }
});
