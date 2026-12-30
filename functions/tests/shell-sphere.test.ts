import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as multiply,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialShell,
  createSparseSpatialShell,
  spatialShellResponse,
  sparseSpatialShellResponse,
  solveSpatialShell,
  solveSparseSpatialShell,
  stepSpatialShell,
  stepSparseSpatialShell,
  stepAdaptive,
  AdaptiveStepError,
  serializeContinuum,
  loadContinuum,
  type SpatialShellOptions,
  type ShellSphereContact,
} from '../src/continuum';

const fixed = Array<boolean>(6).fill(true);
const panel = { nodes: [0, 1, 2, 3], young: 60000, poisson: 0.2, thickness: 0.05, density: 40 };
const support = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
].map((xy) => ({ position: [...xy, 0], fixed }));
const sphere = { node: 4, radius: 0.025 };
const law: ShellSphereContact = { normalStiffness: 5000, spheres: [sphere] };
function setup(position: number[], sphereContact = law): SpatialShellOptions {
  return { nodes: [...support, { position, mass: 0.25 }], elements: [panel], sphereContact };
}

it('balances a force-controlled indenter, recovering the distributed reactions and elastic work', () => {
  const p = {
    ...setup([0.72, 0.38, 0.049]),
    nodes: [
      ...support,
      {
        position: [0.72, 0.38, 0.049],
        mass: 0.25,
        fixed: [true, true, false, true, true, true],
        load: [0, 0, -10, 0, 0, 0],
      },
    ],
  };
  for (const format of ['json', 'yaml'] as const) {
    const type = format === 'json' ? 'spatial-shell' : 'sparse-spatial-shell';
    const s = loadContinuum(serializeContinuum({ type, version: 1, options: p }, format), format);
    if (s.type === 'spatial-shell') solveSpatialShell(s);
    else if (s.type === 'sparse-spatial-shell') solveSparseSpatialShell(s);
    else throw new Error('Expected a shell');
    expect(s.mass[27]).toBeCloseTo(0.4 * 0.25 * 0.025 ** 2, 15);
    expect(s.displacement[14]).toBeCloseTo(-0.001, 10);
    const r = s.lastSphereContact!;
    expect(r.points).toHaveLength(1);
    expect(r.elastic).toBeCloseTo(0.01, 10);
    const point = r.points[0]!;
    expect(point.normalForce).toBeCloseTo(10, 9);
    const weights = [0.28 * 0.62, 0.72 * 0.62, 0.72 * 0.38, 0.28 * 0.38];
    for (const [i, v] of weights.entries()) {
      expect(point.targetWeights[i]).toBeCloseTo(v, 12);
      expect(s.reaction[6 * i + 2]).toBeCloseTo(10 * v, 10);
    }
  }
});

for (const surface of ['bilinear', 'triangles'] as const) {
  it(
    'differentiates and balances forces and moments on a moving ' + surface + ' patch',
    () => {
      const p = setup([0.72, 0.38, 0.046], {
        ...law,
        surface,
        friction: 0.25,
        shearStiffness: 2500,
        normalDamping: 20,
      });
      const s = createSpatialShell(p),
        sparse = createSparseSpatialShell(p);
      const u = s.displacement.slice(),
        q = s.rotation.slice();
      u.set([0.001, 0.001, 0.003], 6);
      u.set([0.0005, 0, -0.001], 12);
      q.set(axis([0.2, 0.5, 0.6], 0.001), 16);
      const r = spatialShellResponse(s, u, q, 0, 0, 0.005);
      const csr = sparseSpatialShellResponse(sparse, u, q, 0, 0, 0.005);
      const point = r.sphereContact!.points[0]!;
      expect(point.shear!.state).toBe('stick');
      expect(point.targetWeights.filter((v) => v !== 0)).toHaveLength(
        surface === 'bilinear' ? 4 : 3
      );
      expect(csr.internal).toEqual(r.internal);
      let error = 0;
      for (let col = 0; col < 30; col++) {
        const node = Math.floor(col / 6),
          k = col % 6;
        function trial(h: number) {
          const x = u.slice(),
            w = q.slice();
          if (k < 3) x[3 * node + k]! += h;
          else {
            const delta = axis(
              [0, 1, 2].map((i) => (i === k - 3 ? 1 : 0)),
              h
            );
            w.set(multiply(delta, Array.from(q.subarray(4 * node, 4 * node + 4))), 4 * node);
          }
          return spatialShellResponse(s, x, w, 0, 0, 0.005).internal;
        }
        const h = 1e-7,
          a = trial(h),
          b = trial(-h);
        for (let row = 0; row < 30; row++) {
          const t = r.tangent[row]![col]!;
          expect(csr.tangent.get(row, col)).toBeCloseTo(t, 8);
          error = Math.max(error, Math.abs(t - (a[row]! - b[row]!) / (2 * h)));
        }
      }
      expect(error).toBeLessThan(1e-4);
      const f = [0, 0, 0],
        m = [0, 0, 0];
      for (let i = 0; i < 5; i++)
        for (let k = 0; k < 3; k++) {
          const j = (k + 1) % 3,
            l = (k + 2) % 3;
          f[k]! += r.internal[6 * i + k]!;
          m[k]! +=
            r.internal[6 * i + 3 + k]! +
            (s.rest[3 * i + j]! + u[3 * i + j]!) * r.internal[6 * i + l]! -
            (s.rest[3 * i + l]! + u[3 * i + l]!) * r.internal[6 * i + j]!;
        }
      expect(Math.hypot(...f, ...m)).toBeLessThan(1e-9);
    },
    30000
  );

  it(
    'rejects lateral tunneling over an entire ' + surface + ' panel even at clear endpoints',
    () => {
      const p = {
        ...setup([0, 0, 0], { ...law, surface }),
        nodes: [...support, { position: [-1, 0.245, 0.048], fixed }],
      };
      const s = createSpatialShell(p);
      s.prescribed[24] = 3;
      const before = structuredClone(s);
      expect(() => solveSpatialShell(s)).toThrow(/swept/);
      expect(s).toEqual(before);
    }
  );
}

it('resolves a high speed crossing by adaptive subdivision with dense and sparse rollback', () => {
  const p = setup([0.69, 0.31, 0.065]);
  const options = {
    relativeTolerance: 0.01,
    velocityTolerance: 0.001,
    displacementTolerance: 1e-5,
  };
  for (const s of [createSpatialShell(p), createSparseSpatialShell(p)]) {
    s.velocity[26] = -5;
    const before = structuredClone(s);
    expect(() =>
      s.type === 'spatial-shell' ? stepSpatialShell(s, 0.03) : stepSparseSpatialShell(s, 0.03)
    ).toThrow(/swept/);
    expect(s).toEqual(before);
    expect(() => stepAdaptive(s, 0.03, { ...options, maxAttempts: 1 })).toThrow(AdaptiveStepError);
    expect(s).toEqual(before);
    const r = stepAdaptive(s, 0.03, options);
    expect(r.rejected).toBeGreaterThan(0);
    expect(s.lastSphereContact!.points).toHaveLength(0);
    expect(s.velocity[26]).toBeGreaterThan(4);
    expect(s.velocity[26]).toBeLessThan(5);
  }
}, 90000);

it('preserves shear across a shared edge exactly once and releases the spring when separated', () => {
  const p = {
    sphereContact: { ...law, friction: 0.25, shearStiffness: 1000 },
    nodes: [
      ...support,
      { position: [0.999, 0.45, 0.048], fixed },
      { position: [2, 0, 0], fixed },
      { position: [2, 1, 0], fixed },
    ],
    elements: [panel, { ...panel, nodes: [1, 5, 6, 2] }],
  };
  const s = createSpatialShell(p);
  for (const [i, dx] of [0.001, 0.002, 0.005].entries()) {
    s.prescribed[24] = dx;
    solveSpatialShell(s);
    const r = s.lastSphereContact!;
    expect(r.points).toHaveLength(1);
    expect(r.points[0]!.target).toBe(i === 0 ? 0 : 1);
    expect(r.points[0]!.force[0]).toBeCloseTo(-Math.min(1000 * dx, 2.5), 8);
  }
  expect(s.lastSphereContact!.frictionDissipation).toBeCloseTo(0.0025 * 2.5, 10);
  s.prescribed[26] = 0.01;
  solveSpatialShell(s);
  expect(s.lastSphereContact!.elastic).toBe(0);
  expect(s.lastSphereContact!.frictionDissipation).toBeCloseTo(0.0025 * 2.5 * 1.5, 10);
});

it('validates independent nodes, restraints, radii and explicit exclusions', () => {
  const p = setup([0.72, 0.38, 0.048]);
  for (const spheres of [
    [],
    [sphere, sphere],
    [{ ...sphere, node: 0 }],
    [{ ...sphere, node: 9 }],
    [{ ...sphere, radius: 0 }],
    [{ ...sphere, exclude: [1] }],
    [{ ...sphere, exclude: [0, 0] }],
  ]) {
    expect(() => createSpatialShell({ ...p, sphereContact: { ...law, spheres } })).toThrow();
  }
  expect(() =>
    createSpatialShell({
      ...p,
      sphereContact: { ...law, surface: 'invalid' } as unknown as ShellSphereContact,
    })
  ).toThrow();
  expect(() =>
    createSpatialShell({ ...p, nodes: [...support, { position: [0.72, 0.38, 0.048] }] })
  ).toThrow();
  const s = createSpatialShell({
    ...p,
    sphereContact: { ...law, spheres: [{ ...sphere, exclude: [0] }] },
  });
  expect(spatialShellResponse(s).sphereContact!.points).toHaveLength(0);
});
