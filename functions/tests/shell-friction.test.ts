import { expect, it, describe } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as multiply,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialShell,
  createSparseSpatialShell,
  stepSpatialShell,
  stepSparseSpatialShell,
  spatialShellResponse,
  sparseSpatialShellResponse,
  solveSpatialShell,
  solveSparseSpatialShell,
  stepAdaptive,
  AdaptiveStepError,
  serializeContinuum,
  loadContinuum,
  type ShellSelfContact,
  type SpatialShellOptions,
  type SpatialShell,
  type SparseSpatialShell,
} from '../src/continuum';

const properties = { young: 6e4, poisson: 0.2, thickness: 0.1, density: 40 };
const elastic: ShellSelfContact = { normalStiffness: 20000, friction: 0.25, shearStiffness: 10000 };
const damped: ShellSelfContact = {
  normalStiffness: 8e5,
  normalDamping: 3200,
  friction: 0.25,
  shearStiffness: 4e5,
  shearDamping: 800,
  law: 'hertz',
};
const fixed = new Array<boolean>(6).fill(true);
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;
function plates(selfContact: ShellSelfContact = elastic, z = 0.096): SpatialShellOptions {
  return {
    selfContact,
    nodes: [0, z].flatMap((h) => corners.map((xy) => ({ position: [...xy, h], fixed }))),
    elements: [0, 4].map((i) => ({ ...properties, nodes: [i, i + 1, i + 2, i + 3] })),
  };
}
function sum(v: Float64Array, i: number, k: number) {
  return [i, i + 1, i + 2, i + 3].reduce((s, j) => s + v[j * 6 + k]!, 0);
}
function target(s: SpatialShell | SparseSpatialShell, x: number, z = 0) {
  for (let i = 4; i < 8; i++) s.prescribed.set([x, 0, z], 6 * i);
}
function move(s: SpatialShell | SparseSpatialShell, x: number, z = 0) {
  target(s, x, z);
  if (s.type === 'spatial-shell') solveSpatialShell(s);
  else solveSparseSpatialShell(s);
  return s.lastContact!;
}

describe('two-sided shell friction and dissipation', () => {
  it('sticks, returns to the Coulomb limit, reverses and releases with consistent energy and torque', () => {
    for (const s of [createSpatialShell(plates()), createSparseSpatialShell(plates())]) {
      const stick = move(s, 0.001);
      expect(stick.points.every((p) => p.shear!.state === 'stick')).toBe(true);
      expect(stick.elastic).toBeCloseTo(0.165, 12);
      expect(sum(s.reaction, 4, 0)).toBeCloseTo(10, 9);
      expect(sum(s.reaction, 0, 0)).toBeCloseTo(-10, 9);
      for (const side of [0, 4]) expect(sum(s.reaction, side, 4)).toBeCloseTo(-0.48, 10);
      const slide = move(s, 0.004);
      expect(slide.elastic).toBeCloseTo(0.18, 11);
      expect(slide.points.every((p) => p.shear!.state === 'slip')).toBe(true);
      expect(slide.frictionDissipation).toBeCloseTo(0.04, 11);
      expect(sum(s.reaction, 4, 0)).toBeCloseTo(20, 9);
      expect(move(s, 0.003).elastic).toBeCloseTo(0.165, 11);
      expect(sum(s.reaction, 4, 0)).toBeCloseTo(10, 9);
      expect(move(s, 0.001).elastic).toBeCloseTo(0.165, 11);
      expect(sum(s.reaction, 4, 0)).toBeCloseTo(-10, 9);
      const open = move(s, 0.001, 0.01);
      expect(open.elastic).toBe(0);
      expect(open.points).toHaveLength(0);
      expect(open.frictionDissipation).toBeCloseTo(0.045, 11);
      expect(move(s, 0.001).elastic).toBeCloseTo(0.16, 11);
      expect(sum(s.reaction, 4, 0)).toBeCloseTo(0, 10);
    }
  });
  it('carries elastic slip through a rigid finite rotation and a change of quaternion signs', () => {
    const s = createSpatialShell(plates());
    const before = move(s, 0.001);
    const u = s.displacement.slice(),
      q = s.rotation.slice();
    const Q = axis([1, 2, 3], 2.3);
    for (let i = 0; i < 8; i++) {
      const x = [0, 1, 2].map((k) => s.rest[3 * i + k]! + u[3 * i + k]!);
      u.set(
        rotate(Q, x).map((v, k) => v + 10 - s.rest[3 * i + k]!),
        3 * i
      );
      q.set(
        Q.map((v) => (i % 2 ? -v : v)),
        4 * i
      );
    }
    const after = spatialShellResponse(s, u, q).selfContact!;
    expect(after.frictionDissipation).toBeCloseTo(0, 10);
    expect(after.elastic).toBeCloseTo(before.elastic, 10);
    for (const [i, p] of before.points.entries()) {
      const y = rotate(Q, p.force);
      for (let k = 0; k < 3; k++) expect(after.points[i]!.force[k]).toBeCloseTo(y[k]!, 9);
    }
  });
  it('moves stored traction across a shared target edge and discards it when leaving support', () => {
    const p = plates({ ...elastic, shearStiffness: 50 });
    const input = {
      ...p,
      nodes: [...p.nodes, { position: [2, 0, 0], fixed }, { position: [2, 1, 0], fixed }],
      elements: [...p.elements, { ...properties, nodes: [1, 8, 9, 2] }],
    };
    const s = createSpatialShell(input);
    function point(x: number) {
      return move(s, x).points.find((p) => p.source === 1 && p.station === 1)!;
    }
    expect(point(0.21).target).toBe(0);
    const p2 = point(0.212);
    expect(p2.target).toBe(2);
    expect(p2.shear!.elasticSlip[0]).toBeCloseTo(0.212, 11);
    target(s, 2.5);
    solveSpatialShell(s, { steps: 40 });
    expect(s.lastContact!.points).toHaveLength(0);
    expect(s.lastContact!.frictionDissipation).toBeGreaterThan(0.1);
    expect(point(1.2).shear!.elasticSlip[0]).toBeLessThan(0);
  }, 30000);
  for (const option of [elastic, damped, { ...elastic, shearStiffness: 25000, friction: 1 }]) {
    it(
      'differentiates all forces and moments on a moving skew patch ' + JSON.stringify(option),
      () => {
        const input = plates(option, 0.103);
        const s = createSpatialShell(input),
          sparse = createSparseSpatialShell(input);
        // Warped lower surface, moving upper surface. Use a prior tangential
        // offset to put projections on the face, edge and corner.
        for (const model of [s, sparse]) {
          for (let i = 4; i < 8; i++) model.displacement.set([0.234, 0.229, 0], 3 * i);
        }
        const u = s.displacement.slice(),
          q = s.rotation.slice();
        u.set([0.012, 0.005, 0.004], 6);
        u.set([0, -0.01, -0.003], 9);
        for (let i = 4; i < 8; i++) u.set([0.235, 0.23, -0.015], 3 * i);
        q.set(axis([0.2, 0.5, 0.6], 0.004), 16);
        const r = spatialShellResponse(s, u, q, 0, 0, 0.005);
        const csr = sparseSpatialShellResponse(sparse, u, q, 0, 0, 0.005);
        expect(new Set(r.selfContact!.points.map((p) => p.feature))).toEqual(
          new Set(['face', 'edge', 'corner'])
        );
        expect(r.internal).toEqual(csr.internal);
        let err = 0;
        for (let col = 0; col < 48; col++) {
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
          for (let row = 0; row < 48; row++) {
            const tangent = r.tangent[row]![col]!;
            expect(csr.tangent.get(row, col)).toBeCloseTo(tangent, 8);
            err = Math.max(err, Math.abs((a[row]! - b[row]!) / (2 * h) - tangent));
          }
        }
        expect(err).toBeLessThan(1e-4);
        const f = [0, 0, 0],
          m = [0, 0, 0];
        for (let i = 0; i < 8; i++)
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
      60000
    );
  }
});

it('transfers shear only after delamination and preserves the accepted histories on rollback', () => {
  const options = {
    ...plates(elastic, 0.1),
    interfaces: [
      {
        lower: 0,
        upper: 1,
        normalStiffness: 20000,
        shearStiffness: 20000,
        strength: 100,
        fractureEnergy: 1,
      },
    ],
  };
  for (const format of ['json', 'yaml'] as const) {
    const s = loadContinuum(
      serializeContinuum(
        { version: 1, type: format === 'json' ? 'spatial-shell' : 'sparse-spatial-shell', options },
        format
      ),
      format
    );
    if (s.type !== 'spatial-shell' && s.type !== 'sparse-spatial-shell')
      throw Error('Expected shell');
    const release = move(s, 0.025, -0.004);
    expect(release.points).toHaveLength(8);
    expect(release.points.every((p) => p.shear === undefined)).toBe(true);
    expect(sum(s.reaction, 4, 0)).toBeCloseTo(0, 10);
    move(s, 0.026, -0.004);
    expect(sum(s.reaction, 4, 0)).toBeCloseTo(10, 9);
    target(s, 0.05, -0.25);
    const before = structuredClone(s);
    expect(() =>
      s.type === 'spatial-shell'
        ? solveSpatialShell(s, { steps: 3 })
        : solveSparseSpatialShell(s, { steps: 3 })
    ).toThrow(/swept/);
    expect(s).toEqual(before);
    expect(move(s, 0.027, -0.004).elastic).toBeCloseTo(0.18, 9);
  }
});

function free() {
  const p = plates({ ...elastic, normalDamping: 80 });
  return { ...p, nodes: p.nodes.map(({ position }) => ({ position })) };
}
function launch(s: SpatialShell | SparseSpatialShell) {
  for (let i = 0; i < 8; i++) s.velocity[6 * i] = i < 4 ? -1 : 1;
}
function momentum(s: SpatialShell | SparseSpatialShell) {
  const p = [0, 0, 0],
    l = [0, 0, 0];
  for (let i = 0; i < 8; i++)
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3,
        r = (k + 2) % 3,
        m = s.mass[6 * i]!;
      p[k]! += m * s.velocity[6 * i + k]!;
      l[k]! +=
        m *
          ((s.rest[3 * i + j]! + s.displacement[3 * i + j]!) * s.velocity[6 * i + r]! -
            (s.rest[3 * i + r]! + s.displacement[3 * i + r]!) * s.velocity[6 * i + j]!) +
        s.mass[6 * i + 3 + k]! * s.velocity[6 * i + 3 + k]!;
    }
  return { p, l };
}
it('balances a free oblique impact and isolates the backward Euler orbital momentum defect', () => {
  let previous = Infinity;
  for (const rate of [1, 2, 4]) {
    const s = rate === 2 ? createSparseSpatialShell(free()) : createSpatialShell(free());
    launch(s);
    const initial = momentum(s);
    const dt = 0.001 / rate;
    const defect = [0, 0, 0];
    for (let step = 0; step < 6 * rate; step++) {
      const old = s.velocity.slice();
      if (s.type === 'spatial-shell') stepSpatialShell(s, dt);
      else stepSparseSpatialShell(s, dt);
      // x' = x + h v' implies L'-L = h Σ m v' × v for zero
      // total moment at the endpoint. Inertias are isotropic.
      for (let i = 0; i < 8; i++)
        for (let k = 0; k < 3; k++) {
          const j = 6 * i + ((k + 1) % 3),
            r = 6 * i + ((k + 2) % 3);
          defect[k]! += dt * s.mass[6 * i]! * (s.velocity[j]! * old[r]! - s.velocity[r]! * old[j]!);
        }
    }
    const { p, l } = momentum(s);
    expect(Math.hypot(...p)).toBeLessThan(1e-8);
    const difference = l.map((x, k) => x - initial.l[k]!);
    expect(Math.hypot(...difference.map((x, k) => x - defect[k]!))).toBeLessThan(1e-8);
    const error = Math.hypot(...difference);
    expect(error).toBeLessThan(0.00081 / rate);
    expect(error).toBeLessThan(0.6 * previous);
    previous = error;
    expect(s.lastContact!.frictionDissipation).toBeGreaterThan(0.15);
    expect(s.lastContact!.dampingDissipation).toBeGreaterThan(0.005);
  }
}, 90000);

it('commits only accepted tangential history across adaptive substeps', () => {
  const options = {
    relativeTolerance: 0.02,
    velocityTolerance: 0.01,
    angularVelocityTolerance: 0.01,
    rotationTolerance: 1e-4,
    displacementTolerance: 1e-5,
    contactEnergyTolerance: 1e-4,
  };
  let reference = 0;
  for (const s of [createSpatialShell(free()), createSparseSpatialShell(free())]) {
    launch(s);
    const saved = structuredClone(s);
    expect(() =>
      stepAdaptive(s, 0.006, { ...options, initialStep: 0.0002, maxAttempts: 2 })
    ).toThrow(AdaptiveStepError);
    expect(s).toEqual(saved);
    const r = stepAdaptive(s, 0.006, options);
    expect(r.accepted).toBeGreaterThan(1);
    expect(r.rejected).toBeGreaterThan(0);
    expect(s.lastContact!.points.length).toBe(8);
    const loss = s.lastContact!.frictionDissipation;
    expect(loss).toBeGreaterThan(0.15);
    if (reference) expect(loss).toBeCloseTo(reference, 9);
    reference = loss;
  }
}, 90000);

it('distinguishes elastic, one-step and viscous shear during a controlled run', () => {
  const options = { ...elastic, memory: 'one-step' as const };
  const s = createSpatialShell(plates(options));
  expect(() => stepAdaptive(s, 0.001)).toThrow(/one-step/i);
  const first = move(s, 0.001);
  expect(first.elastic).toBeCloseTo(0.16, 10);
  expect(first.frictionDissipation).toBeCloseTo(0.01, 10);
  move(s, 0.001);
  expect(sum(s.reaction, 4, 0)).toBeCloseTo(0, 10);
  const viscous = createSpatialShell(
    plates({ normalStiffness: 20000, friction: 0.5, shearDamping: 20 })
  );
  target(viscous, 0.002);
  stepSpatialShell(viscous, 0.004, { steps: 2 });
  expect(viscous.lastContact!.frictionDissipation).toBeCloseTo(0.02, 10);
  expect(sum(viscous.reaction, 4, 0)).toBeCloseTo(10, 9);
  const report = stepAdaptive(viscous, 0.001);
  expect(report.method).toBe('backward-euler');
  expect(viscous.lastContact!.frictionDissipation).toBeCloseTo(0.02, 10);
});
it('releases a loaded shear spring when the normal dashpot suppresses attraction', () => {
  const s = createSpatialShell(plates({ ...elastic, normalDamping: 80 }));
  const a = move(s, 0.001);
  expect(a.elastic).toBeCloseTo(0.165, 11);
  const u = s.displacement.slice();
  for (let i = 4; i < 8; i++) u[3 * i + 2] = 0.003;
  const r = spatialShellResponse(s, u, s.rotation, 0, 0, 0.001);
  const b = r.selfContact!;
  expect(b.points).toHaveLength(8);
  expect(b.points.every((p) => p.pressure === 0)).toBe(true);
  expect(b.frictionDissipation).toBeCloseTo(0.005, 11);
  expect(b.dampingDissipation).toBeCloseTo(0.06, 11);
  expect(b.elastic).toBeCloseTo(0.01, 11);
  expect(r.dissipated).toBeCloseTo(0.065, 11);
  expect(s.lastContact).toBe(a);
});

it('validates contact laws, damping, friction, trial timing and accepted state', () => {
  for (const selfContact of [
    { ...elastic, friction: -1 },
    { ...elastic, normalDamping: -1 },
    { ...elastic, shearDamping: NaN },
    { ...elastic, shearStiffness: 0 },
    { ...elastic, friction: 0 },
    { ...elastic, memory: 'unknown' },
    { ...elastic, law: 'unknown' },
    { ...elastic, memory: 'elastic', shearDamping: 1 },
  ]) {
    expect(() => createSpatialShell(plates(selfContact as ShellSelfContact))).toThrow();
  }
  const s = createSpatialShell(plates());
  expect(() => spatialShellResponse(s, s.displacement, s.rotation, 0, 0, 0)).toThrow();
  expect(() => stepAdaptive(s, 0.001, { contactEnergyTolerance: 0 })).toThrow();
  move(s, 0.001);
  s.lastContact!.points[0]!.shear!.elasticSlip[0] = NaN;
  expect(() => solveSpatialShell(s)).toThrow(/history/);
});
