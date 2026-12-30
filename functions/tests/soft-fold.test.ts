import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  checksum,
  createWasmSoftStepper,
  createWorld,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setLinearVelocity,
  setPosition,
  snapshotScenario,
  softClothTube,
  softSphere,
  softState,
  softTriMesh,
  stepSoftBodies,
  tearSoftEdges,
  type Scenario,
} from '../src/index';

const world = () => createWorld({ dims: 3, gravity: [0, 0, 0] });
const maxDiff = (a: number[], b: number[]) => {
  expect(a).toHaveLength(b.length);
  return a.reduce((r, v, i) => Math.max(r, Math.abs(v - b[i]!)), 0);
};
const triples = (a: number[]) =>
  Array.from({ length: a.length / 3 }, (_, i) => a.slice(i * 3, i * 3 + 3));
const read = (name: string) =>
  JSON.parse(readFileSync(new URL('./fixtures/rapier-' + name + '.json', import.meta.url), 'utf8'));

type Geometry = {
  center: number[];
  positions: number[];
  edges: number[];
  bends: number[];
  surface: number[];
  dihedrals: number[];
  angles: number[];
  radius: number;
  volume: boolean;
} & (
  | { name: 'sphere'; args: [number, number] }
  | { name: 'clothTube'; args: [number[], number, number, number, number] }
  | { name: 'trimesh'; args: [number[], number[]] }
);

it('matches Rapier 3D 0.21 topology, reference angles and collision radius in generator order', () => {
  const cases: Geometry[] = read('geometry');
  expect(cases).toHaveLength(12);
  for (const g of cases) {
    const mesh =
      g.name === 'sphere'
        ? softSphere(g.center, ...g.args)
        : g.name === 'trimesh'
          ? softTriMesh(triples(g.args[0]), triples(g.args[1]))
          : softClothTube(g.center, ...g.args);
    const body = addSoftBody(world(), { ...mesh, particleRadius: 0 });
    expect(maxDiff(body.rest.flat(), g.positions)).toBeLessThan(4e-7);
    expect(body.edges.flatMap((e) => [e.a, e.b])).toEqual(g.edges);
    expect(body.edges.map((e) => Number(e.bend))).toEqual(g.bends);
    expect(body.surface.flat()).toEqual(g.surface);
    expect(body.dihedrals.flatMap((q) => q.nodes)).toEqual(g.dihedrals);
    expect(
      maxDiff(
        body.dihedrals.map((q) => q.restAngle),
        g.angles
      )
    ).toBeLessThan(2e-6);
    expect(Math.abs(mesh.particleRadius! - g.radius)).toBeLessThan(5e-7);
    expect(Boolean(body.volumeFactor)).toBe(g.volume);
  }
});

interface Motion {
  positions: number[][];
  masses: number[];
  start: number[];
  speed: number[];
  dt: number;
  rate: number;
  damp: number;
  rest: number;
  frames: number[][];
}

for (const [name, step] of [
  ['TypeScript', stepSoftBodies],
  ['scalar WASM', createWasmSoftStepper({ simd: 'off' })],
  ['SIMD WASM', createWasmSoftStepper({ simd: 'required' })],
] as const) {
  it('reproduces 288 isolated Rapier hinge steps with ' + name, () => {
    const motions: Motion[] = read('bending');
    expect(motions).toHaveLength(48);
    for (const { positions, masses, start, speed, dt, rate, damp, rest, frames } of motions) {
      const w = world();
      const s = addSoftBody(w, {
        positions,
        masses,
        material: { bendHertz: rate, dampingRatio: damp },
        dihedrals: [[0, 1, 2, 3]],
      });
      expect(Math.abs(s.dihedrals[0]!.restAngle - rest)).toBeLessThan(3e-7);
      s.particles.forEach((h, i) => {
        setPosition(w, h, start.slice(3 * i, 3 * i + 3));
        setLinearVelocity(w, h, speed.slice(3 * i, 3 * i + 3));
      });
      expect(frames).toHaveLength(6);
      for (const row of frames) {
        expect(step(w, [s], dt, { iterations: 1 }).constraints).toBe(1);
        const state = softState(s);
        expect(maxDiff(state.positions.flat(), row.slice(0, 12))).toBeLessThan(3e-7);
        expect(maxDiff(state.velocities.flat(), row.slice(12))).toBeLessThan(8e-6);
      }
    }
  });
}

const vertices = [
  [0, 0, 0],
  [1, 0.25, 0.3],
  [0, 1, 0],
  [0.8, -1, 0.5],
];
const triangles = [
  [0, 1, 2],
  [1, 0, 3],
];

it('conserves linear and angular momentum under an off-axis fold with unequal masses', () => {
  const w = world();
  const masses = [2, 1, 3, 0.5];
  const s = addSoftBody(w, { positions: vertices, masses, dihedrals: [[0, 1, 2, 3]] });
  setPosition(w, s.particles[3]!, [0.4, -1, 1.3]);
  const dt = 1 / 120;
  for (let j = 0; j < 40; j++) {
    stepSoftBodies(w, [s], dt);
    const { positions, velocities } = softState(s);
    if (!j) expect(Math.hypot(...velocities.flat())).toBeGreaterThan(0.1);
    for (let k = 0; k < 3; k++) {
      const a = (k + 1) % 3,
        b = (k + 2) % 3;
      const total = (component: (x: number[], v: number[]) => number) =>
        positions.reduce((r, x, i) => r + masses[i]! * component(x, velocities[i]!), 0);
      expect(Math.abs(total((_, v) => v[k]!))).toBeLessThan(1e-11);
      expect(Math.abs(total((x, v) => x[a]! * v[b]! - x[b]! * v[a]!))).toBeLessThan(1e-11);
    }
  }
});

it('skips singular folds without injecting energy, then resumes on finite geometry', () => {
  const w = world();
  const s = addSoftBody(w, {
    positions: [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
    ],
    dihedrals: [[0, 1, 2, 3]],
  });
  expect(s.dihedrals[0]!.restAngle).toBe(Math.PI);
  for (const p of [
    [0, -1, 0],
    [0, 1, 0],
    [0.5, 0, 0],
  ]) {
    setPosition(w, s.particles[3]!, p);
    expect(stepSoftBodies(w, [s], 1 / 60).constraints).toBe(0);
    expect(Math.hypot(...softState(s).velocities.flat())).toBe(0);
  }
  setPosition(w, s.particles[3]!, [0, -1, 0.3]);
  expect(stepSoftBodies(w, [s], 1 / 60).constraints).toBe(1);
});

it('restores cut surfaces and surviving folds across JSON, YAML and a checkpoint', () => {
  const doc: Scenario = {
    assets: [],
    instances: [],
    version: 1,
    world: { dims: 3 },
    softBodies: [
      {
        id: 'shell',
        mesh: { type: 'sphere', center: [0, 3, 0], radius: 1, subdivisions: 1 },
        volumeFactor: 1.03,
        particleRadius: 0,
      },
      {
        id: 'sleeve',
        mesh: {
          type: 'clothTube',
          origin: [3, 0, 0],
          axis: [0, 0, -1],
          radiusStart: 1,
          radiusEnd: 0.5,
          numAround: 6,
          numAlong: 3,
        },
        pinned: [0],
        particleRadius: 0,
      },
      { id: 'fold', mesh: { type: 'trimesh', vertices, triangles }, particleRadius: 0 },
      { id: 'bare', mesh: { type: 'mesh', positions: vertices, dihedrals: [[0, 1, 2, 3]] } },
    ],
  };
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(doc, format), format);
    const shell = scene.softBodies.get('shell')!,
      fold = scene.softBodies.get('fold')!;
    expect(shell.volumeFactor).toBe(1.03);
    expect(shell.dihedrals).toHaveLength(120);
    stepSoftBodies(scene.world, [...scene.softBodies.values()], 1 / 120);
    tearSoftEdges(shell, [0]);
    expect(shell.surface).toHaveLength(78);
    expect(shell.dihedrals.filter((h) => h.active)).toHaveLength(115);
    expect(shell.volumeFactor).toBe(0);
    tearSoftEdges(fold, [1]);
    expect(fold.dihedrals[0]!.active).toBe(false);
    const copy = restoreScenario(snapshotScenario(scene));
    for (const [id, body] of scene.softBodies)
      expect(copy.softBodies.get(id)!.dihedrals).toEqual(body.dihedrals);
    stepSoftBodies(scene.world, [...scene.softBodies.values()], 1 / 120);
    createWasmSoftStepper()(copy.world, [...copy.softBodies.values()], 1 / 120);
    expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
  }
});

it('uses unique springs at tight tube seams and rejects ill-defined surfaces before allocation', () => {
  const w = world();
  for (const n of [3, 4]) {
    const b = addSoftBody(w, {
      ...softClothTube([0, 0, 0], [0, 0, -1], 1, 1, n, 2),
      particleRadius: 0,
    });
    expect(b.edges.filter((e) => e.bend)).toHaveLength(n === 3 ? 0 : 4);
    expect(b.surface).toHaveLength(2 * n);
  }
  const before = checksum(w);
  for (const dihedrals of [
    [[0, 1, 1, 2]],
    [
      [0, 1, 2, 3],
      [1, 0, 3, 2],
    ],
    [[0, 1, 2, 4]],
    [[0, 1, 2]],
  ]) {
    expect(() => addSoftBody(w, { positions: vertices, dihedrals })).toThrow();
  }
  expect(() =>
    addSoftBody(w, {
      positions: [
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
        [3, 0, 0],
      ],
      dihedrals: [[0, 1, 2, 3]],
    })
  ).toThrow();
  expect(checksum(w)).toBe(before);
  expect(() =>
    addSoftBody(createWorld({ dims: 2 }), {
      positions: vertices.map((p) => p.slice(0, 2)),
      dihedrals: [[0, 1, 2, 3]],
    })
  ).toThrow();
  for (const extra of [
    [1, 2, 0],
    [1, 0, 4],
    [0, 2, 2],
    [1, 0, 5],
  ])
    expect(() => softTriMesh([...vertices, [0, 0, 1]], [...triangles, extra])).toThrow();
  expect(() =>
    softTriMesh(
      [
        [0, 0, 0],
        [1, 1, 1],
        [2, 2, 2],
      ],
      [[0, 1, 2]]
    )
  ).toThrow();
  expect(() => softClothTube([0, 0, 0], [0, 0, 0], 1, 1, 5, 3)).toThrow();
  for (const n of [-1, 0.5, 30]) expect(() => softSphere([0, 0, 0], 1, n)).toThrow();
});
