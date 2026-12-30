import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  createSolid,
  createSparseSolid,
  sparseSolidResponse,
  solidStressAt,
  stepSolid,
  stepSparseSolid,
  type SolidOptions,
} from '../src/index';

const table = (name: string) =>
  readFileSync(new URL('fixtures/chrono-hexa20-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
const input = table('nodes'),
  stress = table('stress'),
  motion = table('motion');

for (const shape of [3, 6]) {
  const reduced = shape === 6;
  const rows = input.filter((r) => r[0] === shape);
  const options: SolidOptions = {
    nodes: rows.map((r, i) => ({
      position: r.slice(3, 6),
      fixed: Array(3).fill(i < 4 || (i >= 8 && i < 12)),
    })),
    elements: [
      {
        type: 'hexa',
        order: 2,
        integration: reduced ? 'reduced' : 'full',
        nodes: rows.map((r) => r[2]!),
        density: 2.7,
        young: 2700,
        poisson: 0.24,
      },
    ],
    material: 'corotational',
    corotation: 'chrono-10',
  };
  const rule = reduced ? 'reduced' : 'full';
  it(
    'matches Chrono 10 twenty-node forces, rotated stiffness and stress with ' +
      rule +
      ' integration',
    () => {
      const s = createSparseSolid(options);
      const u = Float64Array.from(rows.flatMap((r) => r.slice(6, 9)));
      const result = sparseSolidResponse(s, u, { freezeRotation: true });
      const direction = Array.from({ length: 60 }, (_, i) => Math.sin(0.387 * (i + 1)));
      const k = result.tangent.matvec(direction);
      const e = s.elements[0]!;
      if (e.type !== 'hexa') throw Error();
      expect(e.hexa.integration.length).toBe(reduced ? 8 : 27);
      expect(e.hexa.reducedVolume ?? e.volume).toBeCloseTo(rows[0]![16]!, 11);
      for (const r of rows) {
        const i = r[2]!;
        expect(s.mass[i]).toBeCloseTo(r[15]!, 11);
        for (let j = 0; j < 3; j++) {
          expect(result.internal[3 * i + j]).toBeCloseTo(r[9 + j]!, 8);
          expect(k[3 * i + j]).toBeCloseTo(r[12 + j]!, 7);
        }
      }
      const f = stress.find((r) => r[0] === shape)!;
      const p = solidStressAt(s, 0, f.slice(3, 6), u).corotational!;
      const D = p.stress;
      const values = [
        D[0]![0]!,
        D[1]![1]!,
        D[2]![2]!,
        D[0]![1]!,
        D[1]![2]!,
        D[0]![2]!,
        ...p.rotation.flat(),
      ];
      for (const [i, v] of values.entries()) expect(v).toBeCloseTo(f[i + 6]!, 8);
    }
  );
  if (reduced)
    it('includes the corner-frame spin in the default tangent at every midside', () => {
      const s = createSparseSolid(options);
      const u = Float64Array.from(rows.flatMap((r) => r.slice(6, 9)));
      const direction = Array.from({ length: 60 }, (_, i) => Math.sin(0.387 * (i + 1)));
      const k = sparseSolidResponse(s, u).tangent.matvec(direction);
      const force = (h: number) =>
        sparseSolidResponse(
          s,
          u.map((x, i) => x + h * direction[i]!)
        ).internal;
      const a = force(1e-6),
        b = force(-1e-6);
      for (const [i, value] of k.entries()) expect(value).toBeCloseTo((a[i]! - b[i]!) / 2e-6, 4);
    });
  it('matches Chrono 10 implicit first-step motion with ' + rule + ' integration', () => {
    const s = reduced ? createSolid(options) : createSparseSolid(options);
    const samples = motion.filter((r) => r[0] === shape);
    expect(samples.length).toBe(12);
    for (const row of samples) s.load.set(row.slice(4, 7), 3 * row[2]!);
    const settings = { relativeTolerance: 1e-11, absoluteTolerance: 1e-11 };
    if (s.type === 'solid') stepSolid(s, 0.001, settings);
    else stepSparseSolid(s, 0.001, settings);
    for (const row of samples)
      for (let j = 0; j < 3; j++) {
        expect(s.displacement[3 * row[2]! + j]).toBeCloseTo(row[7 + j]!, 10);
        expect(s.velocity[3 * row[2]! + j]).toBeCloseTo(row[10 + j]!, 9);
      }
  });
}
