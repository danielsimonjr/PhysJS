import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createFrame,
  createWarpingFrame,
  createSparseWarpingFrame,
  frameSection,
  frameEnergy,
  frameModes,
  stepFrame,
  stepSparseWarpingFrame,
  loadContinuum,
  serializeContinuum,
  type FrameBeamElement,
} from '../src/index';
const read = (name: string) =>
  readFileSync(new URL('./fixtures/chrono-timoshenko-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
const matrices = read('ordering'),
  paths = read('mass-paths');
function setup(r: number[], n: number, warping: boolean) {
  const [, L, EA, GJ, y, z, Iy, Iz, Jy, Jz] = r as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const elements = Array.from({ length: n }, (_, i) => ({
    nodes: [i, i + 1],
    up: [0, 1, 0],
    young: 1000,
    shear: 400,
    area: EA / 1000,
    density: 1000 / EA,
    torsion: GJ / 400,
    iy: Iy / 1000,
    iz: Iz / 1000,
    shearRigidity: [y, z],
    massInertia: [Jy, Jz],
    massInterpolation: 'chrono-10' as const,
  }));
  const nodes = Array.from({ length: n + 1 }, (_, i) => ({
    position: [(L * i) / n, 0, 0],
    fixed: Array<boolean>(warping ? 7 : 6).fill(!i),
  }));
  return { nodes, elements };
}
function open(r: number[], n = 1) {
  const input = setup(r, n, true);
  return {
    ...input,
    elements: input.elements.map((member) => ({ ...member, warpingConstant: 1e-5 })),
  };
}
const input = setup(matrices[0]!, 1, false);
const member = input.elements[0]!;
it('matches the native consistent mass for both principal orders without changing the original stiffness matrix', () => {
  const rows = read('matrices').filter((r) => !r[3]);
  expect(rows).toHaveLength(12);
  for (const r of rows) {
    const opt = setup(r[4] ? matrices[0]! : matrices.find((x) => x[0] === 10)!, 1, false);
    const { massInertia: _omit, ...m } = opt.elements[0]!;
    const L = r[0]!;
    const nodes = [{ position: [0, 0, 0] }, { position: [L, 0, 0] }];
    const element = {
      ...m,
      iy: r[4] ? 0.002 : 0.001,
      iz: r[4] ? 0.001 : 0.002,
      shearRigidity: [r[1]!, r[2]!],
    };
    const frame = createFrame({ nodes, elements: [element] });
    const original = createFrame({
      nodes,
      elements: [{ ...element, massInterpolation: 'elastic' }],
    });
    expect(frame.stiffness).toEqual(original.stiffness);
    const law = frame.elements[0]!.massInterpolation!;
    expect(law.massAngle).toBeCloseTo(r[5]!, 13);
    for (const i of [0, 1]) expect(law.parameters[i]).toBeCloseTo(r[8 + i]!, 10);
    const err = Math.max(...frame.mass.flat().map((v, i) => Math.abs(v - r[154 + i]!)));
    expect(err).toBeLessThan(1e-14);
    if (!r[4]) expect(frame.mass).toEqual(original.mass);
  }
});
it('resolves independent line inertias, a tie, and interchanged bending rigidities across frame solvers', () => {
  expect(matrices.length).toBe(6);
  for (const r of matrices) {
    const f = createFrame(setup(r, 1, false));
    const d = createWarpingFrame(open(r)),
      s = createSparseWarpingFrame(open(r));
    const law = f.elements[0]!.massInterpolation!;
    expect(law.massAngle).toBeCloseTo(r[10]!, 13);
    expect(d.elements[0]!.massInterpolation).toEqual(law);
    expect(s.elements[0]!.massInterpolation).toEqual(law);
    const index = (i: number) => i + (i >= 6 ? 1 : 0);
    let err = 0;
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        const K = r[19 + 12 * i + j]!,
          M = r[163 + 12 * i + j]!;
        err = Math.max(err, Math.abs(f.stiffness[i]![j]! - K), Math.abs(f.mass[i]![j]! - M));
        if (i % 6 === 3 || j % 6 === 3) continue;
        const a = index(i),
          b = index(j);
        err = Math.max(
          err,
          Math.abs(d.mass[a]![b]! - M),
          Math.abs(s.mass.get(a, b) - M),
          Math.abs(d.stiffness[a]![b]! - K),
          Math.abs(s.stiffness.get(a, b) - K)
        );
      }
    expect(err).toBeLessThan(2e-12);
  }
});
it('tracks two-axis native pulse and free motion after release in dense and sparse assembly', () => {
  expect(paths).toHaveLength(12);
  for (let i = 0; i < paths.length; i += 4) {
    const r = paths[i]!,
      section = matrices.find((x) => x[0] === r[0])!,
      n = r[1]!,
      h = r[2]!;
    const f = createFrame(setup(section, n, false)),
      s = createSparseWarpingFrame(open(section, n));
    for (const row of paths.slice(i, i + 4)) {
      f.load.set(row.slice(4, 7), 6 * n);
      s.load.set(row.slice(4, 7), 7 * n);
      for (let j = Math.round(f.time / h); j < row[3]!; j++) {
        stepFrame(f, h, 'backward-euler');
        stepSparseWarpingFrame(s, h, 'backward-euler', {
          relativeTolerance: 1e-11,
          absoluteTolerance: 1e-13,
        });
      }
      const x = [...f.displacement.slice(-6), ...f.velocity.slice(-6)];
      const y = [...s.displacement.slice(-7, -1), ...s.velocity.slice(-7, -1)];
      for (let k = 0; k < 12; k++) {
        const value = row[7 + k]!;
        expect(Math.abs(x[k]! - value)).toBeLessThan(k % 3 ? 1e-12 : 1.1e-8);
        expect(Math.abs(y[k]! - value)).toBeLessThan(k % 3 ? 9e-11 : 1.1e-8);
      }
    }
  }
}, 30000);
it('conserves rigid-mode kinetic energy and gravity work while leaving elastic field recovery unchanged', () => {
  const m = createFrame({ ...input, gravity: [0, -4, 0] });
  const { massInterpolation: _remove, ...defaultMember } = member;
  const original = createFrame({ ...input, elements: [defaultMember] });
  const angle = 1.8,
    speed = 0.3;
  m.velocity.set([0, speed, 0, 0, 0, angle, 0, speed + angle, 0, 0, 0, angle]);
  const twice = speed ** 2 + angle * speed + angle ** 2 / 3 + member.massInertia[1]! * angle ** 2;
  expect(frameEnergy(m).kinetic * 2).toBeCloseTo(twice, 12);
  expect(m.load[1]! + m.load[7]!).toBeCloseTo(-4, 12);
  expect(m.load[5]! + m.load[7]! + m.load[11]!).toBeCloseTo(-2, 12);
  expect(m.load.reduce((sum, x, i) => sum + m.velocity[i]! * x, 0)).toBeCloseTo(
    -4 * (speed + angle / 2),
    12
  );
  expect(frameModes(m)).not.toEqual(frameModes(original));
  m.displacement.set([0, 0.02, -0.04, 0.013, 0.11, 0.31], 6);
  original.displacement.set(m.displacement);
  expect(frameSection(m, 0, 0.37)).toEqual(frameSection(original, 0, 0.37));
});
it('round trips the ordering rule and rejects unsupported geometries or arbitrary conventions', () => {
  for (const format of ['json', 'yaml'] as const) {
    const f = loadContinuum(
      serializeContinuum({ version: 1, type: 'frame', options: input }, format),
      format
    );
    if (f.type !== 'frame') throw Error(f.type);
    expect(f.mass).toEqual(createFrame(input).mass);
    const s = loadContinuum(
      serializeContinuum(
        { version: 1, type: 'sparse-warping-frame', options: open(matrices[0]!) },
        format
      ),
      format
    );
    if (s.type !== 'sparse-warping-frame') throw Error(s.type);
    expect(s.mass.get(1, 1)).toBeCloseTo(f.mass[1]![1]!, 13);
  }
  const { shearRigidity: _remove, ...rigid } = member;
  const bad: FrameBeamElement[] = [
    rigid,
    { ...member, massInterpolation: 'invalid' as 'elastic' },
    { ...member, massCenter: [0.01, 0] },
    { ...member, elasticAngle: 0.3 },
    { ...member, massAngle: 0.3 },
    { ...member, iyz: 0.0001 },
    { ...member, shearCoupling: 0.01 },
    { ...member, massProduct: 0.0001 },
    { ...member, endSection: { iy: 0.003 } },
  ];
  for (const b of bad)
    expect(() => createFrame({ ...input, elements: [b] })).toThrow(/massInterpolation/);
  expect(() =>
    createSparseWarpingFrame({
      ...open(matrices[0]!),
      elements: [{ ...member, warpingConstant: 1e-5, shearCenter: [0.01, 0] }],
    })
  ).toThrow(/massInterpolation/);
});
