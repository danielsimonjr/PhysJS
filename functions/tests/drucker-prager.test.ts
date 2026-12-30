import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  AdaptiveStepError,
  createFinitePlastic,
  createSparseFinitePlastic,
  createPlastic,
  createSparsePlastic,
  finitePlasticResponse,
  sparseFinitePlasticResponse,
  plasticResponse,
  sparsePlasticResponse,
  loadContinuum,
  serializeContinuum,
  solveFinitePlastic,
  solveSparseFinitePlastic,
  solvePlastic,
  solveSparsePlastic,
  stepAdaptive,
  stepFinitePlastic,
  stepSparseFinitePlastic,
  stepPlastic,
  stepSparsePlastic,
  type DruckerPragerOptions,
  type FinitePlasticOptions,
} from '../src/continuum';

const basis = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const tetra = {
  type: 'tetra',
  nodes: [0, 1, 2, 3],
  young: 1000,
  poisson: 0.25,
  density: 1,
  yieldStress: 40,
  hardening: 100,
} as const;
const frictionAngle = Math.atan(0.6);
type Calibration = NonNullable<DruckerPragerOptions['calibration']>;
function specimen(
  calibration: Calibration = 'shear',
  free: number[] = [],
  hardening = 100
): FinitePlasticOptions {
  return {
    nodes: basis.map((position, i) => ({
      position,
      fixed: [0, 1, 2].map((j) => !free.includes(3 * i + j)),
    })),
    elements: [{ ...tetra, hardening, druckerPrager: { frictionAngle, calibration } }],
  };
}

function displacement(gradient: readonly number[]) {
  const u = new Float64Array(12);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) u[3 * (j + 1) + i] = gradient[3 * i + j]!;
  return u;
}
const shear = (g: number) => displacement([0, g, 0, 0, 0, 0, 0, 0, 0]);
const potential = (r: { elastic: number; hardening: number; dissipated: number }) =>
  r.elastic + r.hardening + r.dissipated;
const example = (name: string) =>
  readFileSync(new URL('../../examples/' + name, import.meta.url), 'utf8');

describe('associated Drucker–Prager flow', () => {
  it('reproduces calibrated uniaxial tension and compression and retains irreversible dilation on release', () => {
    for (const sign of [-1, 1]) {
      const calibration = sign === 1 ? 'tension' : 'compression';
      const options = specimen(calibration, [3, 7, 11]);
      const elements = [
        { ...options.elements[0]!, young: 100000, yieldStress: 100, hardening: 10000, density: 2 },
      ];
      const d = loadContinuum(
        serializeContinuum({ version: 1, type: 'plastic', options: { ...options, elements } })
      );
      const s =
        sign === 1
          ? loadContinuum(example('drucker-prager.yaml'), 'yaml')
          : createSparsePlastic({ ...options, elements });
      if (s.type !== 'sparse-plastic' || d.type !== 'plastic') throw Error();
      if (sign === 1) expect(s.load[3]).toBe(110 / 6);
      const alpha = 0.001,
        scale = 1 + sign * 0.2;
      for (const stress of [sign * 110, 0]) {
        d.load[3] = s.load[3] = stress / 6;
        solvePlastic(d, { steps: 3 });
        const report = solveSparsePlastic(s, { steps: 3 });
        expect(report.linear.every((r) => r.converged)).toBe(true);
        for (const m of [d, s]) {
          const r = m.type === 'plastic' ? plasticResponse(m) : sparsePlasticResponse(m);
          const e = r.elements[0]!;
          if (e.type !== 'tetra') throw Error();
          expect(e.stress[0]![0]).toBeCloseTo(stress, 9);
          expect(e.druckerPrager!.meanStress).toBeCloseTo(stress / 3, 9);
          expect(e.equivalentPlasticStrain).toBeCloseTo(alpha, 12);
          expect(e.druckerPrager!.plasticVolumetricStrain).toBeCloseTo((0.6 * alpha) / scale, 12);
          expect(m.displacement[3]).toBeCloseTo(stress / 100000 + sign * alpha, 12);
          for (const i of [7, 11])
            expect(m.displacement[i]).toBeCloseTo(
              (-0.25 * stress) / 100000 + ((-sign * 0.5 + 0.2) * alpha) / scale,
              12
            );
          expect(r.hardening).toBeCloseTo((10000 * alpha ** 2) / 12, 12);
          expect(r.dissipated).toBeCloseTo((100 * alpha) / 6, 12);
        }
      }
    }
  });
  it('solves a finite traction cycle in Kirchhoff stress and recovers the exact residual stretches', () => {
    const s = loadContinuum(example('finite-drucker-prager.json'));
    const d = loadContinuum(
      serializeContinuum(
        { version: 1, type: 'finite-plastic', options: specimen('tension', [3, 7, 11]) },
        'yaml'
      ),
      'yaml'
    );
    if (s.type !== 'sparse-finite-plastic' || d.type !== 'finite-plastic') throw Error();
    expect(s.load[3]).toBe(50 / (6 * Math.exp(0.15)));
    for (const stress of [50, 0]) {
      s.load[3] = d.load[3] = stress / (6 * Math.exp(0.15));
      solveSparseFinitePlastic(s, { steps: 8 });
      solveFinitePlastic(d, { steps: 8 });
      for (const m of [d, s]) {
        const r =
          m.type === 'finite-plastic' ? finitePlasticResponse(m) : sparseFinitePlasticResponse(m);
        const e = r.elements[0]!;
        expect(m.displacement[3]).toBeCloseTo(Math.expm1(0.1 + stress / 1000), 9);
        for (const i of [7, 11])
          expect(m.displacement[i]).toBeCloseTo(Math.expm1(-0.025 - stress / 4000), 9);
        expect(e.druckerPrager!.plasticVolumetricStrain).toBeCloseTo(0.05, 9);
        expect(e.jacobian).toBeCloseTo(Math.exp(0.05 + stress / 2000), 9);
        expect(e.kirchhoff[0]![0]).toBeCloseTo(stress, 7);
        expect(e.stress[0]![0]).toBeCloseTo(stress / e.jacobian, 7);
        expect(r.dissipated).toBeCloseTo(2 / 3, 9);
      }
    }
  });
  it('raises shear capacity under confinement, including the zero-friction J2 limit', () => {
    const options = specimen();
    const u = shear(0.08);
    for (const p of [-40, 0, 20]) {
      for (const i of [3, 7, 11]) u[i] = p / 2000;
      const e = plasticResponse(createPlastic(options), u).elements[0]!;
      const q = Math.sqrt(3) * 400 * 0.08;
      expect(e.druckerPrager!.branch).toBe(p === -40 ? 'elastic' : 'cone');
      expect(e.increment).toBeCloseTo(Math.max(0, (q + 0.6 * p - 40) / 1540), 12);
      expect(e.druckerPrager!.yieldFunction).toBeCloseTo(Math.min(0, q + 0.6 * p - 40), 10);
      const j2 = { ...options, elements: [tetra] };
      const zero = { ...options, elements: [{ ...tetra, druckerPrager: { frictionAngle: 0 } }] };
      expect(plasticResponse(createPlastic(zero), u).internal).toEqual(
        plasticResponse(createPlastic(j2), u).internal
      );
      expect(finitePlasticResponse(createFinitePlastic(zero), u).internal).toEqual(
        finitePlasticResponse(createFinitePlastic(j2), u).internal
      );
    }
  });
  it('returns hydrostatic and slightly sheared tensile trials to the apex without shear reversal', () => {
    for (const hardening of [0, 100])
      for (const finite of [false, true])
        for (const g of [0, 0.003]) {
          const opts = specimen('shear', [], hardening),
            u = shear(g);
          for (const i of [3, 7, 11]) u[i] = finite ? Math.expm1(0.05) : 0.05;
          const e = finite
            ? finitePlasticResponse(createFinitePlastic(opts), u).elements[0]!
            : plasticResponse(createPlastic(opts), u).elements[0]!;
          // At q=0, m K (0.15 - m alpha) = 40 + H alpha.
          const alpha = 20 / (240 + hardening);
          expect(e.druckerPrager!.branch).toBe('apex');
          expect(e.increment).toBeCloseTo(alpha, 12);
          expect(e.vonMises).toBe(0);
          expect(e.druckerPrager!.meanStress).toBeCloseTo((40 + hardening * alpha) / 0.6, 11);
          expect(e.druckerPrager!.yieldFunction).toBeCloseTo(0, 11);
        }
  });
  it('differentiates the potential and nodal forces at smooth and apex returns after yielding', () => {
    for (const finite of [false, true]) {
      const opts = specimen('compression');
      const d = finite ? createFinitePlastic(opts) : createPlastic(opts);
      const s = finite ? createSparseFinitePlastic(opts) : createSparsePlastic(opts);
      d.prescribed.set(shear(0.11));
      s.prescribed.set(d.prescribed);
      if (d.type === 'plastic') solvePlastic(d);
      else solveFinitePlastic(d);
      if (s.type === 'sparse-plastic') solveSparsePlastic(s);
      else solveSparseFinitePlastic(s);
      const before = structuredClone(d);
      const trial = (u: Float64Array) =>
        d.type === 'plastic' ? plasticResponse(d, u) : finitePlasticResponse(d, u);
      for (const branch of ['cone', 'apex'] as const) {
        const u =
          branch === 'cone'
            ? displacement([0.02, 0.11, -0.03, 0, -0.01, 0.05, -0.12, 0, 0.03])
            : displacement([0.15, 0.09, 0, 0, 0.15, 0, 0, 0, 0.15]);
        const r = trial(u),
          csr =
            s.type === 'sparse-plastic'
              ? sparsePlasticResponse(s, u)
              : sparseFinitePlasticResponse(s, u);
        expect(r.elements[0]!.druckerPrager!.branch).toBe(branch);
        expect(r.internal).toEqual(csr.internal);
        const h = 1e-6;
        for (let i = 0; i < 12; i++) {
          const a = u.slice(),
            b = u.slice();
          a[i]! += h;
          b[i]! -= h;
          const plus = trial(a),
            minus = trial(b);
          expect((potential(plus) - potential(minus)) / (2 * h)).toBeCloseTo(r.internal[i]!, 6);
          for (let j = 0; j < 12; j++) {
            const k = r.tangent[i]![j]!;
            expect(k).toBeCloseTo(csr.tangent.get(i, j), 10);
            expect(k).toBeCloseTo(r.tangent[j]![i]!, 10);
            expect(k).toBeCloseTo((plus.internal[j]! - minus.internal[j]!) / (2 * h), 5);
          }
        }
        expect(d).toEqual(before);
      }
    }
  });
  it('balances the analytical confined axial traction against backward Euler inertia', () => {
    for (const finite of [false, true]) {
      const opts = specimen('shear', [3]);
      const d = finite ? createFinitePlastic(opts) : createPlastic(opts);
      const s = finite ? createSparseFinitePlastic(opts) : createSparsePlastic(opts);
      const dt = 0.02,
        u = 0.1,
        e = finite ? Math.log1p(u) : u;
      const alpha = (1200 * e - 40) / 1540;
      const reaction = (1200 * (e - alpha)) / (6 * (finite ? 1 + u : 1));
      d.load[3] = s.load[3] = u / (24 * dt ** 2) + reaction;
      if (d.type === 'plastic') stepPlastic(d, dt);
      else stepFinitePlastic(d, dt);
      if (s.type === 'sparse-plastic') stepSparsePlastic(s, dt);
      else stepSparseFinitePlastic(s, dt);
      for (const m of [d, s]) {
        expect(m.history[0]!.equivalentPlasticStrain).toBeCloseTo(alpha, 9);
        expect(m.displacement[3]).toBeCloseTo(u, 9);
        expect(m.velocity[3]).toBeCloseTo(u / dt, 8);
        expect(m.reaction[0]).toBeCloseTo(-reaction, 8);
      }
    }
  });
  it('refines history after a change of loading direction and rolls back rejected increments', () => {
    const opts = specimen();
    for (const finite of [false, true]) {
      const d = finite ? createFinitePlastic(opts) : createPlastic(opts);
      const s = finite ? createSparseFinitePlastic(opts) : createSparsePlastic(opts);
      const fine = finite ? createFinitePlastic(opts) : createPlastic(opts);
      for (const m of [d, s, fine]) {
        m.prescribed.set(shear(0.12));
        if (m.type === 'plastic') solvePlastic(m);
        else if (m.type === 'sparse-plastic') solveSparsePlastic(m);
        else if (m.type === 'finite-plastic') solveFinitePlastic(m);
        else solveSparseFinitePlastic(m);
        m.prescribed.set(displacement([0, 0, 0, 0, 0, 0, 0.2, 0, 0]));
      }
      for (const m of [d, s]) {
        const before = structuredClone(m);
        expect(() => stepAdaptive(m, 0.1, { maxAttempts: 1 })).toThrow(AdaptiveStepError);
        expect(m).toEqual(before);
        const report = stepAdaptive(m, 0.1, { relativeTolerance: 1e-3 });
        expect(report.rejected).toBeGreaterThan(0);
        expect(report.method).toBe('backward-euler');
        expect(m.time).toBe(0.1);
      }
      if (fine.type === 'plastic') stepPlastic(fine, 0.1, { steps: 256 });
      else stepFinitePlastic(fine, 0.1, { steps: 256 });
      expect(s.history).toEqual(d.history);
      expect(s.reaction).toEqual(d.reaction);
      expect(d.history[0]!.equivalentPlasticStrain).toBeCloseTo(
        fine.history[0]!.equivalentPlasticStrain,
        3
      );
    }
  });
  it('combines pressure-dependent and isochoric elements and preserves both histories on Newton failure', () => {
    // Two tetrahedra sharing the z=0 face, forced into the same homogeneous dilation.
    const opts = specimen();
    const options = {
      nodes: [...opts.nodes, { position: [0, 0, -1], fixed: [true, true, true] }],
      elements: [opts.elements[0]!, { ...tetra, nodes: [0, 2, 1, 4] }],
    };
    for (const model of [createSparsePlastic(options), createSparseFinitePlastic(options)]) {
      for (const i of [3, 7, 11]) model.prescribed[i] = 0.06;
      model.prescribed[14] = -0.06;
      if (model.type === 'sparse-plastic') solveSparsePlastic(model);
      else solveSparseFinitePlastic(model);
      expect(model.history[0]!.equivalentPlasticStrain).toBeGreaterThan(0);
      expect(model.history[1]!.equivalentPlasticStrain).toBe(0);
    }
    for (const model of [
      createSparsePlastic(specimen('shear', [3])),
      createSparseFinitePlastic(specimen('shear', [3])),
    ]) {
      model.load[3] = 12;
      if (model.type === 'sparse-plastic') solveSparsePlastic(model);
      else solveSparseFinitePlastic(model);
      expect(model.history[0]!.equivalentPlasticStrain).toBeGreaterThan(0);
      model.load[3] = -30;
      const before = structuredClone(model);
      const control = { maxIterations: 1, steps: 4 };
      expect(() =>
        model.type === 'sparse-plastic'
          ? solveSparsePlastic(model, control)
          : solveSparseFinitePlastic(model, control)
      ).toThrow();
      expect(model).toEqual(before);
    }
  });
  it('validates the calibration, angle, element type and pressure-dependent history', () => {
    for (const druckerPrager of [
      null,
      {},
      { frictionAngle: -1 },
      { frictionAngle: Math.PI / 2 },
      { frictionAngle: Math.atan(3), calibration: 'compression' },
      { frictionAngle, calibration: 'unknown' },
      { frictionAngle, dilatancy: 0 },
    ]) {
      const options = { ...specimen(), elements: [{ ...tetra, druckerPrager }] };
      expect(() =>
        loadContinuum(JSON.stringify({ version: 1, type: 'sparse-plastic', options }))
      ).toThrow();
    }
    expect(() =>
      createPlastic({
        ...specimen(),
        elements: [
          {
            type: 'truss',
            nodes: [0, 1],
            young: 1000,
            density: 1,
            area: 1,
            yieldStress: 10,
            druckerPrager: { frictionAngle },
          },
        ],
      })
    ).toThrow(/tetrahedra/);
    const model = createFinitePlastic(specimen());
    model.history = [{ ...model.history[0]!, equivalentPlasticStrain: 0.03 }];
    expect(() => finitePlasticResponse(model)).toThrow(/dilation/);
    const small = createPlastic(specimen());
    small.history = [{ ...small.history[0]!, equivalentPlasticStrain: 0.03 }];
    expect(() => plasticResponse(small)).toThrow(/dilation/);
  });
});

// Chrono 10.0.0 ANCF brick fixtures are measured loads at F, nine components
// row-major per row. Each path starts with a fresh brick and identity metric.
function cube(
  fixedCenter: boolean,
  material: FinitePlasticOptions['elements'][number],
  forceVolume: 'reference' | 'current'
) {
  const nodes = Array.from({ length: 9 }, (_, i) => ({
    position: i === 8 ? [0.5, 0.5, 0.5] : [i & 1, (i >> 1) & 1, (i >> 2) & 1],
    fixed: [0, 1, 2].map(() => fixedCenter || i !== 8),
  }));
  const elements = [];
  // Connect each boundary triangle to the center.
  for (const [a, b, c] of [
    [1, 2, 4],
    [2, 4, 1],
    [4, 1, 2],
  ] as const)
    for (const k of [0, c])
      for (const d of [a, b]) elements.push({ ...material, nodes: [k, k + d, k + a + b, 8] });
  return createSparseFinitePlastic({ nodes, elements, forceVolume });
}

it('replays 90 Chrono 10 Drucker–Prager states on a dense tetrahedron and sparse cube', () => {
  const lines = readFileSync(new URL('fixtures/chrono-drucker-prager.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1);
  expect(lines).toHaveLength(90);
  let rawVolume = 0,
    rawConfined = 0,
    rawShear = 0,
    converted = 0,
    currentDenseError = 0,
    currentCubeError = 0,
    cubeError = 0;
  for (let i = 0; i < lines.length; i += 5) {
    const [path, dpType, h] = lines[i]!.split(',');
    const calibration = (['tension', 'compression', 'shear'] as const)[Number(dpType) - 1]!;
    const element = {
      ...tetra,
      hardening: Number(h),
      druckerPrager: { frictionAngle: Math.PI / 6, calibration },
    };
    const single = createFinitePlastic({ ...specimen(), elements: [element] });
    const current = createFinitePlastic({
      ...specimen(),
      elements: [element],
      forceVolume: 'current',
    });
    // Perfect plasticity has zero material tangent at the apex. Prescribe the affine
    // center in those dilation paths and check its reaction independently.
    const fixedCenter = path === 'volume' && element.hardening === 0;
    const mesh = cube(fixedCenter, element, 'reference');
    const currentMesh = cube(fixedCenter, element, 'current');
    for (const line of lines.slice(i, i + 5)) {
      const fields = line.split(',');
      expect(fields.slice(0, 3)).toEqual([path!, dpType!, h!]);
      const gradient = fields.slice(3, 12).map((v, k) => Number(v) - Number(k % 4 === 0)),
        faces = fields.slice(12).map(Number);
      single.prescribed.set(displacement(gradient));
      solveFinitePlastic(single);
      current.prescribed.set(single.prescribed);
      solveFinitePlastic(current);
      const e = finitePlasticResponse(single).elements[0]!;
      for (const m of [mesh, currentMesh]) {
        for (let k = 0; k < (fixedCenter ? 9 : 8); k++)
          for (let j = 0; j < 3; j++)
            m.prescribed[3 * k + j] = [0, 1, 2].reduce(
              (sum, l) => sum + gradient[3 * j + l]! * m.rest[3 * k + l]!,
              0
            );
        const report = solveSparseFinitePlastic(m, {
          absoluteTolerance: 1e-12,
          relativeTolerance: 1e-14,
          linear: { absoluteTolerance: 1e-14, relativeTolerance: 1e-11 },
        });
        expect(report.residual).toBeLessThan(1e-8);
        for (let j = 0; j < 3; j++) {
          expect(m.reaction[24 + j]).toBeCloseTo(0, 8);
          expect(m.displacement[24 + j]).toBeCloseTo(0.5 * m.prescribed[21 + j]!, 9);
        }
      }
      for (const [k, p] of e.piola.flat().entries()) {
        const raw = Math.abs(p - faces[k]!);
        if (path === 'shear') rawShear = Math.max(rawShear, raw);
        else if (path === 'confined') rawConfined = Math.max(rawConfined, raw);
        else rawVolume = Math.max(rawVolume, raw);
        converted = Math.max(converted, Math.abs(e.jacobian * p - faces[k]!));
        // In the axis tetrahedron the positive tip load is V0 times a traction
        // column. A unit cube instead integrates over a unit-area face.
        const row = Math.floor(k / 3),
          col = k % 3;
        const tip = 6 * current.reaction[3 * (col + 1) + row]!;
        currentDenseError = Math.max(currentDenseError, Math.abs(tip - faces[k]!));
        let force = 0,
          currentForce = 0;
        for (let n = 0; n < 8; n++) {
          const weight = mesh.rest[3 * n + col]!;
          force += mesh.reaction[3 * n + row]! * weight;
          currentForce += currentMesh.reaction[3 * n + row]! * weight;
        }
        cubeError = Math.max(cubeError, Math.abs(force - p));
        currentCubeError = Math.max(currentCubeError, Math.abs(currentForce - faces[k]!));
      }
    }
  }
  expect(currentDenseError).toBeLessThan(1e-11);
  expect(currentCubeError).toBeLessThan(1e-11);
  expect(rawConfined).toBeCloseTo(72.35409790731484, 10);
  expect(rawShear).toBeLessThan(1e-10);
  expect(rawVolume).toBeCloseTo(13.762182355538059, 10);
  expect(converted).toBeLessThan(1e-10);
  expect(cubeError).toBeLessThan(1e-8);
});
