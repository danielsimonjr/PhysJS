import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createPlanarBeam,
  loadContinuum,
  planarBeamResponse,
  serializeContinuum,
  solvePlanarBeam,
  stepPlanarBeam,
  type PlanarBeamOptions,
} from '../src/continuum';

const fixed = [true, true, true];
const section = { young: 1000, area: 1, iz: 0.001, density: 1 };
function cantilever(n: number, length = 1): PlanarBeamOptions {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(length * i) / n, 0],
      fixed: [i === 0, i === 0, i === 0],
    })),
    elements: Array.from({ length: n }, (_, i) => ({ ...section, nodes: [i, i + 1] })),
  };
}

describe('corotational planar beams', () => {
  it('preserves rigid rotations through multiple turns on an oblique frame', () => {
    const positions = [
      [0.2, 0.4],
      [-0.7, 0.5],
      [-0.5, -0.4],
    ];
    const s = createPlanarBeam({
      ...cantilever(2),
      nodes: positions.map((position) => ({ position })),
    });
    for (const theta of [-3.141, 3.2, 4 * Math.PI + 0.1, -12]) {
      const c = Math.cos(theta),
        t = Math.sin(theta);
      for (const [i, p] of positions.entries()) {
        const x = p[0]!,
          y = p[1]!;
        s.displacement.set([3 + (c - 1) * x - t * y, -2 + t * x + (c - 1) * y, theta], 3 * i);
      }
      const r = planarBeamResponse(s);
      expect(r.elastic).toBeLessThan(1e-24);
      expect(Math.hypot(...r.internal)).toBeLessThan(1e-10);
      for (const e of r.elements) expect(e.rotation).toBeCloseTo(theta, 12);
    }
  });

  it('differentiates the energy and all six internal actions on a deformed member', () => {
    for (const shear of [{}, { shearRigidity: 50 }]) {
      const s = createPlanarBeam({
        ...cantilever(1),
        elements: [{ ...section, ...shear, nodes: [0, 1] }],
      });
      const u = new Float64Array([0.1, -0.1, 1.45, -1.2, 0.91, 2.05]);
      const r = planarBeamResponse(s, u);
      const h = 1e-6;
      for (let i = 0; i < 6; i++) {
        const a = u.slice(),
          b = u.slice();
        a[i]! += h;
        b[i]! -= h;
        const plus = planarBeamResponse(s, a),
          minus = planarBeamResponse(s, b);
        expect((plus.elastic - minus.elastic) / (2 * h)).toBeCloseTo(r.internal[i]!, 6);
        for (let j = 0; j < 6; j++) {
          expect((plus.internal[j]! - minus.internal[j]!) / (2 * h)).toBeCloseTo(
            r.tangent[j]![i]!,
            5
          );
          expect(r.tangent[j]![i]).toBeCloseTo(r.tangent[i]![j]!, 10);
        }
      }
      expect(s.displacement).toEqual(new Float64Array(6));
    }
  });

  it('curls into a closed polygon under a pure end moment and unloads', () => {
    const s = loadContinuum(
      readFileSync(new URL('../../examples/planar-beam.yaml', import.meta.url), 'utf8'),
      'yaml'
    );
    if (s.type !== 'planar-beam') throw Error();
    const moment = 2 * Math.PI;
    const report = solvePlanarBeam(s, { steps: 24 });
    expect(report.residual).toBeLessThan(1e-8);
    const r = planarBeamResponse(s);
    expect(r.elastic).toBeCloseTo(moment ** 2 / 2, 9);
    expect(s.reaction[2]).toBeCloseTo(-moment, 9);
    expect(s.displacement[24]).toBeCloseTo(-1, 10);
    expect(s.displacement[25]).toBeCloseTo(0, 10);
    expect(s.displacement[26]).toBeCloseTo(moment, 10);
    for (const [i, e] of r.elements.entries()) {
      expect(e.rotation).toBeCloseTo(((i + 0.5) * moment) / 8, 9);
      expect(e.strain).toBeCloseTo(0, 10);
      expect(e.shearForce).toBeCloseTo(0, 8);
      for (const k of e.curvatures) expect(k).toBeCloseTo(moment, 9);
    }
    s.load.fill(0);
    solvePlanarBeam(s, { steps: 24 });
    expect(Math.hypot(...s.displacement)).toBeLessThan(1e-8);
  });

  it('converges quadratically to the independent extensible elastica solution', () => {
    // SciPy solve_bvp, axial rigidity 1000, bending rigidity 1, length 1, transverse load 3.
    let previous = Infinity;
    for (const n of [4, 8, 16]) {
      const s = createPlanarBeam(cantilever(n));
      s.load[3 * n + 1] = 3;
      solvePlanarBeam(s, { steps: 8 });
      const error = Math.hypot(
        1 + s.displacement[3 * n]! - 0.7463071192983939,
        s.displacement[3 * n + 1]! - 0.6050138318705139,
        s.displacement[3 * n + 2]! - 0.9870742922753535
      );
      expect(error).toBeLessThan(previous / 3.8);
      previous = error;
    }
    expect(previous).toBeLessThan(0.0004);
  });

  it('follows a nonlinear force and moment path with equilibrated support reactions', () => {
    const s = createPlanarBeam(cantilever(16));
    // Targets from an independent boundary value solve. See SOLID_MECHANICS.md.
    for (const [fx, fy, m, x, y, theta] of [
      [0, 3, 0, 0.7463071192983939, 0.6050138318705139, 0.9870742922753535],
      [0, 3, 1, 0.5491070467654983, 0.724739176328552, 1.5556445690129108],
      [-1, 2, -0.5, 0.867567640018159, 0.45929183238896026, 0.6031803524761057],
      [0, 0, 0, 1, 0, 0],
    ] as const) {
      s.load.set([fx, fy, m], 48);
      solvePlanarBeam(s, { steps: 8 });
      const tx = 1 + s.displacement[48]!,
        ty = s.displacement[49]!;
      expect(Math.abs(tx - x)).toBeLessThan(0.0002);
      expect(Math.abs(ty - y)).toBeLessThan(0.0004);
      expect(Math.abs(s.displacement[50]! - theta)).toBeLessThan(0.0007);
      expect(s.reaction[0]).toBeCloseTo(-fx, 8);
      expect(s.reaction[1]).toBeCloseTo(-fy, 8);
      expect(s.reaction[2]).toBeCloseTo(-m - tx * fy + ty * fx, 8);
      const response = planarBeamResponse(s);
      expect(response.elements[0]!.moments[0]).toBeCloseTo(-s.reaction[2]!, 8);
      expect(response.elements[15]!.moments[1]).toBeCloseTo(m, 8);
    }
  });

  it('matches both analytical targets of the five Project Chrono 10 static beam cases', () => {
    // utest_FEA_beams_static.cpp uses 3...7 members and −2...−10 N.
    const L = 0.4,
      E = 20.02e10,
      area = 0.025 * 0.012,
      iz = (0.025 * 0.012 ** 3) / 12;
    const G = 0.38 * E,
      nu = E / (2 * G) - 1;
    const shearRigidity = ((10 * (1 + nu)) / (12 + 11 * nu)) * G * area;
    for (let i = 1; i <= 5; i++) {
      const n = i + 2,
        force = -2 * i;
      const model = cantilever(n, L);
      for (const shear of [{}, { shearRigidity }]) {
        const s = createPlanarBeam({
          ...model,
          elements: model.elements.map(({ nodes }) => ({
            nodes,
            young: E,
            area,
            iz,
            density: 1000,
            ...shear,
          })),
        });
        s.load[3 * n + 1] = force;
        solvePlanarBeam(s);
        const reference =
          force * (L ** 3 / (3 * E * iz) + ('shearRigidity' in shear ? L / shearRigidity : 0));
        expect(Math.abs(s.displacement[3 * n + 1]! / reference - 1)).toBeLessThan(6e-7);
      }
    }
  });
});

describe('beam dynamics and continuation', () => {
  it('balances rotary inertia, the end moment, mass damping and reactions', () => {
    const s = createPlanarBeam({
      nodes: [
        { position: [0, 0], fixed },
        { position: [1, 0], fixed: [true, true, false], load: [0, 0, 3.15] },
      ],
      elements: [{ nodes: [0, 1], area: 10, young: 1, iz: 1, density: 2 }],
      damping: 0.5,
    });
    // J=1, K=4, h=0.2, effective stiffness = 4 + 25 + 2.5.
    stepPlanarBeam(s, 0.2);
    expect(s.time).toBe(0.2);
    expect(s.displacement[5]).toBeCloseTo(0.1, 12);
    expect(s.velocity[5]).toBeCloseTo(0.5, 12);
    expect(s.reaction[2]).toBeCloseTo(0.2, 12);
    expect(s.reaction[1]).toBeCloseTo(0.6, 12);
    s.load.fill(0);
    const energy = () => planarBeamResponse(s).elastic + 0.5 * s.velocity[5]! ** 2;
    for (let i = 0; i < 10; i++) {
      const before = energy();
      stepPlanarBeam(s, 0.1);
      expect(energy()).toBeLessThan(before);
    }
  });

  it('integrates rigid translation under gravity with a point mass', () => {
    const s = createPlanarBeam({
      ...cantilever(1),
      gravity: [2, -9],
      nodes: [{ position: [0, 0], mass: 4, inertia: 2 }, { position: [1, 0] }],
    });
    stepPlanarBeam(s, 0.2, { steps: 2 });
    for (const i of [0, 3]) {
      expect(s.displacement[i]).toBeCloseTo(0.06, 10);
      expect(s.displacement[i + 1]).toBeCloseTo(-0.27, 10);
      expect(s.velocity[i + 2]).toBeCloseTo(0, 10);
    }
  });

  it('rolls back after a collapsed final chord and allows retry with changed targets', () => {
    for (const dynamic of [true, false]) {
      const text = serializeContinuum({
        version: 1,
        type: 'planar-beam',
        options: {
          ...cantilever(1),
          nodes: [
            { position: [0, 0], fixed },
            { position: [1, 0], fixed, prescribed: [-1, 0, 0] },
          ],
        },
      });
      const s = loadContinuum(text);
      if (s.type !== 'planar-beam') throw Error();
      const before = structuredClone(s);
      const run = () =>
        dynamic ? stepPlanarBeam(s, 0.2, { steps: 4 }) : solvePlanarBeam(s, { steps: 4 });
      expect(run).toThrow(/Collapsed/);
      expect(s).toEqual(before);
      s.prescribed[3] = 0.001;
      run();
      expect(s.displacement[3]).toBeCloseTo(0.001, 12);
      expect(s.reaction[0]).toBeCloseTo(-1, 10);
    }
  });

  it('rejects inadmissible data, excessive local angles and nonconverged states', () => {
    const options = cantilever(1);
    for (const change of [{ iz: 0 }, { shearRigidity: -1 }, { nodes: [0, 0] }, { nodes: [0, 2] }]) {
      expect(() =>
        createPlanarBeam({ ...options, elements: [{ ...options.elements[0]!, ...change }] })
      ).toThrow();
    }
    const s = createPlanarBeam(options);
    const u = s.displacement.slice();
    u[5] = Math.PI / 2;
    expect(() => planarBeamResponse(s, u)).toThrow(/rotation/);
    s.load[4] = 1;
    const before = structuredClone(s);
    expect(() => solvePlanarBeam(s, { maxIterations: 1 })).toThrow(/iteration/);
    expect(s).toEqual(before);
    expect(() => stepPlanarBeam(s, -0.1)).toThrow();
  });
});
