import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import tracks from '../../examples/tracks.json' with { type: 'json' };
import measured from './fixtures/scm-materials.json' with { type: 'json' };
import {
  addBody,
  addColliders,
  applySoil,
  applyTrackedVehicle,
  createScenario,
  createSoil,
  createWorld,
  getAngularVelocity,
  loadScenario,
  previewSoil,
  restoreScenario,
  serializeScenario,
  setPosition,
  snapshotScenario,
  soilPressure,
  soilSample,
  step,
  stepSoil,
  triangleMesh,
} from '../src/index';

const material = {
  bekkerKphi: 2e6,
  bekkerKc: 0,
  exponent: 1.1,
  cohesion: 0,
  frictionAngle: Math.PI / 6,
  shearLength: 0.01,
  elasticStiffness: 2e8,
  damping: 3e4,
};
const base = { ...material, origin: [-1, 0, -1], columns: 2, rows: 2, cellSize: 1 };
const source = readFileSync(new URL('../../examples/soil-split.yaml', import.meta.url), 'utf8');
const dt = 0.001;

it('matches an SCM spatial callback under a sliding, vertically damped plate through elastic unloading', () => {
  const world = createWorld({ dims: 3 });
  const body = addBody(world, { type: 'kinematic-velocity', linearVelocity: [0.5, -0.01, 0] });
  addColliders(
    world,
    body,
    triangleMesh(
      [
        [-0.25, -0.05, -0.25],
        [-0.25, -0.05, 0.25],
        [0.25, -0.05, 0.25],
        [0.25, -0.05, -0.25],
      ],
      [0, 1, 2, 0, 2, 3]
    )
  );
  const soil = createSoil({
    ...material,
    origin: [-1.01, 0, -1.01],
    rows: 101,
    columns: 101,
    cellSize: 0.02,
    materials: [
      {
        bekkerKphi: 8e5,
        bekkerKc: 48000,
        exponent: 1,
        cohesion: 1200,
        frictionAngle: Math.PI / 10,
        shearLength: 0.004,
        elasticStiffness: 8e7,
        damping: 6000,
      },
    ],
    materialIndices: Array.from({ length: 101 * 101 }, (_, i) => Number(i % 101 > 50)),
  });
  let previous = 0;
  for (const row of measured.split) {
    const d = row[0]!;
    setPosition(world, body, [0, 0.05 - d, 0]);
    const c = applySoil(world, soil, [{ body, colliders: 'all' }], dt)[0]!;
    const left = soilSample(soil, -0.1, 0)!,
      right = soilSample(soil, 0.1, 0)!;
    expect(left.materialIndex).toBe(0);
    expect(right.materialIndex).toBe(1);
    expect(soil.active.size).toBe(row[8]!);
    expect(Math.abs(left.pressure - row[1]!)).toBeLessThan(4);
    expect(Math.abs(left.rut - row[2]!)).toBeLessThan(2.1e-8);
    expect(Math.abs(right.pressure - row[3]!)).toBeLessThan(1.6);
    expect(Math.abs(right.rut - row[4]!)).toBeLessThan(2.1e-8);
    expect(Math.abs(c.normalForce - row[5]!)).toBeLessThan(0.71);
    expect(Math.abs(c.force[0]! - row[6]!)).toBeLessThan(0.14);
    // Chrono evaluates the lever arm at the previous terrain elevation. Map
    // its +Z vertical axis to +Y, then translate shear to the current bottom.
    const corrected = -row[7]! + (d - previous) * row[6]!;
    expect(Math.abs(c.torque[2]! - corrected)).toBeLessThan(0.05);
    previous = d;
  }
});

it('retains sub-cell clipping and independent pressure, shear, damping and rut histories across materials', () => {
  const entry = {
    bekkerKphi: 30000,
    elasticStiffness: 150000,
    damping: 500,
    cohesion: 80,
    shearLength: 0.02,
  };
  const map = [0, 1, 1, 0];
  const s = createSoil({
    ...base,
    bekkerKphi: 10000,
    elasticStiffness: 100000,
    exponent: 1,
    damping: 0,
    materials: [entry],
    materialIndices: map,
  });
  entry.bekkerKphi = 0;
  map[1] = 0;
  expect(s.options.materials![0]!.bekkerKphi).toBe(30000);
  expect(s.materials[1]!.frictionAngle).toBe(material.frictionAngle);
  expect(s.materials[1]!.exponent).toBe(1);
  expect(Object.isFrozen(s.materials[1])).toBe(true);
  expect(Object.isFrozen(s.options.materialIndices)).toBe(true);
  expect(soilSample(s, -0.25, -0.25)!.materialIndex).toBe(0);
  expect(soilSample(s, 0, -0.25)!.materialIndex).toBe(1);
  expect(soilSample(s, -0.25, 0)!.materialIndex).toBe(1);
  expect(soilSample(s, 0, 0)!.materialIndex).toBe(0);
  const batch = [{ center: [0, -0.1, -0.5], width: 1, length: 0.5, velocity: [1, -0.2, 0] }];
  const result = stepSoil(s, batch, 0.01)[0]!;
  const p = soilPressure(s, 0.1, 1, 0, -0.2, 1);
  expect(p).toBeCloseTo(3100, 10);
  expect(soilPressure(s, 0.1, 1)).toBeCloseTo(1000, 10);
  expect(result.normalForce).toBeCloseTo((p + 1000) * 0.25, 10);
  expect(result.point[0]!).toBeCloseTo((0.25 * (p - 1000)) / (p + 1000), 10);
  const f1 = 1000 * Math.tan(Math.PI / 6) * (1 - Math.exp(-1));
  const f2 = (80 + p * Math.tan(Math.PI / 6)) * (1 - Math.exp(-0.5));
  expect(result.force[0]!).toBeCloseTo(-0.25 * (f1 + f2), 10);
  stepSoil(s, [], dt);
  expect(s.rut[0]!).toBeCloseTo(0.09, 11);
  expect(s.rut[1]!).toBeCloseTo(0.08, 11);
  expect(s.rut[2]).toBe(0);
  expect(s.pressure[1]).toBe(0);
});

it('uses a common collider patch width across materials and resumes a named split bed from YAML and JSON', () => {
  const a = loadScenario(serializeScenario(loadScenario(source, 'yaml').scenario));
  const { soil, loads } = a.soils.get('bed')!;
  const before = snapshotScenario(a);
  const f = previewSoil(a.world, soil, loads, dt)[0]!;
  expect(snapshotScenario(a)).toEqual(before);
  // Hull of 4x4 samples at 25 cm spacing gives b=.375, even on a bed
  // where only half the cells have a nonzero cohesive modulus.
  expect(f.force).toEqual([0, 1000, 0]);
  expect(f.point[0]).toBeCloseTo(0.125, 10);
  expect(f.torque[2]).toBeCloseTo(125, 10);
  expect(applySoil(a.world, soil, loads, dt)[0]).toEqual(f);
  step(a.world, dt);
  expect(getAngularVelocity(a.world, a.bodies.get('plate')!)[2]).toBeCloseTo(0.014423076923, 10);
  const b = restoreScenario(snapshotScenario(a));
  const grid = b.soils.get('bed')!.soil;
  expect(grid.options.materialIndices).not.toBe(soil.options.materialIndices);
  expect(grid.materials).toEqual(soil.materials);
  expect(grid.rut).toEqual(soil.rut);
  for (const scene of [a, b]) {
    const bed = scene.soils.get('bed')!;
    for (let i = 0; i < 5; i++) {
      applySoil(scene.world, bed.soil, bed.loads, dt);
      step(scene.world, dt);
    }
  }
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
});

it('uses the shoe-center material in the series suspension solve and restores both track histories', () => {
  const a = createScenario({
    version: 1,
    world: { dims: 3, gravity: [0, -10, 0] },
    assets: [{ id: 'vehicle', body: { type: 'dynamic', mass: 2000, inertia: [2000, 2500, 1200] } }],
    instances: [{ id: 'chassis', asset: 'vehicle', position: [0, 0.65, 0] }],
    controllers: [
      {
        id: 'tracks',
        type: 'tracked',
        chassis: 'chassis',
        options: tracks,
        soil: {
          ...material,
          origin: [-2, 0, -2],
          columns: 16,
          rows: 16,
          cellSize: 0.25,
          bekkerKphi: 1e5,
          exponent: 1,
          elasticStiffness: 1e6,
          damping: 0,
          materials: [{ bekkerKphi: 3e5 }],
          materialIndices: Array.from({ length: 256 }, (_, i) => Number(i % 16 >= 8)),
        },
      },
    ],
  });
  const tick = (scene: typeof a) => {
    const c = scene.controllers.get('tracks')!;
    if (c.type !== 'tracked' || !c.soil) throw Error();
    const report = applyTrackedVehicle(
      scene.world,
      c.vehicle,
      { throttle: 0, steering: 0 },
      dt,
      c.soil
    );
    step(scene.world, dt);
    return report;
  };
  const first = tick(a);
  for (const [side, k] of [
    [first.left, 1e5],
    [first.right, 3e5],
  ] as const) {
    const load = 0.1 / (1 / tracks.stiffness + 1 / (k * tracks.width * tracks.wheelbase));
    expect(side.normalLoad).toBeCloseTo(load, 5);
    for (const shoe of side.contacts)
      expect(shoe.compression).toBeCloseTo(load / tracks.stiffness, 8);
  }
  const b = restoreScenario(snapshotScenario(a));
  expect(tick(b)).toEqual(tick(a));
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
});

it('rejects incomplete, invalid and ambiguous material palettes and lookup indices', () => {
  const materials = [{ bekkerKphi: 1 }],
    materialIndices = [0, 1, 1, 0];
  for (const invalid of [
    { materialIndices },
    { materials },
    { materials: [], materialIndices },
    { materials, materialIndices: [1] },
    { materials, materialIndices: [1, 2, 1, 0] },
    { materials, materialIndices: [1, 0.5, 1, 0] },
    { materials, materialIndices: [NaN, 1, 1, 0] },
    { materials, materialIndices: [0, -1, 1, 0] },
    { materials: [{ bekkerKphi: 0 }], materialIndices },
    { materials: [{ frictionAngle: Math.PI / 2 }], materialIndices },
    { materials: [{ elasticStiffness: 0 }], materialIndices },
    { materials: [{ density: 1 }], materialIndices },
    { materials: [{ cellSize: 2 }], materialIndices },
    { materials: [null], materialIndices },
  ])
    expect(() => createSoil({ ...base, ...invalid } as never)).toThrow();
  const s = createSoil({ ...base, materials, materialIndices });
  for (const i of [-1, 1.5, NaN, 2]) expect(() => soilPressure(s, 0.1, 1, 0, 0, i)).toThrow();
});
