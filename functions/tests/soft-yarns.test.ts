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
  setSoftEdgeHertz,
  setSoftEdgeProperties,
  setSoftMaterial,
  snapshotScenario,
  softClothAnisotropic,
  softState,
  stepSoftBodies,
  tearSoftEdges,
  type Scenario,
} from '../src/index';

interface Coefficients {
  naturalFrequency: number;
  dampingRatio: number;
}
interface Cloth {
  nu: number;
  nv: number;
  du: number[];
  dv: number[];
  dt: number;
  spec: [Coefficients, Coefficients, Coefficients];
  v: number[];
  edges: number[];
  frames: { step: number; x: number[]; v: number[]; f: number[] }[];
}
interface Spring {
  dims: 2 | 3;
  dt: number;
  stiffness: Coefficients;
  strength: number;
  strain: number | null;
  force: number | null;
  smoothing: number;
  frames: [number, number, number, number, number, number, number][];
}
const data: { cloth: Cloth[]; edges: Spring[] } = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-yarns.json', import.meta.url), 'utf8')
);
function spring({ naturalFrequency: hertz, dampingRatio }: Coefficients) {
  return { hertz, dampingRatio };
}
function distance(a: number[], b: number[]) {
  expect(a).toHaveLength(b.length);
  return a.reduce((r, x, i) => Math.max(r, Math.abs(x - b[i]!)), 0);
}
for (const [name, step] of [
  ['TypeScript', stepSoftBodies],
  ['scalar WASM', createWasmSoftStepper({ simd: 'off' })],
  ['SIMD WASM', createWasmSoftStepper({ simd: 'required' })],
] as const) {
  it('matches Rapier 3D 0.21 warp, weft and two shear diagonals using ' + name, () => {
    expect(data.cloth).toHaveLength(18);
    for (const { nu, nv, du, dv, dt, spec, v, edges, frames } of data.cloth) {
      const w = createWorld({ dims: 3, gravity: [0, -10, 0] });
      const mesh = softClothAnisotropic(
        [0, 0, 0],
        du,
        dv,
        nu,
        nv,
        spring(spec[0]),
        spring(spec[1]),
        spring(spec[2])
      );
      const b = addSoftBody(w, { ...mesh, pinned: [0, (nu - 1) * nv], particleRadius: 0 });
      expect(b.edges.flatMap((e) => [e.a, e.b])).toEqual(edges);
      setLinearVelocity(w, b.particles.at(-1)!, v);
      let n = 0;
      for (const row of frames) {
        while (n < row.step) {
          step(w, [b], dt, { iterations: 1 });
          n++;
        }
        const state = softState(b);
        expect(distance(state.positions.flat(), row.x)).toBeLessThan(4e-7);
        expect(distance(state.velocities.flat(), row.v)).toBeLessThan(1.5e-5);
        expect(
          distance(
            b.edges.map((e) => e.impulse),
            row.f
          )
        ).toBeLessThan(6.5e-6);
      }
      expect(n).toBe(12);
    }
  });
  it(
    'reproduces 720 measured Rapier 2D and 3D edge responses and smoothed loads using ' + name,
    () => {
      expect(data.edges).toHaveLength(72);
      for (const {
        dims,
        dt,
        stiffness,
        strength,
        strain,
        force,
        smoothing,
        frames,
      } of data.edges) {
        const pt = (x: number) => [x, 0, 0].slice(0, dims);
        const w = createWorld({ dims, gravity: pt(0) });
        const b = addSoftBody(w, {
          positions: [pt(0), pt(1)],
          edges: [[0, 1]],
          edgeOverrides: [{ edge: 0, ...spring(stiffness), tearResistance: strength }],
          material: {
            tearStrain: strain ?? 0,
            tearForce: force ?? 0,
            tearSmoothing: smoothing,
            tearSampling: 'rapier',
          },
        });
        expect(frames).toHaveLength(10);
        for (const [ext, v, x, speed, impulse, stress, resistance] of frames) {
          setPosition(w, b.particles[0]!, pt(0));
          setPosition(w, b.particles[1]!, pt(1 + ext));
          setLinearVelocity(w, b.particles[0]!, pt(0));
          setLinearVelocity(w, b.particles[1]!, pt(v));
          expect(step(w, [b], dt, { iterations: 1 }).tears).toHaveLength(0);
          const state = softState(b),
            e = b.edges[0]!;
          expect(Math.abs(state.positions[1]![0]! - x)).toBeLessThan(1.2e-7);
          expect(Math.abs(state.velocities[1]![0]! - speed)).toBeLessThan(2.3e-6);
          expect(Math.abs(e.impulse - impulse)).toBeLessThan(2.3e-6);
          expect(Math.abs(e.stress - stress)).toBeLessThan(2.5e-7);
          expect(e.tearResistance).toBe(resistance);
        }
      }
    }
  );
}

const origin = [0, 0, 0],
  du = [1, 0, 0],
  dv = [0, 0, 1];
const warp = { hertz: 10, dampingRatio: 0.2 },
  weft = { hertz: 25, dampingRatio: 0.4 },
  shear = { hertz: 7, dampingRatio: 1 };
it('preserves authored, cleared and edited overrides and force history across scenario restart', () => {
  const doc: Scenario = {
    version: 1,
    world: { dims: 3 },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'cloth',
        mesh: { type: 'clothAnisotropic', nu: 3, nv: 2, origin, du, dv, warp, weft, shear },
        pinned: [0],
        particleRadius: 0,
        material: { tearForce: 1000, tearSmoothing: 0.01, tearSampling: 'rapier' },
      },
      {
        id: 'edge',
        mesh: {
          type: 'mesh',
          positions: [
            [5, 0, 0],
            [6, 0, 0],
          ],
          edges: [[0, 1]],
          edgeOverrides: [{ edge: 0, tearResistance: 2, dampingRatio: 1.5 }],
        },
      },
    ],
  };
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(doc, format), format);
    const b = scene.softBodies.get('cloth')!;
    expect(b.edges.slice(0, 4).map(({ hertz, dampingRatio }) => ({ hertz, dampingRatio }))).toEqual(
      [warp, weft, shear, shear]
    );
    expect(
      b.edges.filter((e) => e.bend).every((e) => e.hertz === null && e.dampingRatio === null)
    ).toBe(true);
    setSoftEdgeProperties(b, 0, null);
    setSoftEdgeHertz(b, 1, null);
    setSoftEdgeProperties(b, 2, { hertz: 12, tearResistance: 0.4 });
    setSoftMaterial(b, { edgeHertz: 11 });
    setLinearVelocity(scene.world, b.particles[1]!, [0, 0, 0.4]);
    stepSoftBodies(scene.world, [...scene.softBodies.values()], 1 / 120);
    expect(b.edges[1]!.stress).toBeGreaterThan(0);
    tearSoftEdges(b, [2]);
    const copy = restoreScenario(snapshotScenario(scene));
    for (const [id, body] of scene.softBodies)
      expect(copy.softBodies.get(id)!.edges).toEqual(body.edges);
    const simd = createWasmSoftStepper({ simd: 'required' });
    for (let n = 0; n < 5; n++) {
      simd(copy.world, [...copy.softBodies.values()], 1 / 120);
      stepSoftBodies(scene.world, [...scene.softBodies.values()], 1 / 120);
    }
    expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
  }
});

it('delays strain failure by the exponential response and respects edge strength', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const b = addSoftBody(w, {
    positions: [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
    pinned: [0, 1, 2],
    material: { tearStrain: 0.125, tearSmoothing: 0.02 },
    edgeOverrides: [
      { edge: 0, tearResistance: 0.5 },
      { edge: 1, tearResistance: 2 },
    ],
  });
  setPosition(w, b.particles[1]!, [1.125, 0]);
  setPosition(w, b.particles[2]!, [2.25, 0]);
  expect(stepSoftBodies(w, [b], 0.01).tears).toEqual([]);
  expect(b.edges[0]!.stress).toBeCloseTo(2 * (1 - Math.exp(-0.5)), 12);
  expect(stepSoftBodies(w, [b], 0.01).tears[0]!.edges).toEqual([0]);
  expect(b.edges[1]!.stress).toBeCloseTo(0.5 * (1 - Math.exp(-1)), 12);
  expect(() => setSoftEdgeProperties(b, 0, null)).toThrow();
});

it('validates all edge settings before allocating or editing the spring', () => {
  const w = createWorld({ dims: 3 });
  const base = { positions: [origin, du], edges: [[0, 1]] };
  const before = checksum(w);
  for (const edgeOverrides of [
    [{ edge: -1 }],
    [{ edge: 1 }],
    [{ edge: 0 }, { edge: 0 }],
    [{ edge: 0, dampingRatio: -0.5 }],
    [{ edge: 0, tearResistance: 0 }],
    [{ edge: 0, hertz: Infinity }],
  ]) {
    expect(() => addSoftBody(w, { ...base, edgeOverrides })).toThrow();
  }
  expect(() =>
    softClothAnisotropic(origin, du, dv, 2, 2, warp, weft, { ...shear, hertz: -1 })
  ).toThrow();
  expect(checksum(w)).toBe(before);
  const b = addSoftBody(w, base);
  expect(() =>
    setSoftEdgeProperties(b, 0, { hertz: 3, dampingRatio: 0.5, tearResistance: NaN })
  ).toThrow();
  expect(b.edges[0]!.hertz).toBeNull();
  expect(b.edges[0]!.dampingRatio).toBeNull();
  expect(() => setSoftMaterial(b, { tearSmoothing: -1 })).toThrow();
});
