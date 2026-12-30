import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createSolid,
  createSparseSolid,
  solidResponse,
  sparseSolidResponse,
  solveSolid,
  solveSparseSolid,
  stepSolid,
  stepSparseSolid,
} from '../src/continuum';

// Independent Chrono 10.0.0 C++ measurements. COROTATIONAL_SOLIDS.md
// records the exact geometry, forcing, nonlinear and timestep settings.
function read(suffix: string) {
  return readFileSync(
    new URL('fixtures/chrono-corotational' + suffix + '.csv', import.meta.url),
    'utf8'
  )
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
}
const forces = read(''),
  motion = read('-motion');
const tolerance = { relativeTolerance: 1e-11, absoluteTolerance: 1e-11 };
const linear = { relativeTolerance: 1e-12, absoluteTolerance: 1e-14 };
function torque(x: Float64Array, force: ArrayLike<number>) {
  const t = [0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    const j = i - (i % 3) + ((i + 1) % 3),
      k = i - (i % 3) + ((i + 2) % 3);
    t[i % 3]! += x[j]! * force[k]! - x[k]! * force[j]!;
  }
  return Math.hypot(...t);
}
for (const [count, shape] of [
  [4, 0],
  [4, 1],
  [10, 0],
  [10, 1],
  [10, 2],
  [10, 3],
] as const)
  it(
    'compares ' +
      count +
      '-node Chrono forces, frozen stiffness, moments and supported motion, geometry ' +
      shape,
    () => {
      const match = (r: number[]) => r[0] === count && r[1] === shape;
      const states = forces.filter(match),
        steps = motion.filter(match);
      expect(states.length).toBe(8 * count);
      expect(steps.length).toBe(8 * count);
      const nodes = states.slice(0, count).map((v, i) => ({
        position: v.slice(4, 7),
        fixed: Array<boolean>(3).fill([0, 2, 3, 6, 7, 9].includes(i)),
        load: i === 1 ? [-2, 4, 0.7] : i === 5 ? [0, -0.8, 0.2] : [0, 0, 0],
      }));
      const model = {
        nodes,
        material: 'corotational',
        corotation: 'chrono-10',
        elements: [
          {
            type: 'tetra',
            order: count === 4 ? 1 : 2,
            nodes: nodes.map((_, i) => i),
            density: 3,
            poisson: 0.25,
            young: 12000,
          },
        ],
      } as const;
      const d = createSolid(model),
        s = createSparseSolid(model),
        point = createSolid({ ...model, corotation: 'pointwise' });
      let forceError = 0,
        stiffError = 0,
        moment = 0,
        pointError = 0,
        pointMoment = 0;
      for (let path = 0; path < 8; path++) {
        const rows = states.slice(count * path, count * (path + 1));
        expect(rows.every((r, i) => r.length === 16 && r[2] === path && r[3] === i)).toBe(true);
        const u = Float64Array.from(rows.flatMap((r) => r.slice(7, 10)));
        const f = rows.flatMap((r) => r.slice(10, 13));
        const kd = rows.flatMap((r) => r.slice(13));
        const delta = Array.from(u, (_, j) => (((j * 7 + path) % 13) - 6) * 0.001);
        const a = solidResponse(d, u, { freezeRotation: true });
        const b = sparseSolidResponse(s, u, { freezeRotation: true });
        const product = b.tangent.matvec(delta);
        const c = solidResponse(point, u);
        const x = u.map((v, i) => v + d.rest[i]!);
        const error = Math.abs(torque(x, f) - torque(x, a.internal));
        expect(error).toBeLessThan(1e-9);
        moment = Math.max(moment, torque(x, f));
        pointMoment = Math.max(pointMoment, torque(x, c.internal));
        for (const [j, row] of a.tangent.entries()) {
          forceError = Math.max(
            forceError,
            Math.abs(a.internal[j]! - f[j]!),
            Math.abs(b.internal[j]! - f[j]!)
          );
          stiffError = Math.max(
            stiffError,
            Math.abs(row.reduce((sum, v, i) => sum + v * delta[i]!, 0) - kd[j]!),
            Math.abs(product[j]! - kd[j]!)
          );
          pointError = Math.max(pointError, Math.abs(c.internal[j]! - f[j]!));
        }
      }
      expect(forceError).toBeLessThan(5e-10);
      expect(stiffError).toBeLessThan(5e-10);
      expect(pointMoment).toBeLessThan(5e-11);
      if (count === 4) {
        expect(moment).toBeLessThan(5e-10);
        expect(pointError).toBeLessThan(5e-10);
      } else {
        expect(moment).toBeCloseTo([0.45713654, 0.71159567, 6.9006388, 2.87196609][shape]!, 6);
        expect(pointError).toBeCloseTo([0.65280332, 0.78233039, 9.00687266, 7.84267572][shape]!, 6);
      }

      let previous = 0,
        stat = 0,
        coarse = 0,
        dynamic = 0;
      for (const [i, step] of [-1, 0, 1, 5, 10, 20, 40, 60].entries()) {
        const block = steps.slice(i * count, (i + 1) * count);
        expect(block.every((row, j) => row.length === 7 && row[2] === step && row[3] === j)).toBe(
          true
        );
        if (step === -1) {
          solveSolid(d, { ...tolerance, steps: 4 });
          const r = solveSparseSolid(s, { ...tolerance, steps: 4, linear });
          expect(
            r.linear.every(
              (entry) => entry.converged && (entry.factorNonzeros !== undefined) === (count === 10)
            )
          ).toBe(true);
        }
        const actual = block.flatMap((r) => r.slice(4));
        while (previous < step) {
          stepSolid(d, 0.0005, tolerance);
          stepSparseSolid(s, 0.0005, { ...tolerance, linear });
          previous++;
        }
        for (const [j, v] of actual.entries()) {
          const error = Math.max(
            Math.abs(d.displacement[j]! - v),
            Math.abs(s.displacement[j]! - v)
          );
          if (step < 0) coarse = Math.max(coarse, error);
          else if (step === 0) stat = Math.max(stat, error);
          else dynamic = Math.max(dynamic, error);
        }
        if (step === 0) {
          for (const m of [d, s]) m.displacement.fill(0);
        }
      }
      expect(coarse).toBeLessThan(6e-8);
      expect(stat).toBeLessThan(1e-12);
      expect(dynamic).toBeLessThan(1e-11);
      expect(s.time).toBeCloseTo(0.03, 12);
      expect(d.time).toBeCloseTo(0.03, 12);
    },
    60000
  );
