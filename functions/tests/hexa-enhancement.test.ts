import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createStructure,
  createSparseStructure,
  elementStress,
  solveStatic,
  solveSparseStatic,
  createSolid,
  solveSolid,
  solveSparseSolid,
  createSparseSolid,
  solidResponse,
  sparseSolidResponse,
  stepSolid,
  stepSparseSolid,
  solidModes,
  sparseSolidModes,
  chronoHexaEASForces,
  hexaFaceForces,
  hexaPoint,
  hexaStressAt,
  solidStressAt,
  createPlastic,
  createFinitePlastic,
  loadContinuum,
  serializeContinuum,
  stepAdaptive,
  AdaptiveStepError,
  type HexaElement,
  type SolidOptions,
  type HexaStrainRule,
} from '../src/index';

const read = (name: string) =>
  readFileSync(new URL('./fixtures/chrono-eas-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
const fields = read('fields');
const brick: HexaElement = {
  type: 'hexa',
  nodes: [0, 1, 2, 3, 4, 5, 6, 7],
  young: 2700000,
  poisson: 0.49,
  density: 2700,
};
const dimensions = [1.4, 0.48, 0.31];
const dir = Array.from({ length: 24 }, (_, i) => Math.cos(0.193 * (i + 1)));
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Array.from(a).reduce((sum, v, i) => sum + v * b[i]!, 0);
const mul = (K: readonly (readonly number[])[], v: ArrayLike<number>) =>
  K.map((row) => dot(row, v));
const peak = (v: ArrayLike<number>) => Math.max(...Array.from(v, Math.abs));
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-10) => {
  expect(a.length).toBe(b.length);
  expect(peak(Array.from(a, (v, i) => v - b[i]!))).toBeLessThan(tol);
};
const sample = (shape: number, pose: number) =>
  fields.filter((r) => r[0] === shape && r[2] === pose);
const uAt = (shape: number, pose: number) =>
  Float64Array.from(sample(shape, pose).flatMap((r) => r.slice(7, 10)));
function options(shape: number, enhancedStrain: HexaStrainRule = 'chrono-10'): SolidOptions {
  const nodes = sample(shape, 0).map((r) => ({
    position: r.slice(4, 7),
    fixed: Array<boolean>(3).fill([0, 3, 4, 7].includes(r[3]!)),
  }));
  return {
    nodes,
    elements: [{ ...brick, enhancedStrain }],
    material: 'stvk',
    massModel: 'consistent',
  };
}

it('matches ChElementHexaANCF_3813 forces and inertia, isolating the skew-cell imbalance from equilibrium', () => {
  expect(fields).toHaveLength(160);
  for (const shape of [1, 2, 4, 5]) {
    const o = { ...options(shape), gravity: [0.21, -0.52, -0.73] };
    const d = createSolid(o),
      s = createSparseSolid(o);
    let imbalance = 0;
    for (let p = 0; p < 5; p++) {
      const data = sample(shape, p),
        u = uAt(shape, p);
      const values = (i: number) => data.flatMap((r) => r.slice(i, i + 3));
      const a = solidResponse(d, u),
        b = sparseSolidResponse(s, u);
      close(a.internal, b.internal);
      close(d.massMatrix!.matvec(dir), values(16), 1e-12);
      close(s.load, values(19), 1e-12);
      const k = b.tangent.matvec(dir);
      close(mul(a.tangent, dir), k, 1e-7);
      const measured = chronoHexaEASForces(s, 0, dimensions, u);
      close(measured.internal, a.internal);
      close(measured.native, values(10), 5e-8);
      close(
        measured.native,
        measured.correction.map((v, i) => v + a.internal[i]!)
      );
      imbalance = Math.max(imbalance, peak(measured.resultant));
      if (shape <= 2) {
        close(a.internal, values(10), 5e-8);
        close(k, values(22), 0.012); // centered derivative of native forces
        if (shape === 1) close(k, values(13), 1e-7);
        if (shape === 2 && p === 4)
          expect(peak(k.map((v, i) => v - values(13)[i]!))).toBeGreaterThan(1000);
      }
      const force = [0, 0, 0],
        torque = [0, 0, 0],
        pos = d.rest.map((x, i) => x + u[i]!);
      for (let j = 0; j < 24; j += 3)
        for (let i = 0; i < 3; i++) {
          const m = j + ((i + 1) % 3),
            n = j + ((i + 2) % 3);
          force[i]! += a.internal[j + i]!;
          torque[i]! += pos[m]! * a.internal[n]! - pos[n]! * a.internal[m]!;
        }
      close(force, [0, 0, 0], 1e-9);
      close(torque, [0, 0, 0], 1e-9);
      if (p < 2) expect(Math.abs(a.elastic)).toBeLessThan(1e-20);
    }
    if (shape <= 2) expect(imbalance).toBeLessThan(1e-9);
    else expect(imbalance).toBeGreaterThan(14000);
  }
}, 30000);

it('recovers the affine strain patch in a warped cell and reports the rotating-frame drift', () => {
  const u = uAt(5, 2),
    o = options(5, 'eas9');
  const base = createSolid({ ...o, elements: [brick] });
  const d = createSolid(o),
    native = createSolid(options(5));
  const position = [0.33, -0.19, 0.77];
  const a = solidStressAt(d, 0, position, u),
    b = solidStressAt(native, 0, position, u);
  expect(peak(a.enhancement!.parameters)).toBeLessThan(1e-13);
  expect(peak(b.enhancement!.parameters)).toBeGreaterThan(0.01);
  close(a.stress.flat(), solidStressAt(base, 0, position, u).stress.flat(), 1e-7);
  close(solidResponse(d, u).internal, solidResponse(base, u).internal, 1e-8);
  close(d.massMatrix!.matvec(dir), base.massMatrix!.matvec(dir));
  expect(
    peak(native.massMatrix!.matvec(dir).map((x, i) => x - d.massMatrix!.matvec(dir)[i]!))
  ).toBeGreaterThan(1e-4);
  const s = createSparseStructure({ nodes: o.nodes, elements: o.elements });
  s.displacement.set(u);
  const stress = elementStress(s)[0]!;
  if (stress.type !== 'hexa') throw Error('cell');
  expect(peak(stress.enhancement!.parameters)).toBeLessThan(1e-13);
  close(hexaStressAt(s, 0, position).stress.flat(), stress.stress.flat(), 1e-7);
});

it('differentiates the minimized energy and tangent, preserving objectivity on warped geometry', () => {
  for (const rule of ['eas9', 'chrono-10'] as const) {
    const o = options(4, rule),
      s = createSolid(o);
    const linear = createStructure({ nodes: o.nodes, elements: o.elements });
    close(mul(solidResponse(s).tangent, dir), mul(linear.stiffness, dir), 1e-7);
    const u = uAt(4, 4),
      a = solidResponse(s, u);
    const b = solidResponse(s, uAt(4, 3));
    expect(a.elastic).toBeCloseTo(b.elastic, 8);
    const at = solidStressAt(s, 0, [-0.2, 0.55, 0.7], u);
    const center = a.elements[0]!;
    if (center.type !== 'hexa') throw Error('cell');
    close(center.enhancement!.parameters, at.enhancement!.parameters);
    expect(peak(center.enhancement!.addition.flat())).toBe(0);
    expect(peak(at.enhancement!.addition.flat())).toBeGreaterThan(0.001);
    const h = 1e-6;
    const trial = (k: number) =>
      solidResponse(
        s,
        u.map((x, i) => x + k * dir[i]!)
      );
    const p = trial(h),
      m = trial(-h);
    close(
      mul(a.tangent, dir),
      p.internal.map((x, i) => (x - m.internal[i]!) / (2 * h)),
      0.01
    );
    expect(Math.abs(dot(a.internal, dir) - (p.elastic - m.elastic) / (2 * h))).toBeLessThan(0.001);
    for (const [i, row] of a.tangent.entries())
      close(
        row,
        a.tangent.map((r) => r[i]!),
        1e-7
      );
  }
}, 30000);

it('replays a rotated native beam load reversal through JSON and YAML, retaining the accepted state on failed steps', () => {
  const o = options(2);
  const d = loadContinuum(
    serializeContinuum({ version: 1, type: 'solid', options: o }, 'json'),
    'json'
  );
  const s = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-solid', options: o }, 'yaml'),
    'yaml'
  );
  if (d.type !== 'solid' || s.type !== 'sparse-solid') throw Error('scenario');
  expect(s.free.length).toBe(12);
  const freq = solidModes(d)[0]!.frequency;
  expect(freq).toBeGreaterThan(0);
  expect(sparseSolidModes(s, 1).modes[0]!.frequency).toBeCloseTo(freq, 7);
  const rows = read('motion');
  expect(rows).toHaveLength(32);
  const tol = { absoluteTolerance: 1e-8, relativeTolerance: 1e-10 };
  for (const r of rows) {
    const t = r[2]!,
      sign = t <= 9 ? 1 : t <= 14 ? 0 : t <= 23 ? -1 : 0;
    for (const i of [1, 2, 5, 6])
      d.load.set(
        [i < 4 ? 240 : 150, i % 2 ? -110 : 10, 270 - 35 * i].map((x) => x * sign),
        3 * i
      );
    s.load.set(d.load);
    stepSolid(d, 0.003, tol);
    stepSparseSolid(s, 0.003, tol);
    close(s.displacement, d.displacement);
    close(s.velocity, d.velocity, 1e-8);
    close(s.reaction, d.reaction, 1e-6);
    close(s.displacement.slice(18, 21), r.slice(7, 10), 1e-11);
    close(s.velocity.slice(18, 21), r.slice(10), 1e-8);
  }
  const saved = [s.time, s.displacement.slice(), s.velocity.slice(), s.reaction.slice()];
  s.load[18] = 1e4;
  expect(() => stepSparseSolid(s, 0.01, { maxIterations: 1 })).toThrow();
  expect(() => stepAdaptive(s, 0.01, { maxAttempts: 1, initialStep: 0.001 })).toThrow(
    AdaptiveStepError
  );
  expect([s.time, s.displacement, s.velocity, s.reaction]).toEqual(saved);
}, 30000);

it('removes parasitic shear and volumetric bending stiffness in one-layer plane strain', () => {
  const k = 0.01,
    h = 0.1;
  for (const n of [1, 2])
    for (const poisson of [0.24, 0.4999]) {
      const nodes = Array.from({ length: n + 1 }, (_, i) =>
        [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([y, z]) => ({
          position: [i / n, y! * 0.1, (z! * h) / 2],
          fixed: [!i, true, !i],
        }))
      ).flat();
      const E = brick.young / (1 - poisson ** 2),
        mu = brick.young / (2 * (1 + poisson)),
        lambda = (2 * mu * poisson) / (1 - 2 * poisson);
      for (const enhanced of [false, true]) {
        const elements = Array.from({ length: n }, (_, i) => ({
          ...brick,
          nodes: [0, 4, 5, 1, 2, 6, 7, 3].map((j) => j + 4 * i),
          poisson,
          ...(enhanced && { enhancedStrain: 'eas9' as const }),
        }));
        const d = createStructure({ nodes, elements }),
          s = createSparseStructure({ nodes, elements });
        const id = n - 1,
          cell = s.elements[id]!;
        const f = hexaFaceForces(s, id, 1, (p) => [-E * k * p[2]!, 0, 0]);
        for (const [a, i] of cell.nodes.entries())
          for (let j = 0; j < 3; j++) s.load[3 * i + j]! += f[3 * a + j]!;
        d.load.set(s.load);
        solveStatic(d);
        solveSparseStatic(s, {
          relativeTolerance: 1e-10,
          absoluteTolerance: 1e-8,
          maxIterations: 2000,
        });
        close(d.displacement, s.displacement, 2e-10);
        const corner = hexaPoint(s, id, [1, -1, 1]);
        const ratio = corner.displacement[2]! / (k / 2);
        expect(ratio).toBeCloseTo(enhanced ? 1 : E / (lambda + 2 * mu + mu / (n * h) ** 2), 7);
        if (!enhanced) continue;
        const top = hexaStressAt(s, id, [0.42, -0.6, 1]);
        expect(top.stress[0]![0]! / ((-E * k * h) / 2)).toBeCloseTo(1, 7);
        close(top.stress[2]!, [0, 0, 0], 1e-4);
        expect(top.strain[2]![2]).toBeCloseTo(((poisson / (1 - poisson)) * k * h) / 2, 10);
      }
    }
}, 30000);

it('preserves uniform finite strain across an enhanced and an ordinary cell in static and adaptive solves', () => {
  const lengths = [0, 0.45, 1.6],
    width = 0.2,
    depth = 0.3;
  const nodes = lengths.flatMap((x) =>
    [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ].map(([y, z]) => ({
      position: [x, y! * width, z! * depth],
      fixed: [!x, true, true],
    }))
  );
  const elements = Array.from({ length: 2 }, (_, i) => ({
    ...brick,
    nodes: [0, 4, 5, 1, 2, 6, 7, 3].map((j) => j + 4 * i),
    ...(i === 1 && { enhancedStrain: 'eas9' as const }),
  }));
  const o = { nodes, elements, material: 'stvk' as const };
  const d = createSolid(o),
    s = createSparseSolid(o);
  const stretch = 1.071,
    nu = brick.poisson;
  const constrained = (brick.young * (1 - nu)) / (1 + nu) / (1 - 2 * nu);
  const load = (width * depth * stretch * constrained * (stretch ** 2 - 1)) / 2;
  const face = hexaFaceForces(d, 1, 1, [load / (width * depth), 0, 0]);
  for (const [i, j] of elements[1]!.nodes.entries()) d.load[3 * j] = face[3 * i]!;
  s.load.set(d.load);
  const controls = { steps: 2, relativeTolerance: 1e-12, absoluteTolerance: 1e-8 };
  solveSolid(d, controls);
  solveSparseSolid(s, controls);
  close(d.displacement, s.displacement);
  close(
    d.displacement,
    nodes.flatMap((n) => [n.position[0]! * (stretch - 1), 0, 0])
  );
  expect(d.reaction[0]!).toBeCloseTo(-load / 4, 6);
  const old = s.displacement.slice();
  expect(stepAdaptive(s, 0.001, { newton: { absoluteTolerance: 1e-7 } }).accepted).toBeGreaterThan(
    0
  );
  close(s.displacement, old);
  close(s.velocity, new Float64Array(36));
}, 30000);

it('rejects undefined formulations, invalid trials and ambiguous raw force inputs', () => {
  const o = options(1),
    elements = [{ ...brick, enhancedStrain: 'eas9' as const }];
  const mesh = { nodes: o.nodes, elements };
  expect(() => createSolid(mesh)).toThrow(/stvk/);
  expect(() => createSparseSolid({ ...mesh, material: 'corotational' })).toThrow(/stvk/);
  expect(() =>
    createSparseStructure({ ...mesh, elements: [{ ...elements[0]!, curvature: true }] })
  ).toThrow(/enhancedStrain/);
  expect(() =>
    createStructure({
      ...mesh,
      elements: [{ ...brick, enhancedStrain: 'unknown' as HexaStrainRule }],
    })
  ).toThrow(/enhancedStrain/);
  const plastic = { nodes: o.nodes, elements: [{ ...elements[0]!, yieldStress: 200 }] };
  expect(() => createPlastic(plastic)).toThrow(/enhancedStrain/);
  expect(() => createFinitePlastic(plastic)).toThrow(/enhancedStrain/);
  const d = createSolid(o),
    other = createSolid({ ...mesh, material: 'stvk' });
  expect(() => chronoHexaEASForces(other, 0, dimensions)).toThrow(/chrono-10/);
  expect(() => chronoHexaEASForces(d, 0, [1, 0, 1])).toThrow(/positive/);
  expect(() => chronoHexaEASForces(d, 0, dimensions, new Float64Array(23))).toThrow();
  expect(() =>
    chronoHexaEASForces(
      d,
      0,
      dimensions,
      d.rest.map((x) => -x)
    )
  ).toThrow(/hexahedron/);
});
