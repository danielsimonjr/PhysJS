import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createFinitePlastic,
  solveFinitePlastic,
  solveSparseFinitePlastic,
} from '../src/continuum';
import { cube } from './plastic-cube';

// Native Chrono 10.0.0 ChElementHexaANCF_3813_9. Each group of five rows
// starts with identity plastic metric. The CSV stores F and three face loads
// in row-major order. See DRUCKER_PRAGER.md for all settings and zero-angle behavior.
const samples = readFileSync(new URL('fixtures/chrono-dilation.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => {
    const [path, type, h, psi, ...data] = row.split(',');
    const calibration = (['tension', 'compression', 'shear'] as const)[Number(type) - 1]!;
    return {
      path,
      calibration,
      hardening: Number(h),
      degrees: Number(psi),
      gradient: data.slice(0, 9).map((x, i) => Number(x) - Number(i % 4 === 0)),
      faces: data.slice(9).map(Number),
    };
  });

const nodes = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
].map((position) => ({ position, fixed: [true, true, true] }));
function material(sample: (typeof samples)[number], dilationAngle: number) {
  return {
    type: 'tetra',
    nodes: [0, 1, 2, 3],
    young: 1000,
    poisson: 0.25,
    density: 1,
    yieldStress: 40,
    hardening: sample.hardening,
    druckerPrager: { frictionAngle: Math.PI / 6, dilationAngle, calibration: sample.calibration },
  } as const;
}
function impose(
  m: { prescribed: Float64Array; rest: Float64Array },
  gradient: number[],
  count: number
) {
  for (let k = 0; k < count; k++)
    for (let i = 0; i < 3; i++)
      m.prescribed[3 * k + i] = [0, 1, 2].reduce(
        (sum, j) => sum + gradient[i * 3 + j]! * m.rest[3 * k + j]!,
        0
      );
}
function traction(tip: Float64Array, k: number) {
  return 6 * tip[3 * ((k % 3) + 1) + Math.floor(k / 3)]!;
}
for (const degrees of [5, 17, 0]) {
  it(
    'reproduces all Chrono components for ' +
      degrees +
      ' degrees of dilatancy at its effective flow slope',
    () => {
      const rows = samples.filter((row) => row.degrees === degrees);
      expect(rows).toHaveLength(90);
      const angle = degrees ? (degrees * Math.PI) / 180 : Math.atan(Math.sqrt(3) * 1e-6);
      let denseError = 0,
        sparseError = 0;
      for (let i = 0; i < rows.length; i += 5) {
        const sample = rows[i]!,
          element = material(sample, angle);
        const single = createFinitePlastic({ forceVolume: 'current', nodes, elements: [element] });
        const fix = sample.path === 'volume' && sample.hardening === 0;
        const mesh = cube(fix, element, 'current');
        for (const row of rows.slice(i, i + 5)) {
          expect(row.path).toBe(sample.path);
          expect(row.faces).toHaveLength(9);
          impose(single, row.gradient, 4);
          impose(mesh, row.gradient, fix ? 9 : 8);
          solveFinitePlastic(single);
          solveSparseFinitePlastic(mesh, {
            absoluteTolerance: 1e-12,
            relativeTolerance: 1e-14,
            linear: { absoluteTolerance: 1e-14, relativeTolerance: 1e-11 },
          });
          for (let j = 0; j < 3; j++) {
            expect(mesh.reaction[24 + j]).toBeCloseTo(0, 9);
            expect(mesh.displacement[24 + j]).toBeCloseTo(0.5 * mesh.prescribed[21 + j]!, 9);
          }
          for (const [k, measured] of row.faces.entries()) {
            let force = 0;
            for (let n = 0; n < 8; n++)
              force += mesh.reaction[3 * n + Math.floor(k / 3)]! * mesh.rest[3 * n + (k % 3)]!;
            denseError = Math.max(denseError, Math.abs(traction(single.reaction, k) - measured));
            sparseError = Math.max(sparseError, Math.abs(force - measured));
          }
        }
      }
      expect(denseError).toBeLessThan(1e-11);
      expect(sparseError).toBeLessThan(1e-11);
    }
  );
}

it('quantifies exact zero dilation and rejects inadmissible tensile paths without changing history', () => {
  const rows = samples.filter((row) => row.degrees === 0);
  let maxDifference = 0,
    accepted = 0,
    blocked = 0;
  for (let i = 0; i < rows.length; i += 5) {
    const sample = rows[i]!;
    const m = createFinitePlastic({
      forceVolume: 'current',
      nodes,
      elements: [material(sample, 0)],
    });
    for (const [j, row] of rows.slice(i, i + 5).entries()) {
      impose(m, row.gradient, 4);
      if (sample.path === 'volume' && sample.hardening === 0 && j === 1) {
        const before = structuredClone(m);
        expect(() => solveFinitePlastic(m)).toThrow(/zero-dilation/);
        expect(m).toEqual(before);
        blocked++;
        // There is no accepted state from which to continue this native history.
        break;
      }
      solveFinitePlastic(m);
      accepted++;
      for (const [k, measured] of row.faces.entries())
        maxDifference = Math.max(maxDifference, Math.abs(traction(m.reaction, k) - measured));
    }
  }
  expect(accepted).toBe(78);
  expect(blocked).toBe(3);
  expect(maxDifference).toBeCloseTo(0.0005339942026975075, 10);
});
