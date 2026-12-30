import { choFactor } from '@danielsimonjr/mathts-functions';
import { cross, dot, length, sub } from '../collision/vector';
import { scalar, vector } from './common';
import { linearTetra } from './linear-tetra';

/** Shared geometry and positive-definite scalar field operators for diffusion and Poisson problems. */
export type ScalarMatrix = readonly (readonly number[])[];

export function scalarTensor(name: string, value: number | ScalarMatrix) {
  if (typeof value === 'number') {
    const k = scalar(name, value);
    return [
      [k, 0, 0],
      [0, k, 0],
      [0, 0, k],
    ];
  }
  if (!Array.isArray(value) || value.length !== 3)
    throw new RangeError(`Expected a 3×3 ${name} tensor`);
  const D = Array.from(value, (row) => vector(name, row));
  for (let i = 1; i < 3; i++)
    for (let j = 0; j < i; j++) {
      if (D[i]![j] !== D[j]![i]) throw new RangeError(`${name} must be symmetric`);
    }
  choFactor(D);
  return D;
}

export function scalarIndices(ids: readonly number[], n: number, count?: number) {
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    (count !== undefined && ids.length !== count) ||
    new Set(ids).size !== ids.length ||
    Array.from(ids).some((i) => !Number.isSafeInteger(i) || i < 0 || i >= n)
  )
    throw new RangeError('Invalid scalar field connectivity');
  return [...ids];
}

export function denseScalarMatrix(n: number) {
  if (n > 1536) throw new RangeError('Dense scalar field solver supports up to 1536 nodes');
  const rows = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  return {
    add(i: number, j: number, v: number) {
      rows[i]![j]! += v;
    },
    finish() {
      if (rows.some((row) => !row.every(Number.isFinite)))
        throw new RangeError('Non-finite scalar matrix');
      return rows;
    },
  };
}

/** Track unique faces, connected components and scalar nullspaces during assembly. */
export function scalarMesh(points: number[][]) {
  const parent = new Int32Array(points.length).fill(-1);
  const faces = new Map<string, number>();
  function root(i: number) {
    if (parent[i] === -1) throw new RangeError('Unconnected scalar field node');
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  }
  function join(ids: readonly number[]) {
    const first = root(ids[0]!);
    for (const i of ids) parent[root(i)] = first;
  }
  function tetra(nodes: readonly number[]) {
    const ids = scalarIndices(nodes, points.length, 4);
    const { volume, gradients } = linearTetra(ids.map((i) => points[i]!));
    for (const i of ids) {
      if (parent[i] === -1) parent[i] = i;
      // Opposite corners of neighboring tetrahedra must lie on opposite sides.
      const face = ids.filter((j) => i !== j).sort((x, y) => x - y);
      const [p, q, r] = face.map((j) => points[j]!) as [number[], number[], number[]];
      const side = Math.sign(dot(sub(points[i]!, p), cross(sub(q, p), sub(r, p))));
      const key = face.join(',');
      const other = faces.get(key);
      if (!side || other === 0 || other === side)
        throw new RangeError('Invalid tetrahedral face adjacency');
      faces.set(key, other === undefined ? side : 0);
    }
    join(ids);
    return { nodes: ids, volume, gradients };
  }
  function boundary(nodes: readonly number[]) {
    const ids = scalarIndices(nodes, points.length, 3).sort((a, b) => a - b);
    const key = ids.join(',');
    if (!faces.get(key)) throw new RangeError('Expected a distinct exterior boundary');
    faces.delete(key);
    const [p, q, r] = ids.map((i) => points[i]!) as [number[], number[], number[]];
    const area = scalar('boundary area', length(cross(sub(q, p), sub(r, p))) / 2);
    return { nodes: ids, area };
  }
  function references(anchors: number[]) {
    if (parent.includes(-1)) throw new RangeError('Unconnected scalar field node');
    const fixed = new Map<number, number>();
    for (const i of anchors) fixed.set(root(i), i);
    return parent.map((i) => fixed.get(root(i)) ?? -1);
  }
  return { tetra, boundary, references, join };
}

/** Add the symmetric block V grad(Ni) · D grad(Nj), optionally mapping tied DOFs to one index. */
export function addScalarBlock(
  matrix: { add(i: number, j: number, x: number): void },
  nodes: readonly number[],
  volume: number,
  gradients: ScalarMatrix,
  D: ScalarMatrix
) {
  for (const [a, i] of nodes.entries()) {
    const d = D.map((row) => dot(row, gradients[a]!));
    for (let b = a; b < nodes.length; b++) {
      const j = nodes[b]!;
      const k = volume * dot(d, gradients[b]!);
      matrix.add(i, j, k);
      if (a !== b) matrix.add(j, i, k);
    }
  }
}
