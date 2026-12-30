import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createFinitePlastic,
  createSparseFinitePlastic,
  finitePlasticResponse,
  sparseFinitePlasticResponse,
  solveFinitePlastic,
  solveSparseFinitePlastic,
} from '../src/continuum';

// Each point in a nonuniform field was imposed on a separate Chrono 10.0.0
// ANCF brick throughout the path. Eigen assembled the measured face forces
// into the 30 quadratic nodal loads. See QUADRATIC_PLASTICITY.md.
function rows(name: string) {
  return readFileSync(new URL('fixtures/chrono-plastic-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
}
const loads = rows('nodes');
const faces = rows('points');
const parent = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [0.5, 0, 0],
  [0.5, 0.5, 0],
  [0, 0.5, 0],
  [0, 0, 0.5],
  [0.5, 0, 0.5],
  [0, 0.5, 0.5],
] as const;
for (const curve of [0, 0.45])
  for (const dp of [0, 1]) {
    it('replays nonuniform native brick histories, curvature ' + curve + ', DP ' + dp, () => {
      const options = {
        nodes: parent.map(([r, s, t]) => ({
          position: [r * (1 + curve * s), s, t],
          fixed: [true, true, true],
        })),
        forceVolume: 'current',
        elements: [
          {
            type: 'tetra',
            order: 2,
            nodes: parent.map((_, i) => i),
            density: 1,
            young: 1000,
            poisson: 0.25,
            yieldStress: 40,
            hardening: 100,
            ...(dp && {
              druckerPrager: { frictionAngle: Math.PI / 6, dilationAngle: (17 * Math.PI) / 180 },
            }),
          },
        ],
      } as const;
      const states = loads.filter(([c, d]) => c === curve && d === dp);
      expect(states).toHaveLength(7);
      for (const m of [createFinitePlastic(options), createSparseFinitePlastic(options)]) {
        let pointError = 0,
          forceError = 0;
        for (const [step, row] of states.entries()) {
          expect(row[2]).toBe(step);
          expect(row).toHaveLength(35);
          const b = row[3]!,
            a = row[4]!;
          for (const [id, [r, s, t]] of parent.entries())
            m.prescribed.set(
              [b * r * (s - 0.25), -0.45 * b * r * r + a * t * r, a * s * t + 0.03 * b * r * s],
              3 * id
            );
          if (m.type === 'finite-plastic') solveFinitePlastic(m);
          else solveSparseFinitePlastic(m);
          const result =
            m.type === 'finite-plastic' ? finitePlasticResponse(m) : sparseFinitePlasticResponse(m);
          const center = result.elements[0]!;
          const matches = faces.filter(([c, d, i]) => c === curve && d === dp && i === step);
          expect(matches).toHaveLength(15);
          for (const [p, point] of [...center.points!, center].entries()) {
            const sample = matches[p]!;
            expect(sample[3]).toBe(p);
            expect(sample).toHaveLength(13);
            for (const [i, x] of point.piola.flat().entries())
              pointError = Math.max(pointError, Math.abs(point.jacobian * x - sample[4 + i]!));
          }
          for (const [i, force] of m.reaction.entries())
            forceError = Math.max(forceError, Math.abs(force - row[5 + i]!));
        }
        expect(pointError).toBeLessThan(1e-9);
        expect(forceError).toBeLessThan(1e-9);
      }
    });
  }
