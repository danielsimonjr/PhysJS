import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  applyForce,
  createWorld,
  createWasmSoftStepper,
  getMass,
  getPosition,
  getLinearVelocity,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setLinearVelocity,
  setPosition,
  setSoftPinned,
  snapshotScenario,
  softPieces,
  softCellPlasticDeformation,
  softState,
  splitSoftCells,
  stepSoftBodies,
  tearSoftEdges,
  type Scenario,
} from '../src/index';

interface Piece {
  indices: number[];
  cells: number[];
  edges: number[];
  m: number[];
  x: number[];
  v: number[];
}
const controls: {
  groups: {
    dim: 2 | 3;
    withEdges: boolean;
    shift: number;
    reverse: boolean;
    minPiece: number | null;
    outcomes: [number, number][];
  }[];
  results: { split?: number[]; torn?: number[]; pieces?: Piece[] }[];
} = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-cell-splits.json', import.meta.url), 'utf8')
);

function pair(dim: 2 | 3) {
  const p = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dim);
  const positions = [p(), p(1), p(0, 1)];
  if (dim === 3) positions.push(p(0, 0, 1));
  positions.push(p(1, 1, 1));
  const cells =
    dim === 2
      ? [
          [0, 1, 2],
          [1, 3, 2],
        ]
      : [
          [0, 1, 2, 3],
          [1, 2, 3, 4],
        ];
  const blade = (k: number) =>
    dim === 2
      ? [
          [k, -1],
          [k, 2],
        ]
      : [
          [k, -1, -1],
          [k, 4, -1],
          [k, -1, 4],
        ];
  return { positions, cells, blade, p };
}

it('matches Rapier 2D and 3D blade decisions, masses and velocities on deformed cell pairs', () => {
  let cases = 0,
    splits = 0;
  for (const { dim, shift, reverse, withEdges, outcomes } of controls.groups) {
    const { positions, cells, blade, p } = pair(dim);
    for (const [k, index] of outcomes) {
      const w = createWorld({ dims: dim, gravity: p() });
      const b = addSoftBody(w, { positions, cells, particleMass: 1.5, particleRadius: 0 });
      setPosition(w, b.particles[1]!, p(1 + shift, 0.5 * shift));
      for (const [i, h] of b.particles.entries())
        setLinearVelocity(w, h, p(0.25 * i, 0.125 - i * 0.5, 0.75 + i));
      const cut = blade(k);
      const out = splitSoftCells(b, reverse ? cut.reverse() : cut);
      const { pieces, split, torn } = controls.results[index]!;
      cases++;
      expect(!!out).toBe(!!pieces);
      if (!pieces || !out) {
        expect(b.topologyVersion).toBe(0);
        continue;
      }
      splits++;
      expect(out.copies).toHaveLength(dim);
      expect(out.copies.map(([i]) => i)).toEqual(split!.filter((_, i) => i % 2 === 1));
      expect(torn).toHaveLength(2 * (dim + 1));
      expect(out.springs).toHaveLength(dim === 2 ? 1 : 3);
      expect(out.pieces.length).toBe(pieces.length);
      expect(b.surface.length).toBe(2 * (dim + 1));
      const source = [...positions.keys(), ...out.copies.map(([i]) => i)];
      // Native handle ownership can switch sides. Compare each material
      // vertex in its own piece, independent of the local permutation.
      for (const piece of pieces) {
        const ids = piece.indices.map((i) => source[i]!);
        const ours = out.pieces.find((part) => part.every((i) => ids.includes(source[i]!)))!;
        expect(ours).toHaveLength(ids.length);
        expect(b.cells.filter((c) => c.nodes.every((i) => ours.includes(i)))).toHaveLength(1);
        for (const [j, id] of ids.entries()) {
          const local = ours.find((i) => source[i] === id)!;
          const h = b.particles[local]!;
          expect(getMass(w, h)).toBeCloseTo(piece.m[j]!, 6);
          expect(b.masses[local]).toBe(getMass(w, h));
          expect(Array.from(getPosition(w, h))).toEqual(piece.x.slice(j * dim, (j + 1) * dim));
          expect(Array.from(getLinearVelocity(w, h))).toEqual(
            piece.v.slice(j * dim, (j + 1) * dim)
          );
        }
        if (withEdges) {
          const expected: string[] = [];
          const key = (a: number, c: number) => [a, c].sort().join(',');
          for (let j = 0; j < piece.edges.length; j += 2)
            expected.push(key(ids[piece.edges[j]!]!, ids[piece.edges[j + 1]!]!));
          const links = b.edges
            .filter((e) => ours.includes(e.a) && ours.includes(e.b))
            .map((e) => key(source[e.a]!, source[e.b]!));
          expect(links.sort()).toEqual(expected.sort());
        }
      }
      expect(b.masses.reduce((a, c) => a + c, 0)).toBe(1.5 * positions.length);
    }
  }
  expect(cases).toBe(624);
  expect(splits).toBe(276);
}, 30000);

for (const dim of [2, 3] as const)
  it(
    'restores ' + dim + 'D cell history, surface connectivity and solver state across a split',
    () => {
      const { positions, cells, p, blade } = pair(dim);
      const doc: Scenario = {
        version: 1,
        world: { dims: dim, gravity: p() },
        assets: [],
        instances: [],
        softBodies: [
          {
            id: 'pair',
            mesh: { type: 'mesh', positions, cells },
            particleRadius: 0.025,
            volumeFactor: 1,
            elasticity: {
              youngModulus: 500,
              poissonRatio: 0.25,
              plasticYield: 0.04,
              plasticMax: 0.25,
              plasticCreep: 20,
            },
          },
        ],
      };
      const wasm = createWasmSoftStepper();
      for (const format of ['json', 'yaml'] as const) {
        const scene = loadScenario(serializeScenario(doc, format), format);
        const b = scene.softBodies.get('pair')!;
        setPosition(scene.world, b.particles[0]!, p(-0.25));
        stepSoftBodies(scene.world, [b], 0.01, { iterations: 1 });
        const plastic = softCellPlasticDeformation(b, 0);
        expect(plastic[0]![0]).toBeGreaterThan(1);
        b.cells[0]!.tearResistance = 3.5;
        const old = b.particles.slice();
        const seam = splitSoftCells(b, blade(0.42))!;
        expect(b.particles.slice(0, old.length)).toEqual(old);
        expect(b.colliders).toHaveLength(b.particles.length);
        expect(softCellPlasticDeformation(b, 0)).toEqual(plastic);
        expect(splitSoftCells(b, blade(0.42))).toBeNull();
        const bytes = snapshotScenario(scene);
        const copy = restoreScenario(bytes);
        const other = copy.softBodies.get('pair')!;
        expect(snapshotScenario(copy)).toEqual(bytes);
        expect(other.cells).toEqual(b.cells);
        expect(other.masses).toEqual(b.masses);
        expect(other.edges).toEqual(b.edges);
        expect(other.surface).toEqual(b.surface);
        expect(softPieces(other)).toEqual([...seam.pieces]);
        for (let i = 0; i < 3; i++) {
          stepSoftBodies(scene.world, [b], 1 / 240);
          wasm(copy.world, [other], 1 / 240);
          expect(softState(other)).toEqual(softState(b));
        }
        tearSoftEdges(b, [seam.springs[0]![1]]);
        const next = restoreScenario(snapshotScenario(scene));
        expect(next.softBodies.get('pair')!.cells).toEqual(b.cells);
      }
    }
  );

it('keeps a short or pinned seam intact and prevents cross-piece pressure and fit forces', () => {
  const { positions, cells, p, blade } = pair(2);
  const w = createWorld({ dims: 2, gravity: p() });
  const b = addSoftBody(w, {
    positions,
    cells,
    particleRadius: 0,
    volumeFactor: 1,
    shapeMatching: { hertz: 30, dampingRatio: 0.5 },
  });
  expect(
    splitSoftCells(b, [
      [0.5, 1],
      [0.5, 2],
    ])
  ).toBeNull();
  setSoftPinned(b, 2, true);
  expect(splitSoftCells(b, blade(0.5))).toBeNull();
  expect(w.bodies.size).toBe(4);
  expect(b.topologyVersion).toBe(0);
  setSoftPinned(b, 2, false);
  const { pieces } = splitSoftCells(b, blade(0.5))!;
  const fixed = pieces.find((part) => part.includes(0))!;
  setPosition(w, b.particles[3]!, [1.2, 1]);
  stepSoftBodies(w, [b], 1 / 120);
  for (const i of fixed)
    expect(Math.hypot(...getLinearVelocity(w, b.particles[i]!))).toBeLessThan(1e-12);
  expect(() =>
    splitSoftCells(b, [
      [0.5, 0],
      [0.5, 0],
    ])
  ).toThrow(/degenerate/);
});

it('partitions queued forces and mass again when an existing piece is cut', () => {
  const doc: Scenario = {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'strip',
        particleRadius: 0,
        mesh: {
          type: 'mesh',
          positions: [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
            [2, 0],
            [2, 1],
          ],
          cells: [
            [0, 1, 2],
            [1, 3, 2],
            [1, 4, 3],
            [4, 5, 3],
          ],
        },
      },
    ],
  };
  const scene = loadScenario(serializeScenario(doc, 'json'), 'json');
  const w = scene.world,
    b = scene.softBodies.get('strip')!;
  for (const h of b.particles) applyForce(w, h, [0, 6]);
  const cut = (x: number) =>
    splitSoftCells(b, [
      [x, -1],
      [x, 2],
    ])!;
  expect(cut(1).pieces.map((g) => g.length)).toEqual([4, 4]);
  expect(
    cut(0.5)
      .pieces.map((g) => g.length)
      .sort()
  ).toEqual([3, 3, 4]);
  expect(cut(1.5).pieces.map((g) => g.length)).toEqual([3, 3, 3, 3]);
  expect(b.cells).toHaveLength(4);
  expect(b.edges).toHaveLength(12);
  expect(b.masses.reduce((s, x) => s + x, 0)).toBeCloseTo(6, 12);
  expect(b.topologyVersion).toBe(3);
  const saved = restoreScenario(snapshotScenario(scene));
  const restored = saved.softBodies.get('strip')!;
  expect(restored.masses).toEqual(b.masses);
  expect(restored.surface).toEqual(b.surface);
  expect(restored.edges).toEqual(b.edges);
  stepSoftBodies(w, [b], 1 / 60);
  for (const h of b.particles) expect(getLinearVelocity(w, h)[1]).toBeCloseTo(0.1, 10);
});
