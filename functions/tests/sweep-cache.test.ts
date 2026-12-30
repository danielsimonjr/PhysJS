import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  createContactSimplexCache,
  createMultibody,
  createMultibodyScene,
  createWorld,
  createWasmStepper,
  getAngularVelocity,
  getPosition,
  getRotation,
  replayBoxRecording,
  setColliderShape,
  setPosition,
  step,
  stepContinuous,
  stepMultibodyScene,
  type ContactSimplexCache,
} from '../src/index';

const measured = readFileSync(new URL('./fixtures/swept-boxes.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];

for (const dims of [2, 3] as const) {
  const bytes = readFileSync(new URL('./fixtures/swept-boxes.b' + dims + 'rec', import.meta.url));
  const rows = measured.filter((row) => row[0] === dims);
  it(
    'retains Box' +
      dims +
      'D bullet decisions and reuses separating features through angular sweeps',
    () => {
      const deferred = { continuousResponse: 'deferred', useContactDefaults: true } as const;
      const simplexCache = createContactSimplexCache();
      const cacheless = replayBoxRecording(bytes, { ...deferred, rotationIntegration: 'box' });
      const initial = replayBoxRecording(bytes, deferred);
      const projectiles = (r: typeof initial) =>
        [...r.bodies.values()].filter((_, i) => i % 2 === 1);
      const peak = (r: typeof initial) =>
        Math.max(
          ...projectiles(r).map((b, i) => Math.abs(getPosition(r.world, b)[0]! - rows[i]![2]!))
        );
      expect(rows).toHaveLength(32);
      expect(peak(initial)).toBeGreaterThan(dims === 2 ? 0.028 : 0.018);
      for (const advance of steppers) {
        const r = replayBoxRecording(bytes, {
          ...deferred,
          advance,
          rotationIntegration: 'box',
          simplexCache,
        });
        expect(checksum(r.world)).toBe(checksum(cacheless.world));
        expect(peak(r)).toBeLessThan(dims === 2 ? 0.00196 : 0.00119);
        expect(simplexCache.stats.warmStarts).toBeGreaterThan(40);
        expect(simplexCache.stats.fallbacks).toBeGreaterThan(0);
        expect(simplexCache.stats.entries).toBeLessThanOrEqual(32);
        let stops = 0;
        for (const [i, body] of projectiles(r).entries()) {
          const p = getPosition(r.world, body);
          const hit = p[0]! < 0.7;
          expect(hit).toBe(rows[i]![2]! < 0.7);
          expect(Math.abs(p[1]! - rows[i]![3]!)).toBeLessThan(0.00001);
          if (hit) stops++;
          const spin = Math.min(
            [0, 12, -25, 45][Math.floor(i / 8)]!,
            Math.PI / (4 * Math.fround(0.02))
          );
          expect(getAngularVelocity(r.world, body).at(-1)).toBeCloseTo(spin, 6);
          if (!hit) {
            const q = getRotation(r.world, body);
            const theta = dims === 2 ? q[0]! : 2 * Math.atan2(q[3]!, q[0]!);
            const k = dims === 2 ? 1 : 2;
            expect(theta).toBeCloseTo(rows[i]![4]! + k * Math.atan((spin * 0.02) / k), 6);
            expect(theta).toBeCloseTo(rows[i]![5]!, 6);
          }
        }
        expect(stops).toBe(26);
      }
    },
    60000
  );
  it(
    'reuses the ' +
      dims +
      'D search during refinements, commits on success and forgets edited cores',
    () => {
      const v = (x: number) => [x, 0, 0].slice(0, dims);
      const shape =
        dims === 2
          ? { type: 'circle' as const, radius: 0.05 }
          : { type: 'sphere' as const, radius: 0.05 };
      const wall =
        dims === 2
          ? { type: 'rectangle' as const, halfExtents: [0.01, 1] }
          : { type: 'box' as const, halfExtents: [0.01, 1, 1] };
      for (const advance of steppers) {
        const w = createWorld({ dims, gravity: v(0) });
        const projectile = addBody(w, { type: 'dynamic', position: v(-1), linearVelocity: v(100) });
        addCollider(w, projectile, { shape, density: 1 });
        const barrier = addCollider(w, addBody(w, { type: 'static' }), { shape: wall, density: 1 });
        const simplexCache = createContactSimplexCache();
        const opts = { advance, simplexCache, preContinuous: () => false };
        stepContinuous(w, 0.02, opts);
        expect(simplexCache.stats.entries).toBe(1);
        setPosition(w, projectile, v(-1));
        const stats = simplexCache.stats;
        const before = checksum(w);
        expect(() =>
          stepContinuous(w, 0.02, {
            ...opts,
            preContinuous: () => {
              throw Error('reject');
            },
          })
        ).toThrow('reject');
        expect(simplexCache.stats).toEqual(stats);
        expect(checksum(w)).toBe(before);
        expect(() => stepContinuous(w, 0.02, { advance, simplexCache, maxSubsteps: 1 })).toThrow(
          'budget'
        );
        expect(simplexCache.stats).toEqual(stats);
        expect(checksum(w)).toBe(before);
        const control = structuredClone(w);
        expect(stepContinuous(w, 0.02, { advance, simplexCache })).toBe(
          stepContinuous(control, 0.02, { advance })
        );
        expect(simplexCache.stats.warmStarts).toBeGreaterThan(0);
        expect(getPosition(w, projectile)[0]).toBeCloseTo(-0.06, 6);
        expect(checksum(w)).toEqual(checksum(control));
        setColliderShape(w, barrier, shape);
        stepContinuous(w, 0.02, opts);
        expect(simplexCache.stats.entries).toBe(0);
        expect(() => stepContinuous(w, 0.02, { simplexCache: {} as ContactSimplexCache })).toThrow(
          'createContactSimplexCache'
        );
      }
    }
  );
}
it('caches continuous articulated searches without carrying trial state into the world', () => {
  const input = JSON.parse(
    readFileSync(new URL('../../examples/articulation-continuous.json', import.meta.url), 'utf8')
  );
  const scene = () => {
    const world = createWorld(input.world);
    const a = createMultibodyScene(
      world,
      createMultibody(input.model),
      new Map([['slider', [input.collider]]])
    );
    addCollider(world, addBody(world, { type: 'static' }), input.wall);
    return a;
  };
  const a = scene(),
    b = scene();
  const simplexCache = createContactSimplexCache();
  const options = { ...input.options, continuous: { simplexCache } };
  expect(() =>
    stepMultibodyScene(a, input.dt, { ...options, continuous: { simplexCache, maxSubsteps: 1 } })
  ).toThrow('budget');
  expect(simplexCache.stats.evaluations).toBe(0);
  expect(stepMultibodyScene(a, input.dt, options)).toEqual(
    stepMultibodyScene(b, input.dt, input.options)
  );
  expect(simplexCache.stats.warmStarts).toBeGreaterThan(0);
  expect(checksum(a.world)).toEqual(checksum(b.world));
});
it('validates replay options and publishes sweep statistics only after a complete stream', () => {
  const bytes = readFileSync(new URL('./fixtures/swept-boxes.b2rec', import.meta.url));
  const simplexCache = createContactSimplexCache();
  expect(() => replayBoxRecording(bytes, { rotationIntegration: 'other' as never })).toThrow(
    'rotation'
  );
  expect(() =>
    replayBoxRecording(bytes, { rotationIntegration: 'box', integrator: 'angular-momentum' })
  ).toThrow('semi-implicit');
  expect(() => replayBoxRecording(bytes.subarray(0, -1), { simplexCache })).toThrow();
  expect(simplexCache.stats.entries).toBe(0);
});

for (const dims of [2, 3] as const) {
  it(
    'preserves Box' +
      dims +
      'D fast rotation flags from both embedded bodies and creation commands',
    () => {
      const rows = readFileSync(new URL('./fixtures/fast-rotation.csv', import.meta.url), 'utf8')
        .trim()
        .split('\n')
        .slice(1)
        .map((line) => line.split(',').map(Number))
        .filter((row) => row[0] === dims);
      const bytes = readFileSync(
        new URL('./fixtures/fast-rotation.b' + dims + 'rec', import.meta.url)
      );
      for (const advance of steppers) {
        const replay = replayBoxRecording(bytes, { advance, rotationIntegration: 'box' });
        expect(replay.bodies.size).toBe(4);
        for (const [i, [id, b]] of [...replay.bodies].entries()) {
          expect(replay.fastRotation.has(id)).toBe(!!(i % 2));
          const q = getRotation(replay.world, b);
          const angle = dims === 2 ? q[0]! : 2 * Math.atan2(q[3]!, q[0]!);
          expect(Math.abs(angle - rows[i]![2]!)).toBeLessThan(5e-7);
          expect(Math.abs(getAngularVelocity(replay.world, b).at(-1)! - rows[i]![3]!)).toBeLessThan(
            5e-6
          );
        }
      }
    }
  );
}
