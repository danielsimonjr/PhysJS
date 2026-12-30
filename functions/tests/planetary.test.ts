import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { MessageChannel } from 'node:worker_threads';
import {
  addBody,
  addCollider,
  addJoint,
  addPlanetary,
  applyMultibodyImpulse,
  applyTorque,
  checksum,
  createMultibody,
  createMultibodyScene,
  createParallelStepper,
  createScenario,
  createWasmStepper,
  createWorld,
  forwardDynamics,
  getAngularVelocity,
  getJointReaction,
  getPlanetaryState,
  inverseKinematics,
  loadScenario,
  multibodyEnergy,
  multibodyPlanetaryState,
  removeJoint,
  removePlanetary,
  restoreScenario,
  runPhysicsJob,
  serializeScenario,
  setBodyEnabled,
  setBodySolverOptions,
  sleepBody,
  snapshotScenario,
  step,
  stepMultibody,
  stepMultibodyScene,
  type MultibodyLink,
  type PhysicsJob,
  type PlanetaryDescriptor,
  type PlanetaryState,
} from '../src/index';
import ref from './fixtures/chrono-planetary.json';

const dt = 1 / ref.hz;
const zero = [0, 0, 0];
const ids = ['carrier', 'left', 'right'];
const example = () =>
  loadScenario(
    readFileSync(new URL('../../examples/planetary.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
function shafts(mode = 'axle'): MultibodyLink[] {
  return ref.inertias.map((j, i) => ({
    id: ids[i]!,
    type: 'revolute',
    mass: 1,
    inertia: [j, j, j],
    speed: mode === 'impact' && i === 1 ? 2 : 0,
  }));
}
function transmission(mode: string, ports = ids): PlanetaryDescriptor {
  return mode === 'reducer'
    ? { id: 'axle', ports: [ports[0]!, ports[1]!, { fixed: true }], ordinaryRatio: -0.25 }
    : { id: 'axle', ports };
}
function applied(mode: string, k: number) {
  if (mode === 'reducer') return [0, 10, 0];
  if (mode === 'impact') return zero;
  return k <= 30 ? [12, 0, 0] : k <= 60 ? [12, -4, 0] : [0, 0, -6];
}
function compare(state: PlanetaryState, sample: (typeof ref.samples)[number]) {
  expect(state.speed).toBeCloseTo(0, 10);
  expect(state.error).toBeCloseTo(0, 10);
  for (const key of ['positions', 'speeds', 'torques'] as const)
    for (const [i, x] of sample[key].entries()) expect(state[key][i]).toBeCloseTo(x, 8);
  expect(state.torques.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 10);
  expect(state.torques.reduce((sum, t, i) => sum + t * state.speeds[i]!, 0)).toBeCloseTo(0, 9);
}
for (const mode of ['axle', 'reducer', 'impact'])
  it('matches Chrono three-shaft ' + mode + ' measurements on rigid and reduced mechanisms', () => {
    const base = example().scenario;
    const samples = ref.samples.filter((s) => s.mode === mode);
    expect(samples).toHaveLength(4);
    for (const advance of [step, createWasmStepper()]) {
      const loaded =
        mode === 'axle'
          ? example()
          : createScenario({
              ...base,
              instances: base.instances.map((item) =>
                item.id === 'left' && mode === 'impact' ? { ...item, angularVelocity: [2] } : item
              ),
              planetaries: [transmission(mode, ['c', 'l', 'r'])],
            });
      const { world, bodies, joints } = loaded;
      const m = createMultibody({
        gravity: zero,
        links: shafts(mode),
        planetaries: [transmission(mode)],
      });
      for (let k = 1; k <= 90; k++) {
        const tau = applied(mode, k);
        tau.forEach((t, i) => {
          if (t) applyTorque(world, bodies.get(ids[i]!)!, [t]);
        });
        advance(world, dt);
        stepMultibody(m, dt, tau);
        const sample = samples.find((s) => s.step === k);
        if (!sample) continue;
        const rigid = getPlanetaryState(world, 'axle');
        compare(rigid, sample);
        compare(multibodyPlanetaryState(m, 'axle'), sample);
        for (const [i, name] of ['c', 'l', 'r'].entries()) {
          if (mode === 'reducer' && i === 2) continue;
          const joint = joints.get(name)!;
          expect(getJointReaction(world, joint, 'planetary').torque[0]).toBeCloseTo(
            rigid.torques[i]!,
            10
          );
          expect(getJointReaction(world, joint).torque[0]).toBeCloseTo(rigid.torques[i]!, 10);
        }
      }
    }
  });

it('keeps the second independent wheel speed and reflects a wheel impulse into all ports', () => {
  const m = createMultibody({
    gravity: zero,
    links: shafts(),
    planetaries: [transmission('axle')],
  });
  const a = forwardDynamics(m, [12, 0, 0]);
  for (const [i, x] of [2.4, 3.6, 1.2].entries()) expect(a[i]).toBeCloseTo(x, 12);
  applyMultibodyImpulse(m, 'left', zero, undefined, [0, 0, 2]);
  for (const [i, x] of [0.6, 1.4, -0.2].entries()) expect(m.velocity[i]).toBeCloseTo(x, 12);
  expect(multibodyEnergy(m).kinetic).toBeCloseTo(1.4, 12);
  const fit = inverseKinematics(
    m,
    [
      { id: 'carrier', rotation: [Math.cos(0.15), 0, 0, Math.sin(0.15)] },
      { id: 'left', rotation: [Math.cos(0.2), 0, 0, Math.sin(0.2)] },
    ],
    { tolerance: 1e-9 }
  );
  expect(fit.converged).toBe(true);
  expect(fit.position[2]).toBeCloseTo(0.2, 8);
});

it('reflects an elastic strike on an offset wheel point through all three shaft inertias', () => {
  const m = createMultibody({
    gravity: zero,
    links: shafts().map((l, i) => ({ ...l, speed: [-1, -2, 0][i]! })),
    planetaries: [transmission('axle')],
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
    new Map([['left', [{ ...ball, offset: [1, 0, 0] }]]])
  );
  addCollider(world, addBody(world, { type: 'static', position: [1, -1, 0] }), ball);
  const energy = multibodyEnergy(m).kinetic;
  const impact = stepMultibodyScene(scene, dt, { coupleRigidBodies: true })[0]!;
  expect(impact.normalImpulse).toBeCloseTo(4 / 0.7, 9);
  expect(m.velocity[1]).toBeCloseTo(2, 10);
  expect(multibodyEnergy(m).kinetic).toBeCloseTo(energy, 10);
  const state = multibodyPlanetaryState(m, 'axle');
  expect(state.impulses[0]).toBeCloseTo((2 * 0.3 * 4) / 0.7, 10);
  expect(state.impulses[1]).toBeCloseTo((-0.3 * 4) / 0.7, 10);
  expect(state.speed).toBeCloseTo(0, 10);
  const saved = checksum(world);
  expect(() => stepMultibodyScene(scene, dt, { efforts: [0, 0, NaN] })).toThrow();
  expect(checksum(world)).toBe(saved);
  expect(multibodyPlanetaryState(m, 'axle')).toEqual(state);
});

it('saves a grounded reducer in JSON, YAML and a live checkpoint, including its housing reaction', () => {
  const base = example().scenario;
  const initial = { ...base, planetaries: [transmission('reducer', ['c', 'l', 'r'])] };
  for (const format of ['json', 'yaml'] as const) {
    const loaded = loadScenario(serializeScenario(initial, format), format);
    const { world, bodies } = loaded;
    setBodySolverOptions(world, bodies.get('left')!, { additionalSolverIterations: 3 });
    sleepBody(world, bodies.get('carrier')!);
    applyTorque(world, bodies.get('left')!, [10]);
    step(world, dt);
    const state = getPlanetaryState(world, 'axle');
    expect(state.speeds[0]).toBeCloseTo(5 / 648, 10);
    expect(state.speeds[1]).toBeCloseTo(25 / 648, 10);
    expect(state.torques[2]).toBeCloseTo(-80 / 27, 10);
    const loadedAgain = restoreScenario(snapshotScenario(loaded));
    expect(getPlanetaryState(loadedAgain.world, 'axle')).toEqual(state);
    step(world, dt);
    step(loadedAgain.world, dt);
    expect(checksum(loadedAgain.world)).toBe(checksum(world));
  }
});

it('captures phase, respects wheel stops and optionally allows phase drift', () => {
  const links = shafts().map((l, i) => ({
    ...l,
    coordinate: [0.25, 2, -1][i]!,
    ...(i === 1 && { limits: [-2, 2] }),
  }));
  for (const avoidPhaseDrift of [false, true]) {
    const m = createMultibody({
      gravity: zero,
      links,
      planetaries: [{ id: 'axle', ports: ids, avoidPhaseDrift }],
    });
    expect(multibodyPlanetaryState(m, 'axle').phase).toBe(0.5);
    stepMultibody(m, dt, [12, 0, 0]);
    // The left wheel stop carries the entire positive port reaction.
    const state = multibodyPlanetaryState(m, 'axle');
    expect(m.velocity[1]).toBeCloseTo(0, 11);
    expect(m.velocity[2]).toBeCloseTo(2 * m.velocity[0]!, 11);
    expect(m.limitImpulse[1]).toBeCloseTo(-state.impulses[1]!, 10);
    m.position[2]! += 0.1;
    stepMultibody(m, dt);
    expect(multibodyPlanetaryState(m, 'axle').error).toBeCloseTo(avoidPhaseDrift ? 0 : 0.1, 10);
  }
});

it('dispatches all six shaft bodies in one worker island and conserves angular momentum', async () => {
  const world = createWorld({ dims: 3, gravity: zero });
  const pairs = Array.from({ length: 4 }, () => {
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
  const ports = pairs.slice(0, 3).map(({ joint }) => joint);
  addPlanetary(world, { id: 'axle', ports });
  const saved = checksum(world);
  expect(() => addPlanetary(world, { id: 'axle', ports })).toThrow(/duplicate/);
  expect(checksum(world)).toBe(saved);
  setBodySolverOptions(world, pairs[2]!.b, { additionalPgsIterations: 4 });
  applyTorque(world, pairs[0]!.b, [0, 0, 12]);
  const serial = structuredClone(world);
  const channels = [new MessageChannel(), new MessageChannel()];
  try {
    const parallel = createParallelStepper(
      channels.map(({ port1, port2 }) => {
        port2.on('message', (job: PhysicsJob) => port2.postMessage(runPhysicsJob(job)));
        return port1;
      })
    );
    step(serial, dt);
    const summary = await parallel(world, dt);
    expect(summary.islands).toBe(2);
    expect(summary.jobs).toBe(2);
    expect(checksum(world)).toBe(checksum(serial));
    for (const speed of getPlanetaryState(world, 'axle').speeds)
      expect(speed).toBeCloseTo((12 * dt) / 3, 12);
    for (const [i, { a, b }] of pairs.entries())
      expect(getAngularVelocity(world, a)[2]! + getAngularVelocity(world, b)[2]!).toBeCloseTo(
        i === 0 ? 12 * dt : 0,
        12
      );
    setBodyEnabled(world, pairs[2]!.b, false);
    expect(getPlanetaryState(world, 'axle').torques).toEqual(zero);
    expect(getJointReaction(world, ports[0]!, 'planetary').torque).toEqual(zero);
    setBodyEnabled(world, pairs[2]!.b, true);
    removePlanetary(world, 'axle');
    expect(() => getPlanetaryState(world, 'axle')).toThrow(/unknown/);
    addPlanetary(world, { id: 'axle', ports });
    setBodyEnabled(world, pairs[2]!.b, false);
    applyTorque(world, pairs[0]!.b, [0, 0, 12]);
    step(world, dt);
    expect(getPlanetaryState(world, 'axle').speed).toBeCloseTo(-24 * dt, 10);
    setBodyEnabled(world, pairs[2]!.b, true);
    removeJoint(world, ports[2]!);
    expect(() => getPlanetaryState(world, 'axle')).toThrow(/unknown/);
  } finally {
    for (const { port1, port2 } of channels) {
      port1.close();
      port2.close();
    }
  }
});

it('rejects unbalanced, singular, repeated, unknown and nonscalar ports', () => {
  const build = (...planetaries: PlanetaryDescriptor[]) =>
    createMultibody({ links: shafts(), planetaries });
  const p = transmission('axle');
  expect(() => build(p, p)).toThrow(/duplicate/);
  for (const ratios of [
    [1, 1, 1],
    [1, 0, -1],
    [1, Infinity, -1],
    [0, 0, 0],
    [1, 2],
  ])
    expect(() => build({ ...p, ratios })).toThrow(/ratios/);
  for (const ordinaryRatio of [0, 1, Infinity])
    expect(() => build({ ...p, ordinaryRatio })).toThrow();
  expect(() => build({ ...p, ordinaryRatio: -1, ratios: [-2, 1, 1] })).toThrow(/choose/);
  expect(() => build({ ...p, ports: ['left', 'left', 'right'] })).toThrow(/distinct/);
  expect(() => build({ ...p, ports: ['left', { fixed: true }, { fixed: true }] })).toThrow(
    /distinct/
  );
  expect(() => build({ ...p, ports: ['left', 'right', 'missing'] })).toThrow(/rotary/);
  expect(() =>
    createMultibody({
      links: [...shafts().slice(0, 2), { id: 'right', type: 'fixed', mass: 1, inertia: [1, 1, 1] }],
      planetaries: [p],
    })
  ).toThrow(/rotary/);
  expect(() => createScenario({ ...example().scenario, planetaries: [p] })).toThrow(
    /planetary joint/
  );
});

it('solves a locked differential with a mimic row and reports each contribution separately', () => {
  const base = example().scenario;
  const locked = createScenario({
    ...base,
    world: { ...base.world, solver: { iterations: 48 } },
    joints: base.joints!.map((j) => (j.id === 'l' ? { ...j, mimic: { joint: 'r' } } : j)),
  });
  const { world, bodies, joints } = locked;
  applyTorque(world, bodies.get('carrier')!, [12]);
  step(world, dt);
  const model = createMultibody({
    gravity: zero,
    links: shafts().map((l) => (l.id === 'left' ? { ...l, mimic: { joint: 'right' } } : l)),
    planetaries: [transmission('axle')],
  });
  stepMultibody(model, dt, [12, 0, 0], 4);
  // All wheels now have the same angular acceleration, 12/(2+1+3).
  for (const state of [getPlanetaryState(world, 'axle'), multibodyPlanetaryState(model, 'axle')]) {
    for (const w of state.speeds) expect(w).toBeCloseTo(2 * dt, 11);
    for (const [i, t] of [-8, 4, 4].entries()) expect(state.torques[i]).toBeCloseTo(t, 10);
  }
  const left = joints.get('l')!;
  expect(getJointReaction(world, left, 'planetary').torque[0]).toBeCloseTo(4, 10);
  expect(getJointReaction(world, left, 'mimic').torque[0]).toBeCloseTo(-2, 10);
  expect(getJointReaction(world, left).torque[0]).toBeCloseTo(2, 10);
});

it('cancels the common parent term before computing the three-port effective inertia', () => {
  const world = createWorld({ dims: 3, gravity: zero, solver: { iterations: 1 } });
  const body = (j: number) => addBody(world, { type: 'dynamic', mass: 1, inertia: [j, j, j] });
  const frame = body(0.001);
  const shafts = ref.inertias.map(body);
  const ports = shafts.map((shaft) =>
    addJoint(world, {
      type: 'hinge',
      bodyA: frame,
      bodyB: shaft,
      axis: [0, 0, 1],
      anchorA: zero,
      continuousAngle: true,
    })
  );
  addPlanetary(world, { id: 'axle', ports, ratios: [2, -1, -1] });
  applyTorque(world, shafts[0]!, [0, 0, 12]);
  step(world, dt);
  expect(getAngularVelocity(world, frame)[2]).toBeCloseTo(0, 10);
  const state = getPlanetaryState(world, 'axle');
  for (const [i, w] of [0.01, 0.015, 0.005].entries()) expect(state.speeds[i]).toBeCloseTo(w, 10);
});
