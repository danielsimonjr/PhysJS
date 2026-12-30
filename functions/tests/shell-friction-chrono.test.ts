import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createSpatialShell,
  createSparseSpatialShell,
  spatialShellResponse,
  sparseSpatialShellResponse,
  stepSpatialShell,
  stepSparseSpatialShell,
  type SpatialShellOptions,
} from '../src/continuum';

const rows = readFileSync(new URL('fixtures/chrono-shell-friction.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const corners = [
  [-0.5, -0.5],
  [0.5, -0.5],
  [0.5, 0.5],
  [-0.5, 0.5],
];
function input(hertz: number, gap: number, ratio: number, sliding: boolean): SpatialShellOptions {
  // Native FEA contactables report unit mass irrespective of the mass
  // used in integration. The SMC damping coefficients scale by 1/2.
  const scale = hertz ? 40 : 1;
  return {
    selfContact: {
      law: hertz ? 'hertz' : 'hooke',
      normalStiffness: 20000 * scale,
      normalDamping: 80 * scale,
      ...(sliding && {
        friction: 0.25,
        shearStiffness: 10000 * scale,
        shearDamping: 20 * scale,
        memory: 'one-step' as const,
      }),
    },
    nodes: [-0.5, 0.5].flatMap((side) =>
      corners.map((xy) => ({
        position: [...xy, side * (0.1 + gap)],
        fixed: [true, true, false, true, true, true],
      }))
    ),
    elements: [0, 4].map((i) => ({
      nodes: [i, i + 1, i + 2, i + 3],
      young: 1e4,
      density: 40 * (i ? ratio : 1),
      thickness: 0.1,
      poisson: 0.2,
    })),
  };
}
it('matches Chrono 10 Hooke and Hertz friction and damping on two moving FEA surfaces', () => {
  expect(rows).toHaveLength(336);
  const err = [0, 0];
  for (const row of rows.slice(0, 192)) {
    const hertz = row[0]!,
      gap = row[1]!,
      closing = row[2]!,
      slip = row[3]!,
      ratio = row[4]!,
      dt = 0.001 / row[6]!;
    expect(row[8]).toBe(4);
    const options = input(hertz, gap, ratio, true);
    const s = ratio === 1 ? createSpatialShell(options) : createSparseSpatialShell(options);
    const end = s.displacement.slice(),
      v = [0.6 * slip, 0.8 * slip, -closing];
    // Native SMC uses the velocity before the first step. Supply that
    // relative displacement and keep the same gap at the evaluation pose.
    for (let i = 0; i < 8; i++)
      s.displacement.set(
        v.map((x) => (i < 4 ? 0.5 : -0.5) * x * dt),
        3 * i
      );
    const r =
      s.type === 'spatial-shell'
        ? spatialShellResponse(s, end, s.rotation, 0, 0, dt)
        : sparseSpatialShellResponse(s, end, s.rotation, 0, 0, dt);
    for (let side = 0; side < 2; side++)
      for (let k = 0; k < 3; k++) {
        const observed =
          ((row[12 + 6 * side + k]! - (side - 0.5) * v[k]!) * 4 * (side ? ratio : 1)) / dt;
        const force = [0, 1, 2, 3].reduce((f, j) => f - r.internal[6 * (4 * side + j) + k]!, 0);
        err[hertz] = Math.max(err[hertz]!, Math.abs(force - observed));
        if (closing === -3) expect(force).toBeCloseTo(0, 10);
      }
  }

  expect(err[0]).toBeLessThan(0.0001);
  expect(err[1]).toBeLessThan(0.0005);
}, 90000);

for (const hertz of [0, 1])
  it(
    'resolves damped ' +
      (hertz ? 'Hertz' : 'Hooke') +
      ' rebound and converges toward the native trajectories',
    () => {
      let previous = Infinity,
        count = 0;
      for (const rate of [1, 2, 4]) {
        const dt = 0.001 / rate;
        let velocity = 0,
          position = 0,
          implicit = 0,
          explicit = 0;
        for (const ratio of [1, 2]) {
          const samples = rows
            .slice(192)
            .filter((r) => r[0] === hertz && r[4] === ratio && r[6] === rate);
          const options = input(hertz, 0.003, ratio, false);
          const s = ratio === 1 ? createSpatialShell(options) : createSparseSpatialShell(options);
          for (let i = 0; i < 8; i++) s.velocity[6 * i + 2] = i < 4 ? 0.5 : -0.5;
          const inverseMass = (1 + 1 / ratio) / 4;
          let gap = 0.003,
            speed = -1,
            oldGap = gap,
            oldV = speed;
          function pressure(g: number, v: number) {
            return g >= 0 ? 0 : (hertz ? 40 * Math.sqrt(-g) : 1) * Math.max(0, -20000 * g - 80 * v);
          }
          for (let j = 1; j <= 45 * rate; j++) {
            if (s.type === 'spatial-shell') stepSpatialShell(s, dt);
            else stepSparseSpatialShell(s, dt);
            // Scalar backward Euler with clipped indentation. Bisection is
            // independent of the contact Jacobian and shell Newton solve.
            let l = speed,
              r = 2;
            for (let i = 0; i < 55; i++) {
              const v = (l + r) / 2,
                g = gap + dt * v;
              const vn = (Math.min(g, 0) - Math.min(gap, 0)) / dt;
              if (v - speed - dt * inverseMass * pressure(g, vn) > 0) r = v;
              else l = v;
            }
            speed = (l + r) / 2;
            gap += dt * speed;
            if (oldGap < -1e-12) oldV += dt * inverseMass * pressure(oldGap, oldV);
            oldGap += dt * oldV;
            const a = s.velocity[2]!,
              b = s.velocity[26]!;
            implicit = Math.max(implicit, Math.abs(b - a - speed));
            const row = samples.find((r) => r[7] === j);
            if (!row) continue;
            count++;
            explicit = Math.max(explicit, Math.abs(row[20]! - row[14]! - oldV));
            velocity = Math.max(velocity, Math.abs(a - row[14]!), Math.abs(b - row[20]!));
            position = Math.max(
              position,
              Math.abs(s.rest[2]! + s.displacement[2]! - row[11]!),
              Math.abs(s.rest[14]! + s.displacement[14]! - row[17]!)
            );
          }
          expect(s.lastContact!.dampingDissipation).toBeGreaterThan(0.1);
          if (!hertz && ratio === 1) {
            // Linear unilateral oscillator, damped until the compressive
            // force first vanishes. Separation is force-free thereafter.
            const zeta = 0.2;
            const exact = Math.exp(
              (-zeta * (Math.PI - 2 * Math.asin(zeta))) / Math.sqrt(1 - zeta * zeta)
            );
            const rebound = s.velocity[26]! - s.velocity[2]!;
            expect(Math.abs(oldV - exact)).toBeLessThan(0.01 / rate);
            expect(Math.abs(s.lastContact!.dampingDissipation - (1 - exact * exact))).toBeLessThan(
              0.105 / rate
            );
            expect(Math.abs(rebound - exact)).toBeLessThan(0.1 / rate);
          }
        }
        expect(velocity).toBeLessThan((hertz ? 0.084 : 0.055) / rate);
        expect(position).toBeLessThan((hertz ? 0.0022 : 0.0007) / rate);
        expect(implicit).toBeLessThan(5e-9);
        expect(explicit).toBeLessThan(6e-7);
        expect(velocity).toBeLessThan(previous * 0.8);
        previous = velocity;
      }
      expect(count).toBe(72);
    },
    120000
  );
