import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createSpatialShell,
  spatialShellResponse,
  createSparseSpatialShell,
  sparseSpatialShellResponse,
  stepSpatialShell,
  stepSparseSpatialShell,
  type SpatialShellOptions,
} from '../src/continuum';

const rows = readFileSync(new URL('fixtures/chrono-shell-impact.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const corners = [
  [-0.5, -0.5],
  [0.5, -0.5],
  [0.5, 0.5],
  [-0.5, 0.5],
] as const;
const properties = { density: 40, young: 1e4, thickness: 0.1, poisson: 0.2 };
const kn = 20000;
function plates(gap: number, ratio: number, angle: number): SpatialShellOptions {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return {
    selfContact: { normalStiffness: kn },
    nodes: [-0.5, 0.5].flatMap((side) =>
      corners.map(([x, y]) => {
        const z = side * (0.1 + gap);
        return {
          position: [x * c + z * s, y, z * c - x * s],
          fixed: [true, true, false, true, true, true],
        };
      })
    ),
    elements: [
      { ...properties, nodes: [0, 1, 2, 3] },
      { ...properties, nodes: [4, 7, 6, 5], density: 40 * ratio },
    ],
  };
}

// Chrono 10 Hooke SMC on two moving FEA node clouds with sphere proxies.
// See SHELL_CONTACT.md for the reference setup and time discretizations.
it('matches native FEA impact forces on both sides at three inclinations', () => {
  expect(rows).toHaveLength(84);
  let force = 0;
  for (const row of rows.slice(0, 12)) {
    const [gap, , ratio, angle] = row;
    const input = plates(gap!, ratio!, angle!);
    const r = spatialShellResponse(createSpatialShell(input));
    const sparse = sparseSpatialShellResponse(createSparseSpatialShell(input));
    expect(r.internal).toEqual(sparse.internal);
    expect(r.selfContact!.points.length).toBe(2 * row[6]!);
    for (const side of [0, 1])
      for (const axis of [0, 1, 2]) {
        const f = [0, 1, 2, 3].reduce((v, i) => v - r.internal[(4 * side + i) * 6 + axis]!, 0);
        const m = side === 0 ? 4 : 4 * ratio!;
        force = Math.max(force, Math.abs(f - (row[10 + 6 * side + axis]! * m) / 0.001));
        const normal = [Math.sin(angle!), 0, Math.cos(angle!)][axis]!;
        expect(f).toBeCloseTo((2 * side - 1) * kn * Math.max(-gap!, 0) * normal, 9);
      }
  }
  expect(force).toBeLessThan(2.1e-4);
});

it('converges to the Chrono two-mass rebound and reproduces backward Euler momentum transfer', () => {
  const errors = [];
  let n = 12;
  for (const rate of [1, 2, 4]) {
    let position = 0,
      velocity = 0,
      recurrence = 0,
      explicit = 0,
      momentum = 0;
    const dt = 0.001 / rate;
    for (const ratio of [1, 2]) {
      const input = plates(0.003, ratio, 0);
      const s = ratio === 1 ? createSpatialShell(input) : createSparseSpatialShell(input);
      for (let i = 0; i < 8; i++) s.velocity[i * 6 + 2] = i < 4 ? 0.5 : -0.5;
      const omega2 = (kn * (1 + 1 / ratio)) / 4;
      let gap = 0.003,
        v = -1,
        explicitGap = gap,
        explicitV = v;
      for (let j = 1; j <= 45 * rate; j++) {
        const trial = gap + dt * v;
        if (trial < 0) v = (v - dt * omega2 * gap) / (1 + omega2 * dt * dt);
        gap += dt * v;
        explicitV -= dt * omega2 * Math.min(explicitGap, 0);
        explicitGap += dt * explicitV;
        if (s.type === 'spatial-shell') stepSpatialShell(s, dt);
        else stepSparseSpatialShell(s, dt);
        const a = s.velocity[2]!,
          b = s.velocity[26]!;
        recurrence = Math.max(
          recurrence,
          Math.abs(b - a - v),
          Math.abs(s.displacement[14]! - s.displacement[2]! + 0.003 - gap)
        );
        momentum = Math.max(momentum, Math.abs(4 * (a + ratio * b) - 2 * (1 - ratio)));
        if (rows[n]![5] !== j) continue;
        const row = rows[n++]!;
        expect(row.slice(0, 6)).toEqual([0.003, 1, ratio, 0, rate, j]);
        for (const side of [0, 1]) {
          const i = side * 4;
          position = Math.max(
            position,
            Math.abs(s.rest[3 * i + 2]! + s.displacement[3 * i + 2]! - row[9 + 6 * side]!)
          );
          velocity = Math.max(velocity, Math.abs(s.velocity[6 * i + 2]! - row[12 + 6 * side]!));
        }
        explicit = Math.max(explicit, Math.abs(row[18]! - row[12]! - explicitV));
      }
    }
    expect(recurrence).toBeLessThan(1e-9);
    expect(momentum).toBeLessThan(1e-9);
    expect(explicit).toBeLessThan(3e-7);
    expect(position).toBeLessThan(0.00084 / rate);
    expect(velocity).toBeLessThan(0.09 / rate);
    errors.push({ position, velocity });
  }
  expect(n).toBe(84);
  for (let i = 1; i < 3; i++) {
    expect(errors[i]!.position).toBeLessThan(0.6 * errors[i - 1]!.position);
    expect(errors[i]!.velocity).toBeLessThan(0.6 * errors[i - 1]!.velocity);
  }
}, 120000);
