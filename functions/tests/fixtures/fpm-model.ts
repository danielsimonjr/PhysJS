import { readFileSync } from 'node:fs';
import type { FpmBeamElement, FpmFrameElement } from '../../src/index';
export const diagonal = (v: number[]) => v.map((x, i) => v.map((_, j) => (i === j ? x : 0)));

// Reconstruct the two ends of the eccentric, fully coupled Chrono control.
// The line rigidities and line inertias, including first moments, interpolate.
export function endpoint(a: number) {
  const C = diagonal([
    800 - 420 * a,
    12 - 7 * a,
    8 + 3 * a,
    2 - 1.3 * a,
    1.2 - 0.55 * a,
    1 + 0.6 * a,
  ]);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < i; j++) {
      const r = (((5 * i + 2 * j) % 6) - 2.5) * 0.042 * (1 - 1.6 * a);
      C[i]![j] = C[j]![i] = r * Math.sqrt(C[i]![i]! * C[j]![j]!);
    }
  const m = 1 - 0.45 * a,
    y = m * (0.014 - 0.02 * a),
    z = m * (-0.017 + 0.03 * a);
  const yy = 0.006 - 0.003 * a,
    zz = 0.01 + 0.004 * a,
    h = 0.001 - 0.0024 * a;
  return {
    rigidityMatrix: C,
    massMatrix: [
      [m, 0, 0, 0, z, -y],
      [0, m, 0, -z, 0, 0],
      [0, 0, m, y, 0, 0],
      [0, -z, y, yy + zz, 0, 0],
      [z, 0, 0, 0, yy, h],
      [-y, 0, 0, 0, h, zz],
    ],
  };
}
export function section(t: number) {
  const a = endpoint(0),
    b = endpoint(1);
  const interpolate = (A: number[][], B: number[][]) =>
    A.map((r, i) => r.map((x, j) => (1 - t) * x + t * B[i]![j]!));
  return {
    rigidityMatrix: interpolate(a.rigidityMatrix, b.rigidityMatrix),
    massMatrix: interpolate(a.massMatrix, b.massMatrix),
  };
}
export function factors(t: number) {
  const y = 0.017 + 0.012 * t,
    z = 0.032 - 0.018 * t;
  return [0.023 - 0.016 * t, 1.5 * y, 1.5 * z, 0.009 + 0.01 * t, z, y];
}
export function model(n = 1, formulation: FpmBeamElement['formulation'] = 'equilibrated') {
  const nodes = Array.from({ length: n + 1 }, (_, i) => ({
    position: [i / n, 0, 0],
    fixed: Array<boolean>(6).fill(!i),
  }));
  const elements = Array.from({ length: n }, (_, i) => ({
    nodes: [i, i + 1],
    up: [0, 1, 0],
    formulation,
    ...section(i / n),
    endSection: section((i + 1) / n),
  }));
  return { nodes, elements };
}
export function damped(n = 1, law: FpmBeamElement['formulation'] = 'chrono-10') {
  const { nodes, elements } = model(n, law);
  return {
    nodes,
    elements: elements.map((e, i): FpmFrameElement => ({
      ...e,
      dampingFactors: factors(i / n),
      endDampingFactors: factors((i + 1) / n),
    })),
  };
}
export function read(name: string) {
  return readFileSync(new URL('./chrono-fpm-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
}
