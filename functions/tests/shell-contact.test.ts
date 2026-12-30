import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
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
  loadContinuum,
  serializeContinuum,
  AdaptiveStepError,
  type SpatialShellOptions,
  type ShellSelfContact,
  type SpatialShell,
  type SparseSpatialShell,
} from '../src/continuum';

const mat = { thickness: 0.1, density: 40, young: 1e4, poisson: 0.2 };
const fixed = [true, true, true, true, true, true];
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;
const selfContact = { normalStiffness: 20000 };
const bond = {
  lower: 0,
  upper: 1,
  normalStiffness: 40000,
  shearStiffness: 10000,
  strength: 100,
  fractureEnergy: 1,
};
function pair(z = 0.1): SpatialShellOptions {
  return {
    selfContact,
    nodes: [0, z].flatMap((h) => corners.map((xy) => ({ position: [...xy, h], fixed }))),
    elements: [0, 4].map((i) => ({ ...mat, nodes: [i, i + 1, i + 2, i + 3] })),
  };
}
function move(s: SpatialShell | SparseSpatialShell, x: number, z: number) {
  for (let i = 4; i < 8; i++) s.prescribed.set([x, 0, z], 6 * i);
}
function sum(v: Float64Array, i: number, k = 2) {
  return [i, i + 1, i + 2, i + 3].reduce((s, j) => s + v[j * 6 + k]!, 0);
}

describe('two-sided shell contact', () => {
  it('transfers compression on release, preserves fracture work and permits contact on either side', () => {
    for (const type of ['spatial-shell', 'sparse-spatial-shell'] as const) {
      const options = { ...pair(), interfaces: [bond] };
      const format = type === 'spatial-shell' ? 'json' : 'yaml';
      const model = loadContinuum(
        serializeContinuum({ version: 1, type, options }, format),
        format
      );
      if (model.type !== 'spatial-shell' && model.type !== 'sparse-spatial-shell')
        throw Error('shell');
      const s = model;
      function update(x: number, z: number) {
        move(s, x, z);
        if (s.type === 'spatial-shell') {
          solveSpatialShell(s);
          return spatialShellResponse(s);
        }
        solveSparseSpatialShell(s);
        return sparseSpatialShellResponse(s);
      }
      const intact = update(0, -0.004);
      expect(intact.selfContact!.points).toHaveLength(0);
      expect(sum(s.reaction, 4)).toBeCloseTo(-160, 10);
      const broken = update(0, 0.025);
      expect(broken.interfaces[0]!.detached).toBe(true);
      expect(broken.dissipated).toBeCloseTo(1, 12);
      const closed = update(0, -0.004);
      expect(closed.interfaces[0]!.elastic).toBe(0);
      expect(closed.selfContact!.points).toHaveLength(8);
      expect(closed.selfContact!.elastic).toBeCloseTo(0.16, 12);
      expect(closed.elastic).toBeCloseTo(0.16, 12);
      expect(sum(s.reaction, 4)).toBeCloseTo(-80, 10);
      expect(sum(s.reaction, 0)).toBeCloseTo(80, 10);
      expect(update(2, -0.004).selfContact!.points).toHaveLength(0);
      update(2, -0.196);
      const other = update(0, -0.196);
      expect(other.dissipated).toBeCloseTo(1, 12);
      expect(sum(s.reaction, 4)).toBeCloseTo(80, 10);
      expect(
        other.interfaces[0]!.points.every((p) => p.damage === 1 && p.traction.every((t) => t === 0))
      ).toBe(true);
    }
  });
  it('keeps paired compression until all four stations release and rolls history back on failed steps', () => {
    const s = createSpatialShell({ ...pair(), interfaces: [bond] });
    s.separationHistory.set([0.02, 0.02, 0.02, 0]);
    move(s, 0, -0.004);
    solveSpatialShell(s);
    expect(sum(s.reaction, 4)).toBeCloseTo(-160, 10);
    expect(spatialShellResponse(s).selfContact!.candidates).toBe(0);
    // Break the last station by combined slip and closure, then cross.
    move(s, 0.15, -0.25);
    const saved = structuredClone(s);
    expect(() => solveSpatialShell(s, { steps: 3 })).toThrow(/swept shell contact/);
    expect(s).toEqual(saved);
  });
  it('keeps opposite face directors well-defined after complete release', () => {
    const s = createSpatialShell({ ...pair(), interfaces: [{ ...bond, initialDamage: 1 }] });
    // Turn over a plate in place while far from the other surface.
    move(s, 0, 1.3);
    solveSpatialShell(s);
    for (let j = 1; j <= 8; j++) {
      const theta = (j * Math.PI) / 8;
      for (let i = 4; i < 8; i++) {
        const x = s.rest[3 * i]! - 0.5;
        s.prescribed.set(
          [x * (Math.cos(theta) - 1), 0, 1.3 - x * Math.sin(theta), 0, theta, 0],
          6 * i
        );
      }
      solveSpatialShell(s);
    }
    for (let i = 4; i < 8; i++) s.prescribed[6 * i + 2] = -0.004;
    solveSpatialShell(s);
    expect(
      spatialShellResponse(s).interfaces[0]!.points.every((p) => p.normal.every((x) => x === 0))
    ).toBe(true);
    expect(sum(s.reaction, 4)).toBeCloseTo(-80, 9);
  });
  it('finds either global minimum on a saddle whose center is stationary', () => {
    const nodes = [0, 0.9].flatMap((z) =>
      corners.map((xy) => ({
        position: [...xy.map((x) => 2 * x - 1 + (z ? 1 / Math.sqrt(3) : 0)), z],
      }))
    );
    const elements = pair().elements.map((e) => ({ ...e, thickness: 0.9 }));
    const s = createSpatialShell({ nodes, elements, selfContact });
    // Lower sheet z = 2xy on [-1,1]². For p=(0,0,0.9), minima occur at
    // x=y=±sqrt(0.2). Starting a projection at (0,0) would miss contact.
    for (let i = 0; i < 4; i++) s.displacement[3 * i + 2] = i % 2 ? -2 : 2;
    const p = spatialShellResponse(s).selfContact!.points.find(
      (p) => p.source === 1 && p.station === 0
    )!;
    expect(p.feature).toBe('face');
    expect(p.gap).toBeCloseTo(Math.sqrt(0.65) - 0.9, 12);
    expect(Math.abs(p.coordinates[0]!)).toBeCloseTo(Math.sqrt(0.2), 12);
    expect(p.coordinates[1]).toBeCloseTo(p.coordinates[0]!, 12);
  });
  it('differentiates moving face, edge and corner projections, preserving net force and moment', () => {
    const input = pair(0.088);
    const s = createSpatialShell(input),
      sparse = createSparseSpatialShell(input);
    const bare = createSpatialShell({ nodes: input.nodes, elements: input.elements });
    const u = s.displacement.slice();
    // A skew, warped bilinear lower surface and a shifted square.
    u.set([0.012, 0.005, 0.004], 6);
    u.set([0, -0.01, -0.003], 9);
    for (let i = 4; i < 8; i++) u.set([0.235, 0.23, 0], 3 * i);
    const r = spatialShellResponse(s, u),
      csr = sparseSpatialShellResponse(sparse, u);
    expect(new Set(r.selfContact!.points.map((p) => p.feature))).toEqual(
      new Set(['face', 'edge', 'corner'])
    );
    expect(r.internal).toEqual(csr.internal);
    const w = spatialShellResponse(bare, u);
    const applied = new Float64Array(48);
    for (const point of r.selfContact!.points)
      for (const side of ['source', 'target'] as const) {
        const weights = side === 'source' ? point.sourceWeights : point.targetWeights;
        const sign = side === 'source' ? 1 : -1;
        for (const [a, id] of s.elements[point[side]]!.nodes.entries())
          for (let k = 0; k < 3; k++) applied[6 * id + k]! += sign * weights[a]! * point.force[k]!;
      }
    expect(Math.hypot(...applied.map((x, i) => x + r.internal[i]! - w.internal[i]!))).toBeLessThan(
      1e-11
    );
    const force = new Float64Array(3),
      moment = force.slice();
    for (let i = 0; i < 8; i++) {
      const x = [0, 1, 2].map((k) => s.rest[3 * i + k]! + u[3 * i + k]!);
      const f = [0, 1, 2].map((k) => r.internal[6 * i + k]! - w.internal[6 * i + k]!);
      for (let k = 0; k < 3; k++) {
        force[k]! += f[k]!;
        const j = (k + 1) % 3,
          l = (k + 2) % 3;
        moment[k]! += x[j]! * f[l]! - x[l]! * f[j]!;
      }
    }
    expect(Math.hypot(...force, ...moment)).toBeLessThan(1e-11);
    let energy = 0,
      hessian = 0;
    for (let i = 0; i < u.length; i++) {
      const h = 1e-6,
        x = u[i]!,
        col = 6 * Math.floor(i / 3) + (i % 3);
      u[i] = x + h;
      const a = spatialShellResponse(s, u);
      u[i] = x - h;
      const b = spatialShellResponse(s, u);
      u[i] = x;
      energy = Math.max(energy, Math.abs((a.elastic - b.elastic) / (2 * h) - r.internal[col]!));
      for (let row = 0; row < 48; row++) {
        const tangent = r.tangent[row]![col]!;
        expect(csr.tangent.get(row, col)).toBeCloseTo(tangent, 10);
        hessian = Math.max(
          hessian,
          Math.abs((a.internal[row]! - b.internal[row]!) / (2 * h) - tangent)
        );
      }
    }
    expect(energy).toBeLessThan(1e-6);
    expect(hessian).toBeLessThan(1e-5);
  }, 30000);
  it('loads two deformable panels under an off-center force and unloads both', () => {
    const p = pair(0.102);
    const options = {
      ...p,
      elements: p.elements.map((e) => ({ ...e, young: 60000 })),
      nodes: p.nodes.map(({ position }, i) => ({
        position,
        fixed: new Array<boolean>(6).fill(i % 4 === 0 || i % 4 === 3),
        load: [0, 0, i === 5 ? -2 : 0, 0, 0, 0],
      })),
    };
    const d = createSpatialShell(options);
    const text = readFileSync(
      new URL('../../examples/shell-contact.yaml', import.meta.url),
      'utf8'
    );
    const s = loadContinuum(text, 'yaml');
    if (s.type !== 'sparse-spatial-shell') throw Error('Expected sparse shell example');
    const a = solveSpatialShell(d, { steps: 6 }),
      b = solveSparseSpatialShell(s, { steps: 6 });
    const r = spatialShellResponse(d);
    expect(r.selfContact!.points.length).toBe(2);
    expect(sum(d.reaction, 0)).toBeCloseTo(1.35683101, 7);
    expect(Math.max(a.residual, b.residual)).toBeLessThan(1e-7);
    expect(Math.hypot(...d.displacement.map((x, i) => x - s.displacement[i]!))).toBeLessThan(1e-10);
    expect(sum(d.reaction, 0) + sum(d.reaction, 4)).toBeCloseTo(2, 8);
    expect(d.displacement[5]).toBeLessThan(-0.01);
    expect(d.displacement[17]).toBeLessThan(d.displacement[5]!);
    d.load.fill(0);
    solveSpatialShell(d, { steps: 6 });
    expect(Math.hypot(...d.displacement)).toBeLessThan(1e-8);
    expect(spatialShellResponse(d).selfContact!.points.length).toBe(0);
  }, 60000);
});

describe('shell broadphase and conservative advancement checks', () => {
  it('detects the two limbs of a folded connected strip while filtering shared corners', () => {
    const options = {
      nodes: [
        [0, 0],
        [1, 0],
        [1, 0.096],
        [0, 0.096],
      ].flatMap(([x, z]) => [0, 1].map((y) => ({ position: [x!, y, z!] }))),
      elements: [0, 2, 4].map((a) => ({ ...mat, nodes: [a, a + 2, a + 3, a + 1] })),
      selfContact,
    };
    const s = createSpatialShell(options);
    const r = spatialShellResponse(s).selfContact!;
    expect(r.candidates).toBe(1);
    expect(r.points).toHaveLength(8);
    expect(r.elastic).toBeCloseTo(0.16, 12);
    const ignore = { ...selfContact, exclude: [[2, 0]] };
    expect(
      spatialShellResponse(createSpatialShell({ ...options, selfContact: ignore })).selfContact!
        .points
    ).toHaveLength(0);
    expect(
      spatialShellResponse(createSpatialShell({ nodes: options.nodes, elements: options.elements }))
        .selfContact
    ).toBeUndefined();
  });
  it('counts a seam only once from each source sample, even on nonmatching panels', () => {
    const split = 0.5 - 0.5 / Math.sqrt(3);
    const s = createSpatialShell({
      selfContact,
      nodes: [
        ...[0, split, 1].flatMap((x) => [0, 1].map((y) => ({ position: [x, y, 0] }))),
        ...corners.map((xy) => ({ position: [...xy, 0.096] })),
      ],
      elements: [
        [0, 2, 3, 1],
        [2, 4, 5, 3],
        [6, 7, 8, 9],
      ].map((nodes) => ({ ...mat, nodes })),
    });
    const r = spatialShellResponse(s),
      c = r.selfContact!;
    expect(c.candidates).toBe(2);
    expect(c.points.filter((p) => p.source === 2)).toHaveLength(4);
    expect(c.points).toHaveLength(12);
    expect(c.elastic).toBeCloseTo(0.16, 12);
    expect(sum(r.internal, 6)).toBeCloseTo(-80, 10);
  });
  it('resolves a narrow edge strip against a closed-form integral as contact quadrature is refined', () => {
    const h = 0.1,
      z = 0.096,
      L = 0.125,
      a = Math.sqrt(h * h - z * z),
      kn = selfContact.normalStiffness;
    // Over the rounded edge integrate K z (h / sqrt(x²+z²) - 1)
    // from x=0 to x=a, in addition to the constant pressure on width L.
    const exact = kn * ((h - z) * L + z * (h * Math.asinh(a / z) - a));
    const input = pair(z);
    let error = Infinity;
    for (const subdivisions of [1, 2, 4, 8, 16, 32]) {
      const s = createSpatialShell({ ...input, selfContact: { ...selfContact, subdivisions } });
      for (let i = 4; i < 8; i++) s.displacement[3 * i] = 1 - L;
      const r = spatialShellResponse(s);
      const force = -sum(r.internal, 4);
      expect(Math.abs(force - exact)).toBeLessThan(error);
      error = Math.abs(force - exact);
      if (subdivisions === 1) expect(force).toBeCloseTo(0, 12);
      if (subdivisions === 32) {
        expect(error / exact).toBeLessThan(0.003);
        expect(Math.abs(-sum(r.internal, 4, 0) - 0.5 * kn * (h - z) ** 2)).toBeLessThan(0.011);
      }
    }
  }, 30000);
  it('prunes distant surfaces before station search in the sparse path', () => {
    const n = 80;
    const s = createSparseSpatialShell({
      selfContact,
      nodes: Array.from({ length: n }, (_, i) =>
        corners.map(([x, y]) => ({ position: [x + 2 * i, y, 0] }))
      ).flat(),
      elements: Array.from({ length: n }, (_, i) => ({
        ...mat,
        nodes: [0, 1, 2, 3].map((a) => a + 4 * i),
      })),
    });
    expect(sparseSpatialShellResponse(s).selfContact!.candidates).toBe(0);
  });
  it('rejects an in-plane pass with both endpoints outside and checks the configured penetration budget', () => {
    const input = pair(0.08);
    const s = createSpatialShell({
      ...input,
      nodes: input.nodes.map(({ position: [x, y, z] }, i) => ({
        position: [x! - (i < 4 ? 0 : 2), y!, z!],
        fixed,
      })),
    });
    expect(spatialShellResponse(s).selfContact!.candidates).toBe(0);
    move(s, 4, 0);
    expect(() => solveSpatialShell(s)).toThrow(/swept shell contact/);
    expect(Math.hypot(...s.displacement)).toBe(0);
    const limited = createSpatialShell({
      ...pair(),
      selfContact: { ...selfContact, maxPenetrationFraction: 0.05 },
    });
    move(limited, 0, -0.006);
    expect(() => solveSpatialShell(limited)).toThrow(/swept shell contact/);
    move(limited, 0, -0.004);
    solveSpatialShell(limited);
    expect(sum(limited.reaction, 4)).toBeCloseTo(-80, 9);
  });
  it('rejects unresolved crossings atomically and retries to resolve rebound with adaptive stepping', () => {
    const p = pair(0.12);
    const input = {
      ...p,
      nodes: p.nodes.map(({ position }) => ({
        position,
        fixed: [true, true, false, true, true, true],
      })),
    };
    for (const s of [createSpatialShell(input), createSparseSpatialShell(input)]) {
      for (let i = 0; i < 8; i++) s.velocity[6 * i + 2] = i < 4 ? 1.5 : -1.5;
      const saved = structuredClone(s);
      expect(() =>
        s.type === 'spatial-shell' ? stepSpatialShell(s, 0.09) : stepSparseSpatialShell(s, 0.09)
      ).toThrow(/swept shell contact/);
      expect(() => stepAdaptive(s, 0.09, { method: 'sdirk2' })).toThrow(/backward Euler/);
      expect(() => stepAdaptive(s, 0.09, { maxAttempts: 1 })).toThrow(AdaptiveStepError);
      expect(s).toEqual(saved);
      const r = stepAdaptive(s, 0.09, {
        relativeTolerance: 0.01,
        velocityTolerance: 0.001,
        displacementTolerance: 1e-4,
      });
      expect(r.method).toBe('backward-euler');
      expect(r.solverFailures).toBeGreaterThan(0);
      expect(s.velocity[2]).toBeCloseTo(-1.29848328, 6);
      expect(s.velocity[26]! + s.velocity[2]!).toBeCloseTo(0, 10);
      expect(s.time).toBe(0.09);
    }
  }, 90000);
  it('validates pairs, penalty bounds and conflicting interface models', () => {
    for (const value of [
      null,
      { normalStiffness: 0 },
      { normalStiffness: NaN },
      { ...selfContact, friction: 1 },
      ...[0, 1.1, 33, Infinity].map((subdivisions) => ({ ...selfContact, subdivisions })),
      ...[0, -1, 1, 2, Infinity].map((maxPenetrationFraction) => ({
        ...selfContact,
        maxPenetrationFraction,
      })),
      ...[
        true,
        [[]],
        [[0, 1, 2]],
        [[0, 0]],
        [[1, 2]],
        [[0, 0.5]],
        [
          [0, 1],
          [1, 0],
        ],
      ].map((exclude) => ({ ...selfContact, exclude })),
    ]) {
      expect(() =>
        createSpatialShell({ ...pair(), selfContact: value as ShellSelfContact })
      ).toThrow();
    }
    expect(() =>
      createSpatialShell({ ...pair(), interfaces: [{ ...bond, sliding: { friction: 0.2 } }] })
    ).toThrow(/selfContact/);
  });
});
