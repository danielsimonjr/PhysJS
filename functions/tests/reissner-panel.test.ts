import { expect, it } from 'bun:test';
import { quaternionConjugate, quaternionRotate } from '@danielsimonjr/mathts-functions';
import {
  createSpatialShell,
  createSparseSpatialShell,
  spatialShellResponse,
  spatialShellPressure,
  sparseSpatialShellResponse,
  stepSpatialShell,
  stepSparseSpatialShell,
  type SpatialShell,
  type SparseSpatialShell,
} from '../src/continuum';

const material = {
  nodes: [0, 1, 2, 3],
  thickness: 0.04,
  density: 500,
  young: 1e5,
  poisson: 0.25,
  formulation: 'reissner',
  inertia: 'panel',
  shearInterpolation: 'material',
} as const;
const a = 0.6,
  b = 1.2,
  h = 0.45;
const plate = {
  nodes: [
    [-a / 2, 0, 0],
    [a / 2, 0, 0],
    [b / 2, h, 0],
    [-b / 2, h, 0],
  ].map((position) => ({ position })),
  elements: [material],
  gravity: [0, 0, 0],
};

it('integrates a tapered panel in four equal natural-coordinate cells', () => {
  const s = createSpatialShell(plate);
  const area = (h * (a + b)) / 2;
  const total = area * material.density * material.thickness;
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const width = (a + b + ((i < 2 ? -1 : 1) * (b - a)) / Math.sqrt(3)) / 2;
    const m = (width * h * material.density * material.thickness) / 4;
    const I = [
      h * h + material.thickness ** 2,
      ((a + b) / 2) ** 2 + material.thickness ** 2,
      h * h + ((a + b) / 2) ** 2,
    ];
    for (let j = 0; j < 3; j++) {
      expect(s.mass[6 * i + j]).toBeCloseTo(m, 12);
      expect(s.mass[6 * i + j + 3]).toBeCloseTo((m * I[j]!) / 48, 12);
      expect(s.rotaryProducts![3 * i + j]).toBeCloseTo(0, 12);
    }
    sum += s.mass[6 * i]!;
  }
  expect(sum).toBeCloseTo(total, 12);
  const original = createSpatialShell({ ...plate, elements: [{ ...material, inertia: 'point' }] });
  expect(original.rotaryProducts).toBeUndefined();
  expect(original.mass[0]).toBeCloseTo(
    ((h * (2 * a + b)) / 12) * material.thickness * material.density,
    12
  );
  expect(original.mass[3]).toBeCloseTo((original.mass[0]! * material.thickness ** 2) / 12, 12);
});

it('interpolates actual section shear at the edge midpoints of a trapezoid', () => {
  const mesh = createSpatialShell(plate);
  // w = z (1+r)(1+s)/4. Interpolate dw/dx on the horizontal edges and
  // dw/dy on the slanted edges in a common physical tangent frame.
  const z = 0.001;
  mesh.displacement[8] = z;
  for (const [r, s] of [
    [0, 0],
    [-1, 1],
    [0.4, -0.2],
  ] as const) {
    const result = spatialShellResponse(mesh, mesh.displacement, mesh.rotation, r, s).elements[0]!;
    expect(result.transverseStrain[0]).toBeCloseTo((z * (1 + s)) / (2 * b), 12);
    expect(result.transverseStrain[1]).toBeCloseTo((z * (0.5 + (r * a) / (a + b))) / h, 12);
  }
  const legacy = createSpatialShell({
    ...plate,
    elements: [{ ...material, shearInterpolation: 'covariant' }],
  });
  const shear = spatialShellResponse(legacy, mesh.displacement).elements[0]!.transverseStrain;
  expect(shear[0]).toBeCloseTo(z / (a + b), 12);
  expect(() =>
    createSpatialShell({ ...plate, elements: [{ ...material, formulation: 'director' }] })
  ).toThrow();
  expect(() =>
    createSpatialShell({ ...plate, elements: [{ ...material, inertia: 'bad' as 'panel' }] })
  ).toThrow();
});

it('preserves pressure resultant, with consistent first moments or equal corner forces', () => {
  const pressure = 12000;
  const area = (h * (a + b)) / 2;
  for (const pressureDistribution of ['equal', 'consistent'] as const) {
    const mesh = createSpatialShell({
      ...plate,
      elements: [{ ...material, pressure, pressureDistribution }],
    });
    const f = spatialShellPressure(mesh);
    const normal = [f[2]!, f[8]!, f[14]!, f[20]!];
    expect(normal.reduce((u, v) => u + v, 0)).toBeCloseTo(pressure * area, 10);
    const centroid = ((normal[2]! + normal[3]!) * h) / (pressure * area);
    if (pressureDistribution === 'equal') {
      for (const x of normal) expect(x).toBeCloseTo((pressure * area) / 4, 11);
      expect(centroid).toBeCloseTo(h / 2, 12);
    } else expect(centroid).toBeCloseTo((h * (a + 2 * b)) / (3 * (a + b)), 12);
  }
});

function balance(s: SpatialShell | SparseSpatialShell) {
  const L = [0, 0, 0];
  let energy = 0;
  for (let i = 0; i < 4; i++) {
    const p = Array.from(s.rest.slice(3 * i, 3 * i + 3), (x, k) => x + s.displacement[3 * i + k]!);
    const m = s.mass[6 * i]!;
    const v = Array.from(s.velocity.slice(6 * i, 6 * i + 3));
    const w = Array.from(s.velocity.slice(6 * i + 3, 6 * i + 6));
    const q = Array.from(s.rotation.slice(4 * i, 4 * i + 4));
    const u = quaternionRotate(quaternionConjugate(q), w);
    const spin = quaternionRotate(
      q,
      u.map((x, k) => x * s.mass[6 * i + 3 + k]!)
    );
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3,
        l = (k + 2) % 3;
      L[k]! += spin[k]! + m * (p[j]! * v[l]! - p[l]! * v[j]!);
      energy += 0.5 * (m * v[k]! ** 2 + w[k]! * spin[k]!);
    }
  }
  return { L, energy };
}

it('rotates the anisotropic inertia with each node and transfers a world angular impulse', () => {
  const dt = 0.001;
  const torque = [3, -7, 4];
  const dense = createSpatialShell(plate);
  const sparse = createSparseSpatialShell(plate);
  // A uniform entering translation eliminates the orbital momentum defect of
  // backward Euler when velocities already vary over the element.
  for (const s of [dense, sparse]) {
    for (let i = 0; i < 4; i++) s.velocity.set([1, 2, 1, 4, -12, 6], 6 * i);
    s.load.set(torque, 3);
    const before = balance(s);
    if (s.type === 'spatial-shell') stepSpatialShell(s, dt);
    else stepSparseSpatialShell(s, dt);
    const after = balance(s);
    for (let i = 0; i < 3; i++) expect(after.L[i]! - before.L[i]!).toBeCloseTo(dt * torque[i]!, 9);
    const report =
      s.type === 'spatial-shell' ? spatialShellResponse(s) : sparseSpatialShellResponse(s);
    expect(report.kinetic).toBeCloseTo(after.energy, 10);
  }
  for (let i = 0; i < 24; i++) expect(sparse.velocity[i]).toBeCloseTo(dense.velocity[i]!, 8);
}, 60000);
