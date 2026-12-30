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
  resetSoftPlasticity,
  softCellPlasticDeformation,
  softCellResponse,
  snapshotScenario,
  softState,
  stepSoftBodies,
  type Scenario,
} from '../src/index';

interface Trial {
  dim: 2 | 3;
  model: 1 | 2;
  plasticYield: number;
  plasticCreep: number;
  plasticMax: number;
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
  readFileSync(new URL('./fixtures/rapier-cell-flow.json', import.meta.url), 'utf8')
);
for (const [mode, step] of [
  ['TypeScript', stepSoftBodies],
  ['scalar WASM', createWasmSoftStepper({ simd: 'off' })],
  ['SIMD WASM', createWasmSoftStepper({ simd: 'required' })],
] as const) {
  for (const dim of [2, 3] as const) {
    it(
      'checks plastic flow with and without saturation in ' +
        dim +
        'D against 270 Rapier traces on ' +
        mode,
      () => {
        const trials = cases.filter((c) => c.dim === dim);
        expect(trials.length).toBe(270);
        for (const {
          x,
          model,
          plasticYield,
          plasticCreep,
          plasticMax,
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
              plasticYield,
              plasticCreep,
              plasticMax,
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
            const bounds = dim === 2 ? [1.31e-5, 7e-4] : [5.6e-5, 3.7e-4];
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

  it('reproduces sparse Rapier load reversals and plastic resets on ' + mode, () => {
    const cycles: {
      dim: 2 | 3;
      x: number[][];
      pins: number[];
      cell: number[];
      material: { youngModulus: number };
      model: 1 | 2;
      dt: number;
      trace: [number, number, number][];
    }[] = JSON.parse(
      readFileSync(new URL('./fixtures/rapier-flow-cycle.json', import.meta.url), 'utf8')
    );
    expect(cycles.length).toBe(48);
    for (const { dim, x, pins, cell, material, model, dt, trace } of cycles) {
      const w = createWorld({ dims: dim, gravity: x[0]! });
      const b = addSoftBody(w, {
        positions: x,
        cells: [cell],
        pinned: pins,
        elasticity: {
          ...material,
          model: model === 1 ? 'corotational' : 'neo-hookean',
          maxDenseDofs: 0,
          maxIterations: 80,
          tolerance: 1e-6,
        },
      });
      expect(trace.length).toBe(11);
      for (const [j, [stretch, velocity, v]] of trace.entries()) {
        if (j === 10) resetSoftPlasticity(b);
        setPosition(w, b.particles[1]!, [stretch, 0, 0].slice(0, dim));
        setLinearVelocity(w, b.particles[1]!, x[0]!);
        const report = step(w, [b], dt, { iterations: 1 }).elastic![0]!;
        expect(report.method).toBe('pcg');
        expect(report.converged).toBeTrue();
        expect(Math.abs(getLinearVelocity(w, b.particles[1]!)[0]! - velocity)).toBeLessThan(4.5e-6);
        expect(Math.abs(b.cells[0]!.restVolume - v)).toBeLessThan(1.3e-7);
      }
    }
  });
}
const positions = [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  cells = [[0, 1, 2]];
const material = {
  youngModulus: 500,
  poissonRatio: 0.25,
  plasticYield: 0.04,
  plasticMax: 0.25,
  plasticCreep: 20,
};
it('ignores dilation, rigid spin and inverted elements, and applies the yield threshold before saturation', () => {
  for (const stretch of [1, 1.01, 1.25, -0.5]) {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const b = addSoftBody(w, { positions, cells, elasticity: material });
    setPosition(w, b.particles[1]!, [0, 1.5 * stretch]);
    setPosition(w, b.particles[2]!, [-1.5, 0]);
    stepSoftBodies(w, [b], 0.01, { iterations: 4 });
    const A = softCellPlasticDeformation(b, 0);
    const factor = stretch === 1.25 ? 0.2 * (1 - (0.04 * Math.SQRT2) / 0.375) : 0;
    const ratio = Math.sqrt((1 + factor * (1.5 * stretch - 1)) / (1 + factor * 0.5));
    expect(A[0]![0]).toBeCloseTo(ratio, 12);
    expect(A[1]![1]).toBeCloseTo(1 / ratio, 12);
    expect(A[1]![0]).toBeCloseTo(0, 12);
    A[0]![0] = 100;
    expect(softCellPlasticDeformation(b, 0)[0]![0]).toBeCloseTo(ratio, 12);
    expect(() => softCellPlasticDeformation(b, 1)).toThrow(/invalid/);
    for (const field of ['plasticYield', 'plasticCreep', 'plasticMax'])
      expect(() => setSoftElasticity(b, { ...material, [field]: -1 })).toThrow();
  }
});
it('preserves independent plastic frames across scenario snapshots and restores the authored rest shape on reset', () => {
  const mesh = {
    type: 'mesh' as const,
    positions: [...positions, [1, 1]],
    cells: [...cells, [1, 3, 2]],
  };
  const scenario: Scenario = {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [{ id: 'square', mesh, elasticity: material }],
  };
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(scenario, format), format),
      b = scene.softBodies.get('square')!;
    setPosition(b.world, b.particles[0]!, [-0.25, 0]);
    stepSoftBodies(b.world, [b], 0.01, { iterations: 1 });
    expect(softCellPlasticDeformation(b, 0)[0]![0]).toBeGreaterThan(1);
    expect(softCellPlasticDeformation(b, 1)).toEqual([
      [1, 0],
      [0, 1],
    ]);
    const copy = restoreScenario(snapshotScenario(scene)),
      c = copy.softBodies.get('square')!;
    for (let i = 0; i < 8; i++) {
      expect(softCellPlasticDeformation(c, 0)).toEqual(softCellPlasticDeformation(b, 0));
      expect(softCellResponse(c, 0)).toEqual(softCellResponse(b, 0));
      for (const body of [b, c]) stepSoftBodies(body.world, [body], 0.01, { iterations: 2 });
    }
    expect(softState(c)).toEqual(softState(b));
    resetSoftPlasticity(c);
    for (let j = 0; j < mesh.positions.length; j++)
      setPosition(c.world, c.particles[j]!, mesh.positions[j]!);
    expect(softCellResponse(c, 0).energy).toBe(0);
    expect(softCellResponse(c, 1).energy).toBe(0);
    expect(softCellPlasticDeformation(c, 0)).not.toEqual(softCellPlasticDeformation(b, 0));
  }
});
