import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  createWasmSoftStepper,
  stepSoftBodies,
  setSoftMaterial,
  getPendingSoftTears,
  setPendingSoftTears,
  snapshotScenario,
  restoreScenario,
  loadScenario,
  serializeScenario,
  type Scenario,
  addSoftBody,
  setPosition,
  fractureSoftCell,
  separateSoftPieces,
} from '../src/index';

function strip(dims: 2 | 3, n: number, mode: number) {
  const positions: number[][] = [],
    cells: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const k = positions.length;
    positions.push([i, 0, 0].slice(0, dims), [i, 1, 0].slice(0, dims));
    if (dims === 3) positions.push([i, 0, 1]);
    if (i < n) {
      if (dims === 2) cells.push([k, k + 2, k + 1], [k + 1, k + 2, k + 3]);
      else
        cells.push(
          [k, k + 1, k + 2, k + 3],
          [k + 1, k + 3, k + 4, k + 2],
          [k + 2, k + 3, k + 4, k + 5]
        );
    }
  }
  const world = createWorld({ dims, gravity: Array(dims).fill(0) });
  const b = addSoftBody(world, {
    positions,
    cells,
    particleMass: 1.5,
    elasticity: { youngModulus: 1200, poissonRatio: 0.25 },
  });
  for (const [i, p] of positions.entries()) {
    const q = p.slice();
    q[0] =
      mode === 0
        ? 1.25 * p[0]!
        : mode === 2
          ? p[0]! + 0.2 * p[1]!
          : mode === 6
            ? 0.8 * p[0]!
            : p[0]!;
    if (mode === 3) q[1] = 1.25 * p[1]!;
    setPosition(world, b.particles[i]!, q);
  }
  return b;
}

it('compares tensile cleavage with Rapier 2D and 3D under extension, shear and compression', () => {
  const rows = JSON.parse(
    readFileSync(new URL('./fixtures/rapier-tensile-cuts.json', import.meta.url), 'utf8')
  ) as {
    dim: 2 | 3;
    n: number;
    mode: number;
    cell: number;
    minPiece: number | null;
    groups: number[][] | null;
  }[];
  let hits = 0;
  for (const { dim, n, mode, cell, minPiece, groups } of rows) {
    const b = strip(dim, n, mode);
    const event = fractureSoftCell(b, cell, minPiece ? { minPiece } : {});
    if (!event) {
      expect(groups).toBeNull();
      continue;
    }
    const pieces = separateSoftPieces(b);
    const actual = pieces.map((p) => p.cellIndices).sort((a, b) => a[0]! - b[0]!);
    expect(pieces).toHaveLength(2);
    expect(
      pieces.reduce((total, p) => total + p.body.masses.reduce((sum, m) => sum + m, 0), 0)
    ).toBeCloseTo(1.5 * dim * (n + 1), 10);
    expect(actual).toEqual(groups!);
    hits++;
  }
  expect(hits).toBe(332);
  expect(rows).toHaveLength(960);
}, 30000);

const automatic = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-auto-fracture.json', import.meta.url), 'utf8')
) as {
  dim: 2 | 3;
  n: number;
  dt: number;
  cut: number;
  tension: number;
  minPiece: number | null;
  groups: number[][] | null;
}[];
for (const [name, advance] of [
  ['TS', stepSoftBodies],
  ['WASM', createWasmSoftStepper()],
] as const)
  it(
    'checks automatic FEM tears against Rapier in both dimensions on ' + name,
    () => {
      let correct = 0;
      for (const { dim, n, dt, cut, tension, minPiece, groups } of automatic) {
        const b = strip(dim, n, 1);
        setSoftMaterial(b, { tearStrain: 0.1 });
        for (const [i, p] of b.rest.entries())
          if (p[0]! > cut) setPosition(b.world, b.particles[i]!, [p[0]! + tension, ...p.slice(1)]);
        const report = advance(b.world, [b], dt, {
          iterations: 1,
          cellFracture: minPiece ? { minPiece } : {},
        });
        expect(report.tears).toEqual([]);
        expect(b.cells.every((c) => c.active)).toBe(true);
        if (!report.fractures) {
          expect(groups).toBeNull();
          continue;
        }
        const parts = separateSoftPieces(b)
          .map((p) => p.cellIndices)
          .sort((a, b) => a[0]! - b[0]!);
        expect(parts).toEqual(groups!);
        expect(report.fractures).toHaveLength(parts.length - 1);
        correct++;
      }
      expect(correct).toBe(56);
      expect(automatic).toHaveLength(120);
    },
    30000
  );

it('keeps a rotated crack in material space and rejects invalid seeds and sizes before stepping', () => {
  for (const dims of [2, 3] as const) {
    const b = strip(dims, 4, 1);
    expect(fractureSoftCell(b, 2)).toBeNull();
    for (const invalid of [-1, 0.5, NaN, b.cells.length])
      expect(() => fractureSoftCell(b, invalid)).toThrow();
    for (const minPiece of [-1, 0, NaN, 0.5])
      expect(() => stepSoftBodies(b.world, [b], 0.01, { cellFracture: { minPiece } })).toThrow();
    expect(b.topologyVersion).toBe(0);
    b.rest.forEach(([x, y, z], i) =>
      setPosition(b.world, b.particles[i]!, [3 - y!, -1 + 1.2 * x!, z ?? 0].slice(0, dims))
    );
    const split = fractureSoftCell(b, 2 * dims, { minPiece: 1 });
    expect(split?.copies).toHaveLength(dims);
    expect(separateSoftPieces(b).map((p) => p.cellIndices.length)).toEqual([2 * dims, 2 * dims]);
  }
});

it('restores simultaneous material seams and filtered stress between the TS and WASM solvers', () => {
  const source = strip(2, 4, 1);
  const doc: Scenario = {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'sheet',
        mesh: {
          type: 'mesh',
          positions: source.rest.map((v) => v.slice()),
          cells: source.cells.map((c) => c.nodes.slice()),
        },
        elasticity: { youngModulus: 1200, poissonRatio: 0.25 },
        material: { tearStrain: 0.1, tearSmoothing: 0.0001 },
      },
    ],
  };
  const scene = loadScenario(serializeScenario(doc, 'yaml'), 'yaml');
  const b = scene.softBodies.get('sheet')!;
  for (const [i, [x, y]] of b.rest.entries())
    if (x! > 1) setPosition(scene.world, b.particles[i]!, [x! + 0.16, y!]);
  const report = stepSoftBodies(scene.world, [b], 0.001, {
    iterations: 1,
    cellFracture: { minPiece: 1 },
  });
  expect(report.fractures).toHaveLength(2);
  const saved = snapshotScenario(scene);
  const again = restoreScenario(saved);
  expect(snapshotScenario(again)).toEqual(saved);
  const opts = { iterations: 1, cellFracture: { minPiece: 1 } };
  const next = stepSoftBodies(scene.world, [b], 0.001, opts);
  expect(
    createWasmSoftStepper()(again.world, [again.softBodies.get('sheet')!], 0.001, opts)
  ).toEqual(next);
  expect(snapshotScenario(again)).toEqual(snapshotScenario(scene));
});

it('rejects extraneous structural links before consuming a step', () => {
  const world = createWorld({ dims: 2, gravity: [0, -9.81] });
  const b = addSoftBody(world, {
    positions: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
    edges: [[0, 3]],
    cells: [
      [0, 1, 2],
      [1, 3, 2],
    ],
    elasticity: { youngModulus: 300 },
  });
  expect(() => stepSoftBodies(world, [b], 0.01, { cellFracture: { minPiece: 1 } })).toThrow(
    /simplex edges/
  );
  expect(b.topologyVersion).toBe(0);
});

for (const [name, advance] of [
  ['TS', stepSoftBodies],
  ['WASM', createWasmSoftStepper()],
] as const)
  it(
    'compares queued triangles and tetrahedra with Rapier on ' + name,
    () => {
      const cases = JSON.parse(
        readFileSync(new URL('./fixtures/rapier-pending-cells.json', import.meta.url), 'utf8')
      ) as {
        dim: 2 | 3;
        n: number;
        dt: number;
        cut: number;
        input: number[];
        minPiece: number | null;
        groups: number[][] | null;
      }[];
      let hits = 0;
      for (const { dim, n, dt, cut, input, minPiece, groups } of cases) {
        const b = strip(dim, n, 1);
        for (const [i, p] of b.rest.entries())
          if (p[0]! > cut) setPosition(b.world, b.particles[i]!, [p[0]! + 0.2, ...p.slice(1)]);
        setPendingSoftTears(b, { cells: input, ...(minPiece !== null && { minPiece }) });
        const report = advance(b.world, [b], dt, { iterations: 1 });
        expect(getPendingSoftTears(b)).toBeNull();
        expect(report.tears).toEqual([]);
        const actual = report.fractures
          ? separateSoftPieces(b)
              .map((p) => p.cellIndices)
              .sort((a, b) => a[0]! - b[0]!)
          : null;
        if (actual) hits++;
        expect(actual).toEqual(groups);
      }
      expect(hits).toBe(52);
      expect(cases).toHaveLength(80);
    },
    30000
  );

it('restores a queued group before the step and its released vertices afterwards', () => {
  const source = strip(3, 4, 1);
  const doc: Scenario = {
    version: 1,
    world: { dims: 3, gravity: [0, 0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'strip',
        mesh: {
          type: 'mesh',
          positions: source.rest.map((v) => v.slice()),
          cells: source.cells.map((c) => c.nodes.slice()),
        },
        elasticity: { youngModulus: 1200, poissonRatio: 0.25 },
        particleMass: 1.5,
        pendingTears: { cells: [4, 3, 4], minPiece: 1 },
      },
    ],
  };
  const scene = loadScenario(serializeScenario(doc, 'yaml'), 'yaml');
  const b = scene.softBodies.get('strip')!;
  for (const [i, p] of b.rest.entries())
    if (p[0]! > 1) setPosition(b.world, b.particles[i]!, [p[0]! + 0.2, ...p.slice(1)]);
  const again = restoreScenario(snapshotScenario(scene));
  const rb = again.softBodies.get('strip')!;
  expect(getPendingSoftTears(rb)).toEqual({ cells: [3, 4], minPiece: 1 });
  expect(() => setPendingSoftTears(rb, { cells: [rb.cells.length] })).toThrow();
  const report = stepSoftBodies(scene.world, [b], 0.0001, { iterations: 1 });
  expect(createWasmSoftStepper()(again.world, [rb], 0.0001, { iterations: 1 }).fractures).toEqual(
    report.fractures
  );
  expect(report.fractures?.at(-1)?.pieces).toHaveLength(2);
  const saved = snapshotScenario(scene);
  expect(snapshotScenario(again)).toEqual(saved);
  const resumed = restoreScenario(saved);
  expect(snapshotScenario(resumed)).toEqual(saved);
  const split = resumed.softBodies.get('strip')!;
  expect(getPendingSoftTears(split)).toBeNull();
  setPendingSoftTears(split, { cells: [1] });
  expect(() => separateSoftPieces(split)).toThrow(/pending/);
  setPendingSoftTears(split, null);
  expect(separateSoftPieces(split)).toHaveLength(2);
});
