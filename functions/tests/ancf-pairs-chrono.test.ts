import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createAncfCable,
  createSparseAncfCable,
  ancfCableResponse,
  sparseAncfCableResponse,
  stepAncfCable,
  ancfCableSection,
  type AncfCableOptions,
  type AncfCableElement,
  type AncfCableNode,
} from '../src/index';

const rows = readFileSync(new URL('fixtures/chrono-cable-pairs.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
function setup(row: number[]): AncfCableOptions {
  const n = row[0]!,
    arc = row[1] === 5,
    angle = row[2]!;
  const nodes: AncfCableNode[] = [],
    elements: AncfCableElement[] = [];
  function patch(upper: boolean) {
    const indices: number[] = [];
    const count = upper ? 2 * n : n;
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        id = nodes.length;
      const d = [Math.cos(angle), Math.sin(angle), 0];
      const position = upper
        ? d.map((x, j) => row[3 + j]! + (t - 0.5) * x)
        : arc
          ? [t * (0.8 + 0.6 * t - 0.4 * t * t), 0.6 * t * (1 - t), 0]
          : [t, 0, 0];
      const slope = upper ? d : arc ? [0.8 + 1.2 * t * (1 - t), 0.6 * (1 - 2 * t), 0] : [1, 0, 0];
      const velocity = upper ? [...row.slice(6, 9), 0, 0, 0] : [0, 0, 0, 0, 0, 0];
      nodes.push({ position, slope, velocity });
      if (i) {
        indices.push(elements.length);
        elements.push({
          nodes: [id - 1, id],
          young: 1e5,
          density: 500,
          area: 0.01,
          inertia: 0.0001,
          reference: 'chrono-10',
        });
      }
    }
    return indices;
  }
  return {
    nodes,
    elements,
    selfContact: {
      normalStiffness: 5000,
      cableRadius: 0.025,
      normalDamping: 20,
      shearStiffness: 2500,
      shearDamping: 5,
      friction: 0.25,
      pairs: [{ a: patch(false), b: patch(true) }],
    },
  };
}
it('measures segment-set misses and matches Chrono segment-to-node forces in both directions', () => {
  expect(rows).toHaveLength(190);
  const inactive = rows.filter((r) => [0, 2, 3].includes(r[1]!));
  expect(inactive).toHaveLength(84);
  for (const row of inactive) {
    expect(row[11]).toBe(0);
    expect(row.slice(12, 18)).toEqual([0, 0, 0, 0, 0, 0]);
  }
  const data = rows.filter((r) => r[1] === 4);
  expect(data).toHaveLength(24);
  let error = 0;
  for (const row of data) {
    const s = createAncfCable(setup(row));
    const points = ancfCableResponse(s, s.displacement, s.velocity, 0.001 / row[9]!).selfContact!
      .points;
    expect(points.length).toBe(row[11]!);
    const p = points[0];
    const forces = p ? [...p.a.force, ...p.b.force] : Array<number>(6).fill(0);
    for (let i = 0; i < 6; i++) error = Math.max(error, Math.abs(forces[i]! - row[12 + i]!));
  }
  expect(error).toBeLessThan(9e-6);
}, 30000);

it('uses one crossing across a patch where the measured node probe misses or duplicates loads', () => {
  const data = rows.filter((r) => r[1] === 5);
  expect(data).toHaveLength(10);
  for (const row of data) {
    const model = createSparseAncfCable(setup(row));
    const report = sparseAncfCableResponse(model).selfContact!;
    expect(report.points).toHaveLength(1);
    expect(report.points[0]!.b.force[2]).toBeCloseTo(50, 8);
    if (row[0] === 1) expect(row[11]).toBe(0);
    else if (row[3] === 0.5) {
      expect(row[11]).toBe(2);
      expect(row[17]).toBeCloseTo(100, 4);
    }
  }
}, 30000);

it('checks the first three transient measurements including the earlier implicit impact', () => {
  const data = rows.filter((r) => r[1] === 6 && r[0] === 1 && r[9] === 1);
  expect(data).toHaveLength(8);
  const model = createAncfCable(setup(data[0]!));
  for (const [i, row] of data.slice(0, 3).entries()) {
    stepAncfCable(model, 0.001);
    const force = model.lastSelfContact!.points[0]?.normalForce ?? 0;
    expect(force - row[17]!).toBeCloseTo([0, 24.185887, 3.100884][i]!, 4);
    const a = ancfCableSection(model, 0, 1),
      b = ancfCableSection(model, 2, 1);
    expect(Math.abs(a.position[2]! - row[20]!)).toBeLessThan(1e-5);
    expect(Math.abs(b.position[2]! - row[23]!)).toBeLessThan(1.8e-5);
  }
}, 30000);
