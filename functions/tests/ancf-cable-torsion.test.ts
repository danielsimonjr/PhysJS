import { describe, expect, it } from 'bun:test';
import {
  addBody,
  ancfCableFrameReactions,
  ancfCableHingeReactions,
  ancfCablePointTorque,
  ancfCableResponse,
  ancfCableSection,
  ancfCableSpringForces,
  createAncfCable,
  createAncfCableFrameCoupling,
  createSparseAncfCable,
  createWorld,
  loadContinuum,
  restoreAncfCableCoupling,
  serializeContinuum,
  setAncfCableFrames,
  snapshotAncfCableCoupling,
  solveAncfCable,
  solveSparseAncfCable,
  sparseAncfCableResponse,
  stepAdaptive,
  stepAncfCable,
  stepCoupledAncfCable,
  stepSparseAncfCable,
  type AncfCableOptions,
  type ContinuumScenario,
} from '../src/index';

function straightCableOptions(
  segments: number,
  length: number,
  opts: {
    young?: number;
    shear?: number;
    area?: number;
    inertia?: number;
    torsion?: number;
    polarInertia?: number;
    density?: number;
    alphaDamp?: number;
    torsionDamp?: number;
    damping?: number;
    lineTorque?: number;
    reference?: 'straight' | 'initial-strain' | 'chrono-10';
    twistAt?: (x: number) => number;
    rotaryInertiaAt?: (i: number) => number;
    fixRoot?: boolean;
  } = {}
): AncfCableOptions {
  const {
    young = 2e7,
    shear = 8e6,
    area = 1e-4,
    inertia = 2e-9,
    torsion,
    polarInertia,
    density = 1200,
    alphaDamp = 0,
    torsionDamp,
    damping = 0,
    lineTorque,
    reference = 'straight',
    twistAt,
    rotaryInertiaAt,
    fixRoot = true,
  } = opts;
  const h = length / segments;
  const nodes = Array.from({ length: segments + 1 }, (_, i) => {
    const x = i * h;
    return {
      position: [x, 0, 0],
      slope: [1, 0, 0],
      ...(twistAt !== undefined && { twist: twistAt(x) }),
      ...(rotaryInertiaAt !== undefined && { rotaryInertia: rotaryInertiaAt(i) }),
      ...(fixRoot && i === 0 && { fixed: [true, true, true, true, true, true, true] }),
    };
  });
  const elements = Array.from({ length: segments }, (_, i) => ({
    nodes: [i, i + 1],
    young,
    shear,
    area,
    inertia,
    ...(torsion !== undefined && { torsion }),
    ...(polarInertia !== undefined && { polarInertia }),
    density,
    ...(alphaDamp > 0 && { alphaDamp }),
    ...(torsionDamp !== undefined && { torsionDamp }),
    ...(lineTorque !== undefined && { lineTorque }),
    reference,
  }));
  return { nodes, elements, ...(damping > 0 && { damping }) };
}

describe('ANCF cable torsion (optional 7th twist DOF)', () => {
  it('preserves exact 6-DOF layout when torsion fields are omitted and reports dofsPerNode === 6', () => {
    const dense = createAncfCable({
      nodes: [
        { position: [0, 0, 0], slope: [1, 0, 0], fixed: [true, true, true, true, true, true] },
        { position: [1, 0, 0], slope: [1, 0, 0] },
      ],
      elements: [{ nodes: [0, 1], young: 1e7, area: 1e-4, inertia: 1e-9, density: 1000 }],
    });
    const sparse = createSparseAncfCable({
      nodes: [
        { position: [0, 0, 0], slope: [1, 0, 0], fixed: [true, true, true, true, true, true] },
        { position: [1, 0, 0], slope: [1, 0, 0] },
      ],
      elements: [{ nodes: [0, 1], young: 1e7, area: 1e-4, inertia: 1e-9, density: 1000 }],
    });
    expect(dense.dofsPerNode).toBe(6);
    expect(sparse.dofsPerNode).toBe(6);
    expect(dense.rest.length).toBe(12);
    expect(sparse.rest.length).toBe(12);
    const resp = ancfCableResponse(dense);
    expect(resp.torsion).toBe(0);
    const sec = ancfCableSection(dense, 0, 0.5);
    expect(sec.twist).toBe(0);
    expect(sec.twistRate).toBe(0);
    expect(sec.torsionStrain).toBe(0);
    expect(sec.torsionalMoment).toBe(0);
    expect(() => ancfCablePointTorque(dense, 0, 0.5, 1)).toThrow(/torsion|twist|7/i);
  });

  it('recovers exact analytical static twist under tip torque, distributed lineTorque, and interior point torque (dense and sparse)', () => {
    const L = 2;
    const G = 8e6;
    const I = 2e-9;
    const J = 2 * I; // default circular torsion constant
    const GJ = G * J;
    const T = 0.05; // N m

    for (const segments of [1, 4]) {
      const base = straightCableOptions(segments, L, { shear: G, inertia: I });
      for (const create of [createAncfCable, createSparseAncfCable]) {
        const cable = create(base);
        expect(cable.dofsPerNode).toBe(7);
        expect(cable.rest.length).toBe(7 * (segments + 1));
        cable.load[7 * segments + 6] = T;
        if (cable.type === 'ancf-cable') solveAncfCable(cable);
        else solveSparseAncfCable(cable);

        const expectedTip = (T * L) / GJ;
        for (let i = 0; i <= segments; i++) {
          const x = (i * L) / segments;
          expect(cable.displacement[7 * i + 6]).toBeCloseTo((T * x) / GJ, 10);
        }
        expect(cable.reaction[6]).toBeCloseTo(-T, 10);

        const resp =
          cable.type === 'ancf-cable' ? ancfCableResponse(cable) : sparseAncfCableResponse(cable);
        expect(resp.torsion).toBeCloseTo(0.5 * T * expectedTip, 10);
        expect(resp.strainEnergy).toBeCloseTo(resp.torsion, 10);
        const sec = ancfCableSection(cable, segments - 1, 0.5);
        expect(sec.torsionalMoment).toBeCloseTo(T, 10);
        expect(sec.torsionStrain).toBeCloseTo(T / GJ, 10);
      }
    }

    // Distributed axial torque lineTorque = m_t: exact quadratic twist theta(x) = m_t/(GJ)*(L*x - x^2/2)
    const mt = 0.03;
    const N = 8;
    const distOpts = straightCableOptions(N, L, { shear: G, inertia: I, lineTorque: mt });
    for (const create of [createAncfCable, createSparseAncfCable]) {
      const cable = create(distOpts);
      if (cable.type === 'ancf-cable') solveAncfCable(cable);
      else solveSparseAncfCable(cable);
      for (let i = 0; i <= N; i++) {
        const x = (i * L) / N;
        expect(cable.displacement[7 * i + 6]).toBeCloseTo((mt / GJ) * (L * x - 0.5 * x * x), 10);
      }
      expect(cable.reaction[6]).toBeCloseTo(-mt * L, 10);
    }

    // Interior point torque via ancfCablePointTorque: exact piecewise-linear twist & virtual power
    const ptCable = createAncfCable(straightCableOptions(2, L, { shear: G, inertia: I }));
    const ptLoad = ancfCablePointTorque(ptCable, 0, 0.4, T);
    ptCable.load.set(ptLoad);
    solveAncfCable(ptCable);
    // Point torque at x = 0.4 * (L/2) = 0.4 m -> linear ramp up to 0.4 m, constant beyond
    expect(ptCable.displacement[7 * 1 + 6]).toBeCloseTo((T * 0.4) / GJ, 10);
    expect(ptCable.displacement[7 * 2 + 6]).toBeCloseTo((T * 0.4) / GJ, 10);
    expect(ptCable.reaction[6]).toBeCloseTo(-T, 10);
    // Virtual power identity: ptLoad · v === T * section.twistRate
    const v = Float64Array.from({ length: ptCable.rest.length }, (_, i) => 0.1 * (i + 1));
    ptCable.velocity.set(v);
    const secPt = ancfCableSection(ptCable, 0, 0.4);
    let power = 0;
    for (let i = 0; i < v.length; i++) power += ptLoad[i]! * v[i]!;
    expect(power).toBeCloseTo(T * secPt.twistRate, 12);
  });

  it('matches finite-difference force, tangent, and damping matrices across references and preserves rigid-motion objectivity', () => {
    const eps = 1e-7;
    for (const reference of ['straight', 'initial-strain', 'chrono-10'] as const) {
      const opts: AncfCableOptions = {
        nodes: [
          {
            position: [0, 0, 0],
            slope: [1, 0.2, -0.1],
            twist: 0.15,
            rotaryInertia: 1e-6,
            fixed: [true, true, true, true, true, true, true],
          },
          {
            position: [1.05, 0.12, -0.05],
            slope: [0.95, -0.15, 0.25],
            twist: 0.45,
            rotaryInertia: 2e-6,
          },
        ],
        elements: [
          {
            nodes: [0, 1],
            young: 1e7,
            shear: 4e6,
            area: 1e-4,
            inertia: 2e-9,
            torsion: 5e-9,
            polarInertia: 6e-9,
            density: 1500,
            alphaDamp: 0.02,
            torsionDamp: 0.03,
            reference,
          },
        ],
      };
      const dense = createAncfCable(opts);
      const sparse = createSparseAncfCable(opts);
      const u = new Float64Array([
        0.02, -0.01, 0.03, 0.04, -0.02, 0.01, 0.2, -0.03, 0.05, -0.02, -0.03, 0.04, 0.02, -0.35,
      ]);
      const v = new Float64Array([
        0.1, -0.2, 0.05, -0.04, 0.06, -0.03, 0.4, -0.15, 0.08, 0.12, 0.02, -0.05, 0.07, -0.6,
      ]);

      const rDense = ancfCableResponse(dense, u, v);
      const rSparse = sparseAncfCableResponse(sparse, u, v);

      // Dense and sparse must agree identically
      expect(rSparse.torsion).toBeCloseTo(rDense.torsion, 12);
      expect(rSparse.strainEnergy).toBeCloseTo(rDense.strainEnergy, 12);
      expect(rSparse.potential).toBeCloseTo(rDense.potential, 12);
      expect(rSparse.kinetic).toBeCloseTo(rDense.kinetic, 12);
      expect(rSparse.materialPower).toBeCloseTo(rDense.materialPower, 12);
      for (let i = 0; i < 14; i++) {
        expect(rSparse.internal[i]).toBeCloseTo(rDense.internal[i]!, 11);
        expect(rSparse.dampingForce[i]).toBeCloseTo(rDense.dampingForce[i]!, 11);
        for (let j = 0; j < 14; j++) {
          expect(rSparse.tangent.get(i, j)).toBeCloseTo(rDense.tangent[i]![j]!, 9);
          expect(rSparse.dampingMatrix!.get(i, j)).toBeCloseTo(rDense.dampingMatrix![i]![j]!, 9);
        }
      }

      // Finite-difference checks for elastic potential gradient, position tangent, and velocity damping matrix
      const rZeroV = ancfCableResponse(dense, u, new Float64Array(14));
      for (let j = 0; j < 14; j++) {
        const up = u.slice();
        const um = u.slice();
        up[j]! += eps;
        um[j]! -= eps;
        const rp0 = ancfCableResponse(dense, up, new Float64Array(14));
        const rm0 = ancfCableResponse(dense, um, new Float64Array(14));
        expect((rp0.potential - rm0.potential) / (2 * eps)).toBeCloseTo(rZeroV.internal[j]!, 6);

        const rp = ancfCableResponse(dense, up, v);
        const rm = ancfCableResponse(dense, um, v);
        for (let i = 0; i < 14; i++) {
          const fd = (rp.internal[i]! - rm.internal[i]!) / (2 * eps);
          expect(rDense.tangent[i]![j]).toBeCloseTo(fd, 5);
        }

        const vp = v.slice();
        const vm = v.slice();
        vp[j]! += eps;
        vm[j]! -= eps;
        const rvp = ancfCableResponse(dense, u, vp);
        const rvm = ancfCableResponse(dense, u, vm);
        for (let i = 0; i < 14; i++) {
          const fdD = (rvp.dampingForce[i]! - rvm.dampingForce[i]!) / (2 * eps);
          expect(rDense.dampingMatrix![i]![j]).toBeCloseTo(fdD, 6);
        }
      }
    }

    // Objectivity under rigid 3D translation + 90 deg rotation + uniform twist shift on initial-strain curved pre-twisted cable
    const objCable = createAncfCable({
      nodes: [
        { position: [0, 0, 0], slope: [1, 0.2, 0], twist: 0.3 },
        { position: [1, 0.1, 0], slope: [1, -0.2, 0], twist: 0.8 },
      ],
      elements: [
        {
          nodes: [0, 1],
          young: 1e7,
          shear: 5e6,
          area: 1e-4,
          inertia: 2e-9,
          density: 1200,
          alphaDamp: 0.05,
          torsionDamp: 0.05,
          reference: 'initial-strain',
        },
      ],
    });
    // Rotate +90 deg about z: (x, y, z) -> (-y, x, z), translate by [3, -2, 5], add uniform twist +1.1 rad
    const rotU = new Float64Array(14);
    const shift = [3, -2, 5];
    for (let node = 0; node < 2; node++) {
      const b = 7 * node;
      const x = objCable.rest[b]!,
        y = objCable.rest[b + 1]!,
        z = objCable.rest[b + 2]!;
      const sx = objCable.rest[b + 3]!,
        sy = objCable.rest[b + 4]!,
        sz = objCable.rest[b + 5]!;
      rotU[b] = -y + shift[0]! - x;
      rotU[b + 1] = x + shift[1]! - y;
      rotU[b + 2] = z + shift[2]! - z;
      rotU[b + 3] = -sy - sx;
      rotU[b + 4] = sx - sy;
      rotU[b + 5] = sz - sz;
      rotU[b + 6] = 1.1;
    }
    // Uniform twist spin rate omega = 2 rad/s
    const spinV = new Float64Array([0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 2]);
    const rObj = ancfCableResponse(objCable, rotU, spinV);
    expect(rObj.torsion).toBeCloseTo(0, 12);
    expect(rObj.strainEnergy).toBeCloseTo(0, 12);
    expect(rObj.materialPower).toBeCloseTo(0, 12);
    for (const f of rObj.internal) expect(f).toBeCloseTo(0, 10);
    // Exact rigid torsional spin kinetic energy: 0.5 * rho * Ip * L * omega^2
    const chord = Math.hypot(1, 0.1);
    expect(rObj.kinetic).toBeCloseTo(0.5 * 1200 * 4e-9 * chord * 4, 12);
  });

  it('keeps a small relative twist on top of a large common initial twist', () => {
    for (const reference of ['straight', 'initial-strain', 'chrono-10'] as const) {
      const options = (twist: number) =>
        straightCableOptions(1, 0.5, { reference, torsion: 4e-9, twistAt: () => twist });
      const u = new Float64Array(14);
      u[13] = 1;
      const plain = ancfCableResponse(createAncfCable(options(0)), u);
      // Adding 1 to 1e16 rounds back to 1e16, so only a difference of displacements sees it.
      const model = createAncfCable(options(1e16));
      const offset = ancfCableResponse(model, u);
      const moment = (8e6 * 4e-9) / 0.5;
      expect(offset.internal[13]).toBeCloseTo(moment, 14);
      expect(offset.internal[6]).toBeCloseTo(-moment, 14);
      expect(offset.torsion).toBeCloseTo(moment / 2, 14);
      expect(offset.internal).toEqual(plain.internal);

      model.displacement.set(u);
      const section = ancfCableSection(model, 0, 0.5);
      expect(section.torsionStrain).toBeCloseTo(2, 14);
      expect(section.torsionalMoment).toBeCloseTo(moment, 14);
    }
  });

  it('matches analytical torsional natural frequencies, SDIRK2 free energy conservation, and viscous decay', () => {
    const L = 1.5;
    const G = 4e6;
    const J = 4e-9;
    const Ip = 4e-9;
    const rho = 1200;
    const cWave = Math.sqrt((G * J) / (rho * Ip)); // wave speed in m/s

    // 1. Single fixed-free element: exact consistent-mass eigenfrequency omega_1 = sqrt(3) * cWave / L
    const one = createAncfCable(
      straightCableOptions(1, L, {
        shear: G,
        torsion: J,
        polarInertia: Ip,
        density: rho,
      })
    );
    const resp1 = ancfCableResponse(one);
    const kTwist = resp1.tangent[13]![13]!;
    const mTwist = one.massMatrix.get(13, 13);
    const omega1Single = Math.sqrt(kTwist / mTwist);
    expect(omega1Single).toBeCloseTo((Math.sqrt(3) * cWave) / L, 10);

    // Free undamped torsional oscillation with SDIRK2: matches theta0 * cos(omega1Single * t) and conserves energy
    const theta0 = 0.2;
    one.displacement[13] = theta0;
    const e0 = ancfCableResponse(one).strainEnergy;
    const period = (2 * Math.PI) / omega1Single;
    const tEnd = 0.75 * period;
    stepAdaptive(one, tEnd, {
      method: 'sdirk2',
      initialStep: period / 200,
      maxStep: period / 80,
      relativeTolerance: 1e-7,
      displacementTolerance: 1e-9,
      velocityTolerance: 1e-9,
    });
    const rEnd = ancfCableResponse(one);
    expect(one.displacement[13]).toBeCloseTo(theta0 * Math.cos(omega1Single * tEnd), 4);
    expect(rEnd.kinetic + rEnd.torsion).toBeCloseTo(e0, 6);

    // 2. Multi-element (N = 16) torsional fundamental mode convergence to (pi / (2*L)) * cWave
    const N = 16;
    const multi = createAncfCable(
      straightCableOptions(N, L, {
        shear: G,
        torsion: J,
        polarInertia: Ip,
        density: rho,
      })
    );
    const rMulti = ancfCableResponse(multi);
    // Rayleigh quotient of the exact continuum eigenmode sin(pi * x / (2*L))
    const phi = new Float64Array(7 * (N + 1));
    for (let i = 1; i <= N; i++) {
      phi[7 * i + 6] = Math.sin((Math.PI * i) / (2 * N));
    }
    const mPhi = multi.massMatrix.matvec(Array.from(phi));
    let num = 0;
    let den = 0;
    for (let i = 0; i < phi.length; i++) {
      if (phi[i] === 0) continue;
      den += phi[i]! * mPhi[i]!;
      let kPhiI = 0;
      for (let j = 0; j < phi.length; j++) kPhiI += rMulti.tangent[i]![j]! * phi[j]!;
      num += phi[i]! * kPhiI;
    }
    const omegaMulti = Math.sqrt(num / den);
    const omegaExact = (Math.PI / (2 * L)) * cWave;
    expect(Math.abs(omegaMulti - omegaExact) / omegaExact).toBeLessThan(2e-3);

    // 3. Kelvin-Voigt torsionDamp + Rayleigh damping monotonic energy decay on both dense & sparse LU
    const dampedOpts = straightCableOptions(2, L, {
      shear: G,
      torsion: J,
      polarInertia: Ip,
      density: rho,
      torsionDamp: 0.02,
      damping: 0.5,
      rotaryInertiaAt: (i) => (i === 2 ? 5e-7 : 0),
    });
    const dDense = createAncfCable(dampedOpts);
    const dSparse = createSparseAncfCable(dampedOpts);
    dDense.displacement[7 * 2 + 6] = 0.25;
    dSparse.displacement[7 * 2 + 6] = 0.25;
    let prevE = ancfCableResponse(dDense).torsion;
    for (let s = 0; s < 5; s++) {
      stepAncfCable(dDense, 0.002);
      stepSparseAncfCable(dSparse, 0.002);
      const rd = ancfCableResponse(dDense);
      const rs = sparseAncfCableResponse(dSparse);
      expect(dSparse.displacement[7 * 2 + 6]).toBeCloseTo(dDense.displacement[7 * 2 + 6]!, 10);
      expect(rs.materialPower).toBeCloseTo(rd.materialPower, 10);
      const totalE = rd.kinetic + rd.strainEnergy;
      expect(totalE).toBeLessThan(prevE);
      prevE = totalE;
    }
  });

  it('integrates 7-DOF torsion with scenarios, springs, hinges, frames, contact, coupling snapshots, and validates inputs', () => {
    // 1. JSON & YAML ContinuumScenario round-trip (dense and sparse)
    const opts = straightCableOptions(2, 2, {
      shear: 6e6,
      torsion: 3e-9,
      polarInertia: 4e-9,
      torsionDamp: 0.01,
      lineTorque: 0.02,
      twistAt: (x) => 0.1 * x,
      rotaryInertiaAt: (i) => (i === 2 ? 1e-6 : 0),
      reference: 'initial-strain',
    });
    for (const type of ['ancf-cable', 'sparse-ancf-cable'] as const) {
      const scenario: ContinuumScenario = { version: 1, type, options: opts };
      for (const format of ['json', 'yaml'] as const) {
        const loaded = loadContinuum(serializeContinuum(scenario, format), format);
        expect(loaded.type).toBe(type);
        if (loaded.type !== 'ancf-cable' && loaded.type !== 'sparse-ancf-cable')
          throw new Error('Expected ANCF cable');
        expect(loaded.dofsPerNode).toBe(7);
        expect(loaded.rest[7 * 2 + 6]).toBeCloseTo(0.2, 12);
        if (loaded.type === 'ancf-cable') solveAncfCable(loaded);
        else solveSparseAncfCable(loaded);
        expect(loaded.displacement[7 * 2 + 6]).toBeGreaterThan(0);
      }
    }

    // 2. 7-DOF cable with hinges (independent branch twist!), springs, frames (with twist & non-3-aligned block transform!), and self/sphere contact
    const net = createAncfCable({
      nodes: [
        {
          position: [0, 0, 0],
          slope: [1, 0, 0],
          fixed: [true, true, true, true, true, true, true],
        },
        { position: [1, 0, 0], slope: [1, 0, 0] },
        { position: [1, 0, 0], slope: [1, 0, 0] },
        {
          position: [2, 0, 0],
          slope: [1, 0, 0],
          fixed: [false, false, false, false, false, false, true],
        },
      ],
      elements: [
        { nodes: [0, 1], young: 1e7, shear: 5e6, area: 1e-4, inertia: 2e-9, density: 1000 },
        { nodes: [2, 3], young: 1e7, shear: 5e6, area: 1e-4, inertia: 2e-9, density: 1000 },
      ],
      hinges: [{ nodes: [1, 2] }],
      springs: [
        {
          a: { element: 0, parameter: 0.5 },
          b: { position: [0.5, 1, 0] },
          stiffness: 100,
          restLength: 1,
        },
      ],
      frames: [
        {
          node: 3,
          position: [2, 0.05, 0],
          direction: [1, 0.05, 0],
        },
      ],
      selfContact: {
        cableRadius: 0.01,
        normalStiffness: 1e4,
        automatic: { maxSpacing: 0.5 },
      },
    });
    // Apply opposite torques on hinged nodes 1 and 2 -> branch twists must stay independent!
    net.load[7 * 1 + 6] = 0.02;
    net.load[7 * 2 + 6] = -0.02;
    solveAncfCable(net);
    expect(net.displacement[7 * 1 + 6]).toBeCloseTo(0.02 / (5e6 * 4e-9), 9);
    expect(net.displacement[7 * 2 + 6]).toBeCloseTo(-0.02 / (5e6 * 4e-9), 9);
    expect(ancfCableHingeReactions(net).length).toBe(1);
    expect(ancfCableSpringForces(net).length).toBe(1);
    expect(ancfCableFrameReactions(net).length).toBe(1);

    // Frame twist target on a free twist node
    const frameCable = createAncfCable(straightCableOptions(1, 1, { shear: 5e6, inertia: 2e-9 }));
    setAncfCableFrames(frameCable, [{ node: 1, position: [1, 0, 0], twist: 0.5 }]);
    solveAncfCable(frameCable);
    expect(frameCable.displacement[7 * 1 + 6]).toBeCloseTo(0.5, 11);
    const fr = ancfCableFrameReactions(frameCable)[0]!;
    expect(fr.twistTorque).toBeCloseTo(5e6 * 4e-9 * 0.5, 10);

    // 3. Coupled rigid world frame + sphere contact + snapshot/restore on 7-DOF cable
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const anchor = addBody(world, { type: 'static', position: [1, 0, 0] });
    const coupledCable = createAncfCable({
      ...straightCableOptions(1, 1, { shear: 5e6, inertia: 2e-9 }),
      sphereContact: {
        cableRadius: 0.01,
        normalStiffness: 1e4,
        spheres: [{ center: [0.5, 0.5, 0], radius: 0.05 }],
      },
    });
    const coupling = createAncfCableFrameCoupling(world, coupledCable, [
      { body: anchor, node: 1, mode: 'position' },
    ]);
    coupledCable.load[7 * 1 + 6] = 0.01;
    stepCoupledAncfCable(coupling, 0.005);
    const bytes = snapshotAncfCableCoupling(coupling);
    const savedTwist = coupledCable.displacement[7 * 1 + 6]!;
    stepCoupledAncfCable(coupling, 0.005);
    expect(coupledCable.displacement[7 * 1 + 6]).not.toBe(savedTwist);
    restoreAncfCableCoupling(world, coupledCable, bytes);
    expect(coupledCable.displacement[7 * 1 + 6]).toBe(savedTwist);

    // 4. Validation errors
    // Mixed 6/7-DOF elements (one has shear, one omits shear)
    expect(() =>
      createAncfCable({
        nodes: [
          { position: [0, 0, 0], slope: [1, 0, 0] },
          { position: [1, 0, 0], slope: [1, 0, 0] },
          { position: [2, 0, 0], slope: [1, 0, 0] },
        ],
        elements: [
          { nodes: [0, 1], young: 1e7, shear: 5e6, area: 1e-4, inertia: 1e-9, density: 1000 },
          { nodes: [1, 2], young: 1e7, area: 1e-4, inertia: 1e-9, density: 1000 },
        ],
      })
    ).toThrow(/shear/i);
    // Wrong fixed/load length on 7-DOF cable
    expect(() =>
      createAncfCable({
        nodes: [
          { position: [0, 0, 0], slope: [1, 0, 0], fixed: [true, true, true, true, true, true] },
          { position: [1, 0, 0], slope: [1, 0, 0] },
        ],
        elements: [
          { nodes: [0, 1], young: 1e7, shear: 5e6, area: 1e-4, inertia: 1e-9, density: 1000 },
        ],
      })
    ).toThrow(/seven|7/i);
    // twist / rotaryInertia rejected on 6-DOF cable
    expect(() =>
      createAncfCable({
        nodes: [
          { position: [0, 0, 0], slope: [1, 0, 0], twist: 0.1 },
          { position: [1, 0, 0], slope: [1, 0, 0] },
        ],
        elements: [{ nodes: [0, 1], young: 1e7, area: 1e-4, inertia: 1e-9, density: 1000 }],
      })
    ).toThrow(/shear|torsion/i);
    expect(() =>
      createAncfCable({
        nodes: [
          { position: [0, 0, 0], slope: [1, 0, 0], rotaryInertia: 1e-6 },
          { position: [1, 0, 0], slope: [1, 0, 0] },
        ],
        elements: [{ nodes: [0, 1], young: 1e7, area: 1e-4, inertia: 1e-9, density: 1000 }],
      })
    ).toThrow(/shear|torsion/i);
    // Non-positive shear/torsion/polarInertia or negative torsionDamp
    expect(() => createAncfCable(straightCableOptions(1, 1, { shear: 0 }))).toThrow();
    expect(() => createAncfCable(straightCableOptions(1, 1, { torsion: 0 }))).toThrow();
    expect(() => createAncfCable(straightCableOptions(1, 1, { polarInertia: -1 }))).toThrow();
    expect(() => createAncfCable(straightCableOptions(1, 1, { torsionDamp: -0.1 }))).toThrow();
  });
});
