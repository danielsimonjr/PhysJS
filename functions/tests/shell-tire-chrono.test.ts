import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  addBody,
  addCollider,
  createShellTire,
  applyShellTire,
  getLinearVelocity,
  step,
  createWasmStepper,
} from '../src/index';

const records = readFileSync(new URL('./fixtures/chrono-shell-tire.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
const dt = 0.0005;
// Each bound is an absolute error over eight steps, by vector group.
// Positions are compared in micrometres and forces in newtons.
const cases = [
  [8, 2, 0, 2.4, 0.0043, 0.001, 9, 1.2, 1e-9, 1e-12],
  [8, 2, 1, 30, 0.024, 0.001, 15, 1.4, 9.1, 0.00011],
  [8, 2, 2, 10, 0.016, 0.001, 7.1, 10, 1e-9, 1e-12],
  [8, 4, 0, 97, 0.1, 17, 5.7, 7.1, 1e-9, 1e-12],
  [8, 4, 1, 83, 0.075, 29, 24, 6.4, 14, 0.00021],
  [8, 4, 2, 65, 0.058, 9, 46, 65, 1e-9, 1e-12],
  [16, 4, 0, 188, 0.21, 41, 20, 0.5, 1e-9, 1e-12],
] as const;
const wasm = createWasmStepper();
for (const [n, m, mode, ...bounds] of cases) {
  const label = ['load and release', 'moving road', 'inflation'][mode];
  it(
    'compares ' + n + ' × ' + m + ' ' + label + ' to Chrono ReissnerToroidalTire',
    () => {
      const expected = records.filter((r) => r[0] === n && r[1] === m && r[2] === mode);
      expect(expected).toHaveLength(8);
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const rim = addBody(world, { type: 'static' });
      const road = addBody(world, {
        type: 'dynamic',
        mass: 100,
        inertia: [1e10, 1e10, 1e10],
        position: [0, -0.322, 0],
        linearVelocity: [-0.25, 0, 0.5],
      });
      if (mode === 1)
        addCollider(world, road, {
          shape: { type: 'box', halfExtents: [2, 0.02, 2] },
          offset: [0, -0.02, 0],
          contributesMass: false,
          density: 1,
          friction: 0.7,
        });
      const tire = createShellTire(world, rim, {
        segments: n,
        widthSegments: m,
        rimRadius: 0.2,
        height: 0.12,
        thickness: 0.012,
        density: 500,
        young: 90e6,
        poisson: 0.3,
        pressure: mode === 2 ? 12000 : 0,
        contact: { stiffness: 75000, damping: 55, friction: 0.7, slipSpeed: 0.3 },
      });
      const crown = ((3 * n) / 4) * (m + 1) + m / 2;
      const advance = m === 4 ? wasm : step;
      for (const row of expected) {
        const force = [0, mode === 0 && row[3]! <= 4 ? 300 : 0, 0];
        const report = applyShellTire(world, tire, dt, { loads: [{ node: crown, force }] });
        advance(world, dt);
        expect(report.contacts).toHaveLength(mode === 1 ? 1 : 0);
        // Native coordinates are forward, lateral and up.
        const xyz = (a: readonly number[], k = 0) => [a[k + 2]!, a[k]!, a[k + 1]!];
        const p = (i: number) => xyz(tire.state.positions, i * 3);
        const vectors = [
          p(crown),
          xyz(tire.state.velocities, 6 * crown),
          p(crown - 1),
          p(crown - m - 1),
          p((n / 4) * (m + 1) + m / 2),
          xyz(report.contacts[0]?.force ?? force),
          xyz(getLinearVelocity(world, road)),
        ];
        for (const [i, v] of vectors.entries()) {
          const scale = i === 0 || i === 2 || i === 3 || i === 4 ? 1e6 : 1;
          const worst = Math.max(
            ...v.map((value, k) => scale * Math.abs(value - row[4 + 3 * i + k]!))
          );
          expect(worst, 'step ' + row[3] + ' vector ' + i).toBeLessThan(bounds[i]!);
        }
        if (mode === 2) {
          expect(Math.hypot(...report.force)).toBeLessThan(1e-6);
          expect(Math.hypot(...report.torque)).toBeLessThan(1e-7);
        }
      }
    },
    180000
  );
}
