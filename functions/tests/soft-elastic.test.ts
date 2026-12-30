import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  createWasmSoftStepper,
  createWorld,
  getLinearVelocity,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setLinearVelocity,
  setPosition,
  setSoftElasticity,
  setSoftTarget,
  snapshotScenario,
  softCellResponse,
  softState,
  stepSoftBodies,
  tearSoftEdges,
  type Scenario,
} from '../src/index';

interface Case {
  dim: 2 | 3;
  shape: number;
  load: number;
  iterative: boolean;
  x: number[][];
  cells: number[][];
  masses: number[];
  pinned: number[];
  youngModulus: number;
  poissonRatio: number;
  dt: number;
  frames: [number, number[], number[]][];
}
const cases: Case[] = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-fem.json', import.meta.url), 'utf8')
);
for (const [name, step] of [
  ['TS', stepSoftBodies],
  ['scalar WASM', createWasmSoftStepper({ simd: 'off' })],
  ['SIMD WASM', createWasmSoftStepper({ simd: 'required' })],
] as const) {
  it(
    'checks 180 free and pinned Rapier FEM runs over 12 steps on ' + name,
    () => {
      expect(cases.length).toBe(180);
      for (const {
        dim,
        shape,
        load,
        iterative,
        x,
        cells,
        masses,
        pinned,
        youngModulus,
        poissonRatio,
        dt,
        frames,
      } of cases) {
        const w = createWorld({ dims: dim, gravity: x[0]! });
        const b = addSoftBody(w, {
          positions: x,
          cells,
          masses,
          pinned,
          elasticity: {
            youngModulus,
            poissonRatio,
            maxDenseDofs: iterative ? 0 : 600,
            tolerance: 1e-6,
            maxIterations: 80,
          },
        });
        const [_, X, V] = frames[0]!;
        for (const [j, h] of b.particles.entries()) {
          setPosition(w, h, X.slice(dim * j, dim * (j + 1)));
          if (!pinned.includes(j)) setLinearVelocity(w, h, V.slice(dim * j, dim * (j + 1)));
        }
        let i = 0;
        for (const [frame, position, velocity] of frames.slice(1)) {
          while (i < frame) {
            const r = step(w, [b], dt, { iterations: 1 }).elastic![0]!;
            expect(r.method).toBe(iterative ? 'pcg' : 'dense');
            expect(r.converged).toBeTrue();
            i++;
          }
          const st = softState(b);
          const rotated = dim === 3 && load === 3;
          for (const [a, y, tolerance] of [
            [st.positions.flat(), position, dim === 2 ? 2.6e-7 : rotated ? 5.5e-5 : 8e-6],
            [st.velocities.flat(), velocity, dim === 2 ? 8.5e-6 : rotated ? 3.7e-4 : 1e-4],
          ] as const) {
            const e = Math.max(...a.map((q, i) => Math.abs(q - y[i]!)));
            expect(e, JSON.stringify({ dim, shape, load, iterative, dt, frame })).toBeLessThan(
              tolerance
            );
          }
        }
      }
    },
    30000
  );
}

const positions = [
  [0, 0],
  [1, 0],
  [0, 1],
];
const cells = [[0, 1, 2]];
const elasticity = { youngModulus: 1200, poissonRatio: 0.25 };
it('checks rotated uniaxial stress, energy and forces in 2D and 3D', () => {
  for (const dim of [2, 3] as const) {
    const w = createWorld({ dims: dim });
    const x =
      dim === 2
        ? positions
        : [
            [0, 0, 0],
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ];
    const b = addSoftBody(w, { positions: x, cells: [x.map((_, i) => i)], elasticity });
    for (const [i, [u, v, z]] of x.entries())
      setPosition(w, b.particles[i]!, [0.375 - v!, 0.25 + u! * 1.125, z ?? 0].slice(0, dim));
    const { energy, stress, forces } = softCellResponse(b, 0);
    const vol = dim === 2 ? 0.5 : 1 / 6;
    expect(energy).toBeCloseTo(0.5 * 180 * 0.125 * vol, 11);
    for (let a = 0; a < dim; a++)
      for (let k = 0; k < dim; k++)
        expect(stress[a]![k]!).toBeCloseTo(a === k ? (k === 1 ? 180 : 60) : 0, 10);
    expect(forces[1]![1]).toBeCloseTo(-180 * vol, 10);
    for (const k of [0, 1]) expect(forces.reduce((s, f) => s + f[k]!, 0)).toBeCloseTo(0, 12);
    // Central differences of rotating-frame energy give the internal force.
    for (const [j, h] of b.particles.entries())
      for (let k = 0; k < dim; k++) {
        const pos = softState(b).positions[j]!;
        const perturb = (dx: number) => {
          setPosition(
            w,
            h,
            pos.map((p, a) => p + Number(k === a) * dx)
          );
          return softCellResponse(b, 0).energy;
        };
        expect((perturb(-1e-6) - perturb(1e-6)) / 2e-6).toBeCloseTo(forces[j]![k]!, 6);
        setPosition(w, h, pos);
      }
  }
});
it('solves the implicit axial equation once across repeated sweeps and accounts for moving pins', () => {
  for (const iterations of [1, 4, 9]) {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const b = addSoftBody(w, {
      positions,
      cells,
      pinned: [0, 2],
      elasticity: { ...elasticity, stiffnessDamping: 0.02 },
    });
    setPosition(w, b.particles[1]!, [1.125, 0]);
    setSoftTarget(b, 0, [0.01, 0]);
    setSoftTarget(b, 2, [0.01, 1]);
    const r = stepSoftBodies(w, [b], 0.01, { iterations }).elastic![0]!;
    expect(r.energy).toBeCloseTo(5.625, 10);
    // Kxx = 720 N/m. Both fixed nodes translate at 1 m/s.
    expect(getLinearVelocity(w, b.particles[1]!)[0]).toBeCloseTo((-0.9 + 0.216) / 1.216, 10);
  }
});
it('replays enabled and disabled material settings through JSON, YAML and live cell deletion', () => {
  const doc: Scenario = {
    version: 1,
    world: { dims: 2 },
    assets: [],
    instances: [],
    softBodies: [{ id: 'block', mesh: { type: 'mesh', positions, cells }, elasticity }],
  };
  for (const format of ['yaml', 'json'] as const) {
    const scene = loadScenario(serializeScenario(doc, format), format);
    const b = scene.softBodies.get('block')!;
    expect(b.elasticity).toBeTruthy();
    setSoftElasticity(b, { ...elasticity, maxDenseDofs: 0, tolerance: 1e-10 });
    setPosition(b.world, b.particles[1]!, [1.2, 0.2]);
    stepSoftBodies(b.world, [b], 1 / 120);
    const copy = restoreScenario(snapshotScenario(scene)),
      r = copy.softBodies.get('block')!;
    expect(r.elasticity).toEqual(b.elasticity);
    for (const c of [r, b]) stepSoftBodies(c.world, [c], 1 / 120);
    expect(softState(r)).toEqual(softState(b));
    tearSoftEdges(b, [0]);
    expect(() => softCellResponse(b, 0)).toThrow(/active/);
    expect(stepSoftBodies(b.world, [b], 1 / 120).elastic).toBeUndefined();
    setSoftElasticity(b, false);
    expect(
      restoreScenario(snapshotScenario(scene)).softBodies.get('block')!.elasticity
    ).toBeFalse();
  }
});
it('rejects invalid elastic settings before binding particles and reports iteration exhaustion', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  for (const input of [
    { poissonRatio: 0.5 },
    { poissonRatio: -1 },
    { stiffnessDamping: -1 },
    { tolerance: 1 },
    { maxIterations: 0 },
    { maxDenseDofs: -1 },
  ]) {
    expect(() =>
      addSoftBody(w, { positions, cells, elasticity: { ...elasticity, ...input } })
    ).toThrow();
  }
  expect(() => addSoftBody(w, { positions, elasticity })).toThrow(/cells/);
  expect(w.bodies.size).toBe(0);
  const b = addSoftBody(w, {
    positions,
    cells,
    elasticity: { ...elasticity, maxDenseDofs: 0, maxIterations: 1, tolerance: 1e-10 },
  });
  setPosition(w, b.particles[1]!, [1.125, 0.25]);
  const report = stepSoftBodies(w, [b], 0.05, { iterations: 1 }).elastic![0]!;
  expect(report.iterations).toBe(1);
  expect(report.converged).toBeFalse();
});
it('preserves translation and balances moments in a freely rotating pair of tetrahedra', () => {
  const initial = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 1],
  ];
  const masses = [0.5, 0.75, 1, 1.25, 1.5];
  for (const maxDenseDofs of [0, 600]) {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const b = addSoftBody(w, {
      positions: initial,
      cells: [
        [0, 1, 2, 3],
        [1, 2, 3, 4],
      ],
      masses,
      elasticity: { ...elasticity, maxDenseDofs, tolerance: 1e-11, maxIterations: 100 },
    });
    const force = [0, 0, 0],
      moment = [0, 0, 0];
    for (const [i, h] of b.particles.entries()) {
      const [x, y, z] = initial[i]!;
      setPosition(w, h, [0.125 - 1.125 * y!, 0.25 + 1.125 * x!, z!]);
      setLinearVelocity(w, h, [0.5, -0.25, 0.125]);
    }
    const x = softState(b).positions;
    for (const [index, cell] of b.cells.entries()) {
      const state = softCellResponse(b, index);
      expect(state.energy).toBeCloseTo(30 * cell.restVolume, 10);
      for (const [j, f] of state.forces.entries()) {
        const p = x[cell.nodes[j]!]!;
        for (let i = 0; i < 3; i++) {
          const a = (i + 1) % 3,
            c = (a + 1) % 3;
          force[i]! += f[i]!;
          moment[i]! += p[a]! * f[c]! - p[c]! * f[a]!;
        }
      }
    }
    expect(Math.hypot(...force)).toBeLessThan(1e-12);
    expect(Math.hypot(...moment)).toBeLessThan(1e-12);
    for (let j = 0; j < 12; j++) {
      const r = stepSoftBodies(w, [b], 1 / 60, { iterations: 1 });
      expect(r.elastic![0]!.converged).toBeTrue();
      const y = softState(b).velocities;
      for (const [k, v] of [0.5, -0.25, 0.125].entries())
        expect(y.reduce((sum, u, i) => sum + masses[i]! * (u[k]! - v), 0)).toBeCloseTo(0, 9);
    }
  }
});
