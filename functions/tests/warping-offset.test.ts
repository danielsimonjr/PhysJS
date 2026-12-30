import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  createFrame,
  frameSection,
  solveFrame,
  createWarpingFrame,
  createSparseWarpingFrame,
  solveWarpingFrame,
  solveSparseWarpingFrame,
  stepWarpingFrame,
  stepSparseWarpingFrame,
  setWarpingFrameLoads,
  warpingFrameEnergy,
  warpingFrameForces,
  warpingFrameSection,
  loadContinuum,
  serializeContinuum,
  type WarpingLineLoads,
} from '../src/index';

const read = (name: string) =>
  readFileSync(new URL('./fixtures/' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
const native = read('chrono-warping-offset');
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-10) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(tol);
};
const g = [0.5, -2, 1];
const tip = [0.03, -0.01, 0.007, 0.004, -0.003, 0.002];
const controls = { relativeTolerance: 1e-10, absoluteTolerance: 1e-13, maxIterations: 1500 };
function section(row: number[]) {
  return {
    up: [0, 1, 0],
    young: 1000,
    shear: 400,
    density: 1.25,
    area: 0.8,
    iy: 0.001,
    iz: 0.002,
    torsion: 0.003,
    shearRigidity: [8, 12],
    elasticCenter: row.slice(2, 4),
    shearCenter: row.slice(4, 6),
    massCenter: row.slice(6, 8),
  };
}
const xyz = (t: number) => [0.03 - 0.04 * t, -0.04 + 0.05 * t, 0.02 + 0.015 * t];
function span(t: number, s: number) {
  return {
    forceDensity: [xyz(t), xyz(s)],
    loadCenter: [-0.025, 0.045],
    torqueDensity: [0.003 - 0.005 * t, 0.003 - 0.005 * s],
    bimomentDensity: [0.002 + 0.002 * t, 0.002 + 0.002 * s],
  };
}
function model(row: number[], n = 1, L = 1, free = false, loaded = false) {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(L * i) / n, 0, 0],
      fixed: [...Array<boolean>(6).fill(i === 0), i === 0 && !free],
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      ...section(row),
      warpingConstant: 0.00025,
      ...(free && { warpingMass: 0 }),
      ...(loaded && span(i / n, (i + 1) / n)),
    })),
  };
}

// Restrict θ′ at both ends to the chord slope. This congruence recovers
// the 12-coordinate operator of an ordinary member for a linear twist.
function restrict(A: readonly (readonly number[])[], L: number) {
  const b = Array.from({ length: 12 }, (_, i) => {
    const v = new Array<number>(14).fill(0);
    v[i + Math.floor(i / 6)] = 1;
    if (i === 3 || i === 9) v[6] = v[13] = (i === 3 ? -1 : 1) / L;
    return v;
  });
  return b.flatMap((x) =>
    b.map((y) => x.reduce((a, t, i) => a + t * y.reduce((s, r, j) => s + A[i]![j]! * r, 0), 0))
  );
}

it('checks native Chrono 10 free-warping loads and operators, including the shear-center convention', () => {
  expect(native).toHaveLength(36);
  for (const r of native) {
    expect(r).toHaveLength(314);
    const L = r[0]!,
      code = r[1]!;
    const inputs = model(r, 1, L, true);
    const f = createWarpingFrame(inputs);
    f.load.set(tip, 7);
    solveWarpingFrame(f);
    const simple = createFrame({
      nodes: inputs.nodes.map((a) => ({ ...a, fixed: a.fixed.slice(0, 6) })),
      elements: [{ nodes: [0, 1], ...section(r) }],
    });
    simple.load.set(tip, 6);
    solveFrame(simple);
    const K = restrict(f.stiffness, L);
    const M = restrict(f.mass, L);
    close(K, simple.stiffness.flat(), 1e-9);
    close(M, simple.mass.flat(), 1e-13);
    const w = warpingFrameSection(f, 0, 0.35),
      b = frameSection(simple, 0, 0.35);
    for (const k of [
      'force',
      'moment',
      'strain',
      'curvature',
      'rotation',
      'position',
      'displacement',
    ] as const)
      close(w[k], b[k], 1e-12);
    expect(Math.abs(w.bimoment)).toBeLessThan(1e-13);
    if (code === 10) {
      // Native raw S instead of S-C shifts the effective shear center by C.
      expect(f.displacement[10]! - r[311]!).toBeCloseTo(-0.00008 * L, 12);
    } else {
      close(K, r.slice(8, 152), 3e-11);
      close(f.displacement.slice(7, 13), r.slice(-6), 1e-13);
    }
    if (code === 0) close(M, r.slice(152, 296), 1e-13);
    const body = createWarpingFrame({ ...inputs, gravity: g });
    const actual = body.load[3]! + body.load[10]!;
    expect(actual).toBeCloseTo(L * (r[6]! + 2 * r[7]!), 13);
    if (code === 7 && L === 1) {
      expect(r[299]! + r[305]!).toBeCloseTo(-0.00133333333333, 12);
      expect(actual).toBeCloseTo(-0.01, 13);
    }
  }
}, 30000);

it('matches independent restrained operators integrated from native Timoshenko and Euler shapes', () => {
  const operators = read('warping-offset-operators');
  expect(operators).toHaveLength(5);
  for (const r of operators) {
    const L = r[0]!,
      c = r[1]!,
      row = native[c]!;
    const a = createWarpingFrame(model(row, 1, L, false, true));
    const b = createWarpingFrame({ ...model(row, 1, L), gravity: g });
    close(a.stiffness.flat(), r.slice(2, 198), 1e-11);
    close(a.mass.flat(), r.slice(198, 394), 1e-13);
    close(b.load, r.slice(394, 408), 1e-13);
    close(a.load, r.slice(408), 1e-13);
  }
});

it('replays a signed eccentric pulse and release against an independent displacement solve', () => {
  const states = read('warping-offset-trajectory');
  expect(states).toHaveLength(10);
  for (const c of [7, 8]) {
    const options = { ...model(native[c]!, 4, 1, false, true), gravity: g };
    const d = createWarpingFrame(options),
      s = createSparseWarpingFrame(options);
    let step = 0;
    for (const row of states.filter((r) => r[1] === c)) {
      const target = row[2]!;
      if (!target) {
        const a = createWarpingFrame(options),
          b = createSparseWarpingFrame(options);
        solveWarpingFrame(a);
        solveSparseWarpingFrame(b, controls);
        for (const f of [a, b]) close(f.displacement.slice(-7), row.slice(3, 10), 1e-9);
        continue;
      }
      while (step < target) {
        // The reference pulse removes all forces, including gravity.
        if (step === 6) {
          d.load.fill(0);
          s.load.fill(0);
        }
        stepWarpingFrame(d, 0.002);
        stepSparseWarpingFrame(s, 0.002, 'implicit-midpoint', controls);
        step++;
      }
      for (const f of [d, s]) {
        close(f.displacement.slice(-7), row.slice(3, 10), 1e-9);
        close(f.velocity.slice(-7), row.slice(10), 1e-8);
      }
    }
    expect(step).toBe(40);
  }
}, 30000);

it('balances eccentric force and self-weight at every cut and converges to the restrained torsion solution', () => {
  const f = [0.025, 0.04, -0.015],
    P = [-0.025, 0.045],
    s = [-0.01, 0.02],
    m = [0.03, -0.02];
  const arm = (p: number[], v: number[]) => p[0]! * v[2]! - p[1]! * v[1]!;
  const F = g.map((x, i) => x + f[i]!);
  const T = arm(P, f) + arm(m, g);
  const q = T - arm(s, F);
  const GJ = 1.2,
    k = Math.sqrt(GJ / 0.25);
  const exact = (q / GJ) * (0.5 - Math.tanh(k) / k + (1 - 1 / Math.cosh(k)) / (k * k));
  const errs = [4, 8, 16].map((n) => {
    const options = model(native[7]!, n);
    const d = createWarpingFrame({ ...options, gravity: g });
    for (let i = 0; i < n; i++) setWarpingFrameLoads(d, i, { loadCenter: P, forceDensity: [f, f] });
    solveWarpingFrame(d);
    for (let i = 0; i < n; i++)
      for (const t of [0, 0.28, 1]) {
        const r = warpingFrameSection(d, i, t);
        const l = 1 - (i + t) / n;
        close(
          r.equilibratedForce,
          F.map((x) => x * l)
        );
        close(r.equilibratedMoment, [
          T * l,
          l * (m[1]! * g[0]! + P[1]! * f[0]! - 0.5 * l * F[2]!),
          l * (-m[0]! * g[0]! - P[0]! * f[0]! + 0.5 * l * F[1]!),
        ]);
        expect(r.equilibratedTorque).toBeCloseTo(q * l, 10);
        expect(r.moment[0]! - arm(s, r.force)).toBeCloseTo(r.shearCenterTorque, 12);
      }
    expect(d.reaction[3]).toBeCloseTo(-T, 10);
    const root = warpingFrameSection(d, 0, 0);
    close(
      d.reaction.slice(0, 7),
      [...root.equilibratedForce, ...root.equilibratedMoment, root.equilibratedBimoment].map(
        (x) => -x
      )
    );
    return Math.abs(d.displacement[7 * n + 3]! - exact);
  });
  expect(errs[1]! / errs[2]!).toBeGreaterThan(12);
  expect(errs[2]).toBeLessThan(5e-9);
  // Force through S produces no twist. This includes gravity if M = S.
  const o = { ...model(native[9]!), gravity: g };
  const d = createWarpingFrame(o);
  setWarpingFrameLoads(d, 0, { loadCenter: s, forceDensity: [f, f] });
  solveWarpingFrame(d);
  expect(d.displacement[10]).toBeCloseTo(0, 12);
  expect(d.reaction[3]).toBeCloseTo(-arm(s, F), 12);
}, 30000);

it('preserves work, section motion and kinetic energy under a shift of the reference line', () => {
  const dy = 0.05,
    dz = -0.04;
  const offset = (v: number[]) => [v[0]! - dy, v[1]! - dz];
  const move = (v: ArrayLike<number>, a: ArrayLike<number>) => [
    v[0]! + dz * a[1]! - dy * a[2]!,
    v[1]! - dz * a[0]!,
    v[2]! + dy * a[0]!,
  ];
  const o = model(native[7]!),
    e = {
      ...o.elements[0]!,
      ...span(0, 1),
      elasticAngle: 0.5,
      massAngle: -0.2,
      iyz: 0.0001,
      shearCoupling: 0.3,
      massProduct: -0.0001,
    };
  const a = createWarpingFrame({ ...o, gravity: g, elements: [e] });
  const b = createWarpingFrame({
    gravity: g,
    nodes: o.nodes.map((n) => ({ ...n, position: [n.position[0]!, dy, dz] })),
    elements: [
      {
        ...e,
        shearCenter: offset(e.shearCenter),
        elasticCenter: offset(e.elasticCenter),
        massCenter: offset(e.massCenter),
        loadCenter: offset(e.loadCenter),
      },
    ],
  });
  const compare = () => {
    for (const key of ['velocity', 'displacement'] as const) {
      const z = a[key].slice(7);
      close(b[key].slice(7), [...move(z, z.slice(3)), ...z.slice(3)]);
    }
    const E = warpingFrameEnergy(a),
      G = warpingFrameEnergy(b);
    close([E.elastic, E.kinetic], [G.elastic, G.kinetic]);
    const j = warpingFrameSection(a, 0, 0.44, 0.02),
      k = warpingFrameSection(b, 0, 0.44, 0.02);
    close(k.displacement, move(j.displacement, j.rotation));
    close(k.strain, move(j.strain, j.curvature));
    close(k.force, j.force);
    close(k.rotation, j.rotation);
    close(
      [k.shearCenterTorque, k.elasticDensity, k.bimoment, k.warpingStress],
      [j.shearCenterTorque, j.elasticDensity, j.bimoment, j.warpingStress]
    );
  };
  solveWarpingFrame(a);
  solveWarpingFrame(b);
  compare();
  for (const f of [a, b]) {
    setWarpingFrameLoads(f, 0, {});
    stepWarpingFrame(f, 0.005);
  }
  compare();
});

it('integrates pure spin at the mass center independently of S, even with no shear flexibility', () => {
  const options = model(native[7]!);
  const { shearRigidity: _r, elasticCenter: _c, ...e } = options.elements[0]!;
  for (const shearCenter of [
    [0, 0],
    [0.03, -0.02],
    [0.19, 0.24],
  ]) {
    const s = createSparseWarpingFrame({ ...options, elements: [{ ...e, shearCenter }] });
    const rx = 3;
    for (const i of [0, 7]) s.velocity.set([0, 0.4, -0.6, rx, 0, 0, 0], i);
    const speed2 = (0.4 + 0.02 * rx) ** 2 + (-0.6 + 0.03 * rx) ** 2;
    expect(warpingFrameEnergy(s).kinetic).toBeCloseTo(0.5 * (speed2 + 0.00375 * rx ** 2), 13);
  }
});

it('stages live sectorial load changes and round-trips offset descriptors in dense and sparse scenarios', () => {
  const o = model(native[7]!);
  const element = o.elements[0]!;
  const line = span(0, 1),
    omega = -0.06;
  const loads = { ...line, loadSectorialCoordinate: omega };
  const options = {
    ...o,
    gravity: g,
    elements: [{ ...element, ...loads }],
    nodes: o.nodes.map((n, i) => ({ ...n, position: [0, i, 0], load: [0, 0, 0.01, 0, 0, 0, 0] })),
  };
  options.elements[0]!.up = [0, 0, 1];
  const equivalent = createWarpingFrame({
    ...options,
    elements: [
      {
        ...options.elements[0]!,
        loadSectorialCoordinate: 0,
        bimomentDensity: line.bimomentDensity.map((p, i) => p - omega * line.forceDensity[i]![0]!),
      },
    ],
  });
  const blank = createWarpingFrame({ ...options, elements: [{ ...element, up: [0, 0, 1] }] });
  for (const type of ['warping-frame', 'sparse-warping-frame'] as const)
    for (const fmt of ['json', 'yaml'] as const) {
      const a = loadContinuum(serializeContinuum({ version: 1, type, options }, fmt), fmt);
      if (a.type !== type) throw Error(a.type);
      close(a.load, equivalent.load, 1e-14);
      if (a.type === 'warping-frame') stepWarpingFrame(a, 0.001);
      else stepSparseWarpingFrame(a, 0.001, 'implicit-midpoint', controls);
      const v = a.velocity.slice();
      setWarpingFrameLoads(a, 0, {});
      close(a.load, blank.load, 1e-14);
      close(a.velocity, v, 1e-14);
      setWarpingFrameLoads(a, 0, loads);
      close(a.load, equivalent.load, 1e-14);
      const saved = structuredClone(a);
      for (const invalid of [
        { loadCenter: [1] },
        { forceDensity: [] },
        {
          forceDensity: [
            [1, 1],
            [1, 1, 1],
          ],
        },
        { loadSectorialCoordinate: Infinity },
        {
          ...loads,
          forceDensity: [
            [1e300, 0, 0],
            [0, 0, 0],
          ],
          loadSectorialCoordinate: 1e300,
        },
        { ...loads, unknown: 1 },
      ])
        expect(() => setWarpingFrameLoads(a, 0, invalid as WarpingLineLoads)).toThrow();
      expect(() => setWarpingFrameLoads(a, 1, {})).toThrow();
      expect(a.load).toEqual(saved.load);
      expect(warpingFrameForces(a)).toEqual(warpingFrameForces(saved));
    }
});

it('projects local forces even on the original Euler beam without other profile options', () => {
  const o = model(native[0]!);
  const {
    massCenter: _m,
    shearCenter: _s,
    elasticCenter: _c,
    shearRigidity: _r,
    ...e
  } = o.elements[0]!;
  const d = createWarpingFrame({ ...o, elements: [e] });
  const f = [0, 1, -2];
  setWarpingFrameLoads(d, 0, { forceDensity: [f, f] });
  close(d.load, [0, 0.5, -1, 0, 1 / 6, 1 / 12, 0, 0, 0.5, -1, 0, -1 / 6, -1 / 12, 0]);
});
