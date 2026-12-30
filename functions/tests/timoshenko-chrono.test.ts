import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createFrame,
  stepFrame,
  createSpatialBeam,
  spatialBeamResponse,
  spatialBeamRotation,
  solveSpatialBeam,
  stepSpatialBeam,
} from '../src/index';

function fixture(kind: string) {
  return readFileSync(
    new URL('fixtures/chrono-timoshenko-' + kind + '.csv', import.meta.url),
    'utf8'
  )
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
}
function model(n: number, L: number, y: number, z: number, reverse = false) {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(i * L) / n, 0, 0],
      fixed: Array<boolean>(6).fill(i === 0),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      young: 1000,
      shear: 400,
      area: 0.8,
      density: 1.25,
      up: [0, 1, 0],
      iy: reverse ? 0.002 : 0.001,
      iz: reverse ? 0.001 : 0.002,
      torsion: 0.003,
      shearRigidity: [y, z],
    })),
  };
}

it('checks all Chrono 10 stiffness and mass entries and records the reversed principal-axis discrepancy', () => {
  const rows = fixture('matrices');
  expect(rows).toHaveLength(24);
  let K = 0,
    lumped = 0,
    consistent = 0,
    reversed = 0;
  for (const row of rows) {
    const opts = model(1, row[0]!, row[1]!, row[2]!, !!row[4]);
    const f = createFrame(opts),
      s = createSpatialBeam(opts);
    const tangent = spatialBeamResponse(s).tangent;
    expect(row).toHaveLength(298);
    if (!row[4]) {
      expect(row[5]).toBeCloseTo(0, 12);
      expect(row[8]).toBeCloseTo(row[6]!, 11);
      expect(row[9]).toBeCloseTo(row[7]!, 11);
    } else {
      expect(row[5]).toBeCloseTo(-Math.PI / 2, 12);
      expect(row[8]).not.toBeCloseTo(row[6]!, 10);
    }
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        const p = 12 * i + j,
          k = row[10 + p]!;
        K = Math.max(K, Math.abs(f.stiffness[i]![j]! - k), Math.abs(tangent[i]![j]! - k));
        const native = row[154 + p]!;
        if (row[3]) lumped = Math.max(lumped, Math.abs((i === j ? s.mass[i]! : 0) - native));
        else {
          const error = Math.abs(f.mass[i]![j]! - native);
          if (row[4]) reversed = Math.max(reversed, error);
          else consistent = Math.max(consistent, error);
        }
      }
  }
  expect(K).toBeLessThan(5e-12);
  expect(lumped).toBeLessThan(1e-14);
  expect(consistent).toBeLessThan(1e-14);
  expect(reversed).toBeCloseTo(0.038859651689, 11);
});

const paths = fixture('paths');
const error = (r: number[], x: number[], offset: number) =>
  Math.hypot(...x.map((v, i) => v - r[offset + i]!));
it('reproduces the complete native non-corotating release traces with consistent inertia', () => {
  expect(paths).toHaveLength(136);
  let peak = 0;
  const rows = paths.filter((r) => r[3] === 0);
  expect(rows).toHaveLength(48);
  for (let i = 0; i < rows.length; i += 4) {
    const block = rows.slice(i, i + 4),
      first = block[0]!,
      n = first[0]!,
      h = first[4]!;
    const m = createFrame(model(n, 1, first[1]!, first[2]!));
    let step = 0;
    for (const row of block) {
      m.load.set(row.slice(6, 12), 6 * n);
      for (; step < row[5]!; step++) stepFrame(m, h, 'backward-euler');
      peak = Math.max(peak, error(row, [...m.displacement.slice(-6), ...m.velocity.slice(-6)], 12));
    }
  }
  expect(peak).toBeLessThan(1e-13);
});

// The independent benchmark also runs both remaining mesh sizes and time
// increments. Keep the default tests small by selecting representative rows.
it('checks finite bending, torsion and a spatial load pulse against Chrono', () => {
  const rows = paths.filter(
    (r) => r[3] && r[1] === 8 && (r[0] === 1 || r[0] === 4) && (r[4] === 0 || r[4] === 0.002)
  );
  expect(rows).toHaveLength(18);
  let d = 0,
    w = 0;
  for (const n of [1, 4]) {
    const opts = model(n, 1, 8, 12);
    const transient = createSpatialBeam(opts);
    for (const row of rows.filter((r) => r[0] === n)) {
      const h = row[4]!;
      const s = h ? transient : createSpatialBeam(opts);
      s.load.set(row.slice(6, 9), 6 * n);
      s.localTorque.set(row.slice(9, 12), 3 * n);
      if (h) {
        const steps = row[5]! - Math.round(s.time / h);
        stepSpatialBeam(s, h * steps, { steps });
      } else solveSpatialBeam(s, { steps: 4, absoluteTolerance: 1e-10, relativeTolerance: 1e-10 });
      const du = error(row, Array.from(s.displacement.slice(-3)), 12);
      const dr = error(row, spatialBeamRotation(s, n), 15);
      if (h) {
        d = Math.max(d, du);
        w = Math.max(w, error(row, Array.from(s.velocity.slice(-3)), 21));
        expect(dr).toBeLessThan(5e-6);
      } else if (row[9]) {
        expect(du).toBeLessThan(0.006);
        expect(dr).toBeLessThan(0.018);
      } else if (row[7] === -1) {
        expect(du).toBeLessThan(0.0001);
        expect(dr).toBeLessThan(0.0001);
      } else {
        expect(du).toBeLessThan(1e-11);
        expect(dr).toBeLessThan(1e-11);
      }
    }
  }
  expect(d).toBeLessThan(4e-9);
  expect(w).toBeLessThan(5e-4);
}, 30000);
