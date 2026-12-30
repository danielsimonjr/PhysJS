import { it, expect } from 'bun:test';
import {
  createAncfBeam,
  createSparseAncfBeam,
  ancfBeamPoint,
  ancfBeamResponse,
  sparseAncfBeamResponse,
  ancfBeamModes,
  sparseAncfBeamModes,
  stepAncfBeam,
  stepSparseAncfBeam,
  solveAncfBeam,
  loadContinuum,
  serializeContinuum,
  type AncfBeamOptions,
  type AncfOrthotropicBeamElement,
} from '../src/index';

const material = {
  young1: 4.5e6,
  young2: 1.2e6,
  young3: 0.8e6,
  poisson12: 0.6,
  poisson13: 0.19,
  poisson23: -0.13,
  shear12: 765000,
  shear13: 413000,
  shear23: 350000,
};
const geometry = { nodes: [0, 1], width: 0.1, height: 0.08, density: 500 };
const axes = [0, 1, 2];
function beam(options: Partial<AncfOrthotropicBeamElement> = {}): AncfBeamOptions {
  return {
    nodes: [0, 1].map((x) => ({
      position: [x, 0, 0],
      slope: [1, 0, 0],
      directorY: [0, 1, 0],
      directorZ: [0, 0, 1],
      fixed: Array<boolean>(12).fill(x === 0),
    })),
    elements: [{ ...geometry, orthotropic: material, ...options }],
  };
}

it('recovers the reciprocal normal compliance under uniaxial stress in each material direction', () => {
  const { young1: a, young2: b, young3: c, poisson12: d, poisson13: e, poisson23: f } = material;
  const compliance = [
    [1 / a, -d / a, -e / a],
    [-d / a, 1 / b, -f / b],
    [-e / a, -f / b, 1 / c],
  ];
  const tension = 23000;
  for (const i of axes) {
    const s = createAncfBeam(beam());
    const stretch = compliance[i]!.map((v) => Math.sqrt(1 + 2 * tension * v));
    for (const k of axes) s.displacement[3 + 4 * k] = s.displacement[15 + 4 * k] = stretch[k]! - 1;
    s.displacement[12] = stretch[0]! - 1;
    const p = ancfBeamPoint(s, 0, 0.61, 0.1, -0.82);
    for (const j of axes) {
      expect(p.stress[j]![j]).toBeCloseTo(i === j ? tension : 0, 8);
      expect(p.cauchy[j]![j]).toBeCloseTo(
        i === j ? (tension * stretch[i]! ** 2) / p.jacobian : 0,
        8
      );
    }
    expect(ancfBeamResponse(s).strainEnergy).toBeCloseTo(
      0.5 * 0.008 * tension ** 2 * compliance[i]![i]!,
      10
    );
  }
});
it('applies three independent shear moduli and the selected correction factors', () => {
  const gamma = 0.098;
  for (const [i, j, G] of [
    [0, 1, material.shear12 * 0.73],
    [0, 2, material.shear13 * 0.87],
    [1, 2, material.shear23],
  ] as const) {
    const s = createAncfBeam(beam({ shearFactorY: 0.73, shearFactorZ: 0.87 }));
    s.displacement[3 + 3 * j + i] = s.displacement[15 + 3 * j + i] = gamma;
    const p = ancfBeamPoint(s, 0, 0.46);
    expect(p.stress[i]![j]).toBeCloseTo(G * gamma, 8);
    expect(p.strain[i]![j]).toBeCloseTo(gamma / 2, 13);
  }
});
it('transforms an angled material into shear stress during extension and rotates the result with the current body', () => {
  const theta = Math.PI / 4;
  const s = createAncfBeam(
    beam({
      materialRotation: [Math.cos(theta / 2), 0, 0, Math.sin(theta / 2)],
      orthotropic: { ...material, poisson12: 0, poisson13: 0, poisson23: 0 },
    })
  );
  const stretch = 1.08,
    eps = (stretch ** 2 - 1) / 2;
  s.displacement[3] = s.displacement[12] = s.displacement[15] = stretch - 1;
  const p = ancfBeamPoint(s, 0, 0.5);
  // S12 in reference world axes = (E1-E2)*eps/4. Pushing forward
  // by F = diag(stretch,1,1) leaves this component unchanged.
  const shear = ((material.young1 - material.young2) * eps) / 4;
  expect(p.cauchy[0]![1]).toBeCloseTo(shear, 8);
  expect(p.stress[0]![1]).toBeCloseTo(-material.shear12 * eps, 8);
  const energy = ancfBeamResponse(s).strainEnergy;
  for (let j = 0; j < 24; j += 3) {
    const x = s.rest[j]! + s.displacement[j]!,
      y = s.rest[j + 1]! + s.displacement[j + 1]!;
    s.displacement[j] = -y - s.rest[j]!;
    s.displacement[j + 1] = x - s.rest[j + 1]!;
  }
  const rotated = ancfBeamPoint(s, 0, 0.5);
  expect(rotated.cauchy[0]![1]).toBeCloseTo(-shear, 8);
  expect(rotated.cauchy[0]![0]).toBeCloseTo(p.cauchy[1]![1]!, 8);
  expect(ancfBeamResponse(s).strainEnergy).toBeCloseTo(energy, 10);
});
it('integrates the full quartic Saint Venant–Kirchhoff energy for a quadratic axial stretch', () => {
  const c = 0.47,
    C = material.young1;
  const expected = 0.5 * 0.008 * C * ((c * c) / 5 + c ** 3 / 7 + c ** 4 / 36);
  for (const integration of ['selective', 'full'] as const) {
    const s = createAncfBeam(
      beam({ integration, orthotropic: { ...material, poisson12: 0, poisson13: 0 } })
    );
    // u = c t^3/3, E11 = c t² + c² t⁴ / 2.
    s.displacement[12] = c / 3;
    s.displacement[15] = c;
    const r = ancfBeamResponse(s);
    if (integration === 'selective')
      expect(Math.abs(r.strainEnergy - expected)).toBeGreaterThan(0.1);
    else {
      expect(r.strainEnergy).toBeCloseTo(expected, 9);
      expect(r.internal[12]! / 3 + r.internal[15]!).toBeCloseTo(
        0.5 * 0.008 * C * ((2 * c) / 5 + (3 * c * c) / 7 + c ** 3 / 9),
        8
      );
    }
  }
});
for (const integration of ['selective', 'full'] as const) {
  it('matches the isotropic limit including damping with ' + integration + ' integration', () => {
    const E = 1.27e6,
      nu = 0.28,
      G = E / (2 * (1 + nu)),
      alphaDamp = 0.006;
    const setup = beam({
      integration,
      alphaDamp,
      orthotropic: {
        young1: E,
        young2: E,
        young3: E,
        poisson12: nu,
        poisson13: nu,
        poisson23: nu,
        shear12: G,
        shear13: G,
        shear23: G,
      },
    });
    const a = createAncfBeam(setup);
    const b = createAncfBeam({
      ...setup,
      elements: [{ ...geometry, young: E, poisson: nu, integration, alphaDamp }],
    });
    const u = a.rest.map((_, i) => 0.03 * Math.cos(i)),
      v = a.rest.map((_, i) => 0.25 * Math.sin(i));
    const r = ancfBeamResponse(a, u, v),
      t = ancfBeamResponse(b, u, v);
    expect(r.strainEnergy).toBeCloseTo(t.strainEnergy, 11);
    expect(r.materialPower).toBeCloseTo(t.materialPower, 11);
    for (const [i, x] of t.internal.entries()) expect(x).toBeCloseTo(r.internal[i]!, 9);
  });
  it(
    'preserves work, dissipation and both tangent derivatives with rotated ' +
      integration +
      ' integration',
    () => {
      const setup = beam({
        integration,
        alphaDamp: 0.003,
        materialRotation: [0.5, 0.5, -0.5, 0.5],
      });
      const s = createAncfBeam(setup),
        sparse = createSparseAncfBeam(setup);
      const u = s.rest.map((_, i) => 0.023 * Math.cos(i)),
        v = s.rest.map((_, i) => 0.24 * Math.sin(i));
      const r = ancfBeamResponse(s, u, v),
        p = sparseAncfBeamResponse(sparse, u, v);
      const direction = u.map((_, i) => Math.cos(2.7 * i));
      const dot = (a: ArrayLike<number>, b: Float64Array) =>
        b.reduce((sum, x, i) => sum + x * a[i]!, 0);
      const h = 2e-6;
      const move = (x: Float64Array, sign: number) => x.map((a, i) => a + sign * h * direction[i]!);
      const a = ancfBeamResponse(s, move(u, 1), v),
        b = ancfBeamResponse(s, move(u, -1), v);
      const c = ancfBeamResponse(s, u, move(v, 1)),
        d = ancfBeamResponse(s, u, move(v, -1));
      const elastic = ancfBeamResponse(s, u);
      expect((a.strainEnergy - b.strainEnergy) / (2 * h)).toBeCloseTo(
        dot(elastic.internal, direction),
        5
      );
      expect(r.materialPower).toBeGreaterThan(0);
      expect(dot(r.internal, v) - dot(elastic.internal, v)).toBeCloseTo(r.materialPower, 9);
      for (let i = 0; i < 24; i++) {
        expect((a.internal[i]! - b.internal[i]!) / (2 * h)).toBeCloseTo(
          dot(r.tangent[i]!, direction),
          4
        );
        expect((c.internal[i]! - d.internal[i]!) / (2 * h)).toBeCloseTo(
          dot(r.dampingMatrix[i]!, direction),
          5
        );
        for (let j = 0; j < 24; j++) {
          expect(p.tangent.get(i, j)).toBeCloseTo(r.tangent[i]![j]!, 9);
          expect(p.dampingMatrix.get(i, j)).toBeCloseTo(r.dampingMatrix[i]![j]!, 10);
        }
      }
    },
    30000
  );
}
it('predicts the analytical shear mode of one free Y-director z coordinate', () => {
  const options = beam({ shearFactorZ: 0.81 });
  const setup = {
    ...options,
    nodes: options.nodes.map((x, i) => ({
      ...x,
      fixed: Array.from({ length: 12 }, (_, j) => i === 0 || j !== 8),
    })),
  };
  // u_z = q t Y gives engineering shears xz = q Y/L and yz = q t.
  const stiffness = 0.008 * ((material.shear13 * 0.81 * 0.1 ** 2) / 12 + material.shear23 / 3);
  const mass = (0.008 * 500 * 0.1 ** 2) / 36;
  const freq = Math.sqrt(stiffness / mass) / (2 * Math.PI);
  expect(ancfBeamModes(createAncfBeam(setup))[0]!.frequency).toBeCloseTo(freq, 9);
  expect(sparseAncfBeamModes(createSparseAncfBeam(setup), 1).modes[0]!.frequency).toBeCloseTo(
    freq,
    9
  );
});
it('loads rotated materials in JSON and YAML, steps both models and rolls back a failed solve', () => {
  const setup = beam({
    materialRotation: [Math.cos(0.3), 0, 0, Math.sin(0.3)],
    integration: 'full',
    alphaDamp: 0.002,
  });
  const dense = loadContinuum(
    serializeContinuum({ version: 1, type: 'ancf-beam', options: setup }, 'json'),
    'json'
  );
  const sparse = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-ancf-beam', options: setup }, 'yaml'),
    'yaml'
  );
  if (dense.type !== 'ancf-beam' || sparse.type !== 'sparse-ancf-beam')
    throw Error('beam scenario');
  for (const s of [dense, sparse]) {
    expect(s.elements[0]!.orthotropic!.poisson23).toBe(material.poisson23);
    expect(s.elements[0]!.integration).toBe('full');
    s.load[12] = 18;
  }
  stepAncfBeam(dense, 0.002, { steps: 2 });
  stepSparseAncfBeam(sparse, 0.002, { steps: 2 });
  expect(Math.abs(sparse.displacement[13]!)).toBeGreaterThan(1e-6);
  for (const [j, u] of dense.displacement.entries())
    expect(sparse.displacement[j]).toBeCloseTo(u, 12);
  dense.load[12] = 100;
  const before = structuredClone([
    dense.displacement,
    dense.reaction,
    dense.previousLoad,
    dense.velocity,
  ]);
  expect(() => solveAncfBeam(dense, { maxIterations: 1 })).toThrow();
  expect([dense.displacement, dense.reaction, dense.previousLoad, dense.velocity]).toEqual(before);
}, 30000);
it('rejects nonpositive and unstable engineering constants, mixed input models and invalid axes', () => {
  const e = beam().elements[0]!;
  const bad = [
    { young: 1e5 },
    { poisson: 0.3 },
    { materialRotation: [1, 0, 0] },
    { materialRotation: [0, 0, 0, 0] },
    { integration: 'fast' },
    ...[
      { young1: 0 },
      { shear13: -1 },
      { shear12: Infinity },
      { poisson23: NaN },
      { poisson12: 10 },
      { poisson21: 0.11 },
      { young1: 1, young2: 1, young3: 1, poisson12: 0.6, poisson13: 0.6, poisson23: 0.6 },
    ].map((x) => ({ orthotropic: { ...material, ...x } })),
  ];
  for (const x of bad)
    expect(() =>
      createAncfBeam({ ...beam(), elements: [{ ...e, ...x }] } as AncfBeamOptions)
    ).toThrow();
});
