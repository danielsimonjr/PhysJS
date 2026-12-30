import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  softRope,
  addSoftBody,
  stepSoftBodies,
  createWasmSoftStepper,
  setSoftBodyAdditionalPgsIterations,
  getLinearVelocity,
  setPosition,
  setLinearVelocity,
  setBodySolverOptions,
  addBody,
  attachSoftParticle,
  serializeScenario,
  loadScenario,
  snapshotScenario,
  restoreScenario,
  setSoftBodyEnabled,
  stepScenarioSoftBodies,
} from '../src/index';

interface Trial {
  dim: 2 | 3;
  n: number;
  base: number;
  extra: number;
  paired: boolean;
  first: number[];
  second: number[];
  third: number[];
}
const trials = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-soft-iterations.json', import.meta.url), 'utf8')
) as Trial[];
const wasm = createWasmSoftStepper();
const dt = 1 / 120;
for (const advance of [stepSoftBodies, wasm]) {
  const backend = advance === wasm ? 'WASM' : 'TS';
  for (const dim of [2, 3] as const)
    it(backend + ' keeps separate Rapier ' + dim + 'D rope budgets across an edit', () => {
      const cases = trials.filter((t) => t.dim === dim);
      expect(cases.length).toBe(32);
      for (const { n, base, extra, paired, first, second, third } of cases) {
        const v = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dim);
        const w = createWorld({ dims: dim, gravity: v() });
        function make(y: number, e: number) {
          const s = addSoftBody(w, {
            ...softRope(v(0, y), v((n - 1) / 2, y), n),
            masses: Array.from({ length: n }, (_, i) => (i + 2) * 0.25),
            additionalPgsIterations: e,
            pinned: [0],
            particleRadius: 0,
            material: { edgeHertz: 20, bendHertz: 20, dampingRatio: 0.25 },
          });
          s.particles.forEach((h, i) => {
            if (!i) return;
            setPosition(w, h, v(i * 0.53125, y + (i % 3) * 0.0625, i * 0.015625));
            setLinearVelocity(w, h, v(0.25 * i, 0.125 * (i % 2), -0.0625 * i));
          });
          return s;
        }
        const b = make(0, extra);
        const bodies = paired ? [b, make(4, 8)] : [b];
        const next = (extra + 1) % 5;
        for (const [i, expected] of [first, second, third].entries()) {
          if (i === 1) setSoftBodyAdditionalPgsIterations(b, next);
          const { iterations } = advance(w, bodies, dt, { iterations: base });
          expect(iterations).toBe(base + (paired ? 8 : i === 2 ? next : extra));
          const got = b.particles.flatMap((h) => Array.from(getLinearVelocity(w, h)));
          expect(got.length).toBe(expected.length);
          for (const [j, value] of expected.entries())
            expect(Math.abs(value - got[j]!)).toBeLessThan(0.000011);
        }
      }
    });
  it(backend + ' propagates extra particle sweeps through mobile supports only', () => {
    function run(mobile: boolean, extra: number, other: number) {
      const w = createWorld({ dims: 2, gravity: [0, 0] });
      const make = (y: number) => addSoftBody(w, { ...softRope([0, y], [2, y], 5), pinned: [0] });
      const a = make(0),
        b = make(3);
      const h = addBody(w, mobile ? { type: 'dynamic', mass: 1 } : { type: 'static' });
      attachSoftParticle(a, 4, h);
      attachSoftParticle(b, 4, h);
      setSoftBodyAdditionalPgsIterations(a, extra, 'immediate');
      setBodySolverOptions(w, b.particles[1]!, { additionalPgsIterations: other });
      setLinearVelocity(w, a.particles[1]!, [2, 1]);
      advance(w, [a, b], dt, { iterations: 1 });
      return a.particles.flatMap((p) => Array.from(getLinearVelocity(w, p)));
    }
    expect(run(false, 0, 7)).toEqual(run(false, 0, 0));
    expect(run(false, 0, 7)).not.toEqual(run(false, 7, 7));
    expect(run(true, 0, 7)).toEqual(run(true, 7, 7));
    expect(run(true, 0, 7)).not.toEqual(run(true, 0, 0));
  });
}
for (const format of ['json', 'yaml'] as const)
  it('restores an unconsumed edit after a pause in ' + format, () => {
    const scene = loadScenario(
      serializeScenario(
        {
          version: 1,
          world: { dims: 2, gravity: [0, 0] },
          assets: [],
          instances: [],
          softBodies: [
            {
              id: 'a',
              mesh: { type: 'rope', start: [0, 0], end: [1, 0], particles: 4 },
              additionalPgsIterations: 4,
            },
          ],
        },
        format
      ),
      format
    );
    const a = scene.softBodies.get('a')!;
    expect(a.additionalPgsIterations).toBe(4);
    setSoftBodyAdditionalPgsIterations(a, 1, 'immediate');
    setSoftBodyAdditionalPgsIterations(a, 7);
    setSoftBodyEnabled(a, false);
    stepScenarioSoftBodies(scene, dt);
    const twin = restoreScenario(snapshotScenario(scene));
    for (const s of [scene, twin]) {
      const b = s.softBodies.get('a')!;
      expect(b.additionalPgsIterations).toBe(1);
      expect(b.pendingPgsIterations).toBe(7);
      setSoftBodyEnabled(b, true);
      expect(stepSoftBodies(s.world, [b], dt, { iterations: 2 }).iterations).toBe(3);
      expect(b.pendingPgsIterations).toBeUndefined();
      expect(wasm(s.world, [b], dt, { iterations: 2 }).iterations).toBe(9);
    }
  });
it('rejects invalid and overflowing budgets before advancing', () => {
  const w = createWorld({ dims: 2 });
  const line = softRope([0, 0], [2, 0], 5);
  for (const n of [-1, 1.5, Infinity, NaN, Number.MAX_SAFE_INTEGER]) {
    expect(() => addSoftBody(w, { ...line, additionalPgsIterations: n })).toThrow();
  }
  expect(w.bodies.size).toBe(0);
  const a = addSoftBody(w, { ...line, additionalPgsIterations: 4 });
  setSoftBodyAdditionalPgsIterations(a, 6);
  expect(() => setSoftBodyAdditionalPgsIterations(a, -1)).toThrow();
  expect(() => stepSoftBodies(w, [a], dt, { iterations: Number.MAX_SAFE_INTEGER })).toThrow();
  expect(a.pendingPgsIterations).toBe(6);
  setSoftBodyAdditionalPgsIterations(a, 0, 'immediate');
  expect(a.pendingPgsIterations).toBeUndefined();
  expect(stepSoftBodies(w, [a], dt, { iterations: 2 }).iterations).toBe(2);
});
