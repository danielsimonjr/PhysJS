import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  createWorld,
  createWasmSoftStepper,
  getBodyType,
  getMass,
  getCollider,
  getLinearVelocity,
  getPosition,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setLinearVelocity,
  setPosition,
  setSoftPinned,
  snapshotScenario,
  softPieces,
  softRope,
  softState,
  splitSoftRope,
  stepSoftBodies,
  tearSoftEdges,
  type Scenario,
} from '../src/index';

interface Trial {
  dim: 2 | 3;
  n: number;
  i: number;
  min: number | null;
  pinned: number[];
  split?: number[];
  torn?: number[];
  removed?: number[];
  pieces?: {
    ids: number[];
    root: boolean;
    links: number[][];
    m: number[];
    p: number[];
    x: number[];
    v: number[];
    x1: number[];
    v1: number[];
  }[];
}
const trials: Trial[] = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-rope.json', import.meta.url), 'utf8')
);
for (const [name, step] of [
  ['TypeScript', stepSoftBodies],
  ['scalar WASM', createWasmSoftStepper({ simd: 'off' })],
  ['SIMD WASM', createWasmSoftStepper({ simd: 'required' })],
] as const) {
  it(
    'matches the two sides of Rapier rope tears and the next step on ' + name,
    () => {
      let accepted = 0;
      expect(trials).toHaveLength(704);
      for (const { n, dim, i, min, pinned, pieces, split, torn, removed } of trials) {
        const p = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dim),
          w = createWorld({ dims: dim, gravity: p() });
        const b = addSoftBody(w, {
          ...softRope(p(), p((n - 1) / 2), n),
          masses: Array.from({ length: n }, (_, k) => (k + 2) * 0.25),
          pinned,
          particleRadius: 0,
          material: { edgeHertz: 5, bendHertz: 5, dampingRatio: 0.25 },
        });
        b.particles.forEach((h, j) => {
          setPosition(w, h, p(j * 0.53125, (j % 3) * 0.0625, j * 0.015625));
          if (!pinned.includes(j))
            setLinearVelocity(w, h, p(0.25 * j, 0.125 * (j % 2), j ? -0.0625 * j : 0));
        });
        const before = b.particles.slice();
        const s = splitSoftRope(b, i, min === null ? {} : { minPiece: min });
        expect(b.particles.slice(0, n)).toEqual(before);
        if (!pieces) {
          expect(s).toBeNull();
          expect(b.topologyVersion).toBe(0);
          expect(b.particles.length).toBe(n);
          continue;
        }
        accepted++;
        expect([s!.copy, s!.source]).toEqual(split!);
        expect([...s!.tornEdge]).toEqual(torn!);
        expect(s!.removedEdges.flatMap((k) => [b.edges[k]!.a, b.edges[k]!.b])).toEqual(removed!);
        expect([...s!.pieces]).toEqual(pieces.map((x) => x.ids));
        expect(pieces.map((x) => x.root)).toEqual([true, false]);
        const start = softState(b);
        // Rapier's rope descriptor adds three internal passes to the world's one.
        step(w, [b], 1 / 120, { iterations: 4 });
        const finish = softState(b);
        for (const { ids, links, m, p: pins, x, v, x1, v1 } of pieces) {
          expect(
            b.edges
              .filter((e) => e.active && ids.includes(e.a))
              .map((e) => [e.a, e.b, +e.bend, e.restLength])
          ).toEqual(links);
          expect(ids.map((k) => b.masses[k])).toEqual(m);
          expect(
            ids.map((k) => +(getBodyType(w, b.particles[k]!) === 'kinematic-position'))
          ).toEqual(pins);
          expect(ids.flatMap((k) => start.positions[k]!)).toEqual(x);
          expect(ids.flatMap((k) => start.velocities[k]!)).toEqual(v);
          for (const [values, target, tolerance] of [
            [finish.positions, x1, 2.5e-7],
            [finish.velocities, v1, 7e-7],
          ] as const) {
            const actual = ids.flatMap((k) => values[k]!);
            expect(
              Math.max(...actual.map((value, k) => Math.abs(value - target[k]!)))
            ).toBeLessThan(tolerance);
          }
        }
      }
      expect(accepted).toBe(372);
    },
    30000
  );
}

it('restores repeated splits, conventional cuts, colliders and pinned copies in JSON and YAML', () => {
  for (const format of ['yaml', 'json'] as const)
    for (const dim of [2, 3] as const) {
      const p = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dim);
      const doc: Scenario = {
        version: 1,
        world: { dims: dim, gravity: p(0, -10) },
        assets: [],
        instances: [],
        softBodies: [
          {
            id: 'strand',
            mesh: { type: 'rope', start: p(), end: p(15), particles: 16 },
            particleRadius: 0.125,
            linearDamping: 0.5,
            gravityScale: 0.25,
            collider: { friction: 0.6, contactSkin: 0.05 },
            shapeMatching: { hertz: 3, dampingRatio: 0.1 },
          },
        ],
      };
      const scene = loadScenario(serializeScenario(doc, format), format),
        w = scene.world,
        b = scene.softBodies.get('strand')!;
      setLinearVelocity(w, b.particles[4]!, p(3, 2, 1));
      tearSoftEdges(b, [18]); // bend across node 4 before the first split
      const first = splitSoftRope(b, 4)!;
      expect(first.removedEdges).toEqual([]);
      const a = b.particles[4]!,
        c = b.particles[16]!;
      expect(getMass(w, c)).toBe(0.5);
      expect(getMass(w, a)).toBe(0.5);
      expect(getPosition(w, c)).toEqual(getPosition(w, a));
      expect(getLinearVelocity(w, c)).toEqual(getLinearVelocity(w, a));
      expect(getCollider(w, b.colliders[16]!)).toEqual({
        ...getCollider(w, b.colliders[4]!)!,
        body: c,
      });
      expect(splitSoftRope(b, 10)!.removedEdges).toEqual([24]);
      expect(softPieces(b).map((g) => g.length)).toEqual([5, 7, 6]);
      expect(b.surface.length).toBe(dim === 2 ? 15 : 0);
      if (dim === 2) expect(b.surface[4]).toEqual([16, 5]);
      setSoftPinned(b, 16, true);
      tearSoftEdges(b, [12]);
      stepSoftBodies(w, [b], 1 / 120);
      const copy = restoreScenario(snapshotScenario(scene)),
        r = copy.softBodies.get('strand')!;
      expect(r.edges).toEqual(b.edges);
      expect(r.surface).toEqual(b.surface);
      expect(r.topologyVersion).toBe(4);
      expect(r.masses).toEqual(b.masses);
      expect(r.rest).toEqual(b.rest);
      expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
      for (const u of [r, b]) {
        setSoftPinned(u, 16, false);
        expect(getMass(u.world, c)).toBe(0.5);
        stepSoftBodies(u.world, [u], 1 / 120);
      }
      expect(softState(r)).toEqual(softState(b));
    }
});
it('does not couple shape fits across a seam and rejects a cycle without adding a body', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const ring = addSoftBody(w, {
    positions: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
  });
  expect(() => splitSoftRope(ring, 2, { minPiece: 1 })).toThrow(/strand/);
  const b = addSoftBody(w, {
    ...softRope([0, 2], [8, 2], 9),
    particleRadius: 0,
    shapeMatching: { hertz: 20, dampingRatio: 0.1 },
  });
  expect(() => splitSoftRope(b, 8)).toThrow(/structural/);
  expect(() => splitSoftRope(b, 3, { minPiece: 0 })).toThrow(/minimum/);
  expect(w.bodies.size).toBe(13);
  const { pieces } = splitSoftRope(b, 4)!;
  for (const k of pieces[1]) setLinearVelocity(w, b.particles[k]!, [0, 2]);
  for (let i = 0; i < 10; i++) stepSoftBodies(w, [b], 1 / 120);
  for (const k of pieces[0]) expect(getLinearVelocity(w, b.particles[k]!)).toEqual([0, 0]);
});
