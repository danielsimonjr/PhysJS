import { expect, it } from 'bun:test';
import { MessageChannel } from 'node:worker_threads';
import {
  applyMultibodyImpulse,
  addBody,
  addCollider,
  createWorld,
  createMultibodyScene,
  multibodyEnergy,
  checksum,
  commandUrdfMotor,
  createMultibody,
  createParallelStepper,
  createScenario,
  createUrdfMultibodyScene,
  createWasmStepper,
  forwardDynamics,
  forwardKinematics,
  getAngularVelocity,
  getJoint,
  getJointCoordinate,
  getJointReaction,
  getPosition,
  importUrdf,
  inverseKinematics,
  loadScenario,
  multibodyFromUrdf,
  multibodyMimicState,
  removeJoint,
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
  urdfLinkPose,
  type PhysicsJob,
  type UrdfNode,
} from '../src/index';
import reference from './fixtures/chrono-mimic.json';

const zero = [0, 0, 0];
const dt = 1 / reference.hz;
function el(
  nodeName: string,
  attrs: Record<string, string> = {},
  ...childNodes: UrdfNode[]
): UrdfNode {
  return { nodeName, nodeType: 1, childNodes, getAttribute: (key) => attrs[key] ?? null };
}
function link(name: string, inertia: number) {
  const j = String(inertia);
  return el(
    'link',
    { name },
    el(
      'inertial',
      {},
      el('mass', { value: j }),
      el('inertia', { ixx: j, iyy: j, izz: j, ixy: '0', iyz: '0', ixz: '0' })
    )
  );
}
const base = el('link', { name: 'base' });
const documentOf = (...nodes: UrdfNode[]) => ({
  documentElement: el('robot', { name: 'coupled_shafts' }, ...nodes),
});
const mimic = (joint: string, multiplier?: number, offset?: number) =>
  el('mimic', {
    joint,
    ...(multiplier !== undefined && { multiplier: String(multiplier) }),
    ...(offset !== undefined && { offset: String(offset) }),
  });
const stop = (a: number, b: number) =>
  el('limit', { lower: String(a), upper: String(b), velocity: '200', effort: '100' });
function joint(name: string, child: string, type: string, ...nodes: UrdfNode[]) {
  return el(
    'joint',
    { type, name },
    el('parent', { link: 'base' }),
    el('child', { link: child }),
    el('axis', { xyz: '0 0 1' }),
    ...nodes
  );
}

function shafts(multiplier: number, type = 'continuous') {
  const limits = type === 'prismatic' ? [stop(-10, 10)] : [];
  return importUrdf(
    documentOf(
      base,
      link('input', 2),
      link('output', 3),
      joint(
        'follower',
        'output',
        type,
        el('origin', { xyz: '1 0 0' }),
        mimic('driver', multiplier, reference.offset),
        ...limits
      ),
      joint('driver', 'input', type, ...limits)
    ),
    { gravity: zero }
  );
}

for (const type of ['continuous', 'prismatic'])
  it(
    'matches the Chrono shaft load reversal on both rigid steppers and reduced ' + type + ' joints',
    () => {
      for (const advance of [step, createWasmStepper()])
        for (const multiplier of [-2, 0.5, 1]) {
          const robot = shafts(multiplier, type);
          const { world, joints } = robot;
          expect(robot.mimics?.get('follower')).toEqual({
            joint: 'driver',
            multiplier,
            offset: reference.offset,
          });
          const m = multibodyFromUrdf(robot);
          const samples = reference.samples.filter((s) => s.multiplier === multiplier);
          expect(samples).toHaveLength(3);
          const coord = (name: string) => getJointCoordinate(world, joints.get(name)!);
          expect(coord('follower').position).toBeCloseTo(reference.offset, 12);
          for (let k = 1; k <= 60; k++) {
            const first = k <= 30;
            commandUrdfMotor(robot, first ? 'driver' : 'follower', {
              mode: 'effort',
              target: first ? 5 : -4,
            });
            advance(world, dt);
            stepMultibody(m, dt, first ? [0, 5] : [-4, 0]);
            const sample = samples.find((s) => s.step === k);
            if (!sample) continue;
            const state = multibodyMimicState(m, 'output');
            expect(state.source).toBe('input');
            expect(state.error).toBeCloseTo(0, 12);
            expect(state.speed).toBeCloseTo(0, 12);
            for (const [i, name] of ['driver', 'follower'].entries()) {
              const reaction = getJointReaction(world, joints.get(name)!, 'mimic');
              const effort = type === 'prismatic' ? reaction.force : reaction.torque;
              expect(coord(name).position).toBeCloseTo(sample.position[i]!, 10);
              expect(coord(name).speed).toBeCloseTo(sample.speed[i]!, 10);
              expect(effort[2]).toBeCloseTo(sample.reaction[i]!, 8);
              expect(m.position[1 - i]).toBeCloseTo(sample.position[i]!, 10);
              expect(m.velocity[1 - i]).toBeCloseTo(sample.speed[i]!, 10);
              expect(i ? state.effort : state.sourceEffort).toBeCloseTo(sample.reaction[i]!, 8);
            }
          }
        }
    }
  );

it('uses a shared moving body once in the effective mass and transfers torque through a serial hinge', () => {
  const model = documentOf(
    base,
    link('input', 2),
    link('output', 3),
    joint('driver', 'input', 'continuous'),
    el(
      'joint',
      { type: 'continuous', name: 'follower' },
      el('parent', { link: 'input' }),
      el('child', { link: 'output' }),
      el('axis', { xyz: '0 0 1' }),
      mimic('driver', -2)
    )
  );
  const robot = importUrdf(model, { gravity: zero });
  const m = multibodyFromUrdf(robot);
  commandUrdfMotor(robot, 'driver', { mode: 'effort', target: 5 });
  step(robot.world, dt);
  stepMultibody(m, dt, [5, 0]);
  // Absolute speeds are +v and -v. Reflected inertia is 2 + 3.
  expect(m.velocity[0]).toBeCloseTo(dt, 12);
  expect(m.velocity[1]).toBeCloseTo(-2 * dt, 12);
  expect(getAngularVelocity(robot.world, robot.bodies.get('input')!)[2]).toBeCloseTo(dt, 12);
  expect(getAngularVelocity(robot.world, robot.bodies.get('output')!)[2]).toBeCloseTo(-dt, 12);
});

it('propagates a chain of signed offsets and reflects follower limits before placing the links', () => {
  const robot = importUrdf(
    documentOf(
      base,
      link('a', 1),
      link('b', 1),
      link('c', 1),
      link('d', 1),
      joint('stage3', 'c', 'prismatic', stop(1, 2), mimic('stage2')),
      joint('stage2', 'b', 'prismatic', stop(-5, 5), mimic('stage1', -2, 0.25)),
      joint('stage1', 'a', 'prismatic', stop(-1, 1)),
      joint('fixedAngle', 'd', 'continuous', mimic('stage1', 0, 7))
    ),
    {
      gravity: zero,
      rootPose: { position: [0, 0, 1], rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0] },
    }
  );
  const scene = createUrdfMultibodyScene(robot);
  const m = scene.multibody;
  expect(Array.from(m.position)).toEqual([1, 1, -0.375, 7]);
  const frames = forwardKinematics(m);
  for (const [id, q] of [
    ['c', 1],
    ['b', 1],
    ['a', -0.375],
    ['d', 0],
  ] as const) {
    expect(urdfLinkPose(robot, id).position[0]).toBeCloseTo(q, 12);
    expect(frames.find((f) => f.id === id)!.position[0]).toBeCloseTo(q, 12);
    expect(getPosition(scene.world, scene.bodies.get(id)!)[0]).toBeCloseTo(q, 12);
  }
  expect(getJointCoordinate(robot.world, robot.joints.get('fixedAngle')!).position).toBeCloseTo(
    7,
    12
  );
  // Drive into the lower travel stop on stage3. Its load reaches stage1.
  stepMultibodyScene(scene, dt, { efforts: [0, 0, 10, 4] });
  expect(Math.hypot(...m.velocity)).toBeLessThan(1e-10);
  expect(m.limitImpulse[0]).toBeCloseTo(5 * dt, 9);
  expect(multibodyMimicState(m, 'd').effort).toBeCloseTo(-4, 10);
  expect(multibodyMimicState(m, 'b').sourceEffort).toBeCloseTo(-10, 9);
});

it('preserves home angles, motor action, reaction and exact restart across named scenarios', () => {
  for (const format of ['json', 'yaml'] as const) {
    const robot = shafts(-2);
    const loaded = loadScenario(serializeScenario(robot.scenario, format), format);
    expect(checksum(loaded.world)).toBe(checksum(robot.world));
    commandUrdfMotor(robot, 'driver', { mode: 'speed', target: 3, maxEffort: 20 });
    for (let i = 0; i < 12; i++) step(robot.world, dt);
    const copy = restoreScenario(snapshotScenario(robot));
    for (let i = 0; i < 12; i++) {
      step(robot.world, dt);
      step(copy.world, dt);
    }
    expect(checksum(copy.world)).toBe(checksum(robot.world));
    const get = (name: string) => getJointCoordinate(copy.world, copy.joints.get(name)!);
    expect(get('follower').position).toBeCloseTo(-2 * get('driver').position + 0.375, 11);
    expect(get('follower').speed).toBeCloseTo(-2 * get('driver').speed, 11);
    expect(get('follower').speed).toBeLessThan(0);
  }
});

it('projects generalized loads, impulses and IK through a mixed rotary and linear transmission', () => {
  const m = createMultibody({
    gravity: zero,
    links: [
      { id: 'spool', mass: 2, inertia: [2, 2, 2], type: 'revolute' },
      {
        id: 'slide',
        mass: 3,
        inertia: [3, 3, 3],
        type: 'prismatic',
        axis: [1, 0, 0],
        mimic: { joint: 'spool', multiplier: 0.5, offset: 0.25 },
      },
    ],
  });
  const acceleration = forwardDynamics(m, [0, 5]);
  expect(acceleration[0]).toBeCloseTo(2.5 / 2.75, 12);
  applyMultibodyImpulse(m, 'slide', [5, 0, 0]);
  expect(m.velocity[0]).toBeCloseTo(2.5 / 2.75, 12);
  expect(m.velocity[1]).toBeCloseTo(1.25 / 2.75, 12);
  const solution = inverseKinematics(m, [{ id: 'slide', position: [0.75, 0, 0] }], {
    tolerance: 1e-9,
  });
  expect(solution.converged).toBe(true);
  expect(solution.position[0]).toBeCloseTo(1, 8);
  expect(solution.position[1]).toBeCloseTo(0.75, 8);
  expect(m.position[0]).toBe(0);
});

it('rejects dangling, cyclic, incompatible and malformed mimic constraints', () => {
  const parse = (source: UrdfNode, follower: UrdfNode) =>
    importUrdf(documentOf(base, link('a', 1), link('b', 1), source, follower));
  const first = joint('s', 'a', 'continuous');
  const second = joint('f', 'b', 'continuous', mimic('s'));
  expect(() => parse(joint('s', 'a', 'continuous', mimic('f')), second)).toThrow(/cycle/);
  expect(() => parse(joint('s', 'a', 'fixed'), second)).toThrow(/scalar/);
  expect(() => parse(first, joint('f', 'b', 'prismatic', stop(-1, 1), mimic('s', 0, 2)))).toThrow(
    /offset/
  );
  expect(() =>
    parse(
      joint('s', 'a', 'prismatic', stop(-1, 1)),
      joint('f', 'b', 'prismatic', stop(2, 3), mimic('s'))
    )
  ).toThrow(/limits/);
  expect(() => parse(first, joint('f', 'b', 'continuous', mimic('s'), mimic('s')))).toThrow(
    /duplicate/
  );
  expect(() => parse(first, joint('f', 'b', 'continuous', mimic('s', Infinity)))).toThrow(/number/);
  expect(() => parse(first, joint('f', 'b', 'continuous', mimic('bogus')))).toThrow(/unknown/);
  expect(() =>
    importUrdf(documentOf(base, link('a', 1), link('b', 1), first, second), { chronoMotors: ['s'] })
  ).toThrow(/authored/);
});

it('solves four-body rows on workers with one island per coupled pair and preserves pair momentum', async () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const scene = createScenario({
    version: 1,
    world: { dims: 3, gravity: zero },
    assets: [
      { id: 'unit', body: { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: zero } },
    ],
    instances: ids.map((id) => ({
      id,
      asset: 'unit',
      angularVelocity: [0, 0, id === 'b' ? 1 : 0],
    })),
    joints: [
      {
        id: 'driver',
        type: 'hinge',
        bodyA: 'a',
        bodyB: 'b',
        axis: [0, 0, 1],
        anchorA: zero,
        continuousAngle: true,
      },
      {
        id: 'follower',
        type: 'hinge',
        bodyA: 'c',
        bodyB: 'd',
        axis: [0, 0, 1],
        anchorA: zero,
        continuousAngle: true,
        mimic: { joint: 'driver', multiplier: -2 },
      },
      { id: 'other', type: 'fixed', bodyA: 'e', bodyB: 'f', anchorA: zero },
    ],
  });
  setBodySolverOptions(scene.world, scene.bodies.get('b')!, { additionalPgsIterations: 3 });
  const serial = structuredClone(scene.world);
  const channels = [new MessageChannel(), new MessageChannel()];
  try {
    const parallel = createParallelStepper(
      channels.map(({ port1, port2 }) => {
        port2.on('message', (job: PhysicsJob) => port2.postMessage(runPhysicsJob(job)));
        return port1;
      })
    );
    step(serial, dt);
    const report = await parallel(scene.world, dt);
    expect(report.islands).toBe(2);
    expect(report.jobs).toBe(2);
    expect(checksum(scene.world)).toBe(checksum(serial));
    const w = (id: string) => getAngularVelocity(serial, scene.bodies.get(id)!)[2]!;
    expect(w('b') - w('a')).toBeCloseTo(0.2, 12);
    expect(w('d') - w('c')).toBeCloseTo(-0.4, 12);
    expect(w('a') + w('b')).toBeCloseTo(1, 12);
    expect(w('c') + w('d')).toBeCloseTo(0, 12);
  } finally {
    for (const { port1, port2 } of channels) {
      port1.close();
      port2.close();
    }
  }
});

it('wakes a separate branch, follows local substeps and releases a follower when its source is removed', () => {
  const robot = shafts(-2);
  const { world, bodies, joints } = robot;
  const driver = joints.get('driver')!,
    follower = joints.get('follower')!;
  const output = bodies.get('output')!;
  setBodySolverOptions(world, bodies.get('input')!, { additionalSolverIterations: 3 });
  sleepBody(world, output);
  commandUrdfMotor(robot, 'driver', { mode: 'effort', target: 5 });
  step(world, dt);
  const q = getJointCoordinate(world, driver),
    r = getJointCoordinate(world, follower);
  expect(q.position).toBeCloseTo(((5 / 14) * dt * dt * 5) / 8, 12);
  expect(r.position).toBeCloseTo(-2 * q.position + reference.offset, 12);
  expect(r.speed).toBeCloseTo(-2 * q.speed, 12);
  setBodyEnabled(world, output, false);
  commandUrdfMotor(robot, 'driver', { mode: 'effort', target: 5 });
  step(world, dt);
  expect(getJointCoordinate(world, driver).speed).toBeCloseTo(q.speed + (5 / 2) * dt, 12);
  setBodyEnabled(world, output, true);
  removeJoint(world, driver);
  expect(getJoint(world, follower)?.mimic).toBeUndefined();
  step(world, dt);
  expect(getJointReaction(world, follower, 'mimic').torque).toEqual(zero);
});

it('reflects inertia and contact impulses through a rotary-to-linear follower', () => {
  const m = createMultibody({
    gravity: zero,
    links: [
      { id: 'spool', mass: 2, inertia: [2, 2, 2], type: 'revolute', speed: 4 },
      {
        id: 'slide',
        mass: 3,
        inertia: [3, 3, 3],
        type: 'prismatic',
        axis: [1, 0, 0],
        mimic: { joint: 'spool', multiplier: 0.5 },
      },
    ],
  });
  const world = createWorld({ dims: 3, gravity: zero });
  const ball = {
    shape: { type: 'sphere', radius: 0.5 },
    density: 1,
    contributesMass: false,
    restitution: 1,
    friction: 0,
  } as const;
  const scene = createMultibodyScene(world, m, new Map([['slide', [ball]]]));
  addCollider(world, addBody(world, { type: 'static', position: [1, 0, 0] }), ball);
  const initial = multibodyEnergy(m).kinetic;
  const impact = stepMultibodyScene(scene, dt, { coupleRigidBodies: true })[0]!;
  // Effective mass at the point is 3 + 2/0.5² = 11 kg. For rebound,
  // Delta v = -4 m/s, split into the wall impulse -44 and +32 from the spool.
  expect(impact.normalImpulse).toBeCloseTo(44, 10);
  expect(m.velocity[0]).toBeCloseTo(-4, 10);
  expect(m.velocity[1]).toBeCloseTo(-2, 10);
  expect(multibodyEnergy(m).kinetic).toBeCloseTo(initial, 10);
  const state = multibodyMimicState(m, 'slide');
  expect(state.impulse).toBeCloseTo(32, 10);
  expect(state.sourceEffort * dt).toBeCloseTo(-16, 10);
  const saved = checksum(world);
  expect(() => stepMultibodyScene(scene, dt, { efforts: [Infinity, 0] })).toThrow();
  expect(checksum(world)).toBe(saved);
  expect(multibodyMimicState(m, 'slide')).toEqual(state);
});

it('retains nonzero winding, shifted child COM and a nested slider mount under a floating parent', () => {
  const source = joint('drive', 'input', 'continuous');
  const pivot = joint('pivot', 'arm', 'continuous', mimic('drive', -3, 7));
  const slider = el(
    'joint',
    { type: 'prismatic', name: 'slide' },
    el('parent', { link: 'arm' }),
    el('child', { link: 'finger' }),
    el('origin', { xyz: '1 0 0' }),
    stop(-2, 2),
    mimic('pivot', 0.1)
  );
  const finger = el(
    'link',
    { name: 'finger' },
    el(
      'inertial',
      {},
      el('origin', { xyz: '0.3 0 0' }),
      el('mass', { value: '1' }),
      el('inertia', { ixx: '1', iyy: '1', izz: '1', ixy: '0', ixz: '0', iyz: '0' })
    )
  );
  const robot = importUrdf(
    documentOf(link('base', 4), link('input', 2), link('arm', 1), finger, source, pivot, slider),
    { fixedBase: false, gravity: zero, rootPose: { position: [0, 1, 0], rotation: [0, 1, 0, 0] } }
  );
  const m = multibodyFromUrdf(robot);
  const pose = forwardKinematics(m).find((f) => f.id === 'finger')!;
  const body = getPosition(robot.world, robot.bodies.get('finger')!);
  const expected = [2 * Math.cos(7), 1 - 2 * Math.sin(7), 0];
  for (const [i, value] of expected.entries()) {
    expect(body[i]).toBeCloseTo(value, 11);
    expect(pose.position[i]).toBeCloseTo(value, 11);
  }
  expect(getJointCoordinate(robot.world, robot.joints.get('pivot')!).position).toBeCloseTo(7, 12);
  expect(getJointCoordinate(robot.world, robot.joints.get('slide')!).position).toBeCloseTo(0.7, 12);
  stepMultibody(m, dt, [0, 0, 0, 0, 0, 0, 8, 0, 0]);
  expect(m.velocity[7]).toBeCloseTo(-3 * m.velocity[6]!, 10);
  expect(m.velocity[8]).toBeCloseTo(0.1 * m.velocity[7]!, 10);
  expect(Math.hypot(...m.velocity.slice(0, 6))).toBeGreaterThan(0);
});

it('binds planar named forward references with default mimic values and rejects a wrapped hinge', () => {
  const scene = createScenario({
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [
      { id: 'base', body: { type: 'static', position: [0, 0] } },
      { id: 'disc', body: { type: 'dynamic', position: [0, 0], mass: 1, inertia: [1] } },
    ],
    instances: [
      { id: 'base', asset: 'base' },
      { id: 'a', asset: 'disc', angularVelocity: [2] },
      { id: 'b', asset: 'disc' },
    ],
    joints: [
      {
        id: 'f',
        bodyA: 'base',
        bodyB: 'b',
        type: 'revolute',
        anchorA: [0, 0],
        mimic: { joint: 's' },
      },
      { id: 's', bodyA: 'base', bodyB: 'a', type: 'revolute', anchorA: [0, 0] },
    ],
  });
  for (let i = 0; i < 8; i++) step(scene.world, 0.5);
  for (const id of ['s', 'f'])
    expect(getJointCoordinate(scene.world, scene.joints.get(id)!).position).toBeCloseTo(4, 10);
  const joints = scene.scenario.joints!.map((j) => ({ ...j, continuousAngle: false }));
  expect(() => createScenario({ ...scene.scenario, joints })).toThrow(/continuousAngle/);
});

it('allows a separate Chrono motor to omit passive limits in a robot with mimic joints', () => {
  const robot = importUrdf(
    documentOf(
      base,
      link('a', 1),
      link('b', 1),
      link('c', 1),
      joint('axis', 'a', 'continuous'),
      joint('copy', 'b', 'continuous', mimic('axis')),
      joint('motor', 'c', 'prismatic', el('limit', { velocity: '1', effort: '1' }))
    ),
    { chronoMotors: ['motor'] }
  );
  expect(robot.mimics?.get('copy')).toEqual({ joint: 'axis', multiplier: 1, offset: 0 });
  expect(getJoint(robot.world, robot.joints.get('motor')!)!.limits).toBeUndefined();
});
