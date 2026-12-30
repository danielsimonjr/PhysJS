import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  quaternionRotate as rotate,
  quaternionFromAxisAngle as axis,
  quaternionMultiply as multiply,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialShell,
  createSparseSpatialShell,
  solveSpatialShell,
  solveSparseSpatialShell,
  stepSpatialShell,
  stepSparseSpatialShell,
  spatialShellResponse,
  sparseSpatialShellResponse,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type SpatialShell,
  type SparseSpatialShell,
  type SpatialShellOptions,
} from '../src/continuum';

type Shell = SpatialShell | SparseSpatialShell;
const fixed = [true, true, true, true, true, true];
const law = {
  lower: 0,
  upper: 1,
  normalStiffness: 20000,
  shearStiffness: 10000,
  strength: 100,
  fractureEnergy: 1,
  initialDamage: 1,
  sliding: { friction: 0.25 },
};
const material = { density: 40, young: 10000, poisson: 0.2, thickness: 0.1 };
function coupon() {
  const nodes = [0, 0.1].flatMap((z) =>
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ].map((p) => ({ position: [...p, z], fixed }))
  );
  const elements = [
    { nodes: [0, 1, 2, 3], ...material },
    { nodes: [4, 5, 6, 7], ...material },
  ];
  return { nodes, elements, interfaces: [law] };
}
function response(s: Shell) {
  return s.type === 'spatial-shell' ? spatialShellResponse(s) : sparseSpatialShellResponse(s);
}
function move(s: Shell, x: number, z: number, steps = 1) {
  for (let i = 4; i < 8; i++) s.prescribed.set([x, 0, z], 6 * i);
  if (s.type === 'spatial-shell') solveSpatialShell(s, { steps });
  else solveSparseSpatialShell(s, { steps });
  return response(s);
}
function result(v: Float64Array, k: number, first = 4) {
  return [0, 1, 2, 3].reduce((sum, i) => sum + v[6 * (i + first) + k]!, 0);
}
function balance(s: Shell, u: Float64Array, internal: Float64Array) {
  for (let k = 0; k < 3; k++) {
    const a = (k + 1) % 3,
      b = (k + 2) % 3;
    let force = 0,
      moment = 0;
    for (let i = 0; i < u.length / 3; i++) {
      force += internal[6 * i + k]!;
      moment +=
        internal[6 * i + k + 3]! +
        (s.rest[3 * i + a]! + u[3 * i + a]!) * internal[6 * i + b]! -
        (s.rest[3 * i + b]! + u[3 * i + b]!) * internal[6 * i + a]!;
    }
    expect(force).toBeCloseTo(0, 9);
    expect(moment).toBeCloseTo(0, 9);
  }
}

it('returns tangential traction to the Coulomb disk, sticks after reversal and dissipates sliding work', () => {
  for (const s of [createSpatialShell(coupon()), createSparseSpatialShell(coupon())]) {
    const closed = move(s, 0, -0.004);
    expect(result(closed.internal, 2)).toBeCloseTo(-80, 10);
    expect(closed.elastic).toBeCloseTo(0.16, 10);
    const first = move(s, 0.001, -0.004);
    expect(result(first.internal, 0)).toBeCloseTo(10, 9);
    expect(first.elastic).toBeCloseTo(0.165, 10);
    expect(first.dissipated).toBeCloseTo(1, 10);
    const slipped = move(s, 0.01, -0.004, 4);
    expect(result(slipped.internal, 0)).toBeCloseTo(20, 9);
    expect(result(slipped.internal, 0, 0)).toBeCloseTo(-20, 9);
    expect(slipped.dissipated).toBeCloseTo(1.16, 10);
    expect(slipped.elastic).toBeCloseTo(0.18, 10);
    balance(s, s.displacement, slipped.internal);
    const reverse = move(s, 0.009, -0.004);
    expect(result(reverse.internal, 0)).toBeCloseTo(10, 9);
    expect(reverse.dissipated).toBeCloseTo(1.16, 10);
    const opened = move(s, 0.009, 0.01);
    expect(opened.dissipated).toBeCloseTo(1.165, 10);
    expect(Math.hypot(...opened.internal)).toBeLessThan(1e-9);
    expect(opened.interfaces[0]!.points.every((p) => p.sliding?.state === 'open')).toBe(true);
    move(s, -0.13, 0.01);
    const closedAgain = move(s, -0.13, -0.004);
    expect(result(closedAgain.internal, 0)).toBeCloseTo(0, 9);
    expect(result(closedAgain.internal, 2)).toBeCloseTo(-80, 9);
  }
});

it('releases each material point and moves the compression patch across a seam and off a free edge', () => {
  const mesh = coupon();
  mesh.nodes.push({ position: [2, 0, 0], fixed }, { position: [2, 1, 0], fixed });
  mesh.elements.push({ nodes: [1, 8, 9, 2], ...material });
  const opts = {
    ...mesh,
    interfaces: [{ ...law, initialDamage: 0, sliding: { friction: 0, neighbors: [2] } }],
  };
  for (const s of [createSpatialShell(opts), createSparseSpatialShell(opts)]) {
    const detach = move(s, 0, 0.025, 4);
    expect(detach.dissipated).toBeCloseTo(1, 10);
    for (const [shift, count, ids] of [
      [0, 4, [0, 0, 0, 0]],
      [0.5, 4, [0, 2, 2, 0]],
      [1.1, 4, [2, 2, 2, 2]],
      [1.5, 2, [2, null, null, 2]],
      [2, 0, [null, null, null, null]],
      [0, 4, [0, 0, 0, 0]],
    ] as const) {
      const r = move(s, shift, -0.004);
      expect(r.interfaces[0]!.points.map((p) => p.sliding?.panel)).toEqual([...ids]);
      expect(result(r.internal, 2)).toBeCloseTo(-20 * count, 9);
      expect(result(r.internal, 0)).toBeCloseTo(0, 9);
      balance(s, s.displacement, r.internal);
    }
  }
});

it('preserves sticking traction and prestored slip under a superposed finite rotation and translation', () => {
  const s = createSpatialShell(coupon());
  const state = move(s, 0.001, -0.004);
  const R = axis([0, 0.6, 0.8], 2.4);
  const u = s.displacement.slice(),
    q = s.rotation.slice();
  for (let i = 0; i < 8; i++) {
    const x = Array.from(u.slice(3 * i, 3 * i + 3), (v, j) => v + s.rest[3 * i + j]!);
    u.set(
      rotate(R, x).map((v, j) => v + 0.25 - s.rest[3 * i + j]!),
      3 * i
    );
    q.set(R, 4 * i);
  }
  const r = spatialShellResponse(s, u, q);
  expect(r.elastic).toBeCloseTo(state.elastic, 10);
  expect(r.dissipated).toBeCloseTo(state.dissipated, 10);
  for (let i = 0; i < 48; i += 3) {
    const expected = rotate(R, Array.from(state.internal.slice(i, i + 3)));
    for (let j = 0; j < 3; j++) expect(r.internal[i + j]).toBeCloseTo(expected[j]!, 8);
  }
  balance(s, u, r.internal);
});

for (const friction of [0, 0.25, 20])
  it(
    'differentiates moving projections, pressure, shear and all moment arms at friction ' +
      friction,
    () => {
      const mesh = { ...coupon(), interfaces: [{ ...law, sliding: { friction } }] };
      const s = createSpatialShell(mesh),
        sparse = createSparseSpatialShell(mesh);
      const q = s.rotation.slice(),
        u = s.displacement.map(
          (_, i) => 0.001 * Math.sin(i * 1.7) + (i < 12 ? 0 : [0.035, 0.014, -0.008][i % 3]!)
        );
      for (let i = 0; i < 8; i++) q.set(axis([0.8, 0, 0.6], 0.004 * Math.sin(1 + i)), 4 * i);
      const r = spatialShellResponse(s, u, q),
        csr = sparseSpatialShellResponse(sparse, u, q);
      balance(s, u, r.internal);
      expect(r.internal).toEqual(csr.internal);
      for (const p of r.interfaces[0]!.points) {
        expect(p.sliding?.state).toBe(!friction ? 'smooth' : friction === 0.25 ? 'slip' : 'stick');
      }
      function perturb(k: number, h: number) {
        const v = u.slice(),
          w = q.slice(),
          i = Math.floor(k / 6),
          j = k % 6;
        if (j < 3) v[3 * i + j]! += h;
        else
          w.set(
            multiply(
              axis(
                [0, 1, 2].map((a) => Number(a === j - 3)),
                h
              ),
              Array.from(q.slice(4 * i, 4 * i + 4))
            ),
            4 * i
          );
        return spatialShellResponse(s, v, w);
      }
      const h = 2e-6;
      let maxErr = 0;
      for (let k = 0; k < 48; k++) {
        const a = perturb(k, h),
          b = perturb(k, -h);
        if (!friction) expect((a.elastic - b.elastic) / (2 * h)).toBeCloseTo(r.internal[k]!, 5);
        for (let i = 0; i < 48; i++) {
          const K = r.tangent[i]![k]!;
          expect(K).toBeCloseTo(csr.tangent.get(i, k), 9);
          maxErr = Math.max(maxErr, Math.abs((a.internal[i]! - b.internal[i]!) / (2 * h) - K));
        }
      }
      expect(maxErr).toBeLessThan(1e-5);
    },
    30000
  );

it('matches backward Euler stopping under uniform Coulomb shear and rolls back direct and adaptive failures', () => {
  const mesh = coupon();
  const options = {
    ...mesh,
    nodes: mesh.nodes.map((v, i) => ({
      ...v,
      fixed: i < 4 ? fixed : [false, true, true, true, true, true],
    })),
  };
  for (const s of [createSpatialShell(options), createSparseSpatialShell(options)]) {
    move(s, 0, -0.004);
    for (let i = 4; i < 8; i++) s.velocity[6 * i] = 0.5;
    const step = (maxIterations = 30) =>
      s.type === 'spatial-shell'
        ? stepSpatialShell(s, 0.01, { maxIterations })
        : stepSparseSpatialShell(s, 0.01, { maxIterations });
    const before = structuredClone(s);
    expect(() => step(1)).toThrow();
    expect(s).toEqual(before);
    expect(() => stepAdaptive(s, 0.01, { maxAttempts: 1, relativeTolerance: 1e-8 })).toThrow();
    expect(s).toEqual(before);
    for (let i = 1; i <= 5; i++) {
      step();
      const v = 0.5 - 0.05 * i,
        x = 0.005 * i - 0.00025 * i * (i + 1);
      for (let j = 4; j < 8; j++) {
        expect(s.velocity[6 * j]).toBeCloseTo(v, 9);
        expect(s.displacement[3 * j]).toBeCloseTo(x, 9);
      }
      const r = response(s);
      expect(r.dissipated).toBeCloseTo(1 + 20 * (x - 0.002), 9);
      expect(result(r.internal, 0)).toBeCloseTo(20, 9);
    }
    const report = stepAdaptive(s, 0.002, { relativeTolerance: 0.001 });
    expect(report.reason).toBe('completed');
    expect(s.velocity[24]).toBeCloseTo(0.24, 8);
    expect(response(s).dissipated).toBeGreaterThan(1.3);
  }
}, 30000);

it('validates contact patches, friction and stored loss before updates', () => {
  for (const sliding of [
    { friction: -0.1 },
    { friction: NaN },
    { friction: 0, neighbors: [0] },
    { friction: 0, neighbors: [1] },
    { friction: 0.2, neighbors: [9] },
    { friction: 1, neighbors: [1.1] },
  ]) {
    expect(() => createSpatialShell({ ...coupon(), interfaces: [{ ...law, sliding }] })).toThrow();
  }
  const s = createSparseSpatialShell(coupon());
  s.slidingHistory[3] = -1;
  expect(() => stepSparseSpatialShell(s, 0.01)).toThrow();
});

it('clips in-air and off-edge travel, then slides under the remaining part of the increment', () => {
  const s = createSpatialShell(coupon());
  move(s, 0, 0.004);
  const landing = move(s, 0.01, -0.004);
  expect(landing.dissipated).toBeCloseTo(1 + 20 * (0.005 - 0.002), 9);
  const other = createSpatialShell(coupon());
  move(other, 0.9, -0.004);
  const enter = move(other, 0.75, -0.004);
  const distance = (1 + 1 / Math.sqrt(3)) / 2 - 0.75;
  expect(enter.dissipated).toBeCloseTo(1 + 0.5 * 20 * (distance - 0.002), 9);
  expect(result(enter.internal, 0)).toBeCloseTo(-10, 9);
});

it('retains or discards shear memory according to the selected law', () => {
  const m = coupon();
  const s = createSpatialShell({
    ...m,
    interfaces: [{ ...law, sliding: { friction: 0.25, memory: 'one-step' } }],
  });
  move(s, 0, -0.004);
  const first = move(s, 0.001, -0.004);
  expect(result(s.reaction, 0)).toBeCloseTo(10, 9);
  expect(first.dissipated).toBeCloseTo(1.01, 9);
  expect(first.elastic).toBeCloseTo(0.16, 9);
  move(s, 0.001, -0.004);
  expect(result(s.reaction, 0)).toBeCloseTo(0, 9);
  expect(() => stepAdaptive(s, 0.01)).toThrow(/fixed time/);
});

it('loads the example, serializes it as JSON and recovers the same seam-crossing forces', () => {
  const path = new URL('../../examples/shell-sliding.yaml', import.meta.url);
  const text = readFileSync(path, 'utf8');
  const s = loadContinuum(text, 'yaml');
  if (s.type !== 'sparse-spatial-shell') throw Error();
  const options = (Bun.YAML.parse(text) as { options: SpatialShellOptions }).options;
  const d = loadContinuum(serializeContinuum({ version: 1, type: 'spatial-shell', options }));
  if (d.type !== 'spatial-shell') throw Error();
  for (const m of [s, d]) {
    move(m, 0, 0.025, 4);
    move(m, 0, -0.004, 4);
    const r = move(m, 0.5, -0.004, 4);
    expect(result(r.internal, 0)).toBeCloseTo(20, 9);
    expect(result(r.internal, 2)).toBeCloseTo(-80, 9);
    expect(r.interfaces[0]!.points.map((p) => p.sliding?.panel)).toEqual([0, 2, 2, 0]);
  }
});

it('solves free equilibrium in compression with sticking shear on a finite face', () => {
  const m = coupon();
  const options = {
    ...m,
    nodes: m.nodes.map((n, i) =>
      i < 4
        ? n
        : { ...n, fixed: [false, true, false, true, true, true], load: [2.5, 0, -20, 0, 0, 0] }
    ),
  };
  const s = createSparseSpatialShell(options);
  const report = solveSparseSpatialShell(s);
  expect(report.residual).toBeLessThan(1e-8);
  expect(report.linear.every((v) => v.converged)).toBe(true);
  for (let i = 4; i < 8; i++) {
    expect(s.displacement[3 * i]).toBeCloseTo(0.001, 10);
    expect(s.displacement[3 * i + 2]).toBeCloseTo(-0.004, 10);
  }
  expect(result(s.reaction, 0, 0)).toBeCloseTo(-10, 8);
  expect(result(s.reaction, 2, 0)).toBeCloseTo(80, 8);
});

it('reads the brake input and transfers momentum between two moving panels', () => {
  const txt = readFileSync(new URL('../../examples/sliding-brake.json', import.meta.url), 'utf8');
  const m = JSON.parse(txt).options as SpatialShellOptions;
  const opts = {
    ...m,
    nodes: m.nodes.map((node) => ({ ...node, fixed: [false, true, true, true, true, true] })),
  };
  for (const s of [createSpatialShell(opts), createSparseSpatialShell(opts)]) {
    for (let i = 4; i < 8; i++) {
      s.displacement[3 * i + 2] = -0.004;
      s.velocity[6 * i] = 0.5;
    }
    const initial = 2;
    if (s.type === 'spatial-shell') stepSpatialShell(s, 0.01);
    else stepSparseSpatialShell(s, 0.01);
    const momentum = s.velocity.map((v, i) => v * s.mass[i]!);
    expect(result(momentum, 0, 0)).toBeCloseTo(0.2, 8);
    expect(result(momentum, 0)).toBeCloseTo(initial - 0.2, 8);
  }
});
