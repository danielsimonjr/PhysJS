import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  addBody,
  createAncfCable,
  createAncfCableCoupling,
  stepCoupledAncfCable,
  getPosition,
  getLinearVelocity,
  ancfCableResponse,
  type AncfCableOptions,
} from '../src/index';

const rows = readFileSync(new URL('fixtures/chrono-cable-contact.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((r) => r.split(',').map(Number));
function setup(n: number, center: number[], velocity: number[], arc = false): AncfCableOptions {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return {
        position: arc ? [t * (0.8 + 0.6 * t - 0.4 * t * t), 0.6 * t * (1 - t), 0] : [t, 0, 0],
        slope: arc ? [0.8 + 1.2 * t * (1 - t), 0.6 * (1 - 2 * t), 0] : [1, 0, 0],
        fixed: [!i, !i, !i, false, false, false],
      };
    }),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      young: 1e5,
      area: 0.01,
      inertia: 0.0001,
      density: 500,
      reference: 'chrono-10',
    })),
    sphereContact: {
      normalStiffness: 5000,
      normalDamping: 8,
      shearStiffness: 2500,
      shearDamping: 2,
      friction: 0.25,
      cableRadius: 0.025,
      spheres: [{ center, radius: 0.05, velocity }],
    },
  };
}
it('matches native segment reactions and moments for interior, end, slip and separation cases', () => {
  expect(rows).toHaveLength(113);
  const data = rows.filter((r) => !r[9] && !r[1]);
  expect(data).toHaveLength(23);
  let force = 0,
    torque = 0;
  for (const row of data) {
    const m = createAncfCable(setup(1, row.slice(2, 5), row.slice(5, 8)));
    const c = ancfCableResponse(m, m.displacement, m.velocity, 0.001 / row[8]!).contact!.points[0];
    expect(Number(!!c)).toBe(row[12]!);
    for (let k = 0; k < 3; k++) {
      force = Math.max(force, Math.abs((c?.force[k] ?? 0) - row[13 + k]!));
      // Chrono reports the moment about the translated center.
      const i = (k + 1) % 3,
        j = (k + 2) % 3;
      const shift =
        (row[19 + i]! - row[2 + i]!) * row[13 + j]! - (row[19 + j]! - row[2 + j]!) * row[13 + i]!;
      torque = Math.max(torque, Math.abs((c?.torque[k] ?? 0) - row[16 + k]! - shift));
    }
  }
  expect(force).toBeLessThan(0.0001);
  expect(torque).toBeLessThan(0.000004);
});
it('measures native chord misses and duplicate contacts, checking the single curved hit independently', () => {
  const data = rows.filter((r) => r[1]);
  expect(data).toHaveLength(18);
  for (const row of data) {
    const n = row[0]!;
    const m = createAncfCable(setup(n, row.slice(2, 5), row.slice(5, 8), true));
    const points = ancfCableResponse(m).contact!.points;
    if (!row[3]) {
      expect(points).toHaveLength(0);
      expect(row[12]).toBe(n === 1 ? 1 : 0);
    } else {
      expect(points).toHaveLength(1);
      const crest = row[2] === 0.5;
      expect(points[0]!.force[2]).toBeCloseTo(50, crest ? 9 : 1);
      if (n === 1) expect(row[12]).toBe(0);
      if (crest && n > 1) {
        expect(row[12]).toBeGreaterThanOrEqual(2);
        expect(row[15]).toBeGreaterThan(99);
      }
    }
  }
}, 30000);
it('reproduces free approach and bounds first-step differences for a dynamic cable strike', () => {
  const data = rows.filter((r) => r[9] && r[0] === 1 && r[8] === 1);
  expect(data).toHaveLength(8);
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const center = [0.72, 0, 0.076],
    velocity = [0, 0, -1];
  const s = createAncfCable(setup(1, center, velocity));
  const body = addBody(w, {
    position: center,
    linearVelocity: velocity,
    mass: 0.25,
    inertia: [0.00025, 0.00025, 0.00025],
    type: 'dynamic',
  });
  const c = createAncfCableCoupling(w, s, [{ body, sphere: 0 }]);
  let previous = -1;
  for (const row of data.slice(0, 3)) {
    const result = stepCoupledAncfCable(c, 0.001);
    expect(Math.abs(getPosition(w, body)[2]! - row[21]!)).toBeLessThan(0.0002);
    const speed = getLinearVelocity(w, body)[2]!;
    // The implicit endpoint force starts one step earlier than the native linearization.
    const gap = [0, 0.049066879, 0.061176756][row[10]! - 1]!;
    expect(speed - row[24]!).toBeCloseTo(gap, 6);
    const f = result.loads[0]!.force[2]!;
    expect(0.25 * (speed - previous)).toBeCloseTo(0.001 * f, 8);
    previous = speed;
    if (row[10] === 1) expect(f).toBeCloseTo(0, 8);
    if (row[10] === 2) {
      expect(row[12]).toBe(0);
      expect(f).toBeGreaterThan(11);
      expect(f).toBeLessThan(13);
    }
  }
}, 30000);
