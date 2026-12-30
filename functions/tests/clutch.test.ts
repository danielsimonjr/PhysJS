import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { MessageChannel } from 'node:worker_threads';
import {
  addBody,
  addClutch,
  addCollider,
  addJoint,
  applyMultibodyImpulse,
  applyTorque,
  checksum,
  createMultibody,
  createMultibodyScene,
  createMultibodySceneJoint,
  createParallelStepper,
  createScenario,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getClutchState,
  getJointReaction,
  getPlanetaryState,
  loadScenario,
  multibodyClutchState,
  multibodyEnergy,
  multibodyPlanetaryState,
  removeClutch,
  removeJoint,
  restoreScenario,
  runPhysicsJob,
  serializeScenario,
  setBodyEnabled,
  setBodySolverOptions,
  setClutch,
  setMultibodyClutch,
  sleepBody,
  snapshotScenario,
  step,
  stepMultibody,
  stepMultibodyScene,
  stepMultibodyScenes,
  type ClutchDescriptor,
  type ClutchState,
  type MultibodyLink,
  type PhysicsJob,
} from '../src/index';
import ref from './fixtures/chrono-clutch.json';

const dt = 1 / ref.hz;
const zero = [0, 0, 0];
const ids = ['carrier', 'left', 'right'];
const example = () =>
  loadScenario(
    readFileSync(new URL('../../examples/clutch.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
function shafts(mode = ''): MultibodyLink[] {
  const initial = mode === 'release' ? [0, 2, -1] : mode === 'brake' ? [0, 2, 0] : zero;
  return ref.inertias.map((j, i) => ({
    id: ids[i]!,
    type: 'revolute',
    mass: 1,
    inertia: [j, j, j],
    speed: initial[i]!,
    coordinate: mode === 'release' ? [0, 0.4, -0.1][i]! : 0,
  }));
}
function clutch(mode: string, ports = ['left', 'right']): ClutchDescriptor {
  const torqueLimit =
    mode === 'release'
      ? 9
      : mode === 'asymmetric'
        ? [-4, 12]
        : mode === 'oneWay'
          ? [0, 10]
          : mode === 'brake'
            ? 8
            : 4;
  return {
    id: 'pack',
    ports: mode === 'brake' ? [ports[0]!, { fixed: true }] : ports,
    torqueLimit,
  };
}
function input(mode: string, k: number) {
  if (mode === 'differential')
    return { modulation: k <= 30 ? 0 : k <= 60 ? 0.5 : 1, tau: [12, 0, 0] };
  if (mode === 'release')
    return {
      modulation: k <= 30 ? 0.5 : k > 90 && k <= 110 ? 0 : 1,
      tau: [0, k > 90 && k <= 110 ? 6 : k > 120 ? 3 : 0, 0],
    };
  const load =
    mode === 'asymmetric'
      ? k <= 30
        ? 12
        : k <= 60
          ? -24
          : 0
      : mode === 'oneWay'
        ? k <= 30
          ? 8
          : k <= 60
            ? -12
            : 4
        : k <= 60
          ? 0
          : -4;
  return { modulation: 1, tau: [0, load, 0] };
}

function* trajectory(mode: string, advance: typeof step) {
  const base = example().scenario;
  const links = shafts(mode);
  const differential = mode === 'differential';
  const { world, bodies, joints } = createScenario({
    ...base,
    world: { ...base.world, solver: { iterations: 32 } },
    instances: base.instances.map((item) => {
      const i = ids.indexOf(item.id);
      return i < 0 ? item : { ...item, angularVelocity: [links[i]!.speed!] };
    }),
    joints: base.joints!.map((j, i) => ({ ...j, initialAngle: links[i]!.coordinate! })),
    planetaries: differential ? base.planetaries! : [],
    clutches: [clutch(mode, ['l', 'r'])],
  });
  const m = createMultibody({
    gravity: zero,
    links,
    planetaries: differential ? [{ id: 'axle', ports: ids }] : [],
    clutches: [clutch(mode)],
  });
  const samples = ref.samples.filter((s) => s.mode === mode);
  for (let k = 1; k <= 150; k++) {
    const { modulation, tau } = input(mode, k);
    setClutch(world, 'pack', { modulation });
    setMultibodyClutch(m, 'pack', { modulation });
    tau.forEach((t, i) => {
      if (t) applyTorque(world, bodies.get(ids[i]!)!, [t]);
    });
    advance(world, dt);
    stepMultibody(m, dt, tau);
    const sample = samples.find((s) => s.step === k);
    if (!sample) continue;
    const rigid = getClutchState(world, 'pack'),
      reduced = multibodyClutchState(m, 'pack');
    const a = differential ? getPlanetaryState(world, 'axle') : undefined;
    const b = differential ? multibodyPlanetaryState(m, 'axle') : undefined;
    yield { sample, rigid, reduced, a, b, world, left: joints.get('l')! };
  }
}

function compare(state: ClutchState, sample: (typeof ref.samples)[number]) {
  expect(state.slipAngle).toBeCloseTo(sample.slipAngle, 10);
  expect(state.slipSpeed).toBeCloseTo(sample.slipSpeed, 10);
  for (const key of ['positions', 'speeds', 'torques'] as const)
    for (const [i, x] of sample[key].slice(-2).entries()) expect(state[key][i]).toBeCloseTo(x, 9);
  expect(state.torques[0]! + state.torques[1]!).toBeCloseTo(0, 11);
  expect(state.torques[0]! * state.slipSpeed).toBeLessThan(1e-10);
  expect(state.impulses[0]).toBeCloseTo(state.torques[0]! * dt, 11);
}
for (const mode of ['release', 'asymmetric', 'oneWay', 'brake', 'differential'])
  it('matches measured Chrono clutch ' + mode + ' on rigid TS, WASM and reduced shafts', () => {
    for (const advance of [step, createWasmStepper()]) {
      let count = 0;
      for (const { sample, rigid, reduced, a, b, world, left } of trajectory(mode, advance)) {
        count++;
        compare(rigid, sample);
        compare(reduced, sample);
        expect(rigid.status).toBe(reduced.status);
        if (mode === 'oneWay' && sample.step === 30) expect(rigid.status).toBe('overrunning');
        if (mode === 'release' && sample.step === 110) expect(rigid.status).toBe('released');
        if (mode === 'differential' && sample.step === 45) expect(rigid.status).toBe('slipping');
        if (mode === 'differential' && sample.step === 150) expect(rigid.status).toBe('locked');
        expect(getJointReaction(world, left, 'clutch').torque[0]).toBeCloseTo(
          rigid.torques[0]!,
          11
        );
        expect(getJointReaction(world, left).torque[0]).toBeCloseTo(
          rigid.torques[0]! + (a?.torques[1] ?? 0),
          11
        );
        if (mode === 'differential') {
          for (const gear of [a!, b!]) {
            expect(gear.speeds[0]).toBeCloseTo(sample.speeds[0]!, 10);
            expect(gear.positions[0]).toBeCloseTo(sample.positions[0]!, 10);
            expect(gear.torques[0]).toBeCloseTo(sample.carrierTorque, 9);
          }
        }
      }
      expect(count).toBe(8);
    }
  });

it('integrates only the finite torque available after an instantaneous spin impulse', () => {
  const m = createMultibody({ gravity: zero, links: shafts(), clutches: [clutch('asymmetric')] });
  applyMultibodyImpulse(m, 'left', zero, undefined, [0, 0, 2]);
  expect(Array.from(m.velocity)).toEqual([0, 2, 0]);
  const energy = multibodyEnergy(m).kinetic;
  stepMultibody(m, 0.1, undefined, 10);
  const state = multibodyClutchState(m, 'pack');
  expect(state.impulses[0]).toBeCloseTo(-0.4, 12);
  expect(state.torques[0]).toBeCloseTo(-4, 12);
  expect(state.speeds[0]! + 3 * state.speeds[1]!).toBeCloseTo(2, 11);
  expect(multibodyEnergy(m).kinetic).toBeLessThan(energy);
  setMultibodyClutch(m, 'pack', { modulation: -1 });
  const speeds = Array.from(m.velocity);
  stepMultibody(m, 0.1);
  expect(Array.from(m.velocity)).toEqual(speeds);
  const phase = multibodyClutchState(m, 'pack').slipAngle;
  setMultibodyClutch(m, 'pack', { modulation: 2, torqueLimit: 100 });
  stepMultibody(m, 0.1);
  expect(multibodyClutchState(m, 'pack').slipAngle).toBeCloseTo(phase, 12);
  expect(multibodyClutchState(m, 'pack').slipSpeed).toBeCloseTo(0, 12);
});

it('holds a remote stop to the breakaway torque, then slips without exceeding the limit', () => {
  for (const torqueLimit of [3, 30]) {
    const m = createMultibody({
      gravity: zero,
      links: shafts().map((l) => (l.id === 'right' ? { ...l, limits: [-1, 0] } : l)),
      clutches: [{ ...clutch(''), torqueLimit }],
    });
    stepMultibody(m, 0.1, [0, 12, 0]);
    const load = Math.min(12, torqueLimit);
    expect(m.limitImpulse[2]).toBeCloseTo(-0.1 * load, 11);
    expect(m.velocity[2]).toBeCloseTo(0, 11);
    expect(m.velocity[1]).toBeCloseTo(0.1 * (12 - load), 11);
    expect(multibodyClutchState(m, 'pack').torques[0]).toBeCloseTo(-load, 10);
  }
});

const ball = {
  shape: { type: 'sphere', radius: 0.5 },
  density: 1,
  contributesMass: false,
  friction: 0,
  restitution: 1,
} as const;
it('reprojects sticking and slipping against a contact impulse through both shaft inertias', () => {
  for (const torqueLimit of [1, 10000]) {
    const world = createWorld({ dims: 3, gravity: zero });
    const m = createMultibody({
      gravity: zero,
      links: shafts()
        .slice(1)
        .map((l) => ({ ...l, speed: -2 })),
      clutches: [{ ...clutch(''), torqueLimit }],
    });
    const a = createMultibodyScene(world, m, new Map([['left', [{ ...ball, offset: [1, 0, 0] }]]]));
    addCollider(world, addBody(world, { type: 'static', position: [1, -1, 0] }), ball);
    const energy = multibodyEnergy(m).kinetic;
    const [hit] = stepMultibodyScene(a, 0.01, { coupleRigidBodies: true });
    // The left rotor takes 4 N m s, the right takes up to 3 times as much.
    const transfer = Math.min(12, torqueLimit * 0.01);
    expect(hit!.normalImpulse).toBeCloseTo(4 + transfer, 9);
    expect(m.velocity[0]).toBeCloseTo(2, 9);
    expect(m.velocity[1]).toBeCloseTo(-2 + transfer / 3, 9);
    const state = multibodyClutchState(m, 'pack');
    expect(state.impulses[0]).toBeCloseTo(-transfer, 9);
    expect(multibodyEnergy(m).kinetic).toBeLessThanOrEqual(energy + 1e-9);
    const saved = checksum(world);
    expect(() => stepMultibodyScene(a, 0.01, { efforts: [NaN, 0] })).toThrow();
    expect(checksum(world)).toBe(saved);
    expect(multibodyClutchState(m, 'pack')).toEqual(state);
  }
});

it('overcomes a sticking grounded brake on impact and accounts for the housing reaction', () => {
  const world = createWorld({ dims: 3, gravity: zero });
  const m = createMultibody({
    gravity: zero,
    links: shafts().slice(1, 2),
    clutches: [{ id: 'brake', ports: [{ fixed: true }, 'left'], torqueLimit: [0, 500] }],
  });
  const scene = createMultibodyScene(
    world,
    m,
    new Map([['left', [{ ...ball, offset: [1, 0, 0] }]]])
  );
  addCollider(
    world,
    addBody(world, { type: 'kinematic-velocity', position: [1, -1, 0], linearVelocity: [0, 2, 0] }),
    ball
  );
  const [hit] = stepMultibodyScene(scene, 0.01);
  expect(hit!.normalImpulse).toBeCloseTo(9, 9);
  expect(m.velocity[0]).toBeCloseTo(4, 9);
  expect(multibodyClutchState(m, 'brake').torques).toEqual([500, -500]);
});

it('sums the capacity over CCD slices and remaps local shaft indices in a scene group', () => {
  const world = createWorld({ dims: 3, gravity: zero });
  const m = createMultibody({
    gravity: zero,
    links: shafts('release'),
    clutches: [clutch('asymmetric')],
  });
  const n = createMultibody({ gravity: zero, links: shafts(), clutches: [clutch('asymmetric')] });
  const a = createMultibodyScene(world, m, new Map());
  const b = createMultibodyScene(world, n, new Map());
  const joint = createMultibodySceneJoint(a, b, {
    id: 'lock',
    type: 'fixed',
    linkA: 'carrier',
    linkB: 'carrier',
  });
  stepMultibodyScenes([{ ...b, efforts: [2, 0, 0] }, a], 0.1, {
    joints: [joint],
    continuous: { substeps: 5 },
  });
  expect(m.velocity[0]).toBeCloseTo(0.05, 11);
  expect(multibodyClutchState(m, 'pack').impulses[0]).toBeCloseTo(-0.4, 11);
  expect(multibodyClutchState(m, 'pack').torques[1]).toBeCloseTo(4, 11);
  expect(multibodyClutchState(n, 'pack').torques[0]).toBeCloseTo(0, 11);
  expect(n.velocity[1]).toBe(0);
});

it('restores a modulated brake in portable scenarios and live checkpoints', () => {
  const base = example().scenario;
  for (const format of ['json', 'yaml'] as const) {
    const scenario = { ...base, planetaries: [], clutches: [clutch('brake', ['l'])] };
    const loaded = loadScenario(serializeScenario(scenario, format), format);
    const { world, bodies, joints } = loaded;
    const left = bodies.get('left')!;
    setBodySolverOptions(world, left, { additionalSolverIterations: 3 });
    sleepBody(world, left);
    setClutch(world, 'pack', { torqueLimit: [-8, 12], modulation: 0.5 });
    applyTorque(world, left, [12]);
    step(world, dt);
    const state = getClutchState(world, 'pack');
    expect(state.speeds[0]).toBeCloseTo(8 * dt, 11);
    expect(state.torques).toEqual([-4, 4]);
    expect(state.impulses[0]).toBeCloseTo(-dt, 11);
    const restored = restoreScenario(snapshotScenario(loaded));
    expect(getClutchState(restored.world, 'pack')).toEqual(state);
    step(world, dt);
    step(restored.world, dt);
    expect(checksum(restored.world)).toBe(checksum(world));
    setBodyEnabled(world, left, false);
    expect(getClutchState(world, 'pack').status).toBe('disabled');
    expect(getClutchState(world, 'pack').torques).toEqual([0, 0]);
    setBodyEnabled(world, left, true);
    removeJoint(world, joints.get('l')!);
    expect(() => getClutchState(world, 'pack')).toThrow(/unknown/);
  }
});

it('isolates disengaged ports in worker jobs, then couples moving 3D bearings on re-engagement', async () => {
  const world = createWorld({ dims: 3, gravity: zero });
  const pairs = Array.from({ length: 3 }, () => {
    const body = () => addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
    const a = body(),
      b = body();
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
  const ports = pairs.slice(0, 2).map((p) => p.joint);
  addClutch(world, { id: 'pack', ports, torqueLimit: 1, modulation: 0 });
  const channels = [new MessageChannel(), new MessageChannel()];
  try {
    const run = createParallelStepper(
      channels.map(({ port1, port2 }) => {
        port2.on('message', (job: PhysicsJob) => port2.postMessage(runPhysicsJob(job)));
        return port1;
      })
    );
    applyTorque(world, pairs[0]!.b, [0, 0, 12]);
    expect((await run(world, dt)).islands).toBe(3);
    setClutch(world, 'pack', { modulation: 1 });
    const serial = structuredClone(world);
    step(serial, dt);
    expect((await run(world, dt)).islands).toBe(2);
    expect(checksum(world)).toBe(checksum(serial));
    const state = getClutchState(world, 'pack');
    expect(state.torques).toEqual([-1, 1]);
    expect(state.speeds[0]).toBeCloseTo(10 * dt, 11);
    expect(state.speeds[1]).toBeCloseTo(2 * dt, 11);
    for (const [i, { a, b }] of pairs.entries())
      expect(getAngularVelocity(world, a)[2]! + getAngularVelocity(world, b)[2]!).toBeCloseTo(
        i === 0 ? 12 * dt : 0,
        11
      );
    removeClutch(world, 'pack');
    expect(() => getClutchState(world, 'pack')).toThrow(/unknown/);
    expect(getJointReaction(world, ports[0]!, 'clutch').torque).toEqual(zero);
  } finally {
    for (const { port1, port2 } of channels) {
      port1.close();
      port2.close();
    }
  }
});

it('rejects active or invalid limits, malformed ports and nonrotary shafts transactionally', () => {
  const { world, joints } = example();
  const before = checksum(world);
  expect(() => setClutch(world, 'pack', { torqueLimit: 1, modulation: Infinity })).toThrow();
  expect(() => setClutch(world, 'pack', { torqueLimit: [3, 5] })).toThrow(/zero/);
  expect(() =>
    addClutch(world, { id: 'pack', ports: [joints.get('l')!, joints.get('r')!], torqueLimit: 3 })
  ).toThrow(/duplicate/);
  expect(checksum(world)).toBe(before);
  const build = (...clutches: ClutchDescriptor[]) =>
    createMultibody({ gravity: zero, links: shafts(), clutches });
  const c = clutch('');
  for (const torqueLimit of [-1, [1, 2], [-2, -1], [-1, 1, 3], [-1, Infinity]])
    expect(() => build({ ...c, torqueLimit })).toThrow();
  expect(() => build(c, c)).toThrow(/duplicate/);
  expect(() => build({ ...c, ports: ['left', 'left'] })).toThrow(/distinct/);
  expect(() => build({ ...c, ports: [{ fixed: true }, { fixed: true }] })).toThrow(/distinct/);
  expect(() => build({ ...c, ports: ['left', 'missing'] })).toThrow(/rotary/);
  expect(() =>
    createMultibody({
      links: shafts().map((l) => ({ ...l, type: 'prismatic', axis: [1, 0, 0] })),
      clutches: [c],
    })
  ).toThrow(/rotary/);
  const m = build(c);
  const old = multibodyClutchState(m, 'pack');
  expect(() => setMultibodyClutch(m, 'pack', { modulation: NaN, torqueLimit: 6 })).toThrow();
  expect(multibodyClutchState(m, 'pack')).toEqual(old);
});

it('preserves independent bearing loads when releasing either of two grounded packs', () => {
  const base = example().scenario;
  const brake = clutch('brake', ['l']);
  for (const run of [step, createWasmStepper()]) {
    const { world, joints } = createScenario({
      ...base,
      planetaries: [],
      joints: base.joints!.map((j) =>
        j.id === 'l' ? { ...j, motorSpeed: 10, maxMotorTorque: 20 } : j
      ),
      clutches: [brake, { ...brake, id: 'second', torqueLimit: 4 }],
    });
    const left = joints.get('l')!;
    run(world, dt);
    expect(getJointReaction(world, left, 'motor').torque[0]).toBeCloseTo(20, 11);
    expect(getJointReaction(world, left, 'clutch').torque[0]).toBeCloseTo(-12, 11);
    expect(getClutchState(world, 'pack').speeds[0]).toBeCloseTo(8 * dt, 11);
    setClutch(world, 'pack', { modulation: 0 });
    expect(getJointReaction(world, left, 'clutch').torque[0]).toBeCloseTo(-4, 11);
    expect(getJointReaction(world, left).torque[0]).toBeCloseTo(16, 11);
    removeClutch(world, 'second');
    expect(getJointReaction(world, left).torque[0]).toBeCloseTo(20, 11);
  }
});
