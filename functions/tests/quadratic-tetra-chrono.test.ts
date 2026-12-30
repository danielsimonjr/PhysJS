import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createStructure,
  createSparseStructure,
  solveStatic,
  solveSparseStatic,
  stepStructure,
  stepSparseStructure,
} from '../src/continuum';

// Independently recorded Chrono 10 ChElementTetraCorot_10 forces and
// displacements. See QUADRATIC_TETRAHEDRA.md for settings and differences.
function rows(file: string) {
  return readFileSync(
    new URL('fixtures/chrono-quadratic-' + file + '.csv', import.meta.url),
    'utf8'
  )
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
}
const captures = rows('tetra'),
  motion = rows('motion');
for (const geometry of [0, 1, 2, 3])
  for (const quadraticConvention of ['isoparametric', 'chrono-10'] as const)
    it(
      'compares Chrono 10 forces and supported motion for geometry ' +
        geometry +
        ' in ' +
        quadraticConvention,
      () => {
        const forces = captures.filter((row) => row[0] === geometry),
          solutions = motion.filter((row) => row[0] === geometry);
        expect(forces).toHaveLength(8);
        expect(solutions.map((row) => row[1])).toEqual([0, 1, 5, 10, 20, 50, 100]);
        const first = forces[0]!;
        const nodes = Array.from({ length: 10 }, (_, i) => ({
          position: first.slice(4 + 3 * i, 7 + 3 * i),
          fixed: [i < 4, i < 4, i < 4],
          load: i === 4 ? [1, -2, 0.3] : i === 9 ? [0, 0.8, -0.7] : [0, 0, 0],
        }));
        const model = {
          nodes,
          quadraticConvention,
          elements: [
            {
              type: 'tetra',
              order: 2,
              nodes: nodes.map((_, i) => i),
              young: 12000,
              poisson: 0.25,
              density: 3,
            },
          ],
        } as const;
        const d = createStructure(model),
          s = createSparseStructure(model);
        const volume = geometry === 3 ? 0.26159946666666667 : first[2]!;
        for (const state of [d, s]) {
          expect(state.elements[0]!.volume).toBeCloseTo(volume, 13);
          expect(state.mass[0]).toBeCloseTo(
            geometry === 3 && quadraticConvention === 'isoparametric' ? 0.07847984 : first[3]!,
            13
          );
        }
        let affine = 0,
          other = 0;
        for (const [i, row] of forces.entries()) {
          expect(row.length).toBe(94);
          expect(row[1]).toBe(i);
          const u = row.slice(34, 64);
          const f = s.stiffness.matvec(u);
          for (const [k, value] of f.entries()) {
            const dense = d.stiffness[k]!.reduce((sum, v, j) => sum + v * u[j]!, 0);
            expect(dense).toBeCloseTo(value, 10);
            const error = Math.max(Math.abs(value - row[k + 64]!), Math.abs(dense - row[k + 64]!));
            if (i < 3) affine = Math.max(affine, error);
            else other = Math.max(other, error);
          }
        }

        let frame = 0,
          equilibrium = 0,
          dynamic = 0;
        const options = { absoluteTolerance: 1e-15, relativeTolerance: 1e-12 };
        for (const row of solutions) {
          expect(row).toHaveLength(20);
          if (!row[1]) {
            solveStatic(d);
            solveSparseStatic(s, options);
          } else {
            while (frame < row[1]!) {
              stepStructure(d, 0.0002);
              stepSparseStructure(s, 0.0002, 'backward-euler', options);
              frame++;
            }
          }
          for (const [i, ref] of row.slice(2).entries()) {
            expect(d.displacement[i + 12]).toBeCloseTo(s.displacement[i + 12]!, 10);
            const error = Math.max(
              Math.abs(ref - d.displacement[i + 12]!),
              Math.abs(ref - s.displacement[i + 12]!)
            );
            if (row[1]) dynamic = Math.max(dynamic, error);
            else equilibrium = Math.max(equilibrium, error);
          }
          // Chrono starts the transient in a fresh, unloaded configuration.
          if (!row[1]) for (const state of [d, s]) state.displacement.fill(0);
        }
        if (quadraticConvention === 'chrono-10') {
          expect(affine).toBeLessThan(2e-10);
          expect(other).toBeLessThan(2e-11);
          expect(equilibrium).toBeLessThan(1e-12);
          expect(dynamic).toBeLessThan(1e-12);
        } else if (geometry < 2) {
          expect(affine).toBeLessThan(2e-10);
          expect(other).toBeLessThan(2e-7);
          expect(equilibrium).toBeLessThan(3e-11);
          expect(dynamic).toBeLessThan(3e-11);
        } else {
          // Chrono's stiffness uses different midside geometry and its lumped
          // mass uses the four-corner volume. Track the measured discrepancies.
          const shifted = geometry === 2;
          expect(affine).toBeCloseTo(shifted ? 0.33181894033388265 : 0.7943661257865335, 8);
          expect(other).toBeCloseTo(shifted ? 0.9693361704076802 : 1.6108021128547723, 8);
          expect(equilibrium).toBeCloseTo(
            shifted ? 0.00008199452508429411 : 0.00013462234601561692,
            11
          );
          expect(dynamic).toBeCloseTo(shifted ? 0.00010210106714179354 : 0.00043514155222486, 11);
        }
      }
    );
