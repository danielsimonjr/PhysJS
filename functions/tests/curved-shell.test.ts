import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  quaternionFromAxisAngle as axis,
  quaternionRotate as rotate,
  quaternionMultiply as times,
} from '@danielsimonjr/mathts-functions';
import {
  createShell,
  createSpatialShell,
  loadContinuum,
  serializeContinuum,
  solveSpatialShell,
  spatialShellPressure,
  spatialShellResponse,
  spatialShellRotation,
  stepSpatialShell,
  type SpatialShellOptions,
  type SpatialShell,
  type SpatialShellElement,
} from '../src/continuum';

const clamp = [true, true, true, true, true, true];
const material = { young: 60000, poisson: 0.2, thickness: 0.1, density: 1 };
const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
const patch = (c: number) => corners.map(([r, t]) => ({ position: [r, t, c * r * t] }));
const panel = { ...material, nodes: [0, 1, 2, 3] };
const ply = {
  thickness: 0.04,
  young1: 90000,
  young2: 35000,
  poisson12: 0.22,
  shear12: 23000,
  shear13: 18000,
  shear23: 14000,
  density: 1.6,
};
const skew: SpatialShellOptions = {
  nodes: [
    { position: [0.1, 0.1, 0.12] },
    { position: [1, 0.1, -0.04] },
    { position: [1.25, 0.8, 0.07] },
    { position: [-0.1, 1, -0.11] },
  ],
  elements: [
    {
      nodes: [0, 1, 2, 3],
      layers: [
        { ...ply, angle: 0.3 },
        { ...ply, thickness: 0.05, angle: -0.6 },
      ],
      directors: [
        [0.1, 0.3, 1],
        [0.15, -0.1, 1],
        [-0.04, -0.2, 1],
        [-0.08, 0.2, 1],
      ],
    },
  ],
};
const diff = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.hypot(...Array.from(a, (x, i) => x - b[i]!));

function transform(s: SpatialShell, q: number[]) {
  for (let i = 0; i < s.rest.length / 3; i++) {
    const x = [0, 1, 2].map((k) => s.rest[3 * i + k]! + s.displacement[3 * i + k]!);
    s.displacement.set(
      rotate(q, x).map((v, k) => v + [0.3, -1.2, 2.0][k]! - s.rest[3 * i + k]!),
      3 * i
    );
    s.rotation.set(times(q, Array.from(s.rotation.slice(4 * i, 4 * i + 4))), 4 * i);
  }
}
function deformed() {
  const s = createSpatialShell(skew);
  s.displacement.set([0.03, -0.02, 0.01, -0.05, 0.03, 0.09, 0.01, 0.06, 0.03, 0.02, 0.01, -0.03]);
  for (let i = 0; i < 4; i++) s.rotation.set(axis([0.6, 0, 0.8], 0.1 * (i - 2)), 4 * i);
  return s;
}

function arch(n: number, moment: number, force: number): SpatialShellOptions {
  const directors = Array.from({ length: n + 1 }, (_, i) => [Math.sin(i / n), 0, Math.cos(i / n)]);
  const nodes = Array.from({ length: 2 * (n + 1) }, (_, i) => {
    const t = Math.floor(i / 2) / n;
    return {
      position: [Math.sin(t), i % 2 ? 0.1 : -0.1, Math.cos(t) - 1],
      ...(i < 2 && { fixed: clamp }),
      ...(i >= 2 * n && { load: [0, 0, force / 2, 0, 0, 0], localTorque: [0, moment / 2, 0] }),
    };
  });
  const elements = Array.from({ length: n }, (_, i) => ({
    ...material,
    poisson: 0,
    nodes: [2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1],
    directors: [directors[i]!, directors[i + 1]!, directors[i + 1]!, directors[i]!],
  }));
  return { nodes, elements };
}
function saddle(n: number, c: number, force: number): SpatialShellOptions {
  const nodes = [],
    elements = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++) {
      const r = (2 * i) / n - 1,
        t = (2 * j) / n - 1,
        a = nodes.length;
      nodes.push({
        position: [r, t, c * r * t],
        fixed: Array<boolean>(6).fill(!i),
        load: [0, 0, i === n ? (force / n) * (j === 0 || j === n ? 0.5 : 1) : 0, 0, 0, 0],
      });
      if (i * j) elements.push({ ...material, nodes: [a - n - 2, a - 1, a, a - n - 1] });
    }
  return { nodes, elements };
}

describe('curved spatial shell reference geometry', () => {
  it('starts stress-free at quadrature, corners and arbitrary stations, including unsymmetric laminates', () => {
    for (const definition of [skew, arch(4, 0, 0), saddle(2, 0.5, 0)]) {
      const s = createSpatialShell(definition);
      for (const [r, t] of [...corners, [0.31, -0.58] as const]) {
        const state = spatialShellResponse(s, s.displacement, s.rotation, r, t);
        expect(state.elastic).toBe(0);
        expect(Math.hypot(...state.internal)).toBe(0);
        for (const e of state.elements) {
          expect(Math.hypot(...e.strain, ...e.curvature, ...e.transverseStrain)).toBe(0);
          for (const layer of e.layers)
            expect(Math.hypot(...layer.bottom.stress, ...layer.top.stress)).toBe(0);
        }
      }
      transform(s, axis([0, 0.8, 0.6], 2.4));
      const moved = spatialShellResponse(s);
      expect(moved.elastic).toBeLessThan(1e-22);
      expect(Math.hypot(...moved.internal)).toBeLessThan(1e-9);
    }
  });
  it('recovers analytical Green strain, curvature and nodal pressure for a bilinear saddle', () => {
    const c = 0.5;
    const s = createSpatialShell({ nodes: patch(c), elements: [{ ...panel, pressure: 1 }] });
    const pressure = spatialShellPressure(s);
    for (const [i, [r, t]] of corners.entries())
      expect(
        diff(pressure.slice(i * 6, i * 6 + 6), [(-t * c) / 3, (-r * c) / 3, 1, 0, 0, 0])
      ).toBeLessThan(1e-12);
    for (const lambda of [0.9, 1.1]) {
      const state = spatialShellResponse(
        s,
        s.rest.map((x) => x * (lambda - 1))
      );
      const e = state.elements[0]!;
      const eps = (lambda ** 2 - 1) / 2;
      const k = (2 * c * lambda * (lambda - 1)) / Math.sqrt(1 + 2 * c * c);
      expect(diff(e.strain, [eps, eps, 0])).toBeLessThan(1e-12);
      expect(diff(e.curvature, [0, 0, k])).toBeLessThan(1e-12);
      expect(Math.hypot(...e.transverseStrain)).toBeLessThan(1e-12);
      expect(e.moment[2]).toBeCloseTo(
        (material.young * material.thickness ** 3 * k) / (24 * (1 + material.poisson)),
        10
      );
    }
  });
  it('converges to the integral of the curved area under mesh refinement', () => {
    // Integral of sqrt(1+0.25*(x²+y²)) over [-1,1]², independent adaptive quadrature.
    let error = Infinity;
    for (const n of [1, 2, 4, 8]) {
      const s = createSpatialShell(saddle(n, 0.5, 0));
      const area =
        s.mass.reduce((sum, m, i) => sum + (i % 6 === 0 ? m : 0), 0) /
        (material.density * material.thickness);
      const next = Math.abs(area - 4.3161480657661375);
      expect(next).toBeLessThan(error / 8);
      error = next;
    }
    expect(error).toBeLessThan(2e-6);
  });
  it('preserves ply response and rotates physical forces and moments on a strained warped panel', () => {
    const s = deformed();
    const a = spatialShellResponse(s);
    const q = axis([0.8, -0.6, 0], 2.7);
    transform(s, q);
    const b = spatialShellResponse(s);
    expect(b.elastic).toBeCloseTo(a.elastic, 9);
    for (const key of ['strain', 'curvature', 'transverseStrain'] as const)
      expect(diff(b.elements[0]![key], a.elements[0]![key])).toBeLessThan(1e-12);
    for (let i = 0; i < 24; i += 3)
      expect(
        diff(rotate(q, Array.from(a.internal.slice(i, i + 3))), b.internal.slice(i, i + 3))
      ).toBeLessThan(1e-9);
  });
  it('matches the analytical gradient and all 24 tangent columns to central differences', () => {
    const s = deformed(),
      base = spatialShellResponse(s);
    for (let i = 0; i < 24; i++) {
      const node = Math.floor(i / 6),
        k = i % 6,
        h = 1e-6;
      const probe = (x: number) => {
        const u = s.displacement.slice(),
          q = s.rotation.slice();
        if (k < 3) u[3 * node + k]! += x;
        else
          q.set(
            times(
              axis(
                [3, 4, 5].map((j) => Number(j === k)),
                x
              ),
              Array.from(q.slice(4 * node, 4 * node + 4))
            ),
            4 * node
          );
        return spatialShellResponse(s, u, q);
      };
      const p = probe(h),
        m = probe(-h);
      expect((p.elastic - m.elastic) / (2 * h)).toBeCloseTo(base.internal[i]!, 5);
      for (let j = 0; j < 24; j++)
        expect((p.internal[j]! - m.internal[j]!) / (2 * h)).toBeCloseTo(base.tangent[j]![i]!, 5);
    }
  });

  it('uses the actual offset-face area and corner director offsets for a curved cohesive layer', () => {
    const base = arch(1, 0, 0);
    const lower = base.elements[0]!;
    const directors = lower.directors!;
    const nodes = [
      ...base.nodes,
      ...base.nodes.map((node, i) => ({
        position: node.position.map(
          (x, k) => x + material.thickness * directors[lower.nodes.indexOf(i)]![k]!
        ),
      })),
    ];
    const upper = { ...lower, nodes: lower.nodes.map((v) => v + 4) };
    const options = {
      nodes,
      elements: [lower, upper],
      interfaces: [
        {
          lower: 0,
          upper: 1,
          normalStiffness: 10000,
          shearStiffness: 5000,
          strength: 100,
          fractureEnergy: 2,
        },
      ],
    };
    const s = createSpatialShell(options);
    const response = spatialShellResponse(s);
    expect(response.elastic).toBe(0);
    const area = response.interfaces[0]!.points.reduce((sum, p) => sum + p.area, 0);
    expect(area).toBeCloseTo(2 * 1.05 * Math.sin(0.5) * 0.2, 12);
    transform(s, axis([1, 0, 0], 1.4));
    expect(spatialShellResponse(s).elastic).toBeLessThan(1e-22);
    for (let i = 4; i < 8; i++) s.displacement[3 * i + 1]! -= 0.2;
    const opened = spatialShellResponse(s);
    expect(opened.dissipated).toBeCloseTo(2 * area, 10);
    expect(opened.interfaces[0]!.points.every((p) => p.damage === 1)).toBe(true);
    nodes[7] = { position: nodes[7]!.position.map((v, k) => v + (k === 0 ? 0.01 : 0)) };
    expect(() => createSpatialShell(options)).toThrow();
  });
  it('solves the example with follower pressure, replays a release and rolls back a failed time step', () => {
    const yaml = readFileSync(new URL('../../examples/curved-shell.yaml', import.meta.url), 'utf8');
    const s = loadContinuum(yaml, 'yaml');
    if (s.type !== 'spatial-shell') throw Error();
    const options = {
      nodes: patch(0.25).map((node, i) => ({
        ...node,
        fixed: clamp.map(() => i === 0 || i === 3),
      })),
      elements: [{ ...panel, pressure: 0.1 }],
    };
    const text = serializeContinuum({ type: 'spatial-shell', version: 1, options });
    const copy = loadContinuum(text);
    if (copy.type !== 'spatial-shell') throw Error();
    solveSpatialShell(s, { steps: 4 });
    solveSpatialShell(copy, { steps: 4 });
    expect(diff(s.displacement, copy.displacement)).toBeLessThan(1e-12);
    const before = spatialShellResponse(s),
      pressure = spatialShellPressure(s);
    for (let i = 0; i < 24; i++)
      expect(before.internal[i]).toBeCloseTo(pressure[i]! + s.reaction[i]!, 8);
    expect(s.displacement[8]).toBeCloseTo(0.03853397563, 9);
    s.pressure.fill(0);
    const replay = structuredClone(s);
    expect(() => stepSpatialShell(s, 0.01, { steps: 2, maxIterations: 1 })).toThrow();
    expect(s).toEqual(replay);
    stepSpatialShell(s, 0.01, { steps: 10 });
    stepSpatialShell(replay, 0.01, { steps: 10 });
    expect(replay).toEqual(s);
    expect(s.displacement[8]).toBeCloseTo(0.03848062965, 9);
    expect(spatialShellResponse(s).kinetic).toBeGreaterThan(0);
  });
  it('rejects bad orientation, folded offset surfaces and degenerate projections, keeping the linear shell planar', () => {
    expect(() => createShell({ nodes: patch(0.5), elements: [panel] })).toThrow();
    const up = [0, 0, 1];
    const create = (element: SpatialShellElement) =>
      createSpatialShell({ nodes: patch(0), elements: [element] });
    for (const bad of [
      [up],
      [up, up, up, [0, 0, 0]],
      [up, up, up, [0, 1, 0]],
      [up, up, up, [0, 0, -1]],
      [up, up, up, [NaN, 0, 1]],
    ])
      expect(() => create({ ...panel, directors: bad })).toThrow();
    expect(() =>
      create({ ...panel, thickness: 4, directors: corners.map(([r, t]) => [-r, -t, 1]) })
    ).toThrow('Folded');
    expect(() =>
      createSpatialShell({
        nodes: [
          { position: [0, 0, 0] },
          { position: [1, 0, 0] },
          { position: [0.2, 0.2, 0.01] },
          { position: [0, 1, 0] },
        ],
        elements: [panel],
      })
    ).toThrow();
  });
});

describe('curved spatial shell comparisons with Project Chrono 10.0.0', () => {
  it('accounts for the initial radius in the material curvature of an expanding cylindrical strip', () => {
    const s = createSpatialShell(arch(2, 0, 0));
    const lambda = 1.05;
    const u = s.rest.map((v, i) => (i % 3 === 1 ? 0 : (lambda - 1) * (v + Number(i % 3 === 2))));
    const state = spatialShellResponse(s, u);
    for (const e of state.elements) {
      // At depth z the circumferential stretch is (lambda + z)/(1 + z).
      expect(diff(e.strain, [(lambda * lambda - 1) / 2, 0, 0])).toBeLessThan(1e-12);
      expect(diff(e.curvature, [lambda * (1 - lambda), 0, 0])).toBeLessThan(1e-12);
      expect(Math.hypot(...e.transverseStrain)).toBeLessThan(1e-12);
    }
  });
  it('converges toward native Reissner4 tip motion under an end torque and transverse force', () => {
    // Each row gives X and Z displacement and additional Y rotation measured
    // at the positive-Y tip. Setup and definitions in SPATIAL_SHELLS.md.
    for (const [moment, force, limit, cases] of [
      [
        0.3,
        0,
        0.00026,
        [
          [-0.0931295468, -0.1073575888, 0.2968849921],
          [-0.0984832658, -0.1046673736, 0.2992193585],
          [-0.0998248917, -0.1039906767, 0.2998047255],
          [-0.1001604953, -0.1038212454, 0.2999511743],
        ],
      ],
      [
        0,
        0.3,
        0.00022,
        [
          [0.0402485712, 0.0648893781, -0.1241217417],
          [0.0434674553, 0.0684506296, -0.1240729263],
          [0.0442731638, 0.0693826574, -0.1240509952],
          [0.044474633, 0.0696183093, -0.1240448827],
        ],
      ],
    ] as const) {
      let position = Infinity,
        angle = Infinity;
      for (const [i, [x, z, r]] of cases.entries()) {
        const n = 2 ** (i + 1);
        const s = createSpatialShell(arch(n, moment, force));
        const report = solveSpatialShell(s, { steps: 4 });
        expect(report.residual).toBeLessThan(1e-8);
        const mismatch = Math.hypot(s.displacement.at(-3)! - x, s.displacement.at(-1)! - z);
        const turn = Math.abs(spatialShellRotation(s, 2 * n + 1)[1]! - r);
        expect(mismatch).toBeLessThan(position);
        expect(turn).toBeLessThan(angle);
        position = mismatch;
        angle = turn;
      }
      expect(position).toBeLessThan(limit);
      expect(angle).toBeLessThan(0.00052);
    }
  }, 30000);
  it('reduces the native corner displacement difference on a warped saddle under distributed edge load', () => {
    const tips = [
      [-0.00131168245, 0.0011398513, 0.00584242541],
      [-0.00496836839, 0.00272891383, 0.01940826898],
      [-0.00628417042, 0.00320410649, 0.02429494681],
      [-0.00645186928, 0.00320258895, 0.02490908498],
    ];
    let error = Infinity;
    for (const [i, tip] of tips.entries()) {
      const s = createSpatialShell(saddle(2 ** i, 0.25, 0.1));
      expect(spatialShellResponse(s).elastic).toBe(0);
      const report = solveSpatialShell(s, { steps: 2 });
      expect(report.residual).toBeLessThan(1e-8);
      const next = diff(s.displacement.slice(-3), tip);
      expect(next).toBeLessThan(error / 3);
      error = next;
      const force = s.reaction.reduce((sum, x, k) => sum + (k % 6 === 2 ? x : 0), 0);
      expect(force).toBeCloseTo(-0.1, 8);
    }
    expect(error).toBeLessThan(0.000059);
  }, 30000);
});
