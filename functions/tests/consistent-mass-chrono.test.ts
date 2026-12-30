import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createStructure,
  createSparseStructure,
  stepStructure,
  stepSparseStructure,
  structureModes,
  sparseStructureModes,
} from '../src/continuum';

function rows(suffix = '') {
  return readFileSync(new URL('fixtures/chrono-mass' + suffix + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
}
const history = rows('-motion');

// First run the native Chrono 10.0.0 lumped control. The second uses the
// mass callback with independent 5³ Duffy–Gauss integration of the native
// shape functions. Both use Chrono's original stiffness and time stepper.
for (const row of rows()) {
  const curve = row[0]!,
    consistent = row[1]!;
  const massModel = consistent ? 'consistent' : 'lumped';
  it(
    'matches native motion on geometry ' + curve + ' with ' + massModel + ' inertia',
    () => {
      expect(row).toHaveLength(132);
      const nodes = Array.from({ length: 10 }, (_, i) => ({
        position: row.slice(2 + 3 * i, 5 + 3 * i),
        fixed: [i < 4, i < 4, i < 4],
        load: i === 4 ? [1, -2, 0.3] : i === 9 ? [0, 0.8, -0.7] : [0, 0, 0],
      }));
      const options = {
        nodes,
        massModel,
        quadraticConvention: 'chrono-10',
        elements: [
          {
            type: 'tetra',
            order: 2,
            young: 12000,
            poisson: 0.25,
            density: 3,
            nodes: nodes.map((_, i) => i),
          },
        ],
      } as const;
      const path = history.filter(([c, m]) => c === curve && m === consistent);
      expect(path).toHaveLength(6);
      const d = createStructure(options),
        s = createSparseStructure(options);
      const modes = structureModes(d),
        sm = sparseStructureModes(s, 4);
      for (const [i, mode] of sm.modes.entries())
        expect(mode.frequency).toBeCloseTo(modes[i]!.frequency, 6);
      for (const model of [d, s]) {
        let massError = 0,
          error = 0;
        for (let i = 0; i < 10; i++)
          for (let j = 0; j < 10; j++) {
            const value = model.massMatrix?.get(3 * i, 3 * j) ?? (i === j ? model.mass[i]! : 0);
            massError = Math.max(massError, Math.abs(value - row[32 + 10 * i + j]!));
          }
        let step = 0;
        for (const sample of path) {
          expect(sample).toHaveLength(21);
          while (step < sample[2]!) {
            if (model.type === 'structure') stepStructure(model, 0.0002);
            else
              stepSparseStructure(model, 0.0002, 'backward-euler', {
                absoluteTolerance: 1e-15,
                relativeTolerance: 1e-12,
              });
            step++;
          }
          for (let i = 0; i < 18; i++)
            error = Math.max(error, Math.abs(sample[3 + i]! - model.displacement[i + 12]!));
        }
        expect(massError).toBeLessThan(1e-13);
        expect(error).toBeLessThan(1e-11);
      }
    },
    15000
  );
}
