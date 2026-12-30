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

function read(name: string) {
  return readFileSync(
    new URL('./fixtures/chrono-shell-tire' + name + '.csv', import.meta.url),
    'utf8'
  )
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
}
const records = read('-lu');
it('isolates loss of native angular motion under extreme disconnected plate inertia', () => {
  const qr = read('-qr'),
    original = read('');
  const select = (inertia: number) => qr.filter((row) => row[3] === inertia);
  const alone = select(0),
    balanced = select(100),
    stiff = select(1e10);
  const pulse = (table: number[][]) =>
    table.filter((row) => row[0] === 8 && row[1] === 4 && row[2] === 0);
  const lu = pulse(records),
    first = pulse(original);
  expect(qr).toHaveLength(24);
  for (let i = 0; i < 8; i++) {
    expect(alone[i]![5]).toBeCloseTo(balanced[i]![5]!, 13);
    expect(alone[i]![5]).toBeCloseTo(lu[i]![6]!, 13);
    expect(alone[i]![6]).toBeCloseTo(balanced[i]![6]!, 10);
    expect(stiff[i]![5]).toBeCloseTo(first[i]![6]!, 13);
    expect(stiff[i]![6]).toBe(0);
  }
  expect(Math.abs(alone[0]![6]!)).toBeGreaterThan(2.6);
  expect(lu[2]![6]! - first[2]![6]!).toBeGreaterThan(0.00011);
});
const dt = 0.0005;
// Each bound is an absolute error over eight steps, by vector group.
// Positions are compared in micrometres and forces in newtons.
const cases = [
  [8, 2, 0, 0.00001, 1e-8, 0.00001, 0.00001, 0.00001, 1e-9, 1e-12],
  [8, 2, 1, 0.0001, 1e-7, 0.00001, 0.0002, 0.00001, 0.00002, 1e-10],
  [8, 2, 2, 10.1, 0.013, 0.00001, 7.1, 10.1, 1e-9, 1e-12],
  [8, 4, 0, 0.0001, 2e-7, 0.00005, 0.00005, 0.00001, 1e-9, 1e-12],
  [8, 4, 1, 0.0003, 5e-7, 0.001, 0.0005, 0.00002, 0.00009, 7e-10],
  [8, 4, 2, 3.4, 0.004, 1.3, 2.4, 3.4, 1e-9, 1e-12],
  [8, 2, 3, 0.1, 0.00009, 0.00001, 0.07, 0.1, 1e-9, 1e-12],
  [8, 4, 3, 0.3, 0.00027, 0.15, 0.21, 0.3, 1e-9, 1e-12],
  [16, 4, 0, 0.0002, 5e-7, 0.0001, 0.0001, 0.00001, 1e-9, 1e-12],
] as const;
const wasm = createWasmStepper();
for (const [n, m, mode, ...bounds] of cases) {
  const label = ['load and release', 'moving road', 'inflation', 'equal-corner inflation'][mode];
  it(
    'compares ' + n + ' × ' + m + ' ' + label + ' to Chrono ReissnerToroidalTire',
    () => {
      const expected = records.filter(
        (r) => r[0] === n && r[1] === m && r[2] === Math.min(mode, 2)
      );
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
        pressure: mode >= 2 ? 12000 : 0,
        ...(mode === 3 && { pressureDistribution: 'equal' as const }),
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
        if (mode >= 2) {
          expect(Math.hypot(...report.force)).toBeLessThan(1e-6);
          expect(Math.hypot(...report.torque)).toBeLessThan(1e-7);
        }
      }
    },
    180000
  );
}
