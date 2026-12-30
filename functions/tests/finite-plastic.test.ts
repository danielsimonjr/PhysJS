import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  AdaptiveStepError,
  createFinitePlastic,
  createSparseFinitePlastic,
  finitePlasticResponse,
  loadContinuum,
  serializeContinuum,
  solveFinitePlastic,
  solveSparseFinitePlastic,
  sparseFinitePlasticResponse,
  stepAdaptive,
  stepFinitePlastic,
  stepSparseFinitePlastic,
  type FinitePlasticOptions,
  type FinitePlasticResponse,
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
function specimen(free: number[] = [], hardening = 100): FinitePlasticOptions {
  return {
    nodes: basis.map((position, i) => ({
      position,
      fixed: [0, 1, 2].map((j) => !free.includes(3 * i + j)),
    })),
    elements: [{ ...tetra, hardening }],
  };
}

function imposed(f: readonly number[]) {
  const u = new Float64Array(12);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) u[3 * (j + 1) + i] = f[3 * i + j]! - Number(i === j);
  return u;
}

function axial(h: number) {
  const r = Math.exp(-0.5 * h);
  return [Math.exp(h), 0, 0, 0, r, 0, 0, 0, r];
}
const shear = (g: number) => [1, g, 0, 0, 1, 0, 0, 0, 1];
const potential = (r: FinitePlasticResponse) => r.elastic + r.hardening + r.dissipated;

describe('finite-strain Hencky J2 tetrahedra', () => {
  it('returns the analytical Kirchhoff stress, isochoric plastic stretch and plastic work in a reversed cycle', () => {
    for (const hardening of [0, 100]) {
      const s = createFinitePlastic(specimen([], hardening));
      let p = 0,
        alpha = 0;
      for (const h of [0.02, 0.2, 0.17, 0.05, -0.1, 0]) {
        const q = 1200 * Math.abs(h - p);
        const increment = Math.max(0, (q - 40 - hardening * alpha) / (1200 + hardening));
        p += Math.sign(h - p) * increment;
        alpha += increment;
        s.prescribed.set(imposed(axial(h)));
        solveFinitePlastic(s);
        const r = finitePlasticResponse(s),
          e = r.elements[0]!;
        expect(e.increment).toBe(0);
        expect(e.equivalentPlasticStrain).toBeCloseTo(alpha, 12);
        expect(e.inversePlasticMetric[0]![0]).toBeCloseTo(Math.exp(-2 * p), 12);
        expect(e.inversePlasticMetric[1]![1]).toBeCloseTo(Math.exp(p), 12);
        expect(e.kirchhoff[0]![0]).toBeCloseTo(800 * (h - p), 10);
        expect(e.stress[1]![1]).toBeCloseTo(-400 * (h - p), 10);
        expect(e.vonMises).toBeCloseTo(1200 * Math.abs(h - p), 10);
        expect(r.elastic).toBeCloseTo(100 * (h - p) ** 2, 12);
        expect(r.hardening).toBeCloseTo((hardening * alpha ** 2) / 12, 12);
        expect(r.dissipated).toBeCloseTo((40 * alpha) / 6, 12);
      }
    }
  });
  it('rotates the stress while keeping plastic history and energy objective, including subsequent yielding', () => {
    const s = createFinitePlastic(specimen());
    for (const [a, g] of [
      [0, 0],
      [0.4, 0.4],
      [0.4, -0.3],
    ] as const) {
      s.prescribed.set(imposed(shear(a)));
      solveFinitePlastic(s);
      const r = finitePlasticResponse(s, imposed(shear(g)));
      // Superpose a 120 degree turn about (1,1,1) and a translation.
      const v = imposed([0, 0, 1, 1, g, 0, 0, 1, 0]).map((u, i) => u + 3 * (i % 3));
      const rotated = finitePlasticResponse(s, v);
      const e = r.elements[0]!,
        t = rotated.elements[0]!;
      expect(rotated.elastic).toBeCloseTo(r.elastic, 11);
      expect(t.increment).toBeCloseTo(e.increment, 12);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          expect(t.stress[(i + 1) % 3]![(j + 1) % 3]).toBeCloseTo(e.stress[i]![j]!, 10);
          expect(t.piola[(i + 1) % 3]![j]).toBeCloseTo(e.piola[i]![j]!, 10);
          expect(t.inversePlasticMetric[i]![j]).toBeCloseTo(e.inversePlasticMetric[i]![j]!, 12);
        }
    }
  });
  it('remains elastic in large hydrostatic dilation and distinguishes stress measures', () => {
    const s = createFinitePlastic(specimen());
    const e = finitePlasticResponse(s, imposed([2, 0, 0, 0, 2, 0, 0, 0, 2])).elements[0]!;
    const tau = 2000 * Math.log(2);
    expect(e.increment).toBe(0);
    expect(e.jacobian).toBe(8);
    expect(e.kirchhoff[2]![2]).toBeCloseTo(tau, 10);
    expect(e.piola[2]![2]).toBeCloseTo(tau / 2, 10);
    expect(e.stress[2]![2]).toBeCloseTo(tau / 8, 10);
  });
  it('differentiates the incremental potential twice with repeated principal stretches and a noncoaxial plastic history', () => {
    const s = createFinitePlastic(specimen()),
      sp = createSparseFinitePlastic(specimen());
    for (const [past, f] of [
      [0, axial(0)],
      [0, axial(0.2)],
      [0.4, shear(0.38)],
      [0.4, [1, 0.2, 0, 0.1, 1, 0, 0.3, 0, 1.1]],
    ] as const) {
      s.prescribed.set(imposed(shear(past)));
      solveFinitePlastic(s);
      sp.history = s.history;
      const before = structuredClone(s),
        u = imposed(f),
        r = finitePlasticResponse(s, u),
        csr = sparseFinitePlasticResponse(sp, u);
      expect(csr.tangent.format).toBe('csr');
      expect(csr.internal).toEqual(r.internal);
      const h = 1e-6;
      for (let i = 0; i < 12; i++) {
        const a = u.slice(),
          b = u.slice();
        a[i]! += h;
        b[i]! -= h;
        const plus = finitePlasticResponse(s, a),
          minus = finitePlasticResponse(s, b);
        expect((potential(plus) - potential(minus)) / (2 * h)).toBeCloseTo(r.internal[i]!, 6);
        for (let j = 0; j < 12; j++) {
          const k = r.tangent[i]![j]!;
          expect(k).toBeCloseTo(csr.tangent.get(i, j), 10);
          expect(k).toBeCloseTo(r.tangent[j]![i]!, 10);
          expect(k).toBeCloseTo((plus.internal[j]! - minus.internal[j]!) / (2 * h), 5);
        }
      }
      expect(s).toEqual(before);
    }
  });
});

describe('finite plastic solid integration', () => {
  it('loads a YAML specimen and a JSON specimen to the same uniaxial equilibrium and permanent set', () => {
    const s = loadContinuum(
      readFileSync(new URL('../../examples/finite-plastic.yaml', import.meta.url), 'utf8'),
      'yaml'
    );
    const d = loadContinuum(
      serializeContinuum({ version: 1, type: 'finite-plastic', options: specimen([3, 7, 11]) })
    );
    if (s.type !== 'sparse-finite-plastic' || d.type !== 'finite-plastic') throw Error();
    expect(s.load[3]).toBe(50 / (6 * Math.exp(0.15)));
    for (const tau of [50, 0]) {
      d.load[3] = s.load[3] = tau / (6 * Math.exp(0.1 + tau / 1000));
      const report = solveSparseFinitePlastic(s, { steps: 8 });
      solveFinitePlastic(d, { steps: 8 });
      expect(report.linear).toHaveLength(report.iterations);
      expect(report.linear.every((l) => l.converged && l.freeDofs === 3)).toBe(true);
      for (const model of [s, d]) {
        const state =
          model.type === 'finite-plastic'
            ? finitePlasticResponse(model)
            : sparseFinitePlasticResponse(model);
        const e = state.elements[0]!;
        expect(e.equivalentPlasticStrain).toBeCloseTo(0.1, 10);
        expect(e.kirchhoff[0]![0]).toBeCloseTo(tau, 8);
        expect(e.cauchyVonMises).toBeCloseTo(tau * Math.exp(-tau / 2000), 8);
        expect(model.reaction[0]).toBeCloseTo(-model.load[3]!, 9);
        expect(model.displacement[3]).toBeCloseTo(Math.expm1(0.1 + tau / 1000), 10);
        for (const i of [7, 11])
          expect(model.displacement[i]).toBeCloseTo(Math.expm1(-0.05 - tau / 4000), 10);
        expect(state.elastic).toBeCloseTo(tau ** 2 / 12000, 10);
        expect(state.dissipated).toBeCloseTo(2 / 3, 10);
      }
    }
  });
  it('balances inertia against the analytical post-yield confined extension force', () => {
    const d = createFinitePlastic(specimen([3])),
      s = createSparseFinitePlastic(specimen([3]));
    const dt = 0.02,
      mass = 1 / 24,
      u = 0.1,
      strain = Math.log1p(u);
    const alpha = (800 * strain - 40) / 1300;
    const force = (1200 * strain - 800 * alpha) / (6 * (1 + u));
    d.load[3] = s.load[3] = (mass * u) / dt ** 2 + force;
    stepFinitePlastic(d, dt);
    stepSparseFinitePlastic(s, dt);
    for (const m of [d, s]) {
      expect(m.time).toBe(dt);
      expect(m.displacement[3]).toBeCloseTo(u, 9);
      expect(m.velocity[3]).toBeCloseTo(u / dt, 8);
      expect(m.history[0]!.equivalentPlasticStrain).toBeCloseTo(alpha, 10);
      expect(m.reaction[0]).toBeCloseTo(-force, 9);
    }
  });
  it('resolves plastic flow under imposed shear using material history alone, with complete rollback on failure', () => {
    const d = createFinitePlastic(specimen()),
      s = createSparseFinitePlastic(specimen());
    for (const m of [d, s]) {
      m.prescribed.set(imposed(shear(0.6)));
      const before = structuredClone(m);
      expect(() => stepAdaptive(m, 0.1, { method: 'sdirk2' })).toThrow();
      expect(() => stepAdaptive(m, 0.1, { maxAttempts: 1 })).toThrow(AdaptiveStepError);
      expect(m).toEqual(before);
      const r = stepAdaptive(m, 0.1, { relativeTolerance: 1e-3 });
      expect(r.method).toBe('backward-euler');
      expect(r.rejected).toBeGreaterThan(0);
      expect(r.accepted).toBeGreaterThan(1);
      expect(m.history[0]!.equivalentPlasticStrain).toBeGreaterThan(0.25);
      expect(m.previousLoad).toEqual(m.load);
      expect(m.time).toBe(0.1);
    }
    expect(d.history).toEqual(s.history);
    expect(d.reaction).toEqual(s.reaction);
    const fine = createFinitePlastic(specimen());
    fine.prescribed.set(d.prescribed);
    stepFinitePlastic(fine, 0.1, { steps: 256 });
    expect(d.history[0]!.equivalentPlasticStrain).toBeCloseTo(
      fine.history[0]!.equivalentPlasticStrain,
      3
    );
  });
  it('discards earlier yielding increments on inversion and leaves failed Newton trials uncommitted', () => {
    for (const m of [createFinitePlastic(specimen()), createSparseFinitePlastic(specimen())]) {
      m.prescribed[3] = -1.2;
      const before = structuredClone(m);
      expect(() =>
        m.type === 'finite-plastic'
          ? stepFinitePlastic(m, 0.1, { steps: 4 })
          : stepSparseFinitePlastic(m, 0.1, { steps: 4 })
      ).toThrow(/inverted/);
      expect(m).toEqual(before);
    }
    const s = createSparseFinitePlastic(specimen([3]));
    s.load[3] = 25;
    stepSparseFinitePlastic(s, 0.02);
    s.load[3] = -10;
    const before = structuredClone(s);
    expect(() => solveSparseFinitePlastic(s, { maxIterations: 1 })).toThrow();
    expect(s).toEqual(before);
  });
  it('rejects invalid histories and incompatible scenario elements', () => {
    const s = createFinitePlastic(specimen());
    for (const matrix of [
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 2],
      ],
      [
        [-1, 0, 0],
        [0, -1, 0],
        [0, 0, 1],
      ],
      [
        [1, 1, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    ]) {
      s.history = [{ inversePlasticMetric: matrix, equivalentPlasticStrain: 0 }];
      expect(() => finitePlasticResponse(s)).toThrow(/metric/);
    }
    s.history = [];
    expect(() => solveFinitePlastic(s)).toThrow(/Mismatched/);
    expect(() =>
      loadContinuum(
        JSON.stringify({
          version: 1,
          type: 'finite-plastic',
          options: {
            nodes: specimen().nodes.slice(0, 2),
            elements: [
              { type: 'truss', nodes: [0, 1], area: 1, young: 1000, density: 1, yieldStress: 40 },
            ],
          },
        })
      )
    ).toThrow(/tetrahedra/);
  });
});

// Native Chrono 10.0.0 ChElementHexaANCF_3813_9, corner face reactions on
// a 1 m cube. See SOLID_MECHANICS.md for the setup and volume convention.
const paths = {
  axial: [0, 0.02, 0.2, 0.17, 0.05, -0.1, 0].map(axial),
  shear: [
    shear(0.05),
    shear(0.4),
    shear(0.35),
    [1, 0.2, 0, 0.1, 1, 0, 0, 0, 1.1],
    [1, 0, 0, 0, 1, 0, 0.3, 0, 1],
    shear(0),
  ],
};
const native = [
  {
    path: 'axial',
    hardening: 0,
    faces: [
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [15.68317877290812, 0, 0, 0, -8.080401336673281, 0, 0, 0, -8.080401336673281],
      [21.83282008207936, 0, 0, 0, -14.73561224100886, 0, 0, 0, -14.73561224100886],
      [2.24977284425706, 0, 0, 0, -1.45162275559773, 0, 0, 0, -1.451622755597748],
      [-25.36611798668573, 0, 0, 0, 13.67086827365907, 0, 0, 0, 13.67086827365906],
      [-29.47122448201706, 0, 0, 0, 12.68305899334307, 0, 0, 0, 12.68305899334307],
      [26.66666666666702, 0, 0, 0, -13.33333333333301, 0, 0, 0, -13.33333333333301],
    ],
  },
  {
    path: 'shear',
    hardening: 0,
    faces: [
      [
        -0.4997917707774509, 19.99167083110246, 0, 20.01666041964133, -0.4997917707774482, 0, 0, 0,
        0,
      ],
      [
        -4.529108136578261, 22.64554068289193, 0, 24.45718393752323, -4.529108136578267, 0, 0, 0,
        1.12110110339658e-13,
      ],
      [
        2.895840522488436, 2.851293100030472, 0, 4.214120687655019, -3.893793107498706, 0, 0, 0,
        1.266972637914421e-13,
      ],
      [
        52.47872997160596, -11.88499478229368, 0, -13.33514037984404, 33.49009297355481, 0, 0, 0,
        72.43036430075958,
      ],
      [
        1.452372470396853, -15.89297816426187, 16.06465374565736, -15.89297816426187,
        0.1412979314348677, 2.287984361732778, 16.50036548677641, -2.479909087545781,
        -6.543780047865194,
      ],
      [
        -2.546710776265558, -3.53520156637446, -22.68106589181154, -3.535201566374463,
        0.0322672635948138, -0.01821162856756575, -22.68106589181154, -0.01821162856756509,
        2.514443512669257,
      ],
    ],
  },
  {
    path: 'axial',
    hardening: 100,
    faces: [
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [15.68317877290812, 0, 0, 0, -8.080401336673281, 0, 0, 0, -8.080401336673281],
      [30.23005857518688, 0, 0, 0, -20.40315541062757, 0, 0, 0, -20.40315541062757],
      [10.90274532216872, 0, 0, 0, -7.034787200204773, 0, 0, 0, -7.034787200204785],
      [-38.49946309813539, 0, 0, 0, 20.74898054552403, 0, 0, 0, 20.74898054552402],
      [-54.93157225938132, 0, 0, 0, 23.64002120060953, 0, 0, 0, 23.64002120060953],
      [30.29585798816588, 0, 0, 0, -15.14792899408279, 0, 0, 0, -15.1479289940828],
    ],
  },
  {
    path: 'shear',
    hardening: 100,
    faces: [
      [
        -0.4997917707774509, 19.99167083110246, 0, 20.01666041964133, -0.4997917707774482, 0, 0, 0,
        0,
      ],
      [
        -6.5786436049567, 32.89321802478413, 0, 35.5246754667668, -6.578643604956705, 0, 0, 0,
        1.087171141795528e-13,
      ],
      [
        0.816363798231289, 13.18794083738468, 0, 15.08919091934508, -5.432143091315445, 0, 0, 0,
        1.479233402434944e-13,
      ],
      [
        48.63737967297465, -7.845192467592502, 0, -7.188389634391132, 21.03467567048049, 0, 0, 0,
        85.95230254095992,
      ],
      [
        2.252022960609536, -31.39270605643951, 32.21872108594616, -31.39270605643951,
        -2.466238773247373, 4.600379039533226, 32.89432797412902, -4.817432777398635,
        -9.654082579599129,
      ],
      [
        -3.15327638247188, -16.84245250893952, -46.29251443972899, -16.84245250893953,
        -1.299770404217363, -0.04224940690245305, -46.29251443972899, -0.04224940690245482,
        4.453046786691758,
      ],
    ],
  },
] as const;
// Triangulate every cube face and join the triangles to one free center.
// Reactions and the interior displacement are independent of face diagonals.
function unitCube(hardening: number, forceVolume: 'reference' | 'current' = 'reference') {
  const nodes = Array.from({ length: 9 }, (_, i) => ({
    position: i === 8 ? [0.5, 0.5, 0.5] : [i & 1, (i >> 1) & 1, (i >> 2) & 1],
    fixed: [i !== 8, i !== 8, i !== 8],
  }));
  const elements = [];
  for (const [a, b, c] of [
    [1, 2, 4],
    [2, 4, 1],
    [4, 1, 2],
  ] as const) {
    for (const k of [0, c]) {
      for (const d of [a, b])
        elements.push({ ...tetra, hardening, nodes: [k, k + d, k + a + b, 8] });
    }
  }
  return createSparseFinitePlastic({ nodes, elements, forceVolume });
}

describe('Chrono 10 homogeneous brick comparison', () => {
  for (const { path, hardening, faces } of native) {
    it(path + ' at H = ' + hardening + ' Pa', () => {
      const s = createFinitePlastic(specimen([], hardening)),
        cube = unitCube(hardening),
        current = unitCube(hardening, 'current');
      let directError = 0;
      for (const [i, f] of paths[path].entries()) {
        s.prescribed.set(imposed(f));
        solveFinitePlastic(s);
        const e = finitePlasticResponse(s).elements[0]!;
        for (let k = 0; k < 8; k++)
          for (let j = 0; j < 3; j++)
            cube.prescribed[3 * k + j] = [0, 1, 2].reduce(
              (sum, l) => sum + s.prescribed[3 * (l + 1) + j]! * cube.rest[3 * k + l]!,
              0
            );
        current.prescribed.set(cube.prescribed);
        solveSparseFinitePlastic(current, {
          absoluteTolerance: 1e-12,
          relativeTolerance: 1e-14,
          linear: { absoluteTolerance: 1e-14, relativeTolerance: 1e-11 },
        });
        const report = solveSparseFinitePlastic(cube, {
          absoluteTolerance: 1e-10,
          relativeTolerance: 1e-12,
        });
        expect(report.residual).toBeLessThan(1e-8);
        for (let j = 0; j < 3; j++)
          expect(cube.displacement[24 + j]).toBeCloseTo(0.5 * cube.prescribed[21 + j]!, 10);
        const reference = faces[i]!;
        const dilated = path === 'shear' && i === 3;
        if (dilated) {
          expect(e.jacobian).toBeCloseTo(1.078, 14);
          if (hardening === 100) {
            expect(e.piola[2]![2]).toBeCloseTo(79.73311924022248, 10);
            expect(reference[8]).toBeCloseTo(85.95230254095992, 10);
          }
        }
        for (const [k, p] of e.piola.flat().entries()) {
          expect(dilated ? 1.078 * p : p).toBeCloseTo(reference[k]!, 10);
          let force = 0,
            direct = 0;
          for (let node = 0; node < 8; node++) {
            const row = 3 * node + Math.floor(k / 3),
              weight = cube.rest[3 * node + (k % 3)]!;
            force += cube.reaction[row]! * weight;
            direct += current.reaction[row]! * weight;
          }
          directError = Math.max(directError, Math.abs(direct - reference[k]!));
          expect(force).toBeCloseTo(p, 8);
        }
      }
      expect(directError).toBeLessThan(1e-11);
    });
  }
});
