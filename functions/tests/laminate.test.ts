import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createShell,
  loadContinuum,
  serializeContinuum,
  solveShell,
  stepShell,
  shellEnergy,
  shellResponse,
  type ShellLayer,
} from '../src/continuum';

const fixed = [true, true, true, true, true, true];
const points = [
  [0, 0, 0],
  [2, 0, 0],
  [2, 1, 0],
  [0, 1, 0],
];
const ids = [0, 1, 2, 3];
const nodes = points.map((position) => ({ position, fixed }));
const base: ShellLayer = {
  thickness: 0.01,
  density: 1000,
  young1: 1e9,
  young2: 5e8,
  shear12: 3e8,
  shear13: 3e8,
  shear23: 2e8,
  poisson12: 0,
};
const strong = { ...base, density: 2000, young1: 3e9 };
const at = (angle: number) => ({ ...strong, angle });
const model = (...layers: ShellLayer[]) =>
  createShell({ nodes, elements: [{ nodes: ids, layers }] });
const example = () => {
  const shell = loadContinuum(
    readFileSync(new URL('../../examples/laminate.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
  if (shell.type !== 'shell') throw Error();
  return shell;
};

describe('orthotropic laminate shell', () => {
  it('recovers isotropic stiffness, mass and reactions under arbitrary ply rotations', () => {
    const young = 1.2e9,
      poisson = 0.25,
      shear = young / (2 * (1 + poisson));
    const isotropic = { young, poisson, thickness: 0.02, density: 1000, nodes: ids };
    const layer = {
      ...base,
      young1: young,
      young2: young,
      poisson12: poisson,
      shear12: shear,
      shear13: shear,
      shear23: shear,
    };
    const s = model({ ...layer, angle: 0.31 }, { ...layer, angle: -1.13 });
    const reference = createShell({ nodes, elements: [isotropic] });
    for (const [i, row] of s.stiffness.entries()) {
      for (const [j, value] of row.entries()) {
        expect(value).toBeCloseTo(reference.stiffness[i]![j]!, 6);
        expect(s.mass[i]![j]!).toBeCloseTo(reference.mass[i]![j]!, 12);
      }
      s.displacement[i] = reference.displacement[i] = 1e-3 * Math.sin(i);
    }
    solveShell(s);
    solveShell(reference);
    for (const [i, value] of s.reaction.entries())
      expect(value).toBeCloseTo(reference.reaction[i]!, 8);
  });

  it('matches the coupled analytical solution for an axial force on an unsymmetric strip', () => {
    // A = 4e7 N/m, B = 1e5 N, D = 4000/3 N m. N = 1300 N/m and M = 0.
    const s = example();
    solveShell(s);
    const result = shellResponse(s)[0]!;
    expect(result.strain[0]).toBeCloseTo(0.00004, 12);
    expect(result.curvature[0]).toBeCloseTo(-0.003, 11);
    expect(result.membrane[0]).toBeCloseTo(1300, 6);
    expect(result.moment[0]).toBeCloseTo(0, 7);
    expect(s.displacement[6]).toBeCloseTo(0.00008, 12);
    expect(s.displacement[8]).toBeCloseTo(0.006, 10);
    expect(s.displacement[10]).toBeCloseTo(-0.006, 10);
    expect(s.reaction[0]! + s.reaction[18]!).toBeCloseTo(-1300, 6);
    const [bottom, top] = result.layers;
    expect(bottom!.bottom.z).toBeCloseTo(-0.01, 14);
    expect(top!.top.z).toBeCloseTo(0.01, 14);
    expect(bottom!.top.strain).toEqual(top!.bottom.strain);
    expect(bottom!.bottom.stress[0]).toBeCloseTo(70000, 4);
    expect(bottom!.top.stress[0]).toBeCloseTo(40000, 4);
    expect(top!.bottom.stress[0]).toBeCloseTo(120000, 4);
    expect(top!.top.stress[0]).toBeCloseTo(30000, 4);
    expect(shellEnergy(s).elastic).toBeCloseTo(0.5 * 1300 * 0.00008, 10);
  });

  it('reverses membrane–bending coupling on stack reversal and preserves pure stiffnesses', () => {
    const a = model(base, strong),
      b = model(strong, base);
    for (const s of [a, b]) {
      s.displacement[6] = s.displacement[12] = 0.002;
      s.displacement[10] = s.displacement[16] = 0.004;
    }
    const x = shellResponse(a)[0]!,
      y = shellResponse(b)[0]!;
    expect(x.membrane[0]).toBeCloseTo(40000 + 200, 7);
    expect(y.membrane[0]).toBeCloseTo(40000 - 200, 7);
    expect(x.moment[0]).toBeCloseTo(100 + 8 / 3, 9);
    expect(y.moment[0]).toBeCloseTo(-100 + 8 / 3, 9);
  });

  it('separates balance from symmetry in angle-ply laminates', () => {
    const plus = at(Math.PI / 4),
      minus = at(-Math.PI / 4);
    const balanced = model(plus, minus).elements[0]!;
    expect(balanced.membrane[0]![2]).toBeCloseTo(0, 8);
    expect(balanced.membrane[1]![2]).toBeCloseTo(0, 8);
    expect(balanced.coupling[0]![2]).toBeCloseTo(-62500, 8);
    const symmetric = model(plus, minus, minus, plus).elements[0]!;
    expect(Math.hypot(...symmetric.coupling.flat())).toBeCloseTo(0, 8);
    expect(symmetric.membrane[0]![2]).toBeCloseTo(0, 8);
    expect(symmetric.bending[0]![2]).toBeCloseTo(2500, 8);
  });

  it('recovers off-axis engineering shear, transverse coupling and material-axis stresses', () => {
    const s = model(at(Math.PI / 4));
    // Uniform εxx = 0.002, γxz = 0.004.
    for (const i of [1, 2]) {
      s.displacement[6 * i] = 0.004;
      s.displacement[6 * i + 2] = 0.008;
    }
    const r = shellResponse(s)[0]!,
      face = r.layers[0]!.top;
    expect(face.strain[0]).toBeCloseTo(0.001, 12);
    expect(face.strain[1]).toBeCloseTo(0.001, 12);
    expect(face.strain[2]).toBeCloseTo(-0.002, 12);
    expect(face.stress[0]).toBeCloseTo(3e6, 7);
    expect(face.stress[1]).toBeCloseTo(5e5, 7);
    expect(face.stress[2]).toBeCloseTo(-6e5, 7);
    expect(r.membrane[0]).toBeCloseTo(23500, 8);
    expect(r.membrane[1]).toBeCloseTo(11500, 8);
    expect(r.membrane[2]).toBeCloseTo(12500, 8);
    expect(r.shear[0]).toBeCloseTo(((0.004 * 0.01 * 5) / 6) * 2.5e8, 8);
    expect(r.shear[1]).toBeCloseTo(((0.004 * 0.01 * 5) / 6) * 0.5e8, 8);
    expect(r.layers[0]!.transverseStress[0]).toBeCloseTo(1e6 / Math.sqrt(2), 8);
    expect(r.layers[0]!.transverseStress[1]).toBeCloseTo(-2e6 / (3 * Math.sqrt(2)), 8);
    const quarter = model(at(Math.PI / 2)).elements[0]!;
    expect(quarter.membrane[0]![0]).toBeCloseTo(5e6, 7);
    expect(quarter.membrane[1]![1]).toBeCloseTo(3e7, 7);
  });

  it('uses reciprocal Poisson ratios, rejects indefinite plies and survives JSON round trips', () => {
    const text = serializeContinuum({
      version: 1,
      type: 'shell',
      options: {
        nodes,
        elements: [{ nodes: ids, layers: [{ ...strong, poisson12: 0.3 }] }],
      },
    });
    const s = loadContinuum(text);
    if (s.type !== 'shell') throw Error();
    const a = s.elements[0]!.membrane;
    expect(a[0]![1]! / a[1]![1]!).toBeCloseTo(0.3, 12);
    expect(a[1]![0]! / a[0]![0]!).toBeCloseTo(0.05, 12);
    expect(() => model()).toThrow(/layup/);
    expect(() => model({ ...strong, poisson12: 3 })).toThrow(/poisson/);
    expect(() => model({ ...base, shear23: 0 })).toThrow(/shear23/);
    expect(() => model({ ...base, angle: Infinity })).toThrow(/angle/);
    expect(() => loadContinuum(text.replace('"layers":', '"thickness":0.01,"layers":'))).toThrow(
      /thickness/
    );
  });
});

describe('consistent shell dynamics', () => {
  it('includes eccentric mass in gravitational moments and kinetic energy', () => {
    const s = createShell({
      nodes,
      gravity: [10, 0, 0],
      elements: [{ nodes: ids, layers: [base, strong] }],
    });
    solveShell(s);
    let force = 0,
      moment = 0;
    for (let i = 0; i < 4; i++) {
      force += s.reaction[6 * i]!;
      moment += s.reaction[6 * i + 4]!;
      s.velocity[6 * i] = 2;
      s.velocity[6 * i + 4] = 3;
    }
    // ∫ρ dz = 30, ∫ρ z dz = 0.05, ∫ρ z² dz = 0.001. Area = 2 m².
    expect(force).toBeCloseTo(-600, 10);
    expect(moment).toBeCloseTo(-1, 12);
    expect(shellEnergy(s).kinetic).toBeCloseTo(30 * 4 + 2 * 0.05 * 2 * 3 + 0.001 * 9, 10);
  });

  it('reproduces free fall without spurious spin for a shell with eccentric mass', () => {
    const s = createShell({
      nodes: points.map((position) => ({ position })),
      gravity: [10, 0, -8],
      elements: [{ nodes: ids, layers: [base, strong] }],
    });
    stepShell(s, 0.01);
    expect(s.time).toBe(0.01);
    for (let a = 0; a < 4; a++) {
      expect(s.velocity[6 * a]).toBeCloseTo(0.1, 10);
      expect(s.velocity[6 * a + 2]).toBeCloseTo(-0.08, 10);
      expect(s.displacement[6 * a + 2]).toBeCloseTo(-0.0004, 10);
      expect(Math.hypot(...s.velocity.slice(6 * a + 3, 6 * a + 6))).toBeCloseTo(0, 9);
    }
  });

  it('converges quadratically to a one-degree-of-freedom membrane oscillator', () => {
    // Only corner 2 can move along X. Integrate N², (dN/dX)² and (dN/dY)²
    // on a 2 × 1 m rectangle, including the drilling spin penalty.
    const mass = (base.density * base.thickness * 2) / 9;
    const stiffness = base.thickness * (base.young1 / 6 + (base.shear12 * (1 + 1e-5 / 4) * 2) / 3);
    const omega = Math.sqrt(stiffness / mass);
    const error = (steps: number) => {
      const s = createShell({
        nodes: nodes.map((node, i) =>
          i === 2 ? { ...node, fixed: [false, true, true, true, true, true] } : node
        ),
        elements: [{ nodes: ids, layers: [base] }],
      });
      s.displacement[12] = 0.001;
      for (let i = 0; i < steps; i++) stepShell(s, 1 / (omega * steps));
      return Math.abs(s.displacement[12]! - 0.001 * Math.cos(1));
    };
    expect(error(40) / error(20)).toBeCloseTo(0.25, 3);
  });

  it('preserves undamped energy at midpoint and dissipates energy under backward Euler', () => {
    const s = example();
    solveShell(s);
    s.load.fill(0);
    const total = () => {
      const e = shellEnergy(s);
      return e.kinetic + e.elastic;
    };
    const initial = total();
    for (let i = 0; i < 50; i++) stepShell(s, 0.0002);
    expect(s.time).toBeCloseTo(0.01, 12);
    expect(total()).toBeCloseTo(initial, 8);
    stepShell(s, 0.0002, 'backward-euler');
    expect(total()).toBeLessThan(initial);
    expect(() => stepShell(s, -1)).toThrow();
  });
});
