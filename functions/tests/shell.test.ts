import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createShell,
  loadContinuum,
  shellResponse,
  solveShell,
  type ShellNode,
} from '../src/continuum';

const fixed = [true, true, true, true, true, true];
const element = { nodes: [0, 1, 2, 3], thickness: 0.01, density: 1000, young: 1.2e9, poisson: 0 };
const points = [
  [0, 0, 0],
  [2, 0, 0],
  [2, 1, 0],
  [0, 1, 0],
];

describe('flat MITC4 shells', () => {
  it('recovers constant moment and zero transverse shear on a thin cantilever', () => {
    const s = loadContinuum(
      readFileSync(new URL('../../examples/shell.yaml', import.meta.url), 'utf8'),
      'yaml'
    );
    if (s.type !== 'shell') throw Error();
    solveShell(s);
    const rigidity = (element.young * element.thickness ** 3) / 12;
    expect(s.displacement[8]).toBeCloseTo(-(2 ** 2) / (2 * rigidity), 9);
    expect(s.displacement[10]).toBeCloseTo(2 / rigidity, 9);
    expect(s.reaction[4]! + s.reaction[22]!).toBeCloseTo(-1, 8);
    for (const r of [-1, 0, 1]) {
      const response = shellResponse(s, r, 0)[0]!;
      expect(response.moment[0]).toBeCloseTo(1, 8);
      expect(response.shear[0]).toBeCloseTo(0, 8);
      expect(response.curvature[0]).toBeCloseTo(1 / rigidity, 10);
    }
  });

  it('matches uniaxial membrane traction and free Poisson contraction', () => {
    const load = [600, 0, 0, 0, 0, 0];
    const nodes = [
      { position: points[0]!, fixed },
      { position: points[1]!, load },
      { position: points[2]!, load },
      { position: points[3]!, fixed: [true, false, true, true, true, true] },
    ];
    const s = createShell({ nodes, elements: [{ ...element, poisson: 0.25 }] });
    solveShell(s);
    expect(s.displacement[6]).toBeCloseTo(0.0002, 12);
    expect(s.displacement[13]).toBeCloseTo(-0.000025, 12);
    const response = shellResponse(s)[0]!;
    expect(response.membrane[0]).toBeCloseTo(1200, 8);
    expect(response.membrane[1]).toBeCloseTo(0, 8);
    expect(response.membrane[2]).toBeCloseTo(0, 8);
  });

  it('converges in bending while retaining the transverse shear deflection', () => {
    const t = 0.2,
      force = 100;
    const bending = (force * 2 ** 3) / ((3 * element.young * t ** 3) / 12);
    const shear = (force * 2) / ((((5 / 6) * element.young) / 2) * t);
    const error = (count: number) => {
      const nodes: ShellNode[] = [];
      for (let i = 0; i <= count; i++) {
        for (const y of [0, 1])
          nodes.push({
            position: [(2 * i) / count, y, 0],
            ...(i === 0 ? { fixed } : {}),
            ...(i === count ? { load: [0, 0, force / 2, 0, 0, 0] } : {}),
          });
      }
      const elements = Array.from({ length: count }, (_, i) => ({
        ...element,
        thickness: t,
        nodes: [2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1],
      }));
      const s = createShell({ nodes, elements });
      solveShell(s);
      for (const response of shellResponse(s)) expect(response.shear[0]).toBeCloseTo(force, 7);
      return Math.abs(s.displacement[12 * count + 2]! - (bending + shear));
    };
    const coarse = error(2),
      fine = error(4);
    expect(fine / coarse).toBeCloseTo(0.25, 8);
  });

  it('integrates pressure and gravity and transforms local resultants on a rotated facet', () => {
    const nodes = points.map(([x, y]) => ({ position: [0, x!, y!], fixed }));
    const s = createShell({
      nodes,
      elements: [{ ...element, pressure: 123 }],
      gravity: [0, -10, 0],
    });
    solveShell(s);
    expect(s.reaction[0]).toBeCloseTo(-123 * 0.5, 10);
    expect(s.reaction[1]).toBeCloseTo(50, 10);
    s.displacement[7] = s.displacement[13] = 0.002;
    expect(shellResponse(s)[0]!.membrane[0]).toBeCloseTo(12000, 9);
  });

  it('passes the rigid rotation patch test on a skew facet', () => {
    const nodes = [...points.slice(0, 2), [2.2, 1.3, 0], points[3]!].map((position) => ({
      position,
      fixed,
    }));
    const s = createShell({ nodes, elements: [element] });
    for (const [a, { position }] of nodes.entries()) {
      const x = position[0]!,
        y = position[1]!;
      s.displacement.set([-0.01 * y, 0.01 * x, 0.02 * y - 0.03 * x, 0.02, 0.03, 0.01], 6 * a);
    }
    solveShell(s);
    expect(Math.hypot(...s.reaction)).toBeLessThan(1e-8);
  });

  it('rejects non-coplanar, crossed and invalid shell sections', () => {
    const nodes = points.map((position) => ({ position: [...position] }));
    expect(() => createShell({ nodes, elements: [{ ...element, nodes: [0, 1, 3, 2] }] })).toThrow(
      /convex/
    );
    expect(() => createShell({ nodes, elements: [{ ...element, thickness: 0 }] })).toThrow(
      /thickness/
    );
    nodes[2]!.position[2] = 0.1;
    expect(() => createShell({ nodes, elements: [element] })).toThrow(/coplanar/);
  });
});
