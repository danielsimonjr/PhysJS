import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  applySoil,
  checksum,
  createWorld,
  createSoil,
  createScenario,
  createWasmStepper,
  getAngularVelocity,
  getLinearVelocity,
  loadScenario,
  previewSoil,
  removeCollider,
  restoreScenario,
  serializeScenario,
  setColliderEnabled,
  setSensor,
  setPosition,
  snapshotScenario,
  soilHeight,
  step,
  stepSoil,
  type SoilOptions,
} from '../src/index';

const soilParams: SoilOptions = {
  origin: [-1, 0, -1],
  rows: 16,
  columns: 16,
  cellSize: 0.125,
  bekkerKc: 0,
  bekkerKphi: 10000,
  exponent: 1,
  elasticStiffness: 100000,
  cohesion: 0,
  frictionAngle: 0,
  shearLength: 0.05,
};
const flow = { flowFactor: 0.6, erosionAngle: Math.PI / 6 };
const source = readFileSync(new URL('../../examples/soil-roller.yaml', import.meta.url), 'utf8');
const dt = 0.002;
const box = {
  density: 1,
  contributesMass: false,
  shape: { type: 'box' as const, halfExtents: [0.25, 0.1, 0.25] },
};

it('integrates the analytical sphere pressure with grid refinement and unchanged state on preview', () => {
  const w = createWorld({ dims: 3 });
  const r = 0.4,
    d = 0.11;
  const body = addBody(w, { type: 'kinematic-velocity', position: [0, r - d, 0] });
  addCollider(w, body, { density: 1, shape: { type: 'sphere', radius: r } });
  const n = 1.1;
  const exact =
    2 *
    Math.PI *
    soilParams.bekkerKphi *
    (((r - d) * d ** (n + 1)) / (n + 1) + d ** (n + 2) / (n + 2));
  const errors = [1, 4, 8].map((samplesPerAxis) => {
    const s = createSoil({ ...soilParams, samplesPerAxis, exponent: n });
    const before = checksum(w);
    const f = previewSoil(w, s, [{ body, colliders: 'all' }], dt)[0]!;
    expect(s.time).toBe(0);
    expect(s.active.size).toBe(0);
    expect(checksum(w)).toBe(before);
    expect(Math.hypot(...f.torque)).toBeLessThan(1e-10);
    return Math.abs(f.normalForce / exact - 1);
  });
  expect(errors[2]!).toBeLessThan(errors[0]! / 10);
  expect(errors[2]!).toBeLessThan(0.001);
});

it('resolves overlapping compounds once, applies off-axis torque, skips disabled solids and sensors', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(w, { type: 'dynamic', mass: 2, inertia: [1, 1, 1] });
  const a = addCollider(w, body, { ...box, offset: [0.375, 0, 0] });
  const b = addCollider(w, body, { ...box, offset: [0.375, -0.1, 0] });
  const bed = createSoil(soilParams);
  const load = { body, colliders: 'all' as const };
  expect(previewSoil(w, bed, [load], dt)[0]!.normalForce).toBeCloseTo(500, 8);
  setSensor(w, b, true);
  expect(previewSoil(w, bed, [load], dt)[0]!.normalForce).toBeCloseTo(250, 8);
  setColliderEnabled(w, a, false);
  expect(previewSoil(w, bed, [load], dt)[0]!.area).toBe(0);
  setSensor(w, b, false);
  const [f] = applySoil(w, bed, [{ body, colliders: [b] }], dt);
  expect(f!.torque[2]).toBeCloseTo(0.375 * 500, 8);
  step(w, dt);
  expect(getLinearVelocity(w, body)[1]).toBeCloseTo((dt * 500) / 2, 8);
  expect(getAngularVelocity(w, body)[2]).toBeCloseTo(dt * 0.375 * 500, 8);
});

it('clips mixed pad and shape loads without double pressure and splits sample ownership', () => {
  const w = createWorld({ dims: 3 });
  const body = addBody(w, { type: 'dynamic', mass: 2, inertia: [1, 1, 1] });
  const other = addBody(w, { type: 'static' });
  addCollider(w, body, box);
  addCollider(w, other, { ...box, offset: [0.25, -0.2, 0] });
  const s = createSoil({ ...soilParams, samplesPerAxis: 2 });
  const [a, b, c] = applySoil(
    w,
    s,
    [
      { body, colliders: 'all' },
      { body: other, colliders: 'all' },
      { body, center: [-0.25, -0.2, 0], width: 0.25, length: 0.5 },
    ],
    dt
  );
  expect(a!.area).toBeCloseTo(0.0625, 9);
  expect(b!.area).toBeCloseTo(0.25, 9);
  expect(c!.area).toBeCloseTo(0.125, 9);
  expect(a!.normalForce + b!.normalForce + c!.normalForce).toBeCloseTo(1062.5, 7);
});

it('keeps berm volume proportional to new plastic compaction during release, reloading and erosion', () => {
  for (const iterations of [0, 4]) {
    const soil = createSoil({ ...soilParams, bulldozing: { ...flow, iterations } });
    const batch = [{ center: [0, -0.1, 0], width: 0.5, length: 0.5 }];
    stepSoil(soil, batch, dt);
    const total = (v: Float64Array) => v.reduce((a, b) => a + b, 0);
    const raised = total(soil.rest);
    expect(raised).toBeCloseTo(flow.flowFactor * total(soil.rut), 10);
    const peak = Math.max(...soil.rest);
    expect(peak).toBeGreaterThan(0);
    stepSoil(soil, [], dt);
    stepSoil(soil, batch, dt);
    expect(total(soil.rest)).toBeCloseTo(raised, 10);
    expect(soilHeight(soil, 0, 0)).toBeCloseTo(-0.1, 10);
    stepSoil(soil, [{ ...batch[0]!, center: [0, -0.2, 0] }], dt);
    expect(total(soil.rest)).toBeCloseTo(2 * raised, 9);
    expect(Math.max(...soil.rest)).toBeLessThanOrEqual(2 * peak + 1e-9);
  }
});

it('uses world-space tread slip and rotational speed on a moving kinematic drum', () => {
  const w = createWorld({ dims: 3 });
  const body = addBody(w, {
    type: 'kinematic-velocity',
    linearVelocity: [1, 0, 0],
    angularVelocity: [0, 0, -3],
  });
  addCollider(w, body, {
    density: 1,
    shape: { type: 'cylinder', radius: 0.25, halfHeight: 0.25 },
    rotation: [Math.SQRT1_2, Math.SQRT1_2, 0, 0],
  });
  const soil = createSoil({ ...soilParams, frictionAngle: 0.5 });
  const load = { body, colliders: 'all' as const };
  const forward = previewSoil(w, soil, [load], dt)[0]!;
  const reverse = applySoil(w, soil, [{ ...load, velocity: [-1, 0, 0] }], dt)[0]!;
  expect(forward.force[0]).toBeLessThan(0);
  expect(reverse.force[0]).toBeGreaterThan(0);
  expect(forward.normalForce).toBeCloseTo(reverse.normalForce, 9);
  expect(getLinearVelocity(w, body)).toEqual([1, 0, 0]);
  setPosition(w, body, [0, 0.5, 0]);
  expect(applySoil(w, soil, [load], dt)[0]!.area).toBe(0);
  expect(soil.active.size).toBe(0);
});

it('rejects invalid sampling, unbounded shapes, wrong ownership and stale handles before committing', () => {
  for (const samplesPerAxis of [0, 1.5, 9, NaN])
    expect(() => createSoil({ ...soilParams, samplesPerAxis })).toThrow();
  for (const bulldozing of [
    { ...flow, iterations: -1 },
    { ...flow, erosionAngle: Math.PI / 2 },
    { ...flow, flowFactor: -1 },
  ])
    expect(() => createSoil({ ...soilParams, bulldozing })).toThrow();
  const w = createWorld({ dims: 3 });
  const body = addBody(w, { type: 'static' });
  const other = addBody(w, { type: 'static' });
  const h = addCollider(w, body, box);
  addCollider(w, other, { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1 });
  const s = createSoil({ ...soilParams, bulldozing: flow });
  const batch = [{ body, colliders: [h] }];
  const before = checksum(w);
  expect(() => applySoil(w, s, [...batch, { body: other, colliders: 'all' }], dt)).toThrow();
  expect(() => applySoil(w, s, [...batch, { body: other, colliders: [h] }], dt)).toThrow();
  expect(() => applySoil(w, s, [...batch, { body, colliders: [h, h] }], dt)).toThrow();
  expect(checksum(w)).toBe(before);
  removeCollider(w, h);
  expect(() => applySoil(w, s, batch, dt)).toThrow();
  expect(s.time).toBe(0);
  expect(Math.max(...s.rest)).toBe(0);
});

it('restores two independent soil beds and contact histories from a named world', () => {
  const spec = loadScenario(source, 'yaml').scenario;
  const intro = createScenario({
    ...spec,
    soils: [...spec.soils!, { id: 'empty', options: soilParams, loads: [] }],
  });
  const a = loadScenario(serializeScenario(intro.scenario));
  const run = (s: typeof a, advance: typeof step) => {
    for (let i = 0; i < 12; i++) {
      for (const { soil, loads } of s.soils.values()) applySoil(s.world, soil, loads, dt);
      advance(s.world, dt);
    }
  };
  run(a, step);
  const b = restoreScenario(snapshotScenario(a));
  const bed = a.soils.get('bed')!;
  expect(Math.max(...bed.soil.rest)).toBeGreaterThan(0);
  expect(b.soils.get('bed')!.soil.rut).not.toBe(bed.soil.rut);
  run(a, step);
  run(b, createWasmStepper({ simd: 'required' }));
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
  expect(() =>
    createScenario({
      ...spec,
      soils: [{ id: 'bad', options: soilParams, loads: [{ body: 'absent', colliders: 'all' }] }],
    })
  ).toThrow();
});
