import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  createWorld,
  createWasmSoftStepper,
  getLinearVelocity,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setLinearVelocity,
  setPosition,
  setSoftElasticity,
  setSoftPinned,
  snapshotScenario,
  softState,
  stepSoftBodies,
  type Scenario,
} from '../src/index';

interface Trial {
  dim: 2 | 3;
  model: 1 | 2;
  ratio: number;
  damping: number;
  youngModulus: number;
  poissonRatio: number;
  masses: number[];
  x: number[][];
  cells: number[][];
  dt: number;
  pinned: number[];
  frames: [number, number[], number[]][];
}
const cases: Trial[] = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-damping.json', import.meta.url), 'utf8')
);
for (const [mode, step] of [
  ['TypeScript', stepSoftBodies],
  ['scalar WASM', createWasmSoftStepper({ simd: 'off' })],
  ['SIMD WASM', createWasmSoftStepper({ simd: 'required' })],
] as const) {
  for (const dim of [2, 3] as const) {
    it(
      'checks mobile strain rates and rigid motion in ' +
        dim +
        'D against 270 Rapier traces on ' +
        mode,
      () => {
        const trials = cases.filter((c) => c.dim === dim);
        expect(trials.length).toBe(270);
        for (const {
          x,
          model,
          ratio,
          damping,
          youngModulus,
          poissonRatio,
          masses,
          cells,
          pinned,
          dt,
          frames,
        } of trials) {
          const w = createWorld({ dims: dim, gravity: x[0]! });
          const b = addSoftBody(w, {
            positions: x,
            masses,
            cells,
            pinned,
            elasticity: {
              model: model === 1 ? 'corotational' : 'neo-hookean',
              youngModulus,
              poissonRatio,
              elasticDampingRatio: ratio,
              deformationDamping: damping,
            },
          });
          const [_, X, V] = frames[0]!;
          for (const [i, h] of b.particles.entries()) {
            setPosition(w, h, X.slice(i * dim, (i + 1) * dim));
            if (!pinned.includes(i)) setLinearVelocity(w, h, V.slice(i * dim, (i + 1) * dim));
          }
          let n = 0;
          for (const [frame, positions, velocities] of frames.slice(1)) {
            while (n < frame) {
              expect(step(w, [b], dt, { iterations: 1 }).elastic![0]!.converged).toBeTrue();
              n++;
            }
            const st = softState(b);
            const bounds =
              dim === 2 ? (damping ? [6.8e-6, 1.5e-4] : [3.6e-7, 8.3e-6]) : [5.4e-5, 3.6e-4];
            for (const [a, c, limit] of [
              [st.positions.flat(), positions, bounds[0]!],
              [st.velocities.flat(), velocities, bounds[1]!],
            ] as const) {
              expect(Math.max(...a.map((value, j) => Math.abs(value - c[j]!)))).toBeLessThan(limit);
            }
          }
        }
      },
      30000
    );
  }
}
const positions = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  cells = [[0, 1, 2, 3]];
const material = {
  youngModulus: 500,
  poissonRatio: 0.25,
  elasticDampingRatio: 0.4,
  deformationDamping: 80,
};
it('preserves rigid velocities even at high damping with no pin, one pivot or two points defining a hinge', () => {
  for (const pinned of [[], [0], [0, 3]]) {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const b = addSoftBody(w, {
      positions,
      cells,
      pinned,
      masses: [1, 1, 2, 3],
      elasticity: material,
    });
    const target = positions.map(([x, y]) => [
      (pinned.length ? 0 : 2) - y!,
      x!,
      pinned.length ? 0 : -0.5,
    ]);
    for (const [i, h] of b.particles.entries())
      if (!pinned.includes(i)) setLinearVelocity(w, h, target[i]!);
    stepSoftBodies(w, [b], 0.01, { iterations: 5 });
    for (const [i, h] of b.particles.entries())
      for (const [j, v] of getLinearVelocity(w, h).entries())
        expect(v).toBeCloseTo(target[i]![j]!, 11);
  }
});
it('recomputes modal frequencies after pin changes and replays configured damping exactly', () => {
  const doc: Scenario = {
    version: 1,
    world: { dims: 3, gravity: [0, 0, 0] },
    assets: [],
    instances: [],
    softBodies: [{ id: 's', mesh: { type: 'mesh', positions, cells }, elasticity: material }],
  };
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(doc, format), format),
      s = scene.softBodies.get('s')!;
    for (const i of [0, 2, 3]) setSoftPinned(s, i, true);
    setLinearVelocity(s.world, s.particles[1]!, [1, 0, 0]);
    const copy = restoreScenario(snapshotScenario(scene)),
      r = copy.softBodies.get('s')!;
    stepSoftBodies(s.world, [s], 0.01, { iterations: 1 });
    stepSoftBodies(r.world, [r], 0.01, { iterations: 6 });
    const beta = (2 * 0.4 * 3) / (10 + 2 * Math.sqrt(100 / 3));
    const expected = Math.exp(-0.8) / (1 + 100 * 0.01 * (0.01 + beta));
    for (const b of [s, r]) {
      expect(getLinearVelocity(b.world, b.particles[1]!)[0]).toBeCloseTo(expected, 12);
      expect(() => setSoftElasticity(b, { ...material, stiffnessDamping: 0.02 })).toThrow(
        /damping/
      );
      expect(() => setSoftElasticity(b, { ...material, deformationDamping: -1 })).toThrow(
        /Damping/
      );
    }
    expect(softState(r).positions[1]![0]).toBeCloseTo(softState(s).positions[1]![0]!, 13);
  }
});
