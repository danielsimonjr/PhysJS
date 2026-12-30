import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import model from '../../examples/articulation-stack.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  checksum,
  createWorld,
  createMultibody,
  createMultibodyScene,
  createWasmStepper,
  step,
  stepMultibodyScenes,
  stepMultibodyScene,
  stepScenarioReduced,
  snapshotMultibodyScenes,
  restoreMultibodyScenes,
  snapshotScenario,
  restoreScenario,
  drainEvents,
  getLinearVelocity,
  getPosition,
  loadScenario,
} from '../src/index';

const { dt, options } = model;
const trace = readFileSync(new URL('./fixtures/chrono-press.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
const ball = { ...model.ball, shape: { ...model.ball.shape, type: 'sphere' } } as const;
function stacks() {
  const world = createWorld({
    ...model.world,
    dims: 3,
    solver: { ...model.world.solver, broadphase: 'tree' },
  });
  const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
  addCollider(world, floor, { ...model.ground, shape: { ...model.ground.shape, type: 'box' } });
  const scenes = [-1, 1].map((x) => {
    for (const b of model.bodies) {
      const handle = addBody(world, {
        ...b,
        type: 'dynamic',
        position: [x, ...b.position.slice(1)],
      });
      addCollider(world, handle, ball);
    }
    const tree = createMultibody({
      ...model.mechanism,
      links: model.mechanism.links.map((l) => ({
        ...l,
        type: 'prismatic',
        origin: [x, ...l.origin.slice(1)],
      })),
    });
    return createMultibodyScene(world, tree, new Map([['press', [ball]]]));
  });
  return { world, scenes, floor };
}

for (const simd of ['auto', 'off'] as const) {
  it(
    'alternates independent rigid pairs with two Chrono press loads using ' + simd,
    () => {
      const rigidStepper = createWasmStepper({ simd });
      const ref = stacks(),
        run = stacks();
      let pairs = 0;
      for (let i = 0; i < 120; i++) {
        if (i === 60) restoreMultibodyScenes(run.scenes, snapshotMultibodyScenes(ref.scenes));
        const row = trace[i]!;
        const entries = (run: ReturnType<typeof stacks>) =>
          run.scenes.map((s, j) => ({ ...s, efforts: [row[1 + j]!] }));
        const expected = stepMultibodyScenes(entries(ref), dt, options);
        const points = stepMultibodyScenes(entries(run), dt, { ...options, rigidStepper });
        pairs += rigidStepper.constraintPairs;
        expect(points).toEqual(expected);
        const events = drainEvents(run.world);
        expect(events).toEqual(drainEvents(ref.world));
        let base = 0;
        for (const e of events)
          if (e.type === 'contactForce' && e.bodyA === run.floor) base += e.totalForceMagnitude;
        expect(Math.abs(base - row[3]!)).toBeLessThan(0.052);
        expect(base).toBeCloseTo(120 - row[1]! - row[2]!, 6);
        expect(points).toHaveLength(2);
        for (const p of points) {
          const j = (p.sceneA ?? p.sceneB)!;
          expect(p.normalForce).toBeCloseTo(30 - row[1 + j]!, 6);
          expect(Math.abs(p.normalForce - row[4 + j]!)).toBeLessThan(0.034);
          expect(Math.abs(run.scenes[j]!.multibody.position[0]! + 2.5 - row[6 + j]!)).toBeLessThan(
            6.1e-7
          );
        }
      }
      expect(pairs).toBeGreaterThan(0);
      expect(new Uint8Array(snapshotMultibodyScenes(run.scenes))).toEqual(
        new Uint8Array(snapshotMultibodyScenes(ref.scenes))
      );
      rigidStepper(createWorld({ dims: 2 }), dt);
      expect(rigidStepper.constraintPairs).toBe(0);
    },
    20000
  );

  for (const dims of [2, 3] as const)
    it('replays a swept ' + dims + 'D impact across a rigid backend switch using ' + simd, () => {
      const gravity = [0, 0, 0];
      const world = createWorld({
        dims,
        gravity: gravity.slice(0, dims),
        solver: { contactMargin: 0.03 },
      });
      const tree = createMultibody({
        gravity,
        links: [
          {
            id: 'ram',
            type: 'prismatic',
            axis: [1, 0, 0],
            origin: [-1, 0, 0],
            speed: 100,
            mass: 1,
            inertia: [0.001, 0.001, 0.001],
          },
        ],
      });
      const shape =
        dims === 3
          ? ({ type: 'sphere', radius: 0.05 } as const)
          : ({ type: 'circle', radius: 0.05 } as const);
      const projectile = { ...ball, shape, restitution: 1 };
      const s = createMultibodyScene(world, tree, new Map([['ram', [projectile]]]));
      const b = addBody(world, {
        type: 'dynamic',
        mass: 1,
        linearVelocity: [-20, 0, 0].slice(0, dims),
      });
      addCollider(world, b, projectile);
      const initial = snapshotMultibodyScenes([s]);
      const run = (rigidStepper: typeof step) => {
        const hits = stepMultibodyScene(s, 0.02, {
          rigidStepper,
          continuous: true,
          coupleRigidBodies: true,
        });
        expect(hits[0]!.substep!.offset).toBeCloseTo(0.0075, 9);
        expect(hits[0]!.normalImpulse).toBeCloseTo(120, 8);
        expect(getLinearVelocity(world, b)[0]).toBeCloseTo(100, 8);
        expect(getPosition(world, b)[0]).toBeCloseTo(1.1, 7);
        expect(tree.velocity[0]).toBeCloseTo(-20, 8);
        return {
          hits,
          state: checksum(world),
          position: tree.position.slice(),
          events: drainEvents(world),
        };
      };
      const ref = run(step);
      restoreMultibodyScenes([s], initial);
      expect(run(createWasmStepper({ simd }))).toEqual(ref);
    });
}

it('can restart a loaded YAML shaft network with another rigid backend', () => {
  const input = readFileSync(
    new URL('../../examples/reduced-network.yaml', import.meta.url),
    'utf8'
  );
  const ref = loadScenario(input, 'yaml');
  const efforts = { input: [24], right: [-3] };
  stepScenarioReduced(ref, dt, { efforts });
  const run = restoreScenario(snapshotScenario(ref));
  const rigidStepper = createWasmStepper();
  for (let i = 0; i < 16; i++) {
    stepScenarioReduced(ref, dt, { efforts, rigidStepper: step });
    stepScenarioReduced(run, dt, { efforts, rigidStepper });
  }
  expect(new Uint8Array(snapshotScenario(run))).toEqual(new Uint8Array(snapshotScenario(ref)));
});

it('rejects an opaque whole-world stepper before touching the coupled state', () => {
  const { scenes } = stacks(),
    before = snapshotMultibodyScenes(scenes);
  expect(() => stepMultibodyScenes(scenes, dt, { rigidStepper: (w, h) => step(w, h) })).toThrow(
    /stepper/
  );
  expect(new Uint8Array(snapshotMultibodyScenes(scenes))).toEqual(new Uint8Array(before));
});
