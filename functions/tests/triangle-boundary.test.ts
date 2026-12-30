import { expect, it } from 'bun:test';
import {
  createTriangleShell,
  createSparseTriangleShell,
  triangleShellResponse,
  sparseTriangleShellResponse,
  triangleShellLoadResponse,
  sparseTriangleShellLoadResponse,
  solveTriangleShell,
  solveSparseTriangleShell,
  triangleShellModes,
  sparseTriangleShellModes,
  stepSparseTriangleShell,
  stepAdaptive,
  AdaptiveStepError,
  loadContinuum,
  serializeContinuum,
  type TriangleShellOptions,
} from '../src/index';
const iso = { young: 2.1e6, poisson: 0.26, density: 1200, thickness: 0.012 };
const D = (iso.young * iso.thickness ** 3) / (12 * (1 - iso.poisson ** 2));
const L = 0.8,
  h = 0.43;
const fixed = [true, true, true];
const nodes = [
  { position: [0, 0, 0], fixed },
  { position: [L, 0, 0], fixed },
  { position: [0.17, h, 0], fixed: [true, true, false] },
];
const elements = [{ ...iso, nodes: [0, 1, 2] }];
const slopes = [{ nodes: [0, 1] }];
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-9) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(tol);
};
const balance = (f: Float64Array, r: Float64Array) => {
  const sum = [0, 0, 0],
    moment = [0, 0, 0];
  for (let i = 0; i < f.length; i += 3)
    for (let j = 0; j < 3; j++) {
      const b = i + ((j + 1) % 3),
        c = i + ((j + 2) % 3);
      sum[j]! += f[i + j]!;
      moment[j]! += r[b]! * f[c]! - r[c]! * f[b]!;
    }
  return { sum, moment };
};

it('follows a deformed closed tetrahedral surface with the exact pressure gradient of its enclosed volume', () => {
  const p = 37;
  const s = createTriangleShell({
    nodes: [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ].map((position) => ({ position })),
    elements: [
      [0, 2, 1],
      [0, 1, 3],
      [0, 3, 2],
      [1, 2, 3],
    ].map((nodes) => ({ nodes, ...iso, followerPressure: p })),
  });
  const r = Float64Array.from([0.2, -0.3, 0.7, 1.4, -0.1, 0.4, 0.3, 0.9, 0.2, 0.1, 0.1, 2.5]);
  const u = r.map((v, i) => v - s.rest[i]!);
  const a = triangleShellLoadResponse(s, u);
  const { sum, moment } = balance(a.force, r);
  close(sum, [0, 0, 0]);
  close(moment, [0, 0, 0]);
  function volume(x: Float64Array) {
    const [a, b, c] = [3, 6, 9].map((k) => [0, 1, 2].map((j) => x[k + j]! - x[j]!));
    return (
      a!.reduce(
        (v, z, j) =>
          v + z * (b![(j + 1) % 3]! * c![(j + 2) % 3]! - b![(j + 2) % 3]! * c![(j + 1) % 3]!),
        0
      ) / 6
    );
  }
  for (const j of r.keys()) {
    const delta = 1e-5;
    const v = (d: number) => volume(r.map((x, k) => x + (j === k ? d : 0)));
    expect(a.force[j]).toBeCloseTo((p * (v(delta) - v(-delta))) / (2 * delta), 8);
    close(
      a.tangent[j]!,
      a.tangent.map((row) => row[j]!)
    );
  }
  expect(() => triangleShellModes(s)).toThrow(/follower/);
});

it('assembles oriented edge tractions, their exact first moment and their full analytic follower tangent', () => {
  const a = [3, -5, 7],
    b = [7, 2, 11],
    p = 13;
  for (const frame of ['edge', 'world'] as const)
    for (const length of ['reference', 'current'] as const) {
      const options = {
        nodes,
        elements: [
          { ...elements[0]!, pressure: 2, followerPressure: p, pressureArea: 'reference' as const },
        ],
        edgeLoads: [{ nodes: [0, 1], traction: a, endTraction: b, frame, length }],
      };
      const d = createTriangleShell(options),
        s = createSparseTriangleShell(options);
      const rest = triangleShellLoadResponse(d);
      // Positive directed edge lies along X, so the local frame equals world here.
      close(
        rest.force.slice(0, 3),
        a.map((v, i) => (L * (2 * v + b[i]!)) / 6 + (i === 2 ? (p * L * h) / 6 : 0))
      );
      close(
        rest.force.slice(3, 6),
        b.map((v, i) => (L * (2 * v + a[i]!)) / 6 + (i === 2 ? (p * L * h) / 6 : 0))
      );
      expect(d.load[8]).toBeCloseTo((2 * L * h) / 6, 14);
      const u = s.rest.map((_, j) => 0.2 * Math.sin(j + 1));
      const field = triangleShellLoadResponse(d, u),
        sparse = sparseTriangleShellLoadResponse(s, u);
      close(sparse.force, field.force);
      for (const j of u.keys()) {
        const delta = 1e-6;
        const trial = (x: number) =>
          triangleShellLoadResponse(
            d,
            u.map((v, k) => v + (j === k ? x : 0))
          ).force;
        const plus = trial(delta),
          minus = trial(-delta);
        close(
          field.tangent.map((row) => row[j]!),
          plus.map((v, k) => (v - minus[k]!) / (2 * delta)),
          5e-9
        );
        close(
          sparse.tangent.matvec(Array.from(u, (_, k) => Number(j === k))),
          field.tangent.map((row) => row[j]!)
        );
      }
      s.followerPressure.fill(0);
      if (frame === 'edge' || length === 'current')
        expect(() => sparseTriangleShellModes(s, 1)).toThrow(/follower/);
    }
});

it('balances an exact nonlinear folded equilibrium and differentiates its support moment including reversed edge orientation', () => {
  const z = 0.023,
    alpha = 0.13;
  const theta = Math.atan2(z, h);
  const membrane = ((L * iso.young * iso.thickness) / (4 * (1 - iso.poisson ** 2))) * (z / h) ** 3;
  const torque = (2 * D * L * (theta - alpha)) / h;
  const pressure = (6 * (membrane + (torque * h) / (h * h + z * z))) / (L * h);
  for (const orientation of [-1, 1]) {
    const options = {
      nodes,
      elements: [{ ...elements[0]!, followerPressure: pressure }],
      slopes: [{ nodes: orientation === 1 ? [0, 1] : [1, 0], angle: orientation * alpha }],
    };
    const d = createTriangleShell(options),
      s = createSparseTriangleShell(options);
    const settings = { steps: 5, absoluteTolerance: 1e-12, relativeTolerance: 1e-12 };
    solveTriangleShell(d, settings);
    solveSparseTriangleShell(s, settings);
    close(d.displacement, s.displacement);
    close(d.reaction, s.reaction);
    const r = triangleShellResponse(d);
    expect(s.displacement[8]).toBeCloseTo(z, 11);
    expect(r.slopeReactions[0]).toBeCloseTo(-orientation * torque, 11);
    expect(r.slopeRotations[0]).toBeCloseTo(orientation * theta, 11);
    expect(r.elastic).toBeCloseTo(0.5 * torque * (theta - alpha) + (membrane * z) / 4, 12);
    const energy = (x: number) => {
      d.slopeAngle[0] = orientation * alpha + x;
      return triangleShellResponse(d).elastic;
    };
    expect((energy(1e-6) - energy(-1e-6)) / 2e-6).toBeCloseTo(r.slopeReactions[0]!, 9);
    d.slopeAngle[0] = orientation * alpha;
    const u = d.displacement;
    for (const j of u.keys()) {
      const at = (x: number) =>
        triangleShellResponse(
          d,
          u.map((v, k) => v + (j === k ? x : 0))
        ).internal;
      const a = at(1e-6),
        b = at(-1e-6);
      close(
        r.tangent.map((row) => row[j]!),
        a.map((v, k) => (v - b[k]!) / 2e-6),
        2e-6
      );
    }
  }
});

function cantilever(p: number, angle: number): TriangleShellOptions {
  const nodes = [],
    elements = [];
  for (let i = 0; i <= 4; i++) {
    for (const j of [0, 1])
      nodes.push({ position: [0.25 * i, 0.23 * j, 0], fixed: [i === 0, i === 0, i === 0] });
    if (i === 4) continue;
    const a = 2 * i;
    for (const t of [
      [a, a + 2, a + 3],
      [a, a + 3, a + 1],
    ])
      elements.push({ ...iso, nodes: t, followerPressure: p });
  }
  return { nodes, elements, slopes: [{ nodes: [1, 0], angle }] };
}
it('rotates the pressurized cantilever with a prescribed slope, preserving reaction force and moment balance through unloading', () => {
  const angle = 0.1;
  const d = createTriangleShell(cantilever(1, 0));
  const s = loadContinuum(
    serializeContinuum(
      { version: 1, type: 'sparse-triangle-shell', options: cantilever(1, angle) },
      'yaml'
    ),
    'yaml'
  );
  if (s.type !== 'sparse-triangle-shell') throw Error('scenario');
  const options = { steps: 4, maxIterations: 40 };
  solveTriangleShell(d, options);
  solveSparseTriangleShell(s, options);
  expect(d.displacement.at(-1)).toBeCloseTo(0.40856660129, 7);
  const x = s.rest.map((v, i) => v + s.displacement[i]!);
  const y = d.rest.map((v, i) => v + d.displacement[i]!);
  for (let i = 0; i < y.length; i += 3) {
    close(
      x.slice(i, i + 3),
      [
        Math.cos(angle) * y[i]! - Math.sin(angle) * y[i + 2]!,
        y[i + 1]!,
        Math.sin(angle) * y[i]! + Math.cos(angle) * y[i + 2]!,
      ],
      2e-7
    );
  }
  const r = sparseTriangleShellResponse(s);
  const applied = sparseTriangleShellLoadResponse(s).force;
  const result = balance(
    applied.map((v, j) => v + s.reaction[j]!),
    x
  );
  close(result.sum, [0, 0, 0], 1e-7);
  close(result.moment, [0, r.slopeReactions[0]!, 0], 1e-7);
  expect(r.slopeReactions[0]).toBeCloseTo(triangleShellResponse(d).slopeReactions[0]!, 8);
  s.followerPressure.fill(0);
  solveSparseTriangleShell(s, options);
  expect(s.displacement.at(-1)).toBeCloseTo(Math.sin(angle), 7);
  expect(sparseTriangleShellResponse(s).elastic).toBeLessThan(1e-15);
}, 30000);

it('ramps a moving slope through adaptive stages and rolls back distributed load histories on failure', () => {
  const options = {
    nodes,
    elements,
    slopes,
    edgeLoads: [{ nodes: [1, 2], traction: [0, 0, 0.1], scale: 0 }],
  };
  const s = createSparseTriangleShell(options);
  const angle = 1e-6,
    time = 0.08;
  const k = (2 * L * D) / h ** 3,
    m = (iso.density * iso.thickness * L * h) / 6,
    w = Math.sqrt(k / m);
  s.slopeAngle[0] = angle;
  const result = stepAdaptive(s, time, {
    relativeTolerance: 1e-5,
    displacementTolerance: 1e-14,
    velocityTolerance: 1e-13,
    newton: { absoluteTolerance: 1e-14 },
  });
  expect(result.accepted).toBeGreaterThan(1);
  expect(
    Math.abs(s.displacement[8]! - h * angle * (1 - Math.sin(w * time) / (w * time)))
  ).toBeLessThan(1e-12);
  close(s.previousSlopeAngle, [angle], 1e-14);
  s.followerPressure[0] = 3;
  s.edgeScale[0] = 0.4;
  stepSparseTriangleShell(s, 0.005);
  const state = () => [
    s.time,
    ...[
      s.previousFollowerPressure,
      s.previousEdgeScale,
      s.previousSlopeAngle,
      s.displacement,
      s.velocity,
      s.reaction,
    ].map((v) => v.slice()),
  ];
  const before = state();
  s.followerPressure[0] = 800;
  s.edgeScale[0] = 3;
  s.slopeAngle[0] = 0.7;
  expect(() => solveSparseTriangleShell(s, { steps: 3, maxIterations: 1 })).toThrow();
  expect(() => stepAdaptive(s, 0.05, { initialStep: 0.0001, maxAttempts: 1 })).toThrow(
    AdaptiveStepError
  );
  expect(state()).toEqual(before);
}, 30000);

it('rejects incompatible supports, internal edges, duplicate slopes and invalid edits', () => {
  const o = { nodes, elements, slopes };
  expect(() => createTriangleShell({ ...o, slopes: [...slopes, { nodes: [1, 0] }] })).toThrow(
    /Duplicate/
  );
  expect(() => createTriangleShell({ ...o, slopes: [{ nodes: [0, 2] }] })).toThrow(/fixed/);
  expect(() => createTriangleShell({ ...o, formulation: 'chrono-10' })).toThrow(/variational/);
  expect(() => createTriangleShell({ ...o, loadAssembly: 'chrono-10' })).toThrow(/whole-node/);
  expect(() =>
    createTriangleShell({ ...o, edgeLoads: [{ nodes: [0, 8], traction: [0, 0, 0] }] })
  ).toThrow(/exterior/);
  expect(() =>
    createTriangleShell({
      ...o,
      nodes: [...nodes, { position: [0, -1, 0] }],
      elements: [...elements, { ...iso, nodes: [1, 0, 3] }],
    })
  ).toThrow(/exterior/);
  const s = createSparseTriangleShell(o);
  s.slopeAngle[0] = Math.PI;
  expect(() => sparseTriangleShellResponse(s)).toThrow(/Ambiguous/);
  s.slopeAngle[0] = 0;
  s.prescribed[2] = 0.1;
  expect(() => stepSparseTriangleShell(s, 0.01)).toThrow(/stationary/);
  s.prescribed[2] = 0;
  s.followerPressure[0] = Infinity;
  expect(() => stepSparseTriangleShell(s, 0.01)).toThrow(/finite/);
  expect(s.time).toBe(0);
});
