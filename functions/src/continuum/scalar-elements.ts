import { cross, dot, length, scale, sub, unit, type Vec } from '../collision/vector';
import { scalar } from './common';
import {
  gauss3,
  gauss5,
  hexaEdges,
  hexaFaces,
  hexaGradients,
  hexahedron,
  hexaMass,
  hexaWeights,
  natural,
  type HexaGeometry,
} from './hexahedron';
import { linearTetra } from './linear-tetra';
import {
  barycentric,
  edges as tetraEdges,
  quadraticMass,
  quadraticTetra,
  tetraGradients,
  tetraWeights,
  triangleQuadrature,
  type TetraGeometry,
} from './quadratic-tetra';
import { addScalarBlock, scalarIndices, type ScalarMatrix } from './scalar-tetra';

/** Quadrature station for a 3D scalar volume element. */
export interface ScalarStation {
  readonly volume: number;
  readonly weights: readonly number[];
  readonly gradients: ScalarMatrix;
}

/** Assembled scalar element data supporting tet4, tet10, hex8, hex20, and 1D truss bars. */
export type ScalarElementData =
  | {
      readonly type: 'tetra';
      readonly order: 1 | 2;
      readonly nodes: readonly number[];
      readonly volume: number;
      readonly gradients: ScalarMatrix;
      readonly conductivity: ScalarMatrix;
      readonly capacity: number;
      readonly shapeIntegrals: readonly number[];
      readonly stations?: readonly ScalarStation[];
      readonly quadratic?: TetraGeometry;
    }
  | {
      readonly type: 'hexa';
      readonly order: 1 | 2;
      readonly nodes: readonly number[];
      readonly volume: number;
      readonly gradients: ScalarMatrix;
      readonly conductivity: ScalarMatrix;
      readonly capacity: number;
      readonly shapeIntegrals: readonly number[];
      readonly stations: readonly ScalarStation[];
      readonly hexa: HexaGeometry;
    }
  | {
      readonly type: 'truss';
      readonly nodes: readonly number[];
      readonly volume: number;
      readonly length: number;
      readonly area: number;
      readonly axis: Vec;
      readonly conductivity: number;
      readonly capacity: number;
      readonly shapeIntegrals: readonly number[];
    };

/** Assembled exterior boundary (tri3, tri6, quad4, quad8, or 1-node truss end-cap). */
export interface ScalarBoundaryData {
  readonly nodes: readonly number[];
  readonly area: number;
  readonly convection: number;
  /** Variationally consistent flux weights ∫ N_a dΓ, length = nodes.length. */
  readonly fluxWeights: readonly number[];
  /** Consistent convection matrix ∫ h N_a N_b dΓ, or undefined when convection === 0. */
  readonly convectionMatrix?: readonly (readonly number[])[];
}

interface MatrixBuilder {
  add(i: number, j: number, value: number): void;
}

/** Add consistent or linear-element lumped heat capacity into C and row-sum `capacity`. */
export function assembleCapacity(
  C: MatrixBuilder,
  capacity: Float64Array,
  ids: readonly number[],
  totalHeat: number,
  rhoCp: number,
  model: 'lumped' | 'consistent',
  lowerMass?: readonly (readonly number[])[]
): readonly number[] {
  const count = ids.length;
  if (model === 'lumped' && (count === 10 || count === 20)) {
    throw new RangeError(
      `Order-2 ${count === 10 ? 'tet10' : 'hex20'} thermal elements do not support capacityModel 'lumped'; use 'consistent'`
    );
  }
  if (!lowerMass) {
    // Exact linear simplex (tet4) or 1D bar (truss).
    const share = totalHeat / count;
    const shapeIntegrals = new Array<number>(count).fill(totalHeat / (rhoCp * count));
    for (let a = 0; a < count; a++) {
      const i = ids[a]!;
      capacity[i]! += share;
      if (model === 'consistent') {
        const denom = count * (count + 1);
        for (let b = 0; b < count; b++) {
          C.add(i, ids[b]!, (totalHeat * (a === b ? 2 : 1)) / denom);
        }
      } else {
        C.add(i, i, share);
      }
    }
    return shapeIntegrals;
  }

  // Exact symmetric lower-triangular consistent mass matrix M_ab = ∫ N_a N_b dV.
  const shapeIntegrals = new Array<number>(count).fill(0);
  let diagSum = 0;
  for (let a = 0; a < count; a++) {
    diagSum += lowerMass[a]![a]!;
    let rowSum = 0;
    for (let b = 0; b < count; b++) {
      rowSum += lowerMass[Math.max(a, b)]![Math.min(a, b)]!;
    }
    shapeIntegrals[a] = rowSum;
  }
  if (!Number.isFinite(diagSum) || diagSum <= 0)
    throw new RangeError('Non-positive element capacity diagonal');

  if (model === 'consistent') {
    for (let a = 0; a < count; a++) {
      const i = ids[a]!;
      capacity[i]! += rhoCp * shapeIntegrals[a]!;
      for (let b = 0; b < count; b++) {
        C.add(i, ids[b]!, rhoCp * lowerMass[Math.max(a, b)]![Math.min(a, b)]!);
      }
    }
  } else {
    // Hinton–Rock–Zienkiewicz (HRZ) diagonal lumping: strictly positive at every corner & midside,
    // exact total capacity conservation ∑ C_aa = ρ c_p V.
    for (let a = 0; a < count; a++) {
      const i = ids[a]!;
      const lumped = totalHeat * (lowerMass[a]![a]! / diagSum);
      capacity[i]! += lumped;
      C.add(i, i, lumped);
    }
  }
  return shapeIntegrals;
}

const QUAD_CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

function triShape(l0: number, l1: number, l2: number, quadratic: boolean) {
  if (!quadratic) {
    return {
      N: [l0, l1, l2],
      d1: [-1, 1, 0],
      d2: [-1, 0, 1],
    };
  }
  return {
    N: [
      l0 * (2 * l0 - 1),
      l1 * (2 * l1 - 1),
      l2 * (2 * l2 - 1),
      4 * l0 * l1,
      4 * l1 * l2,
      4 * l2 * l0,
    ],
    // Derivatives w.r.t. (l1, l2) with l0 = 1 - l1 - l2
    d1: [1 - 4 * l0, 4 * l1 - 1, 0, 4 * (l0 - l1), 4 * l2, -4 * l2],
    d2: [1 - 4 * l0, 0, 4 * l2 - 1, -4 * l1, 4 * l1, 4 * (l0 - l2)],
  };
}

function quadShape(r: number, s: number, quadratic: boolean) {
  if (!quadratic) {
    const N = QUAD_CORNERS.map(([a, b]) => 0.25 * (1 + a * r) * (1 + b * s));
    const dr = QUAD_CORNERS.map(([a, b]) => 0.25 * a * (1 + b * s));
    const ds = QUAD_CORNERS.map(([a, b]) => 0.25 * b * (1 + a * r));
    return { N, dr, ds };
  }
  const N: number[] = [];
  const dr: number[] = [];
  const ds: number[] = [];
  for (const [a, b] of QUAD_CORNERS) {
    const ar = a * r;
    const bs = b * s;
    N.push(0.25 * (1 + ar) * (1 + bs) * (ar + bs - 1));
    dr.push(0.25 * a * (1 + bs) * (2 * ar + bs));
    ds.push(0.25 * b * (1 + ar) * (ar + 2 * bs));
  }
  // Edge midsides: (0,1) s=-1, (1,2) r=+1, (2,3) s=+1, (3,0) r=-1
  N.push(
    0.5 * (1 - r * r) * (1 - s),
    0.5 * (1 + r) * (1 - s * s),
    0.5 * (1 - r * r) * (1 + s),
    0.5 * (1 - r) * (1 - s * s)
  );
  dr.push(-r * (1 - s), 0.5 * (1 - s * s), -r * (1 + s), -0.5 * (1 - s * s));
  ds.push(-0.5 * (1 - r * r), -(1 + r) * s, 0.5 * (1 - r * r), -(1 - r) * s);
  return { N, dr, ds };
}

function integrateTriFace(pts: readonly Vec[], quadratic: boolean, convection: number) {
  const n = pts.length;
  const fluxWeights = new Array<number>(n).fill(0);
  const conv = convection
    ? Array.from({ length: n }, () => new Array<number>(n).fill(0))
    : undefined;
  let area = 0;
  for (const { l, w } of triangleQuadrature) {
    const { N, d1, d2 } = triShape(l[0]!, l[1]!, l[2]!, quadratic);
    const t1 = [0, 0, 0];
    const t2 = [0, 0, 0];
    for (let a = 0; a < n; a++) {
      const p = pts[a]!;
      for (let k = 0; k < 3; k++) {
        t1[k]! += d1[a]! * p[k]!;
        t2[k]! += d2[a]! * p[k]!;
      }
    }
    const dA = 0.5 * w * length(cross(t1, t2));
    if (!Number.isFinite(dA) || dA <= 0)
      throw new RangeError('Degenerate or twisted boundary face');
    area += dA;
    for (let a = 0; a < n; a++) {
      fluxWeights[a]! += dA * N[a]!;
      if (conv) {
        for (let b = 0; b < n; b++) conv[a]![b]! += convection * dA * N[a]! * N[b]!;
      }
    }
  }
  return { area: scalar('boundary area', area), fluxWeights, convectionMatrix: conv };
}

function integrateQuadFace(pts: readonly Vec[], quadratic: boolean, convection: number) {
  const n = pts.length;
  const rule = quadratic ? gauss5 : gauss3;
  const fluxWeights = new Array<number>(n).fill(0);
  const conv = convection
    ? Array.from({ length: n }, () => new Array<number>(n).fill(0))
    : undefined;
  let area = 0;
  for (const [r, wr] of rule) {
    for (const [s, ws] of rule) {
      const { N, dr, ds } = quadShape(r, s, quadratic);
      const t1 = [0, 0, 0];
      const t2 = [0, 0, 0];
      for (let a = 0; a < n; a++) {
        const p = pts[a]!;
        for (let k = 0; k < 3; k++) {
          t1[k]! += dr[a]! * p[k]!;
          t2[k]! += ds[a]! * p[k]!;
        }
      }
      const dA = wr * ws * length(cross(t1, t2));
      if (!Number.isFinite(dA) || dA <= 0)
        throw new RangeError('Degenerate or twisted boundary face');
      area += dA;
      for (let a = 0; a < n; a++) {
        fluxWeights[a]! += dA * N[a]!;
        if (conv) {
          for (let b = 0; b < n; b++) conv[a]![b]! += convection * dA * N[a]! * N[b]!;
        }
      }
    }
  }
  return { area: scalar('boundary area', area), fluxWeights, convectionMatrix: conv };
}

const edgeKey = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);

/** Generalized topology, face adjacency, midside compatibility, and connectivity tracker. */
export function generalizedScalarMesh(points: number[][]) {
  const parent = new Int32Array(points.length).fill(-1);
  // Triangular faces: value = +1/-1 side sign (single tet) or 0 (shared interior).
  const triFaces = new Map<string, number>();
  // Quad faces: count of adjacent bricks (1 = exterior, 2 = interior) and their perimeter edges.
  const quadFaces = new Map<string, number>();
  const quadFaceEdges = new Map<string, Set<string>>();
  // Edge midpoint registry for shared-edge compatibility on quadratic volume elements.
  const midpoints = new Map<string, number>();
  // Nodes belonging to truss elements and used 1-node end caps.
  const trussNodes = new Set<number>();
  const endCaps = new Set<number>();

  function root(i: number) {
    if (parent[i] === -1) throw new RangeError('Unconnected scalar field node');
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  }
  function join(ids: readonly number[]) {
    for (const i of ids) if (parent[i] === -1) parent[i] = i;
    const first = root(ids[0]!);
    for (const i of ids) parent[root(i)] = first;
  }
  function registerEdges(
    ids: readonly number[],
    edges: readonly (readonly [number, number])[],
    midOffset: number | undefined
  ) {
    for (const [k, [a, b]] of edges.entries()) {
      const key = edgeKey(ids[a]!, ids[b]!);
      const mid = midOffset === undefined ? -1 : ids[midOffset + k]!;
      if (midpoints.has(key) && midpoints.get(key) !== mid)
        throw new RangeError('Incompatible midside nodes on shared volume element edge');
      midpoints.set(key, mid);
    }
  }

  function tetra(nodes: readonly number[], order: 1 | 2) {
    const count = order === 2 ? 10 : 4;
    const ids = scalarIndices(nodes, points.length, count);
    const local = ids.map((i) => points[i]!);
    const cornerIds = ids.slice(0, 4);
    for (const i of cornerIds) {
      const face = cornerIds.filter((j) => i !== j).sort((x, y) => x - y);
      const [p, q, r] = face.map((j) => points[j]!) as [number[], number[], number[]];
      const side = Math.sign(dot(sub(points[i]!, p), cross(sub(q, p), sub(r, p))));
      const key = face.join(',');
      const other = triFaces.get(key);
      if (!side || other === 0 || other === side)
        throw new RangeError('Invalid tetrahedral face adjacency');
      triFaces.set(key, other === undefined ? side : 0);
    }
    registerEdges(ids, tetraEdges, order === 2 ? 4 : undefined);
    join(ids);
    if (order === 1) {
      const { volume, gradients } = linearTetra(local);
      return { nodes: ids, volume, gradients };
    }
    const { volume, gradients, quadratic } = quadraticTetra(local, 'isoparametric');
    const stations: ScalarStation[] = quadratic.integration.map((q) => ({
      volume: q.volume,
      weights: tetraWeights(barycentric(q.coordinates!), true),
      gradients: q.gradients,
    }));
    const lowerMass = quadraticMass(quadratic);
    return { nodes: ids, volume, gradients, quadratic, stations, lowerMass };
  }

  function hexa(nodes: readonly number[], order: 1 | 2, reduced: boolean) {
    const count = order === 2 ? 20 : 8;
    const ids = scalarIndices(nodes, points.length, count);
    const local = ids.map((i) => points[i]!);
    const { hexa: geom, volume, gradients } = hexahedron(local, false, reduced);
    for (const face of hexaFaces) {
      const corners = face.map((c) => ids[c]!);
      const key = [...corners].sort((a, b) => a - b).join(',');
      const seen = quadFaces.get(key) ?? 0;
      if (seen >= 2) throw new RangeError('Invalid hexahedral face adjacency');
      quadFaces.set(key, seen + 1);
      if (seen === 0) {
        quadFaceEdges.set(
          key,
          new Set([
            edgeKey(corners[0]!, corners[1]!),
            edgeKey(corners[1]!, corners[2]!),
            edgeKey(corners[2]!, corners[3]!),
            edgeKey(corners[3]!, corners[0]!),
          ])
        );
      }
    }
    registerEdges(ids, hexaEdges, order === 2 ? 8 : undefined);
    join(ids);
    const stations: ScalarStation[] = geom.integration.map((q) => ({
      volume: q.volume,
      weights: hexaWeights(q.coordinates, undefined, geom.order),
      gradients: q.gradients,
    }));
    const lowerMass = hexaMass(geom, false);
    return { nodes: ids, volume, gradients, hexa: geom, stations, lowerMass };
  }

  function truss(nodes: readonly number[], area: number) {
    const ids = scalarIndices(nodes, points.length, 2);
    const A = scalar('area', area);
    const diff = sub(points[ids[1]!]!, points[ids[0]!]!);
    const L = scalar('truss length', length(diff));
    const axis = unit(diff);
    if (!axis) throw new RangeError('Degenerate truss element');
    join(ids);
    trussNodes.add(ids[0]!);
    trussNodes.add(ids[1]!);
    return { nodes: ids, area: A, length: L, volume: scalar('truss volume', A * L), axis };
  }

  function boundary(
    nodes: readonly number[],
    convection: number,
    explicitArea?: number
  ): ScalarBoundaryData {
    if (!Array.isArray(nodes) || !nodes.length)
      throw new RangeError('Invalid scalar field connectivity');
    if (nodes.length === 1) {
      const ids = scalarIndices(nodes, points.length, 1);
      const id = ids[0]!;
      if (!trussNodes.has(id) || endCaps.has(id))
        throw new RangeError('Expected a distinct truss node for 1-node thermal boundary');
      if (explicitArea === undefined)
        throw new RangeError('Expected positive area for 1-node truss thermal boundary');
      const area = scalar('boundary area', explicitArea);
      endCaps.add(id);
      return {
        nodes: ids,
        area,
        convection,
        fluxWeights: [area],
        ...(convection ? { convectionMatrix: [[convection * area]] } : {}),
      };
    }
    if (explicitArea !== undefined)
      throw new RangeError('area is only supported on 1-node truss thermal boundaries');
    if (nodes.length === 3) {
      const ids = scalarIndices(nodes, points.length, 3).sort((a, b) => a - b);
      const key = ids.join(',');
      if (!triFaces.get(key)) throw new RangeError('Expected a distinct exterior boundary');
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ] as const) {
        const mid = midpoints.get(edgeKey(ids[a]!, ids[b]!));
        if (mid !== undefined && mid !== -1)
          throw new RangeError(
            'Quadratic tetrahedral face requires a 6-node triangular boundary, not 3-node'
          );
      }
      triFaces.delete(key);
      const [p, q, r] = ids.map((i) => points[i]!) as [number[], number[], number[]];
      const area = scalar('boundary area', length(cross(sub(q, p), sub(r, p))) / 2);
      const fluxWeights = [area / 3, area / 3, area / 3];
      const convectionMatrix = convection
        ? [0, 1, 2].map((a) => [0, 1, 2].map((b) => (convection * area * (a === b ? 2 : 1)) / 12))
        : undefined;
      return {
        nodes: ids,
        area,
        convection,
        fluxWeights,
        ...(convectionMatrix && { convectionMatrix }),
      };
    }
    if (nodes.length === 6) {
      const ids = scalarIndices(nodes, points.length, 6);
      const cornerKey = ids
        .slice(0, 3)
        .sort((a, b) => a - b)
        .join(',');
      if (!triFaces.get(cornerKey)) throw new RangeError('Expected a distinct exterior boundary');
      const faceEdges: readonly (readonly [number, number])[] = [
        [0, 1],
        [1, 2],
        [2, 0],
      ];
      for (const [k, [a, b]] of faceEdges.entries()) {
        if (midpoints.get(edgeKey(ids[a]!, ids[b]!)) !== ids[3 + k]!)
          throw new RangeError('Boundary midside nodes do not match parent quadratic face');
      }
      triFaces.delete(cornerKey);
      const { area, fluxWeights, convectionMatrix } = integrateTriFace(
        ids.map((i) => points[i]!),
        true,
        convection
      );
      return {
        nodes: ids,
        area,
        convection,
        fluxWeights,
        ...(convectionMatrix && { convectionMatrix }),
      };
    }
    if (nodes.length === 4 || nodes.length === 8) {
      const quadratic = nodes.length === 8;
      const ids = scalarIndices(nodes, points.length, nodes.length);
      const cornerKey = ids
        .slice(0, 4)
        .sort((a, b) => a - b)
        .join(',');
      if (quadFaces.get(cornerKey) !== 1)
        throw new RangeError('Expected a distinct exterior boundary');
      const faceEdges: readonly (readonly [number, number])[] = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
      ];
      const perimeter = quadFaceEdges.get(cornerKey)!;
      for (const [a, b] of faceEdges) {
        if (!perimeter.has(edgeKey(ids[a]!, ids[b]!)))
          throw new RangeError(
            'Quad boundary nodes must follow the perimeter edges of the parent face'
          );
      }
      if (quadratic) {
        for (const [k, [a, b]] of faceEdges.entries()) {
          if (midpoints.get(edgeKey(ids[a]!, ids[b]!)) !== ids[4 + k]!)
            throw new RangeError('Boundary midside nodes do not match parent quadratic face');
        }
      } else {
        for (const [a, b] of faceEdges) {
          const mid = midpoints.get(edgeKey(ids[a]!, ids[b]!));
          if (mid !== undefined && mid !== -1)
            throw new RangeError(
              'Quadratic hexahedral face requires an 8-node quadrilateral boundary, not 4-node'
            );
        }
      }
      quadFaces.delete(cornerKey);
      quadFaceEdges.delete(cornerKey);
      const { area, fluxWeights, convectionMatrix } = integrateQuadFace(
        ids.map((i) => points[i]!),
        quadratic,
        convection
      );
      return {
        nodes: ids,
        area,
        convection,
        fluxWeights,
        ...(convectionMatrix && { convectionMatrix }),
      };
    }
    throw new RangeError('Expected 1, 3, 4, 6 or 8 nodes on a thermal boundary');
  }

  function references(anchors: number[]) {
    if (parent.includes(-1)) throw new RangeError('Unconnected scalar field node');
    const fixed = new Map<number, number>();
    for (const i of anchors) fixed.set(root(i), i);
    return parent.map((i) => fixed.get(root(i)) ?? -1);
  }

  return { tetra, hexa, truss, boundary, references };
}

/** Add element conductance block to K. */
export function assembleConductance(K: MatrixBuilder, e: ScalarElementData) {
  if (e.type === 'truss') {
    const k = (e.conductivity * e.area) / e.length;
    const [i, j] = e.nodes as [number, number];
    K.add(i, i, k);
    K.add(j, j, k);
    K.add(i, j, -k);
    K.add(j, i, -k);
    return;
  }
  if (e.type === 'tetra' && !e.stations) {
    addScalarBlock(K, e.nodes, e.volume, e.gradients, e.conductivity);
    return;
  }
  for (const q of e.stations!) addScalarBlock(K, e.nodes, q.volume, q.gradients, e.conductivity);
}

/** Evaluate temperature, world gradient, and Fourier heat flux at parametric coordinates. */
export function evaluateScalarElement(
  e: ScalarElementData,
  temperature: Float64Array,
  coordinates?: number | readonly number[]
) {
  if (e.type === 'truss') {
    const xi =
      coordinates === undefined
        ? 0.5
        : typeof coordinates === 'number'
          ? coordinates
          : Array.isArray(coordinates) && coordinates.length === 1
            ? coordinates[0]!
            : NaN;
    if (!Number.isFinite(xi) || xi < 0 || xi > 1)
      throw new RangeError('Point outside truss element');
    const t0 = temperature[e.nodes[0]!]!;
    const t1 = temperature[e.nodes[1]!]!;
    const temp = scalar('temperature', (1 - xi) * t0 + xi * t1, 'finite');
    const dTds = scalar('temperature gradient', (t1 - t0) / e.length, 'finite');
    const gradient = scale(e.axis, dTds);
    const flux = scale(gradient, -e.conductivity);
    return { temperature: temp, gradient, flux };
  }
  const t0 = temperature[e.nodes[0]!]!;
  let weights: readonly number[];
  let gradients: ScalarMatrix;
  if (e.type === 'tetra') {
    const coords = coordinates === undefined ? [0.25, 0.25, 0.25] : coordinates;
    if (typeof coords === 'number') throw new RangeError('Expected tetrahedral coordinates');
    const l = barycentric(coords);
    weights = tetraWeights(l, e.order === 2);
    gradients = e.quadratic
      ? tetraGradients({ gradients: e.gradients, quadratic: e.quadratic }, l)
      : e.gradients;
  } else {
    const coords = coordinates === undefined ? [0, 0, 0] : coordinates;
    if (typeof coords === 'number') throw new RangeError('Expected natural coordinates');
    const x = natural(coords);
    weights = hexaWeights(x, undefined, e.hexa.order);
    gradients = hexaGradients(e.hexa, x);
  }
  const gradient = [0, 1, 2].map((j) =>
    scalar(
      'temperature gradient',
      e.nodes.reduce((sum, i, a) => sum + gradients[a]![j]! * (temperature[i]! - t0), 0),
      'finite'
    )
  );
  const flux = e.conductivity.map((row) => scalar('heat flux', -dot(row, gradient), 'finite'));
  const temp = scalar(
    'temperature',
    t0 + e.nodes.reduce((sum, i, a) => sum + weights[a]! * (temperature[i]! - t0), 0),
    'finite'
  );
  return { temperature: temp, gradient, flux };
}

/** Add element internal diffusive nodal flux ∫ ∇N_b · (-D ∇T) dV into `internal`. */
export function accumulateElementInternalFlux(
  e: ScalarElementData,
  temperature: Float64Array,
  internal: Float64Array
) {
  if (e.type === 'truss') {
    const [i, j] = e.nodes as [number, number];
    const q = ((e.conductivity * e.area) / e.length) * (temperature[j]! - temperature[i]!);
    internal[i]! += q;
    internal[j]! -= q;
    return;
  }
  const t0 = temperature[e.nodes[0]!]!;
  if (e.type === 'tetra' && !e.stations) {
    const grad = [0, 1, 2].map((j) =>
      e.nodes.reduce((sum, i, a) => sum + e.gradients[a]![j]! * (temperature[i]! - t0), 0)
    );
    const flux = e.conductivity.map((row) => -dot(row, grad));
    for (const [b, i] of e.nodes.entries()) internal[i]! += e.volume * dot(e.gradients[b]!, flux);
    return;
  }
  for (const q of e.stations!) {
    const grad = [0, 1, 2].map((j) =>
      e.nodes.reduce((sum, i, a) => sum + q.gradients[a]![j]! * (temperature[i]! - t0), 0)
    );
    const flux = e.conductivity.map((row) => -dot(row, grad));
    for (const [b, i] of e.nodes.entries()) internal[i]! += q.volume * dot(q.gradients[b]!, flux);
  }
}
