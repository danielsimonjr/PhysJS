import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  addSoftCluster,
  createWorld,
  createWasmSoftStepper,
  loadScenario,
  serializeScenario,
  setPosition,
  setLinearVelocity,
  stepSoftBodies,
  softState,
  getSoftClusterShapeMatching,
  setSoftClusterShapeMatching,
  setSoftShapeMatching,
  softTriMesh,
  softSphere,
  softRope,
  tearSoftEdges,
  snapshotScenario,
  restoreScenario,
  removeSoftCluster,
  type Scenario,
} from '../src/index';

interface Case {
  dim: 2 | 3;
  pos: number[][];
  masses: number[];
  pinned: number[];
  hz: number;
  damp: number;
  dt: number;
  iter: number;
  start: number[];
  speed: number[];
  frames: [number[], number[]][];
}
const { motions }: { motions: Case[] } = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-matching.json', import.meta.url), 'utf8')
);
function difference(a: number[], b: number[]) {
  expect(a.length).toBe(b.length);
  return a.reduce((r, x, i) => Math.max(r, Math.abs(x - b[i]!)), 0);
}
function momentum(masses: number[], x: number[][], v: number[][]) {
  const totals = [0, 0, 0, 0, 0, 0];
  for (const [i, m] of masses.entries()) {
    const p = x[i]!,
      u = v[i]!;
    for (let k = 0; k < 3; k++) {
      const a = (k + 1) % 3,
        b = (k + 2) % 3;
      totals[k]! += m * (u[k] ?? 0);
      totals[3 + k]! += m * ((p[a] ?? 0) * (u[b] ?? 0) - (p[b] ?? 0) * (u[a] ?? 0));
    }
  }
  return totals;
}

for (const [name, step] of [
  ['TypeScript', stepSoftBodies],
  ['scalar WASM', createWasmSoftStepper({ simd: 'off' })],
  ['SIMD WASM', createWasmSoftStepper({ simd: 'required' })],
] as const) {
  it(
    'checks fitted rotations, pin reactions and free momentum against 120 Rapier 2D and 3D cases on ' +
      name,
    () => {
      expect(motions).toHaveLength(120);
      for (const {
        dim,
        pos,
        masses,
        pinned,
        hz,
        damp,
        dt,
        iter,
        start,
        speed,
        frames,
      } of motions) {
        const w = createWorld({ dims: dim, gravity: Array(dim).fill(0) });
        const b = addSoftBody(w, {
          positions: pos,
          masses,
          pinned,
          shapeMatching: { hertz: hz, dampingRatio: damp },
        });
        for (const [i, h] of b.particles.entries()) {
          if (pinned.includes(i)) continue;
          setPosition(w, h, start.slice(i * dim, i * dim + dim));
          setLinearVelocity(w, h, speed.slice(i * dim, i * dim + dim));
        }
        const initial = softState(b);
        const target = momentum(masses, initial.positions, initial.velocities);
        expect(frames).toHaveLength(6);
        for (const [x, v] of frames) {
          expect(step(w, [b], dt, { iterations: iter }).constraints).toBe(1);
          const state = softState(b);
          expect(difference(state.positions.flat(), x)).toBeLessThan(dim === 2 ? 8e-7 : 8.1e-5);
          expect(difference(state.velocities.flat(), v)).toBeLessThan(dim === 2 ? 2e-5 : 0.00165);
          if (!pinned.length)
            expect(
              difference(momentum(masses, state.positions, state.velocities), target)
            ).toBeLessThan(2e-10);
        }
      }
    }
  );
}

const spring = { hertz: 15, dampingRatio: 0.4 };
const [a, b, c, d, e] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 1, 1],
] as const;
const make = () => createWorld({ dims: 3, gravity: [0, 0, 0] });

it('keeps a translated and rotated planar mesh rigid without damping spin', () => {
  const w = make();
  const sheet = addSoftBody(w, {
    ...softTriMesh([a, b, c], [[0, 1, 2]]),
    particleRadius: 0,
    material: { edgeHertz: 0 },
  });
  expect(sheet.shapeMatching).toEqual({ hertz: 10, dampingRatio: 1 });
  expect(addSoftBody(make(), { ...softSphere(a, 1, 0), particleRadius: 0 }).shapeMatching).toBe(
    false
  );
  for (const [i, h] of sheet.particles.entries()) {
    const [x, y] = sheet.rest[i]!;
    setPosition(w, h, [2 - y!, 4, 3 + x!]);
    setLinearVelocity(w, h, [1 + x!, 2, 3 + y!]);
  }
  const before = softState(sheet).velocities.flat();
  expect(stepSoftBodies(w, [sheet], 1 / 120).constraints).toBe(1);
  expect(difference(before, softState(sheet).velocities.flat())).toBeLessThan(1e-10);
});

it('matches collinear selections along their direction and separates them after a structural tear', () => {
  const w = make();
  const rope = addSoftBody(w, {
    ...softRope(a, [3, 0, 0], 4),
    particleRadius: 0,
    material: { edgeHertz: 0, bendHertz: 0 },
    shapeMatching: spring,
  });
  for (const [i, h] of rope.particles.entries()) setPosition(w, h, [0, i + (i > 1 ? 1 : 0), 0]);
  tearSoftEdges(rope, [1]);
  expect(stepSoftBodies(w, [rope], 1 / 60).constraints).toBe(2);
  expect(Math.hypot(...softState(rope).velocities.flat())).toBeLessThan(1e-10);
  setPosition(w, rope.particles[3]!, [0, 4.1, 0]);
  stepSoftBodies(w, [rope], 1 / 60);
  expect(softState(rope).velocities[3]![1]).toBeLessThan(0);
  expect(softState(rope).velocities[0]).toEqual([0, 0, 0]);
  for (const h of rope.particles) setPosition(w, h, a);
  expect(stepSoftBodies(w, [rope], 1 / 60).constraints).toBe(0);
});

it('solves overlapping local targets in creation order after toggling and restoring either format', () => {
  const doc: Scenario = {
    version: 1,
    world: { dims: 3 },
    assets: [],
    instances: [],
    softBodies: [
      { id: 'lattice', mesh: { type: 'mesh', positions: [a, b, c, d, e] }, shapeMatching: spring },
    ],
    softClusters: [
      { id: 'first', body: 'lattice', particles: [0, 1, 2, 3], shapeMatching: spring },
      { id: 'second', body: 'lattice', particles: [1, 2, 3, 4] },
    ],
  };
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(doc, format), format);
    const body = scene.softBodies.get('lattice')!;
    const first = scene.softClusters.get('first')!,
      second = scene.softClusters.get('second')!;
    setSoftShapeMatching(body, false);
    setSoftClusterShapeMatching(second, { hertz: 8, dampingRatio: 0.2 });
    setSoftClusterShapeMatching(first, false);
    setSoftClusterShapeMatching(first, spring);
    setPosition(scene.world, body.particles[1]!, [1.1, 0.2, 0.3]);
    expect(stepSoftBodies(scene.world, [body], 1 / 120).constraints).toBe(2);
    const copy = restoreScenario(snapshotScenario(scene));
    expect(copy.softBodies.get('lattice')!.shapeMatching).toBe(false);
    expect(getSoftClusterShapeMatching(copy.softClusters.get('first')!)).toEqual(spring);
    const wasm = createWasmSoftStepper();
    for (let i = 0; i < 5; i++) {
      stepSoftBodies(scene.world, [body], 1 / 120);
      wasm(copy.world, [...copy.softBodies.values()], 1 / 120);
    }
    expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
    expect(removeSoftCluster(first)).toBe(true);
    expect(stepSoftBodies(scene.world, [body], 1 / 120).constraints).toBe(1);
    expect(() => setSoftClusterShapeMatching(first, spring)).toThrow();
  }
});
it('rejects invalid settings, ignores singletons and preserves an earlier target on failed edits', () => {
  const w = make(),
    body = addSoftBody(w, { positions: [a, b, c, d] });
  const cluster = addSoftCluster(body, [1]);
  setSoftClusterShapeMatching(cluster, spring);
  expect(() =>
    setSoftClusterShapeMatching(cluster, { hertz: Infinity, dampingRatio: 0.3 })
  ).toThrow();
  expect(getSoftClusterShapeMatching(cluster)).toEqual(spring);
  expect(() => setSoftShapeMatching(body, { hertz: -1, dampingRatio: 0.3 })).toThrow();
  expect(stepSoftBodies(w, [body], 1 / 60).constraints).toBe(0);
});
