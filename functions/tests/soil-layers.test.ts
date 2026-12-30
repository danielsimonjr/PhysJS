import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addColliders,
  applySoil,
  applyTrackedVehicle,
  createWorld,
  createSoil,
  createScenario,
  loadScenario,
  previewSoil,
  restoreScenario,
  serializeScenario,
  setPosition,
  snapshotScenario,
  soilMaterialIndex,
  soilPressureAt,
  soilPressure,
  soilSample,
  step,
  stepSoil,
  triangleMesh,
} from '../src/index';
import measured from './fixtures/scm-layers.json' with { type: 'json' };
import tracks from '../../examples/tracks.json' with { type: 'json' };
const dt = 0.001;
const base = {
  origin: [-1, 0, -1],
  rows: 1,
  columns: 1,
  cellSize: 2,
  bekkerKc: 0,
  bekkerKphi: 10000,
  exponent: 1,
  cohesion: 0,
  frictionAngle: 0,
  shearLength: 0.01,
  elasticStiffness: 100000,
};
const layered = {
  ...base,
  materials: [{ bekkerKphi: 30000, elasticStiffness: 200000 }],
  layers: [{ depth: 0.1, materialIndex: 1 }],
};
const plate = (depth: number) => ({ center: [0, -depth, 0], width: 1, length: 1 });
for (const layerResponse of ['local', 'integrated'] as const) {
  it(
    'matches the native Chrono 10 ' + layerResponse + ' depth callback during loading and recovery',
    () => {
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
        ...base,
        origin: [-1.01, 0, -1.01],
        rows: 101,
        columns: 101,
        cellSize: 0.02,
        bekkerKphi: 2e6,
        exponent: 1.1,
        frictionAngle: Math.PI / 6,
        elasticStiffness: 2e8,
        damping: 3e4,
        materials: [
          {
            bekkerKphi: 2.8e6,
            bekkerKc: 48000,
            exponent: 1,
            cohesion: 1200,
            frictionAngle: Math.PI / 10,
            shearLength: 0.004,
            elasticStiffness: 1e8,
            damping: 6000,
          },
          {
            bekkerKphi: 8e5,
            exponent: 1,
            cohesion: 600,
            frictionAngle: (Math.PI * 24) / 180,
            shearLength: 0.008,
            elasticStiffness: 8e7,
            damping: 8000,
          },
        ],
        layers: [
          { depth: 0.03, materialIndex: 1 },
          { depth: 0.06, materialIndex: 2 },
        ],
        layerResponse,
      });

      for (const row of measured[layerResponse]) {
        const d = row[0]!;
        setPosition(world, body, [0, 0.05 - d, 0]);
        const expected = soilPressureAt(soil, 0, 0, d, 0.24, -0.01)!;
        const [c] = applySoil(world, soil, [{ body, colliders: 'all' }], dt);
        const sample = soilSample(soil, 0, 0)!;
        expect(sample.materialIndex).toBe(d >= 0.06 ? 2 : d >= 0.03 ? 1 : 0);
        expect(sample.pressure).toBeCloseTo(expected, 6);
        expect(soil.active.size).toBe(row[5]!);
        expect(Math.abs(sample.pressure - row[1]!)).toBeLessThan(1.85);
        expect(Math.abs(sample.rut - row[2]!)).toBeLessThan(2.1e-8);
        expect(Math.abs(c!.normalForce - row[3]!)).toBeLessThan(0.47);
        expect(Math.abs(c!.force[0]! - row[4]!)).toBeLessThan(0.1);
      }
    }
  );
}

it('keeps pressure continuous while the elastic recovery front crosses the interface', () => {
  const soil = createSoil(layered);
  expect(soilPressureAt(soil, 0, 0, 0.1, 1)).toBeCloseTo(1000, 9);
  expect(soilPressureAt(soil, 0, 0, 0.1 + 1e-7, 1)).toBeCloseTo(1000.003, 9);
  expect(soilPressureAt(soil, 0, 0, 0.1 - 1e-7, 1)).toBeCloseTo(999.999, 9);
  expect(soilMaterialIndex(soil, 0, 0, 0.1)).toBe(1);
  expect(soilMaterialIndex(soil, 0, 0, 0.099)).toBe(0);
  expect(soilMaterialIndex(soil, 0, 0)).toBe(0);
  expect(soilMaterialIndex(soil, 1, 0, 0.1)).toBeUndefined();
  expect(soilPressureAt(soil, 0, 1, 0.1, 1)).toBeUndefined();
  expect(soilPressureAt(soil, 0, 0, -0.2, 1)).toBe(0);
  const pressure = (d: number) => stepSoil(soil, [plate(d)], dt)[0]!.pressure;
  expect(pressure(0.101)).toBeCloseTo(1030, 9);
  // The lower 1 mm recovers 200 Pa, the upper 8.3 mm recover 830 Pa.
  expect(soil.rut[0]).toBeCloseTo(0.0917, 12);
  expect(soilMaterialIndex(soil, 0, 0)).toBe(1);
  expect(pressure(0.099)).toBeCloseTo(730, 9);
  expect(soilMaterialIndex(soil, 0, 0)).toBe(0);
  expect(pressure(0.1005)).toBeCloseTo(930, 9);
  expect(pressure(0.101)).toBeCloseTo(1030, 9);
  expect(soil.rut[0]).toBeCloseTo(0.0917, 12);
  stepSoil(soil, [], dt);
  expect(soilSample(soil, 0, 0)!.height).toBeCloseTo(-0.0917, 12);
  expect(soilSample(soil, 0, 0)!.materialIndex).toBe(0);
  expect(soilPressureAt(soil, 0, 0, 0.09, 1, -10)).toBe(0);
});

it('integrates the nonlinear width term and evaluates shear and damping at the tool depth', () => {
  const soil = createSoil({
    ...layered,
    materials: [
      {
        bekkerKphi: 2e4,
        bekkerKc: 5000,
        exponent: 2,
        frictionAngle: Math.PI / 4,
        cohesion: 100,
        shearLength: 0.02,
        damping: 1000,
      },
    ],
  });
  const width = 0.5,
    depth = 0.15;
  const support = 1000 + 3e4 * (depth ** 2 - 0.1 ** 2);
  expect(soilPressureAt(soil, 0, 0, depth, width)).toBeCloseTo(support, 10);
  const [p] = stepSoil(soil, [{ ...plate(depth), width, velocity: [2, -0.1, 0] }], 0.01);
  expect(p!.normalForce).toBeCloseTo((support + 100) * width, 9);
  expect(p!.force[0]).toBeCloseTo(-(support + 200) * width * (1 - Math.exp(-1)), 9);
  expect(soil.rut[0]).toBeCloseTo(depth - support / base.elasticStiffness, 12);
  // Explicit single-material queries remain homogeneous calibration curves.
  expect(soilPressure(soil, depth, width, 0, 0, 1)).toBeCloseTo(675, 10);
  const local = createSoil({ ...soil.options, layerResponse: 'local' });
  expect(soilPressureAt(local, 0, 0, depth, width)).toBeCloseTo(675, 10);
});

it('clips an inclined pad at a layer boundary and integrates its pressure moment', () => {
  const world = createWorld({ dims: 3 });
  const theta = Math.asin(0.2);
  const body = addBody(world, {
    type: 'dynamic',
    mass: 10,
    inertia: [1, 1, 1],
    position: [0, -0.1, 0],
    rotation: [Math.cos(theta / 2), 0, 0, Math.sin(theta / 2)],
  });
  const soil = createSoil(layered);
  const loads = [{ body, ...plate(0) }];
  const [c] = previewSoil(world, soil, loads, dt);
  // In local x, p = 1000 - 6000 x on [-.5,0] and 1000 - 2000 x on [0,.5].
  const cosine = Math.cos(theta);
  expect(c!.area).toBeCloseTo(cosine, 10);
  expect(c!.normalForce).toBeCloseTo(1500 * cosine, 8);
  expect(c!.torque[2]).toBeCloseTo((-(cosine ** 2) * 8000) / 24, 8);
  expect(c!.torque[0]).toBeCloseTo(0, 8);
  expect(soil.time).toBe(0);
  expect(applySoil(world, soil, loads, dt)[0]).toEqual(c);
});

it('uses layer depths relative to the local rest elevation and copies each depth map', () => {
  const subsurface = [1, 0],
    layers = [{ depth: 0.1, materialIndices: subsurface }];
  const soil = createSoil({
    ...layered,
    columns: 2,
    origin: [-2, 5, -1],
    heights: [0.2, -0.2],
    materialIndices: [0, 1],
    layers,
  });
  layers[0]!.depth = 0.5;
  subsurface[0] = 0;
  expect(soilMaterialIndex(soil, -1, 0, 0.05)).toBe(0);
  expect(soilMaterialIndex(soil, 1, 0, 0.05)).toBe(1);
  expect(soilMaterialIndex(soil, -1, 0, 0.1)).toBe(1);
  expect(soilMaterialIndex(soil, 1, 0, 0.1)).toBe(0);
  expect(Object.isFrozen(soil.options.layers)).toBeTrue();
  expect(Object.isFrozen(soil.options.layers![0]!.materialIndices)).toBeTrue();
  const loads = stepSoil(
    soil,
    [
      { ...plate(0), center: [-1, 5.05, 0] },
      { ...plate(0), center: [1, 4.65, 0] },
    ],
    dt
  );
  expect(loads[0]!.normalForce).toBeCloseTo(2500, 8);
  expect(loads[1]!.normalForce).toBeCloseTo(3500, 8);
});

it('preserves the active layer and pressure history across YAML, JSON and scenario checkpoints', () => {
  const yaml = readFileSync(new URL('../../examples/soil-layers.yaml', import.meta.url), 'utf8');
  const a = loadScenario(serializeScenario(loadScenario(yaml, 'yaml').scenario));
  const { soil, loads } = a.soils.get('bed')!;
  const initial = snapshotScenario(a);
  const [p] = previewSoil(a.world, soil, loads, dt);
  expect(snapshotScenario(a)).toEqual(initial);
  expect(p!.normalForce).toBeCloseTo(1000, 10);
  expect(p!.point[0]).toBeCloseTo(0.075, 10);
  expect(p!.torque[2]).toBeCloseTo(75, 10);
  expect(applySoil(a.world, soil, loads, dt)[0]).toEqual(p);
  step(a.world, dt);
  const b = restoreScenario(snapshotScenario(a));
  for (const scene of [a, b]) {
    const bed = scene.soils.get('bed')!;
    expect(soilMaterialIndex(bed.soil, 0.25, 0)).toBe(2);
    stepSoil(bed.soil, [], dt);
    expect(soilMaterialIndex(bed.soil, 0.25, 0)).toBe(1);
    expect(soilSample(bed.soil, 0.25, 0)!.rut).toBeCloseTo(0.037, 12);
    expect(soilSample(bed.soil, -0.25, 0)!.rut).toBeCloseTo(0.043, 12);
    for (let i = 0; i < 5; i++) {
      applySoil(scene.world, bed.soil, bed.loads, dt);
      step(scene.world, dt);
    }
  }
  expect(snapshotScenario(b)).toEqual(snapshotScenario(a));
});

it('balances shoe suspension against two layers in series and replays the tracked controller', () => {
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
          ...base,
          origin: [-2, 0, -2],
          rows: 16,
          columns: 16,
          cellSize: 0.25,
          bekkerKphi: 1e5,
          elasticStiffness: 1e6,
          materials: [{ bekkerKphi: 3e5 }],
          layers: [{ depth: 0.02, materialIndex: 1 }],
        },
      },
    ],
  });
  const advance = (scene: typeof a) => {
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
  const result = advance(a);
  const area = tracks.width * tracks.wheelbase;
  const load = (area * (0.02 * 1e5 + 0.08 * 3e5)) / (1 + (area * 3e5) / tracks.stiffness);
  for (const side of [result.left, result.right]) {
    expect(side.normalLoad).toBeCloseTo(load, 5);
    for (const shoe of side.contacts)
      expect(shoe.compression).toBeCloseTo(load / tracks.stiffness, 8);
  }
  const b = restoreScenario(snapshotScenario(a));
  expect(advance(b)).toEqual(advance(a));
  expect(snapshotScenario(b)).toEqual(snapshotScenario(a));
});

it('rejects unordered or ambiguous profiles and invalid pressure queries', () => {
  for (const invalid of [
    { layers: [] },
    { layers: [null] },
    { layers: [{}] },
    { layers: [{ depth: 0, materialIndex: 0 }] },
    { layers: [{ depth: NaN, materialIndex: 0 }] },
    { layers: [{ depth: 0.1, materialIndex: -1 }] },
    { layers: [{ depth: 0.1, materialIndex: 2 }] },
    { layers: [{ depth: 0.1, materialIndex: 1, materialIndices: [0] }] },
    { layers: [{ depth: 0.1, materialIndex: 1, extra: 0 }] },
    { layers: [{ depth: 0.1, materialIndices: [] }] },
    { layers: [{ depth: 0.1, materialIndices: [0.5] }] },
    { layers: [...layered.layers, ...layered.layers] },
    { layers: [...layered.layers, { depth: 0.05, materialIndex: 0 }] },
    { layerResponse: 'invalid' },
  ])
    expect(() => createSoil({ ...layered, ...invalid } as never)).toThrow();
  expect(() => createSoil({ ...base, layerResponse: 'integrated' })).toThrow();
  const soil = createSoil(layered);
  expect(() => soilMaterialIndex(soil, 0, 0, -1)).toThrow();
  expect(() => soilPressureAt(soil, 0, 0, NaN, 0.5)).toThrow();
  expect(() => soilPressureAt(soil, 0, 0, 0.1, 0)).toThrow();
});

it('rejects an overflowing deep-layer reaction before committing any terrain history', () => {
  const soil = createSoil({
    ...layered,
    materials: [{ bekkerKphi: Number.MAX_VALUE, elasticStiffness: Number.MAX_VALUE }],
  });
  stepSoil(soil, [plate(0.05)], dt);
  const before = structuredClone(soil);
  expect(() => stepSoil(soil, [plate(10)], dt)).toThrow(/pressure/);
  expect(soil).toEqual(before);
});

it('selects the lower material exactly on a translated interface', () => {
  const soil = createSoil({ ...layered, origin: [-1, 10, -1], layerResponse: 'local' });
  // 10 - 9.9 rounds below 0.1. The tool is exactly on the 9.9 m interface.
  const [contact] = stepSoil(soil, [{ ...plate(0), center: [0, 9.9, 0] }], dt);
  expect(soilSample(soil, 0, 0)!.materialIndex).toBe(1);
  expect(contact!.pressure).toBeCloseTo(3000, 9);
});
