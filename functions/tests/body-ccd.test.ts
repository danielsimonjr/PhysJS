import { expect, it } from 'bun:test';
import { Worker } from 'node:worker_threads';
import {
  addBody,
  addCollider,
  createWorld,
  createWasmStepper,
  createParallelStepper,
  step,
  stepContinuous,
  checksum,
  getPosition,
  getLinearVelocity,
  SolverFlags,
  setBodySolverOptions,
  findContacts,
  restoreScenario,
  loadScenario,
  snapshotScenario,
  getBodySolverOptions,
  type World,
} from '../src/index';
import samples from './fixtures/rapier-ccd.json';

const dt = 1 / 60;
const vec = (dims: number, x: number, y = 0) => [x, y, 0].slice(0, dims);
function scene(dims: number, broadphase: 'sweep' | 'tree', half = false, skin = 0) {
  const w = createWorld({
    dims: dims === 2 ? 2 : 3,
    gravity: vec(dims, 0),
    solver: { broadphase, recycleContacts: true },
  });
  const body = addBody(w, { type: 'static' });
  const normal = vec(dims, -1);
  addCollider(w, body, {
    density: 1,
    contactSkin: skin,
    shape: half
      ? dims === 2
        ? { type: 'halfSpace2d', normal }
        : { type: 'halfSpace', normal }
      : dims === 2
        ? { type: 'rectangle', halfExtents: [0.02, 2] }
        : { type: 'box', halfExtents: [0.02, 2, 2] },
  });
  return w;
}
function shot(w: World, x: number, v: number, y = 0) {
  const body = addBody(w, {
    type: 'dynamic',
    position: vec(w.dims, x, y),
    linearVelocity: vec(w.dims, v),
  });
  addCollider(w, body, {
    density: 1,
    friction: 0,
    shape: w.dims === 2 ? { type: 'circle', radius: 0.1 } : { type: 'sphere', radius: 0.1 },
  });
  return body;
}

for (const broadphase of ['sweep', 'tree'] as const)
  it(`measures selective and predictive impacts on ${broadphase} against two Rapier builds`, () => {
    for (const advance of [step, createWasmStepper()])
      for (const s of samples) {
        const w = scene(s.dims, broadphase);
        const b = shot(w, s.x, s.v);
        setBodySolverOptions(w, b, { ccdEnabled: s.hard, softCcdPrediction: s.soft });
        expect(findContacts(w)).toHaveLength(0);
        const count = stepContinuous(w, dt, { onlyEnabled: true, advance });
        const initial = getPosition(w, b)[0]!,
          speed = getLinearVelocity(w, b)[0]!;
        if (s.hard) {
          expect(count).toBeGreaterThan(1);
          expect(initial).toBeCloseTo(-0.12, 6);
          expect(speed).toBeCloseTo(0, 6);
          expect(s.rows[0]![0]! - initial).toBeCloseTo(0.005, 6);
          expect(s.rows[0]![1]).toBe(s.v);
        } else if (s.soft >= -s.x - 0.12) {
          expect(count).toBe(1);
          expect(initial).toBeCloseTo(s.rows[0]![0]!, 6);
          expect(speed).toBeCloseTo((-0.12 - s.x) / dt, 6);
          advance(w, dt);
          expect(getPosition(w, b)[0]).toBeCloseTo(s.rows[1]![0]!, 6);
          expect(getLinearVelocity(w, b)[0]).toBeCloseTo(s.rows[1]![1]!, 6);
        } else {
          expect(count).toBe(1);
          expect(initial).toBeCloseTo(s.x + s.v * dt, 8);
          expect(s.rows[0]![0]).toBeCloseTo(-0.115, 6);
        }
      }
  });

it('selects a pair if either partner requests sweeps and keeps ordinary stepContinuous global', () => {
  for (const dims of [2, 3] as const) {
    for (const selected of [false, true]) {
      const w = createWorld({ dims, gravity: vec(dims, 0) });
      const projectile = shot(w, -1, 120);
      const target = shot(w, 0, 0);
      if (selected) setBodySolverOptions(w, target, { ccdEnabled: true });
      const count = stepContinuous(w, dt, { onlyEnabled: selected });
      expect(count).toBeGreaterThan(1);
      expect(getLinearVelocity(w, projectile)[0]).toBeCloseTo(60, 6);
      expect(getLinearVelocity(w, target)[0]).toBeCloseTo(60, 6);
    }
  }
});

it('extends individual finite and infinite contact horizons while preserving geometric queries and skins', () => {
  for (const half of [false, true])
    for (const broadphase of ['tree', 'sweep'] as const) {
      const w = scene(2, broadphase, half, 0.02);
      const a = shot(w, -0.7, 100, 1.2);
      const b = shot(w, -0.7, 100, -1.2);
      setBodySolverOptions(w, a, { softCcdPrediction: 1 });
      expect(findContacts(w)).toHaveLength(0);
      step(w, dt);
      expect(getPosition(w, a)[0]).toBeCloseTo(half ? -0.12 : -0.14, 7);
      expect(getPosition(w, b)[0]).toBeGreaterThan(0);
    }
});

it('keeps predictive contacts identical in worker batches, and changing range retires cached results', async () => {
  const workers = Array.from(
    { length: 2 },
    () => new Worker(new URL('./fixtures/island-worker.ts', import.meta.url))
  );
  try {
    const w = scene(3, 'tree');
    for (const y of [-1.5, 0, 1.5]) {
      const b = shot(w, -0.7, 0, y);
      setBodySolverOptions(w, b, { softCcdPrediction: 1 });
    }
    const serial = structuredClone(w);
    const advance = createParallelStepper(workers, { wasm: true, minPairs: 1 });
    const seen: number[] = [];
    step(serial, dt);
    const stats = await advance(w, dt, { postSolve: (p) => seen.push(p.normalImpulse) });
    expect(stats.collisionJobs).toBe(2);
    expect(seen).toHaveLength(3);
    expect(checksum(w)).toBe(checksum(serial));
    expect(w.solver.manifolds?.size).toBe(3);
    for (const b of w.solver.bodyOptions!.keys())
      setBodySolverOptions(w, b, { softCcdPrediction: 0.4 });
    step(w, dt);
    expect(w.solver.manifolds?.size).toBe(0);
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()));
  }
}, 30000);

it('preserves CCD settings in checkpoints and rejects invalid input without touching motion', () => {
  const scene = loadScenario(
    `version: 1
world: { dims: 2 }
assets:
  - id: body
    body: { type: dynamic, mass: 1 }
    solver: { ccdEnabled: true }
instances:
  - { id: pencil, asset: body, solver: { softCcdPrediction: 0.75 } }`,
    'yaml'
  );
  const { world: w, bodies } = restoreScenario(snapshotScenario(scene));
  const b = bodies.get('pencil')!;
  expect(getBodySolverOptions(w, b)).toMatchObject({ ccdEnabled: true, softCcdPrediction: 0.75 });
  const initial = checksum(w);
  for (const options of [
    { ccdEnabled: 1 as unknown as boolean },
    { softCcdPrediction: NaN },
    { softCcdPrediction: -1 },
  ]) {
    expect(() => setBodySolverOptions(w, b, options)).toThrow();
  }
  expect(() => stepContinuous(w, dt, { onlyEnabled: 1 as unknown as boolean })).toThrow();
  expect(checksum(w)).toBe(initial);
});

it('keeps an unrelated overlap correction independent of a short impact slice', () => {
  for (const dims of [2, 3] as const)
    for (const advance of [step, createWasmStepper()]) {
      for (const substeps of [1, 2]) {
        const w = createWorld({
          dims,
          gravity: vec(dims, 0),
          solver: { contactMargin: 0, slop: 0.005, baumgarte: 0.2 },
        });
        const wall = addBody(w, { type: 'static' });
        addCollider(w, wall, {
          shape:
            dims === 2
              ? { type: 'rectangle', halfExtents: [0.02, 2] }
              : { type: 'box', halfExtents: [0.02, 2, 2] },
          density: 1,
        });
        const overlap = shot(w, -0.09, 0, 1);
        const bullet = shot(w, -0.120001, 400, -1);
        setBodySolverOptions(w, bullet, { ccdEnabled: true });
        const count = stepContinuous(w, dt, {
          advance,
          substeps,
          onlyEnabled: true,
          filterContactPair: () => SolverFlags.COMPUTE_IMPULSE,
        });
        expect(count).toBeGreaterThan(substeps);
        // A 1 µm gap at 400 m/s causes a 2.5 ns first slice.
        const correction = (0.2 * (0.03 - 0.005)) / (dt / substeps);
        expect(getLinearVelocity(w, overlap)[0]).toBeCloseTo(-correction, 8);
        expect(getPosition(w, overlap)[0]).toBeCloseTo(-0.09 - correction * dt, 8);
        expect(getPosition(w, bullet)[0]).toBeCloseTo(-0.12, 7);
        expect(Math.abs(getLinearVelocity(w, bullet)[0]!)).toBeLessThan(1e-6);
      }
    }
});
