import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createFluidMarkers,
  createWorld,
  addBody,
  createFluid,
  createFluidCoupling,
  stepCoupledFluid,
  stepFluid,
  step,
  getPosition,
  getLinearVelocity,
  getAngularVelocity,
  loadScenario,
  serializeScenario,
  restoreScenario,
  snapshotScenario,
  createWasmStepper,
  checksum,
  setBodyEnabled,
  removeBody,
  setKinematicTarget,
  addCollider,
  setColliderMass,
  type FluidMarkerShape,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

function csv(file: string, engine = 'chrono') {
  return readFileSync(
    new URL('./fixtures/' + engine + '-bce-' + file + '.csv', import.meta.url),
    'utf8'
  )
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(','));
}
function close(result: ArrayLike<number>, target: ArrayLike<number>, bound = 1e-10) {
  expect(result.length).toEqual(target.length);
  for (let i = 0; i < result.length; i++)
    expect(Math.abs(result[i]! - target[i]!)).toBeLessThan(bound);
}

const zero = [0, 0, 0];
const paddle = readFileSync(new URL('../../examples/fluid-paddle.yaml', import.meta.url), 'utf8');
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
const single = {
  particleMass: 2,
  radius: 0.2,
  gravity: zero,
  restDensity: 400,
  stiffness: 9,
  viscosity: 1,
  positions: [[0, 0.05, 0]],
};
const marker = { type: 'points', points: [zero] } as const;

it('matches the native Chrono 10 marker counts, duplicate positions and spatial moments', () => {
  const rows = csv('markers');
  expect(rows).toHaveLength(36);
  let extra = 0;
  for (const [kind, ...data] of rows) {
    const [layers, width, count, unique, ...moments] = data.map(Number);
    const grid = { layers: layers!, spacing: 0.1 };
    const radius = width! / 2;
    const exterior = kind!.endsWith('Outer');
    const shape: FluidMarkerShape =
      kind === 'plate'
        ? { ...grid, type: 'plate', size: [width!, 0.34] }
        : kind === 'cylinder'
          ? { ...grid, type: 'cylinder', radius, height: 0.51 }
          : kind!.startsWith('sphere')
            ? { ...grid, type: 'sphere', radius, exterior, fusedSections: true }
            : { ...grid, type: 'box', size: [width!, 0.34, 0.51], exterior };
    const points = createFluidMarkers(
      shape.type === 'sphere' || shape.type === 'box'
        ? { ...shape, preserveDuplicates: true }
        : shape
    );
    expect(points.length).toBe(count!);
    expect(new Set(points.map((p) => p.map((x) => Math.round(x * 1e7)).join())).size).toBe(unique!);
    const compact = createFluidMarkers(shape);
    expect(compact.length).toBe(unique!);
    if (shape.type === 'sphere')
      extra += createFluidMarkers({ ...shape, fusedSections: false }).length - compact.length;
    const sum = [0, 0, 0, 0, 0, 0];
    for (const p of points)
      for (let i = 0; i < 3; i++) {
        sum[i]! += p[i]! ** 2;
        sum[3 + i]! += (p[i]! * p[(i + 1) % 3]!) ** 2;
      }
    close(sum, moments, 1e-7);
  }
  expect(extra).toBe(14);
});

it('isolates the force effect of retaining the poles on a coarse spherical boundary', () => {
  for (const fusedSections of [true, false]) {
    const world = createWorld({ dims: 3 }),
      body = addBody(world, { type: 'static' });
    const fluid = createFluid({
      ...single,
      positions: [[0, 0, 0.28]],
      particleMass: 1,
      radius: 0.16,
      stiffness: 16,
      viscosity: 0,
    });
    const c = createFluidCoupling(world, fluid, [
      { body, markers: { type: 'sphere', radius: 0.23, spacing: 0.1, layers: 1, fusedSections } },
    ]);
    expect(fluid.density[0]).toBeCloseTo(fusedSections ? 382.49059352 : 663.51031751, 7);
    const data = stepCoupledFluid(c, 1e-5);
    expect(data.loads[0]!.force[2]).toBeCloseTo(fusedSections ? 0 : -197.87018376, 7);
  }
});

it('replays off-centre analytical fluid loads and native Chrono 10 and Rapier 3D rigid responses', () => {
  const rows = csv('pair'),
    rapier = csv('pair', 'rapier');
  expect(rapier).toHaveLength(12);
  expect(rows).toHaveLength(12);
  for (const advance of steppers)
    for (const [index, row] of rows.entries()) {
      const [gap, arm, spin, ...measured] = row.map(Number);
      const world = createWorld({ dims: 3, gravity: zero });
      const body = addBody(world, {
        type: 'dynamic',
        mass: 10,
        inertia: [0.3, 0.3, 0.3],
        linearVelocity: [0.1, 0, -0.1],
        angularVelocity: [0, 0, spin!],
      });
      const fluid = createFluid({
        ...single,
        positions: [[arm!, gap!, 0]],
        velocities: [[1, -1, 0.2]],
      });
      const system = createFluidCoupling(world, fluid, [
        { body, markers: marker, offset: [arm!, 0, 0] },
      ]);
      const report = stepCoupledFluid(system, 0.0001, advance);
      close(
        [
          ...report.force,
          ...getLinearVelocity(world, body),
          ...getAngularVelocity(world, body),
          ...getPosition(world, body),
        ],
        measured,
        1e-11
      );
      const trace = rapier[index]!.map(Number);
      expect(trace.slice(0, 3)).toEqual([gap!, arm!, spin!]);
      close(getLinearVelocity(world, body), trace.slice(3, 6), 1.1e-8);
      close(getAngularVelocity(world, body), trace.slice(6, 9), 7.7e-8);
      close(getPosition(world, body), trace.slice(9), 8.4e-8);
      close(
        getLinearVelocity(world, body).map((x, i) => 10 * x + 2 * fluid.velocity[i]!),
        [3, -2, -0.6],
        1e-12
      );
      expect(world.time).toEqual(fluid.time);
    }
});

it('uses a weighted velocity, pressure head, centrifugal and angular acceleration and a local rotation', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const body = addBody(w, {
    type: 'dynamic',
    mass: 10,
    inertia: [1, 1, 1],
    angularVelocity: [0, 0, 2],
  });
  const f = createFluid({
    ...single,
    positions: [
      [0.1, 0.05, 0],
      [0.1, 0.1, 0],
    ],
    gravity: [0, -10, 0],
    velocities: [
      [2, 1, 0],
      [0, -1, 0],
    ],
  });
  const s = createFluidCoupling(w, f, [
    {
      body,
      markers: {
        type: 'points',
        points: [
          [0, -0.1, 0],
          [0, -1, 0],
        ],
      },
      rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
      acceleration: [0, -3, 0],
      angularAcceleration: [0, 0, 10],
    },
  ]);
  const rho = f.density.slice(),
    pressure = f.pressure.slice();
  const weights = [0.05, 0.1].map((d) => (1 - (d / 0.2) ** 2) ** 3);
  const average = (a: number, b: number) =>
    (a * weights[0]! + b * weights[1]!) / (weights[0]! + weights[1]!);
  const report = stepCoupledFluid(s, 0.00001);
  close(report.velocity, [-average(2, 0), 0.4 - average(1, -1), 0, 0, 0, 0]);
  close(report.pressure, [average(pressure[0]! + 0.4 * rho[0]!, pressure[1]! + 0.8 * rho[1]!), 0]);
  close(report.force.slice(3), zero);
  expect(report.density[1]).toBe(400);
  expect(report.loads[0]!.count).toBe(2);
});

it('restores moving fluid and rigid state from a Node buffer and preserves the next computed loads', () => {
  const a = loadScenario(paddle, 'yaml');
  const b = loadScenario(serializeScenario(a.scenario));
  for (let k = 0; k < 4; k++) {
    const x = stepCoupledFluid(a.fluid!, 0.0001);
    const y = stepCoupledFluid(b.fluid!, 0.0001, steppers[2]);
    expect(x).toEqual(y);
    expect(checksum(a.world)).toBe(checksum(b.world));
  }
  expect(a.fluid!.acceleration.some((x) => Math.abs(x) > 1)).toBe(true);
  const bytes = Buffer.from(snapshotScenario(a));
  const copy = restoreScenario(bytes);
  bytes.fill(0);
  expect(copy.fluid!.fluid).toEqual(a.fluid!.fluid);
  expect(stepCoupledFluid(copy.fluid!, 0.0001)).toEqual(stepCoupledFluid(a.fluid!, 0.0001));
  expect(checksum(a.world)).toEqual(checksum(copy.world));
  expect(a.fluid!.fluid).toEqual(copy.fluid!.fluid);
  const saved = decodeEnvelope(snapshotScenario(a)) as { fluid?: { density: Float64Array } };
  saved.fluid!.density[0] = NaN;
  expect(() => restoreScenario(encodeEnvelope(saved))).toThrow('density');
  delete saved.fluid;
  expect(() => restoreScenario(encodeEnvelope(saved))).toThrow('fluid');
});

it('honours prescribed velocity, targets, disabled bodies and stale handles', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const body = addBody(w, { type: 'kinematic-position' });
  const f = createFluid(single);
  const s = createFluidCoupling(w, f, [{ body, markers: marker }]);
  setKinematicTarget(w, body, [0.002, 0, 0]);
  const report = stepCoupledFluid(s, 0.001);
  close(report.velocity, [4, 0, 0]);
  close(getPosition(w, body), [0.002, 0, 0]);
  expect(f.velocity[0]).toBeGreaterThan(0);
  setBodyEnabled(w, body, false);
  const free = structuredClone(f);
  stepFluid(free, 0.001);
  expect(stepCoupledFluid(s, 0.001).loads[0]!.count).toBe(0);
  expect(f).toEqual(free);
  removeBody(w, body);
  const before = checksum(w);
  expect(() => stepCoupledFluid(s, 0.001)).toThrow();
  expect(checksum(w)).toEqual(before);
  expect(f).toEqual(free);
});

it('keeps marker position when the mass frame shifts and adds forces and moments from two patches', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const body = addBody(w, { type: 'dynamic', massFrame: 'automatic' });
  const part = addCollider(w, body, {
    shape: { type: 'sphere', radius: 0.1 },
    offset: [-0.15, 0, 0],
    density: 1,
    massOverride: 1,
  });
  addCollider(w, body, {
    shape: { type: 'sphere', radius: 0.1 },
    offset: [0.15, 0, 0],
    density: 1,
    massOverride: 1,
  });
  const f = createFluid({
    ...single,
    positions: [
      [0, 0.05, 0],
      [0.4, 0.05, 0],
    ],
  });
  const s = createFluidCoupling(w, f, [
    { body, markers: marker },
    { body, offset: [0.4, 0, 0], markers: marker },
  ]);
  setColliderMass(w, part, 3);
  const start = getPosition(w, body);
  const { loads } = stepCoupledFluid(s, 1e-5);
  expect(start[0]).toBeCloseTo(-0.075, 12);
  close(loads[0]!.force, loads[1]!.force);
  expect(loads[0]!.torque[2]).toBeCloseTo(0.075 * loads[0]!.force[1]!, 10);
  expect(loads[1]!.torque[2]).toBeCloseTo(0.475 * loads[1]!.force[1]!, 10);
  expect(getLinearVelocity(w, body)[1]).toBeCloseTo((2 * loads[0]!.force[1]! * 1e-5) / 4, 12);
});

it('discards failed steps, rejects invalid boundary density and checks marker declarations', () => {
  const scene = loadScenario(paddle, 'yaml'),
    s = scene.fluid!;
  const initial = snapshotScenario(scene);
  expect(() =>
    stepCoupledFluid(s, 0.001, (w, h) => {
      step(w, h);
      throw Error('stopped');
    })
  ).toThrow('stopped');
  expect(snapshotScenario(scene)).toEqual(initial);
  expect(() => stepCoupledFluid(s, 0.001, () => {})).toThrow('single synchronous');
  expect(() => stepCoupledFluid(s, -0.1)).toThrow();
  expect(snapshotScenario(scene)).toEqual(initial);
  expect(() => createFluidMarkers({ type: 'points', points: [] })).toThrow();
  expect(() =>
    createFluidMarkers({ type: 'plate', size: [1, 1], spacing: 0.1, layers: 0.1 })
  ).toThrow();
  expect(() => createFluidMarkers({ type: 'sphere', spacing: 0.5, radius: 0.01 })).toThrow();
  expect(() => createFluidMarkers({ type: 'box', size: [1, 2, 3], spacing: 1e-11 })).toThrow();
  expect(() => loadScenario(paddle.replace('body: rotor', 'body: missing'), 'yaml')).toThrow();
  const w = createWorld({ dims: 3 }),
    body = addBody(w, { type: 'static' });
  const domain = createFluidCoupling(w, createFluid(single), [
    { body, markers: marker, acceleration: [0, -1e6, 0] },
  ]);
  expect(() => stepCoupledFluid(domain, 0.001)).toThrow('boundary density');
  expect(w.time).toBe(0);
});
