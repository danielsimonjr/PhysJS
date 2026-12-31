import { describe, expect, it } from 'bun:test';
import {
  createWagnerFrame,
  createSparseWagnerFrame,
  createSparseWarpingFrame,
  solveWagnerFrame,
  solveSparseWagnerFrame,
  stepWagnerFrame,
  stepSparseWagnerFrame,
  wagnerFrameResponse,
  sparseWagnerFrameResponse,
  wagnerFrameEnergy,
  wagnerFrameSection,
  wagnerFrameForces,
  setWagnerFrameLoads,
  serializeContinuum,
  loadContinuum,
  type WagnerBeamElement,
  type WagnerFrameOptions,
} from '../src/index';

const exact = { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 };
const sparse = {
  ...exact,
  linear: { relativeTolerance: 1e-11, absoluteTolerance: 1e-13, maxRefinements: 3 },
};

function close(u: ArrayLike<number>, v: ArrayLike<number>, eps = 1e-10) {
  expect(u.length).toBe(v.length);
  expect(Math.max(...Array.from(u, (x, i) => Math.abs(x - v[i]!)))).toBeLessThan(eps);
}

/**
 * Exact numerical integration over a union of axis-aligned rectangles [y0,y1] x [z0,z1]
 * in node-line coordinates to produce physically exact section properties and fiber integrals.
 */
interface Rect {
  readonly y0: number;
  readonly y1: number;
  readonly z0: number;
  readonly z1: number;
}

function sectionProperties(rects: readonly Rect[], shearCenter: readonly [number, number], n = 80) {
  let area = 0;
  let my = 0;
  let mz = 0;
  for (const r of rects) {
    const a = (r.y1 - r.y0) * (r.z1 - r.z0);
    area += a;
    my += a * 0.5 * (r.y0 + r.y1);
    mz += a * 0.5 * (r.z0 + r.z1);
  }
  const cy = my / area;
  const cz = mz / area;
  const [sy, sz] = shearCenter;

  let iy = 0;
  let iz = 0;
  let iyz = 0;
  let iy3 = 0;
  let iz3 = 0;
  let ipS = 0;
  let i4S = 0;

  for (const r of rects) {
    const dy = (r.y1 - r.y0) / n;
    const dz = (r.z1 - r.z0) / n;
    const dA = dy * dz;
    for (let i = 0; i < n; i++) {
      const y = r.y0 + (i + 0.5) * dy;
      const yb = y - cy;
      const ys = y - sy;
      for (let j = 0; j < n; j++) {
        const z = r.z0 + (j + 0.5) * dz;
        const zb = z - cz;
        const zs = z - sz;
        const r2C = yb * yb + zb * zb;
        const r2S = ys * ys + zs * zs;
        iy += zb * zb * dA;
        iz += yb * yb * dA;
        iyz += yb * zb * dA;
        iy3 += yb * r2C * dA;
        iz3 += zb * r2C * dA;
        ipS += r2S * dA;
        i4S += r2S * r2S * dA;
      }
    }
  }
  return {
    area,
    elasticCenter: [cy, cz] as [number, number],
    shearCenter: [sy, sz] as [number, number],
    iy,
    iz,
    iyz,
    polarThirdMoment: [iy3, iz3] as [number, number],
    ipS,
    polarFourthMoment: i4S,
  };
}

function integrateFiberResultants(
  rects: readonly Rect[],
  props: ReturnType<typeof sectionProperties>,
  E: number,
  GJ: number,
  e0: number,
  ky: number,
  kz: number,
  k: number,
  n = 80
) {
  const [cy, cz] = props.elasticCenter;
  const [sy, sz] = props.shearCenter;
  let energy = 0.5 * GJ * k * k;
  let intSig = 0;
  let myC = 0;
  let mzC = 0;
  let wagnerTorque = 0;
  for (const r of rects) {
    const dy = (r.y1 - r.y0) / n;
    const dz = (r.z1 - r.z0) / n;
    const dA = dy * dz;
    for (let i = 0; i < n; i++) {
      const y = r.y0 + (i + 0.5) * dy;
      const yb = y - cy;
      const ys = y - sy;
      for (let j = 0; j < n; j++) {
        const z = r.z0 + (j + 0.5) * dz;
        const zb = z - cz;
        const zs = z - sz;
        const r2S = ys * ys + zs * zs;
        const eps = e0 + 0.5 * e0 * e0 + zb * ky - yb * kz + 0.5 * r2S * k * k;
        const sig = E * eps;
        energy += 0.5 * sig * eps * dA;
        intSig += sig * dA;
        myC += zb * sig * dA;
        mzC -= yb * sig * dA;
        wagnerTorque += r2S * k * sig * dA;
      }
    }
  }
  const N = (1 + e0) * intSig;
  const myLine = myC + cz * N;
  const mzLine = mzC - cy * N;
  return { energy, N, myLine, mzLine, wagnerTorque, shearCenterTorque: GJ * k + wagnerTorque };
}

describe('eccentric and asymmetric nonlinear Wagner warping', () => {
  // Strongly monosymmetric T-section: wide top flange (z in [0.03, 0.05], y in [-0.08, 0.08])
  // and deep thin web (y in [-0.005, 0.005], z in [-0.10, 0.03]).
  // Node line at (0, 0); shear center S at web-flange intersection (0, 0.04).
  const tRects: Rect[] = [
    { y0: -0.08, y1: 0.08, z0: 0.03, z1: 0.05 },
    { y0: -0.005, y1: 0.005, z0: -0.1, z1: 0.03 },
  ];
  const tProps = sectionProperties(tRects, [0, 0.04]);

  it('matches direct 2D cross-section fiber integration for an eccentric T-section under combined stretch, bending, and twist', () => {
    const E = 2e5;
    const G = 8e4;
    const J = 1.2e-6;
    const L = 0.8;
    const elem: WagnerBeamElement = {
      nodes: [0, 1],
      up: [0, 1, 0],
      young: E,
      shear: G,
      density: 100,
      area: tProps.area,
      iy: tProps.iy,
      iz: tProps.iz,
      torsion: J,
      warpingConstant: 1e-12,
      warpingMass: 0,
      shearRigidity: [1e9, 1e9],
      elasticCenter: tProps.elasticCenter,
      shearCenter: tProps.shearCenter,
      massCenter: tProps.elasticCenter,
      polarThirdMoment: tProps.polarThirdMoment,
      polarFourthMoment: tProps.polarFourthMoment,
    };
    const model = createWagnerFrame({
      nodes: [{ position: [0, 0, 0] }, { position: [L, 0, 0] }],
      elements: [elem],
    });

    const e0 = 0.015;
    const ky = 0.08;
    const kz = -0.05;
    const k = 1.6;
    const [cy, cz] = tProps.elasticCenter;
    const [sy, sz] = tProps.shearCenter;

    // Construct exact uniform-curvature, uniform-twist, uniform-centroidal-strain displacement state
    // At x = 0: u = 0, v = 0, w = 0, theta = 0, beta = 0, gamma = 0, theta' = k
    // At x = L:
    //   theta = k * L, theta' = k
    //   beta = ky * L, gamma = kz * L
    //   vS = 0.5 * kz * L^2 => v = vS + sz * theta
    //   wS = -0.5 * ky * L^2 => w = wS - sy * theta
    //   uC = e0 * L => u = uC - cz * beta + cy * gamma
    const thetaB = k * L;
    const betaB = ky * L;
    const gammaB = kz * L;
    const uB = e0 * L - cz * betaB + cy * gammaB;
    const vB = 0.5 * kz * L * L + sz * thetaB;
    const wB = -0.5 * ky * L * L - sy * thetaB;
    model.displacement.set([0, 0, 0, 0, 0, 0, k, uB, vB, wB, thetaB, betaB, gammaB, k]);

    const cut = wagnerFrameSection(model, 0, 0.5);
    const ref = integrateFiberResultants(tRects, tProps, E, G * J, e0, ky, kz, k);

    expect(cut.axialGreenStrain).toBeCloseTo(e0 + 0.5 * e0 * e0, 11);
    expect(cut.force[0]).toBeCloseTo(ref.N, 6);
    expect(cut.moment[1]).toBeCloseTo(ref.myLine, 6);
    expect(cut.moment[2]).toBeCloseTo(ref.mzLine, 6);
    expect(cut.wagnerTorque).toBeCloseTo(ref.wagnerTorque, 7);
    expect(cut.shearCenterTorque).toBeCloseTo(ref.shearCenterTorque, 7);
    expect(cut.elasticDensity).toBeCloseTo(ref.energy, 7);
    expect(wagnerFrameEnergy(model).elastic).toBeCloseTo(L * ref.energy, 6);
  });

  it('produces asymmetric Wagner bending-induced torsional stiffening/softening and twist-induced bending', () => {
    const E = 2e5;
    const G = 8e4;
    const J = 2e-6;
    const L = 1.0;
    const makeModel = (n: number): WagnerFrameOptions => ({
      nodes: Array.from({ length: n + 1 }, (_, i) => ({
        position: [(i * L) / n, 0, 0],
        fixed: [!i, !i, !i, !i, !i, !i, false],
      })),
      elements: Array.from({ length: n }, (_, i) => ({
        nodes: [i, i + 1],
        up: [0, 1, 0],
        young: E,
        shear: G,
        density: 100,
        area: tProps.area,
        iy: tProps.iy,
        iz: tProps.iz,
        torsion: J,
        warpingConstant: 1e-12,
        warpingMass: 0,
        shearRigidity: [1e9, 1e9],
        elasticCenter: tProps.elasticCenter,
        shearCenter: tProps.shearCenter,
        massCenter: tProps.elasticCenter,
        polarThirdMoment: tProps.polarThirdMoment,
        polarFourthMoment: tProps.polarFourthMoment,
      })),
    });

    // 1. Bending-induced torsional stiffening vs softening under opposite tip moments +-My
    const My = 1.0;
    const Tsmall = 1e-4;
    const sPos = createWagnerFrame(makeModel(1));
    sPos.load[7 + 4] = My;
    sPos.load[7 + 3] = Tsmall;
    solveWagnerFrame(sPos, { ...exact, steps: 2 });

    const sNeg = createWagnerFrame(makeModel(1));
    sNeg.load[7 + 4] = -My;
    sNeg.load[7 + 3] = Tsmall;
    solveWagnerFrame(sNeg, { ...exact, steps: 2 });

    // Analytical monosymmetry Wagner parameter: beta_y = Rz / Iy
    const sz = tProps.shearCenter[1] - tProps.elasticCenter[1];
    const Rz = tProps.polarThirdMoment[1] - 2 * sz * tProps.iy;
    const betaY = Rz / tProps.iy;
    expect(Math.abs(My * betaY)).toBeGreaterThan(0.02 * G * J);
    const kPos = sPos.displacement[7 + 3]! / L;
    const kNeg = sNeg.displacement[7 + 3]! / L;
    expect(kPos).toBeCloseTo(Tsmall / (G * J + My * betaY), 7);
    expect(kNeg).toBeCloseTo(Tsmall / (G * J - My * betaY), 7);
    // Opposite moments must shift torsional stiffness in opposite directions
    expect(Math.sign(kPos - Tsmall / (G * J))).toBe(-Math.sign(kNeg - Tsmall / (G * J)));

    // 2. Pure torque induces nonlinear bending curvature kappa_y = -0.5 * (Rz / Iy) * k^2
    const sTwist = createWagnerFrame(makeModel(1));
    sTwist.load[7 + 3] = 0.8;
    solveWagnerFrame(sTwist, { ...exact, steps: 4 });
    const kTwist = sTwist.displacement[7 + 3]! / L;
    const kappaY = sTwist.displacement[7 + 4]! / L;
    expect(Math.abs(kappaY)).toBeGreaterThan(1e-3);
    expect(kappaY).toBeCloseTo(-0.5 * betaY * kTwist * kTwist, 7);
    // Tip deflection wS = -0.5 * kappaY * L^2 => w_line = wS - sy * theta (sy = 0)
    expect(sTwist.displacement[7 + 2]).toBeCloseTo(-0.5 * kappaY * L * L, 7);
  });

  it('differentiates energy and coupled tangent exactly across all 14 world DOFs with offsets, rotation, iyz, polarThirdMoment, wagnerSectorialMoment, and endWarping', () => {
    const elem: WagnerBeamElement = {
      nodes: [0, 1],
      up: [0.2, 0.9, 0.3],
      young: 1200,
      shear: 450,
      density: 2.5,
      area: 0.6,
      iy: 0.004,
      iz: 0.007,
      iyz: 0.0012,
      torsion: 0.005,
      warpingConstant: 0.0006,
      shearRigidity: [18, 22],
      shearCoupling: 2.5,
      elasticCenter: [0.015, -0.022],
      shearCenter: [-0.018, 0.027],
      massCenter: [0.025, -0.014],
      elasticAngle: 0.35,
      massAngle: -0.25,
      massInertia: [0.011, 0.016],
      massProduct: 0.002,
      polarThirdMoment: [0.00018, -0.00024],
      wagnerSectorialMoment: 0.00004,
      polarFourthMoment: 0.0025,
      endWarping: { modeScale: 0.85, warpingConstant: 0.0005, warpingMass: 0.0012 },
    };
    const opts: WagnerFrameOptions = {
      nodes: [{ position: [0.1, -0.2, 0.3] }, { position: [0.9, 0.5, -0.1] }],
      elements: [elem],
    };
    const d = createWagnerFrame(opts);
    const s = createSparseWagnerFrame(opts);

    // At u = 0, tangent must equal the exact linear eccentric warping frame stiffness
    const {
      polarFourthMoment: _i4,
      polarThirdMoment: _i3,
      wagnerSectorialMoment: _rw,
      ...linElem
    } = elem;
    const lin = createSparseWarpingFrame({ ...opts, elements: [linElem] });
    const rest = sparseWagnerFrameResponse(s);
    close(lin.stiffness.data, rest.tangent.data, 1e-12);
    close(lin.mass.data, s.mass.data, 1e-12);

    // Arbitrary finite 14-DOF displacement vector
    const u = Float64Array.from([
      0.012, -0.018, 0.015, 0.14, 0.19, -0.11, 0.42, 0.095, 0.032, -0.044, 0.71, 0.48, -0.27, 1.35,
    ]);
    const p = wagnerFrameResponse(d, u);
    const q = sparseWagnerFrameResponse(s, u);
    close(p.internal, q.internal, 1e-11);

    const h = 1e-6;
    for (let j = 0; j < u.length; j++) {
      const at = (delta: number) =>
        wagnerFrameResponse(
          d,
          u.map((v, i) => (i === j ? v + delta : v))
        );
      const plus = at(h);
      const minus = at(-h);
      const col = p.tangent.map((row) => row[j]!);
      close(col, p.tangent[j]!, 1e-11);
      close(
        col,
        col.map((_, k) => q.tangent.get(k, j)),
        1e-11
      );
      close(
        col,
        plus.internal.map((v, i) => (v - minus.internal[i]!) / (2 * h)),
        5e-7
      );
      expect((plus.elastic - minus.elastic) / (2 * h)).toBeCloseTo(p.internal[j]!, 6);
    }
  });

  it('equilibrates eccentric line loads, gravity, bimoment and prescribed stretch in static cuts and round-trips JSON/YAML', () => {
    const elem: WagnerBeamElement = {
      nodes: [0, 1],
      up: [0, 1, 0],
      young: 1500,
      shear: 600,
      density: 2,
      area: 0.5,
      iy: 0.004,
      iz: 0.006,
      iyz: 0.0008,
      torsion: 0.005,
      warpingConstant: 0.0005,
      shearRigidity: [20, 25],
      elasticCenter: [0.012, -0.016],
      shearCenter: [-0.015, 0.02],
      massCenter: [0.02, -0.01],
      elasticAngle: 0.2,
      polarThirdMoment: [0.00012, -0.00015],
      wagnerSectorialMoment: 0.00002,
      polarFourthMoment: 0.002,
    };
    const opts: WagnerFrameOptions = {
      gravity: [0.3, -1.5, 0.8],
      nodes: [
        { position: [0, 0, 0], fixed: [true, true, true, true, true, true, true] },
        {
          position: [1, 0, 0],
          fixed: [true, false, false, false, false, false, false],
          prescribed: [0.04, 0, 0, 0, 0, 0, 0],
          load: [0, 0.15, -0.1, 1.4, 0.08, -0.06, 0.12],
        },
      ],
      elements: [elem],
    };

    const s = createWagnerFrame(opts);
    setWagnerFrameLoads(s, 0, {
      forceDensity: [
        [0.05, -0.08, 0.04],
        [-0.02, 0.03, 0.06],
      ],
      loadCenter: [-0.02, 0.03],
      torqueDensity: [0.1, 0.18],
      bimomentDensity: [0.08, -0.05],
    });
    const rep = solveWagnerFrame(s, { ...exact, steps: 4 });
    expect(rep.residual).toBeLessThan(1e-9);

    const f = wagnerFrameForces(s)[0]!;
    const left = wagnerFrameSection(s, 0, 0);
    const right = wagnerFrameSection(s, 0, 1);
    close(left.equilibratedForce, [-f[0]!, -f[1]!, -f[2]!], 1e-9);
    close(right.equilibratedForce, [f[7]!, f[8]!, f[9]!], 1e-9);
    // Equilibrated torsional moment includes +bimomentDensity(x) per (T - p)' = -q
    close(left.equilibratedMoment, [-f[3]! + 0.08, -f[4]!, -f[5]!], 1e-9);
    close(right.equilibratedMoment, [f[10]! - 0.05, f[11]!, f[12]!], 1e-9);
    expect(left.equilibratedBimoment).toBeCloseTo(-f[6]!, 9);
    expect(right.equilibratedBimoment).toBeCloseTo(f[13]!, 9);

    // JSON & YAML round-trip + sparse transient dynamics match dense
    for (const format of ['json', 'yaml'] as const) {
      const loaded = loadContinuum(
        serializeContinuum({ version: 1, type: 'sparse-wagner-frame', options: opts }, format),
        format
      );
      if (loaded.type !== 'sparse-wagner-frame') throw new Error('Expected sparse-wagner-frame');
      const dRef = createWagnerFrame(opts);
      solveWagnerFrame(dRef, { ...exact, steps: 3 });
      solveSparseWagnerFrame(loaded, { ...sparse, steps: 3 });
      close(loaded.displacement, dRef.displacement, 1e-9);
      close(loaded.reaction, dRef.reaction, 1e-8);

      // Release tip loads and step dynamics
      dRef.load.fill(0);
      loaded.load.fill(0);
      stepWagnerFrame(dRef, 0.01, { ...exact, steps: 2 });
      stepSparseWagnerFrame(loaded, 0.01, { ...sparse, steps: 2 });
      close(loaded.displacement, dRef.displacement, 1e-9);
      close(loaded.velocity, dRef.velocity, 1e-8);
    }
  });

  it('enforces the exact eccentric Cauchy-Schwarz lower bound for polarFourthMoment', () => {
    const baseElem: WagnerBeamElement = {
      nodes: [0, 1],
      up: [0, 1, 0],
      young: 1000,
      shear: 400,
      density: 2,
      area: 0.5,
      iy: 0.004,
      iz: 0.006,
      torsion: 0.005,
      warpingConstant: 0.0005,
      shearRigidity: [20, 20],
      elasticCenter: [0, 0],
      shearCenter: [0.05, -0.04],
      polarThirdMoment: [0.0002, -0.0001],
      wagnerSectorialMoment: 0.00005,
      polarFourthMoment: 0.01,
    };
    const opts: WagnerFrameOptions = {
      nodes: [{ position: [0, 0, 0] }, { position: [1, 0, 0] }],
      elements: [baseElem],
    };
    expect(() => createWagnerFrame(opts)).not.toThrow();

    // Compute exact minimum I4 about S: (IpS)^2 / A + Ry^2/Iz + Rz^2/Iy + Rw^2/Cw
    const sy = 0.05;
    const sz = -0.04;
    const ipS = 0.004 + 0.006 + 0.5 * (sy * sy + sz * sz);
    const Ry = 0.0002 - 2 * sy * 0.006;
    const Rz = -0.0001 - 2 * sz * 0.004;
    const minI4 = (ipS * ipS) / 0.5 + (Ry * Ry) / 0.006 + (Rz * Rz) / 0.004 + 0.00005 ** 2 / 0.0005;

    // Below eccentric bound must throw, even though it is well above centered (iy+iz)^2 / area = 0.0002
    expect(() =>
      createWagnerFrame({
        ...opts,
        elements: [{ ...baseElem, polarFourthMoment: minI4 * 0.99 }],
      })
    ).toThrow(/polarFourthMoment/);

    // At bound + tiny margin must succeed
    expect(() =>
      createWagnerFrame({
        ...opts,
        elements: [{ ...baseElem, polarFourthMoment: minI4 * 1.0001 }],
      })
    ).not.toThrow();

    // When endWarping.young < beam.young, end-B warping rigidity is reduced by endYoung / young
    const endYoung = 250;
    const endMinI4 =
      (ipS * ipS) / 0.5 +
      (Ry * Ry) / 0.006 +
      (Rz * Rz) / 0.004 +
      0.00005 ** 2 / ((endYoung / 1000) * 0.0005);
    const endWarping = {
      young: endYoung,
      warpingConstant: 0.0005,
    };
    expect(() =>
      createWagnerFrame({
        ...opts,
        elements: [{ ...baseElem, endWarping, polarFourthMoment: (minI4 + endMinI4) * 0.5 }],
      })
    ).toThrow(/polarFourthMoment/);
    expect(() =>
      createWagnerFrame({
        ...opts,
        elements: [{ ...baseElem, endWarping, polarFourthMoment: endMinI4 * 1.0001 }],
      })
    ).not.toThrow();

    // Invalid polarThirdMoment / wagnerSectorialMoment must throw
    expect(() =>
      createWagnerFrame({
        ...opts,
        elements: [{ ...baseElem, polarThirdMoment: [NaN, 0] }],
      })
    ).toThrow();
    expect(() =>
      createWagnerFrame({
        ...opts,
        elements: [{ ...baseElem, wagnerSectorialMoment: Infinity }],
      })
    ).toThrow();
  });
});
