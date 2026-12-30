import { expect, it } from 'bun:test';
import { MessageChannel } from 'node:worker_threads';
import {
  addBody,
  addCollider,
  addJoint,
  applyForce,
  applyTorque,
  checksum,
  createParallelStepper,
  createWasmStepper,
  createWorld,
  drainEvents,
  getAngularVelocity,
  getBodySolverOptions,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  getRotation,
  isSleeping,
  loadScenario,
  restore,
  runPhysicsJob,
  serializeScenario,
  setBodyEnabled,
  setBodySolverOptions,
  setKinematicTarget,
  setSolverGroups,
  sleepBody,
  snapshot,
  step,
  stepContinuous,
  type BodyHandle,
  type World,
  type PhysicsJob,
} from '../src/index';
import reference from './fixtures/rapier-island-substeps.json';

const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
const { dt } = reference;
function scene(dims: number, layout: string, left: number, right: number) {
  const vector = (x = 0, y = 0) => [x, y, 0].slice(0, dims);
  const w = createWorld({
    dims: dims === 2 ? 2 : 3,
    gravity: vector(0, ['impact', 'platform'].includes(layout) ? 0 : -10),
    solver: { iterations: 1, sleeping: false },
  });
  const ball = (x: number, extra: number, speed: number, sensor = false) => {
    const b = addBody(w, {
      type: 'dynamic',
      position: vector(x),
      linearVelocity: vector(speed),
      mass: 1,
    });
    addCollider(w, b, {
      shape: dims === 2 ? { type: 'circle', radius: 0.5 } : { type: 'sphere', radius: 0.5 },
      density: 1,
      contributesMass: false,
      friction: 0,
      restitution: 0,
      sensor,
    });
    setBodySolverOptions(w, b, { additionalSolverIterations: extra });
    return b;
  };
  const a = ball(0, left, layout === 'impact' ? 3 : 0);
  const b = ball(
    ['contact', 'impact', 'sensor'].includes(layout) ? 1 : 3,
    right,
    0,
    layout === 'sensor'
  );
  const bodies = [a, b];
  if (layout === 'joint')
    addJoint(w, {
      type: 'rope',
      bodyA: a,
      bodyB: b,
      anchorA: vector(),
      anchorB: vector(3),
      maxLength: 3,
    });
  if (layout === 'force') applyForce(w, a, vector(5));
  if (layout === 'platform') {
    const platform = addBody(w, { type: 'kinematic-position', position: vector(0, -1) });
    addCollider(w, platform, {
      shape:
        dims === 2
          ? { type: 'rectangle', halfExtents: [5, 0.5] }
          : { type: 'box', halfExtents: [5, 0.5, 1] },
      density: 1,
      friction: 0,
      restitution: 0,
    });
    setKinematicTarget(w, platform, vector(0, -0.8));
    bodies.push(platform);
  }
  return { w, a, b, bodies };
}

function state(w: World, b: BodyHandle) {
  return [...getPosition(w, b).slice(0, 2), ...getLinearVelocity(w, b).slice(0, 2)];
}

it('matches Rapier 2D and 3D free fall, contact and joint rate propagation, held forces and inelastic speeds', () => {
  for (const dims of reference.dims)
    for (const advance of steppers)
      for (const { layout, left, right, states } of reference.samples) {
        if (layout === 'platform') continue;
        const { w, bodies } = scene(dims, layout, left, right);
        advance(w, dt);
        expect(w.time).toBe(dt);
        expect(w.steps).toBe(1);
        bodies.forEach((b, i) =>
          state(w, b).forEach((x, k) => {
            const tolerance = layout === 'impact' && k === 0 ? 0.000171 : 1e-7;
            expect(Math.abs(x - states[i]![k]!)).toBeLessThan(tolerance);
          })
        );
      }
});

it('samples a shared kinematic platform on both clocks and publishes ordered callbacks and one profile', () => {
  const { layout, left, right, states } = reference.samples.find((s) => s.layout === 'platform')!;
  for (const dims of reference.dims)
    for (const advance of steppers) {
      const { w, bodies } = scene(dims, layout, left, right);
      const offsets: number[] = [],
        durations: number[] = [],
        impulses: number[] = [];
      let filters = 0,
        presets = 0,
        profiles = 0;
      advance(w, dt, {
        filter: () => {
          filters++;
          return true;
        },
        preSolve: () => {
          presets++;
          return { friction: 0 };
        },
        postSolve: (p) => {
          expect(w.steps).toBe(1);
          offsets.push(p.substep!.offset);
          durations.push(p.substep!.dt);
          impulses.push(p.normalImpulse);
        },
        profile: (p) => {
          profiles++;
          expect(p.islands).toBe(2);
          expect(p.solvedPoints).toBe(5);
          expect(p.manifolds).toBe(2);
        },
      });
      expect([filters, presets, profiles]).toEqual([2, 2, 1]);
      expect(offsets).toEqual([0, 0, dt / 4, dt / 2, (3 * dt) / 4]);
      expect(durations).toEqual([dt, dt / 4, dt / 4, dt / 4, dt / 4]);
      expect(impulses.reduce((x, y) => x + y)).toBeCloseTo(4, 10);
      expect(drainEvents(w).map((e) => e.type)).toEqual(['contactBegin', 'contactBegin']);
      const [a, b, target] = bodies.map((h) => state(w, h));
      for (const body of [a!, b!]) {
        expect(body[1]).toBeCloseTo(0.2, 12);
        expect(body[3]).toBeCloseTo(2, 12);
      }
      // Rapier's shared platform left the coarse passenger 96.63 mm above
      // contact. PhysJS advances both passengers with the same prescribed speed.
      expect(Math.abs(a![1]! - states[0]![1]!)).toBeLessThan(0.00023);
      expect(states[1]![1]! - b![1]!).toBeCloseTo(0.09663372, 7);
      expect(target![1]).toBeCloseTo(states[2]![1]!, 6);
      expect(target![3]).toBe(0);
      expect(w.targets).toBeUndefined();
    }
});

it('recomputes springs, damping, torque and reaction exactly as repeated smaller steps', () => {
  for (const advance of steppers) {
    const w = createWorld({ dims: 3, gravity: [0, -2, 0] });
    const hub = addBody(w, { type: 'static' });
    const bob = addBody(w, {
      type: 'dynamic',
      mass: 2,
      inertia: [2, 2, 2],
      position: [1.5, 0, 0],
      linearDamping: 0.2,
      angularDamping: 0.1,
    });
    const joint = addJoint(w, {
      type: 'spring',
      bodyA: hub,
      bodyB: bob,
      anchorA: [0, 0, 0],
      anchorB: [1.5, 0, 0],
      restLength: 1,
      stiffness: 50,
      damping: 4,
    });
    const free = addBody(w, { type: 'dynamic', mass: 1, position: [10, 0, 0] });
    setBodySolverOptions(w, free, { additionalPgsIterations: 4 });
    const explicit = structuredClone(w);
    setBodySolverOptions(w, bob, { additionalSolverIterations: 3 });
    const load = (world: World) => {
      applyTorque(world, bob, [1, 2, 3]);
      applyForce(world, bob, [5, 2, 4]);
    };
    load(w);
    advance(w, dt);
    for (let i = 0; i < 4; i++) {
      load(explicit);
      advance(explicit, dt / 4);
    }
    for (const read of [getPosition, getRotation, getLinearVelocity, getAngularVelocity]) {
      expect(read(w, bob)).toEqual(read(explicit, bob));
    }
    expect(getJointReaction(w, joint)).toEqual(getJointReaction(explicit, joint));
    expect(getPosition(w, free)[1]).toBeCloseTo(-0.02, 12);
    expect(w.bodies.fields.force.every((x) => x === 0)).toBe(true);
    expect(w.bodies.fields.torque.every((x) => x === 0)).toBe(true);
  }
});

it('propagates the largest request through a joint and contact, excluding filtered and vetoed rows', () => {
  for (const skip of ['none', 'filter', 'veto', 'groups']) {
    const { w, a, b } = scene(2, 'contact', 0, 1);
    const tail = addBody(w, { type: 'dynamic', mass: 1, position: [2, 0] });
    addJoint(w, { type: 'distance', bodyA: b, bodyB: tail, anchorA: [1, 0], anchorB: [2, 0] });
    setBodySolverOptions(w, tail, { additionalSolverIterations: 3 });
    if (skip === 'groups') {
      const c = [...w.colliders.byHandle.keys()][0]!;
      setSolverGroups(w, c, { membership: 1, filter: 0 });
    }
    step(w, dt, {
      filter: () => skip !== 'filter',
      preSolve: () => (skip === 'veto' ? false : undefined),
    });
    expect(getPosition(w, a)[1]).toBeCloseTo(skip === 'none' ? -0.0625 : -0.1, 12);
    for (const body of [b, tail]) expect(getPosition(w, body)[1]).toBeCloseTo(-0.0625, 12);
    expect(drainEvents(w).map((e) => e.type)).toEqual(skip === 'filter' ? [] : ['contactBegin']);
  }
});

it('wakes a sleeping target once and preserves untouched disabled loads, clocks and targets', () => {
  for (const advance of steppers) {
    const { w, a, b } = scene(2, 'impact', 0, 3);
    sleepBody(w, b);
    const parked = addBody(w, { type: 'dynamic', mass: 1, position: [10, 0] });
    const platform = addBody(w, { type: 'kinematic-position', position: [12, 0] });
    applyForce(w, parked, [5, 0]);
    setKinematicTarget(w, platform, [12, 1], [1.2]);
    for (const h of [parked, platform]) setBodyEnabled(w, h, false);
    drainEvents(w);
    advance(w, dt);
    expect(isSleeping(w, b)).toBe(false);
    expect(getLinearVelocity(w, a)[0]).toBeCloseTo(1.5, 12);
    expect(getLinearVelocity(w, b)[0]).toBeCloseTo(1.5, 12);
    expect(drainEvents(w).filter((e) => e.type === 'wake')).toEqual([{ type: 'wake', body: b }]);
    expect(getPosition(w, parked)).toEqual([10, 0]);
    expect(getPosition(w, platform)).toEqual([12, 0]);
    expect(w.targets?.has(platform)).toBe(true);
    for (const h of [parked, platform]) setBodyEnabled(w, h, true);
    advance(w, dt);
    expect(getLinearVelocity(w, parked)).toEqual([0.5, 0]);
    expect(getPosition(w, platform)).toEqual([12, 1]);
    expect(getRotation(w, platform)[0]).toBeCloseTo(1.2, 12);
    expect(w.targets).toBeUndefined();
  }
});

it('measures sleep time in seconds and resets cached impulses when the request changes', () => {
  const w = createWorld({ dims: 2, gravity: [0, -10], solver: { sleepTime: 0.2 } });
  const floor = addBody(w, { type: 'static', position: [0, -1] });
  addCollider(w, floor, { shape: { type: 'rectangle', halfExtents: [4, 0.5] }, density: 1 });
  const b = addBody(w, { type: 'dynamic' });
  addCollider(w, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  setBodySolverOptions(w, b, { additionalSolverIterations: 3 });
  step(w, dt);
  expect(w.solver.cache.size).toBe(1);
  expect(isSleeping(w, b)).toBe(false);
  step(w, dt);
  expect(isSleeping(w, b)).toBe(true);
  setBodySolverOptions(w, b, { additionalSolverIterations: 0 });
  expect(w.solver.cache.size).toBe(0);
  expect(isSleeping(w, b)).toBe(false);
  expect(getBodySolverOptions(w, b).additionalSolverIterations).toBe(0);
});

it('validates overrides, preserves pending inputs on failure and replays checkpoints across backends', async () => {
  const { w, a } = scene(3, 'platform', 3, 0);
  applyForce(w, a, [2, 0, 0]);
  const before = checksum(w);
  for (const additionalSolverIterations of [-1, 0.5, Infinity, NaN, Number.MAX_SAFE_INTEGER])
    expect(() => setBodySolverOptions(w, a, { additionalSolverIterations })).toThrow();
  expect(() => step(w, dt, { preSolve: () => ({ friction: -1 }) })).toThrow();
  expect(() => step(w, Number.MIN_VALUE)).toThrow();
  expect(checksum(w)).toBe(before);
  const initial = snapshot(w);
  step(w, dt);
  const result = checksum(w);
  for (const advance of steppers) {
    restore(w, initial);
    advance(w, dt);
    expect(checksum(w)).toBe(result);
  }
  // Route the worker protocol through asynchronous message ports. The
  // parallel tests independently exercise worker thread startup.
  const channels = [new MessageChannel(), new MessageChannel()];
  const workers = channels.map(({ port1, port2 }) => {
    port2.on('message', (job: PhysicsJob) => port2.postMessage(runPhysicsJob(job)));
    return port1;
  });
  try {
    for (const wasm of [false, true]) {
      restore(w, initial);
      const advance = createParallelStepper(workers, { wasm, minPairs: 2 });
      const report = await advance(w, dt);
      expect(report.jobs).toBe(0);
      expect(report.collisionJobs).toBe(2);
      expect(report.islands).toBe(2);
      expect(checksum(w)).toBe(result);
    }
    restore(w, initial);
    const advance = createParallelStepper(workers, { minPairs: 2 });
    const pending = advance(w, dt);
    applyForce(w, a, [1, 0, 0]);
    const edited = checksum(w);
    const failure = await pending.catch((error: Error) => error.message);
    expect(failure).toBe('world changed during parallel step');
    expect(checksum(w)).toBe(edited);
  } finally {
    for (const { port1, port2 } of channels) {
      port1.close();
      port2.close();
    }
  }
}, 30000);

it('combines local steps with external CCD intervals and JSON/YAML instance overrides', () => {
  const scene = loadScenario(
    `
version: 1
world: { dims: 2, gravity: [0, -10] }
assets:
  - id: ball
    body: { type: dynamic, mass: 1 }
    solver: { additionalSolverIterations: 1 }
    colliders: []
instances:
  - id: bob
    asset: ball
    solver: { additionalSolverIterations: 3 }
`,
    'yaml'
  );
  const { world: w, bodies } = loadScenario(serializeScenario(scene.scenario));
  const b = bodies.get('bob')!;
  expect(getBodySolverOptions(w, b).additionalSolverIterations).toBe(3);
  applyForce(w, b, [5, 0]);
  expect(stepContinuous(w, dt, { substeps: 2 })).toBe(2);
  expect(w.steps).toBe(2);
  expect(w.time).toBe(dt);
  expect(getPosition(w, b)[0]).toBeCloseTo(0.028125, 12);
  expect(getPosition(w, b)[1]).toBeCloseTo(-0.05625, 12);
});

it('replays a rotating kinematic target at each local joint solve', () => {
  for (const advance of steppers) {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const handle = addBody(w, { type: 'kinematic-position' });
    const b = addBody(w, { type: 'dynamic', mass: 1, inertia: [1] });
    addJoint(w, { type: 'fixed', bodyA: handle, bodyB: b, anchorA: [0, 0] });
    const explicit = structuredClone(w);
    setBodySolverOptions(w, b, { additionalSolverIterations: 3 });
    setKinematicTarget(w, handle, [0.4, 0.2], [1.2]);
    advance(w, dt);
    for (let i = 1; i <= 4; i++) {
      setKinematicTarget(explicit, handle, [0.1 * i, 0.05 * i], [0.3 * i]);
      advance(explicit, dt / 4);
    }
    for (const read of [getPosition, getRotation, getAngularVelocity, getLinearVelocity]) {
      read(w, b).forEach((value, k) => expect(value).toBeCloseTo(read(explicit, b)[k]!, 10));
    }
    expect(getAngularVelocity(w, b)[0]).toBeCloseTo(12, 10);
    expect(getRotation(w, handle)[0]).toBeCloseTo(1.2, 12);
  }
});
