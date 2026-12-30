/** Rotation-free basic shell triangles with edge-based curvature. */
import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import { add, cross, dot, scale, sub, type Vec } from '../collision/vector';
import { fields, finite, scalar, vector } from './common';
import {
  layerResponse,
  section,
  type Section,
  type ShellLayer,
  type ShellLayerResponse,
} from './laminate';
import { eigenmodes } from './modes';
import { InvalidDeformation, solveNonlinear } from './nonlinear';
import type { SolidSolverOptions } from './solid';
import { solveSparseLU } from './sparse-lu';
import { sparseLinearModes, type SparseModeOptions } from './sparse-modes';
import { Triplets } from './sparse-solver';
import {
  denseTangent,
  sparseTangent,
  type SpatialAdd,
  type SparseSpatialSolverOptions,
} from './spatial-linear';
import type { StructureNode } from './structure';
import { triangleHinge, edgeBending, slopeBending, type TriangleHinge } from './triangle-curvature';
import {
  checkTriangleTargets,
  commitTriangleTargets,
  triangleBoundaries,
  triangleTargets,
  triangleFollower,
  surfaceForces,
  type Boundary,
  type TriangleShellEdgeLoad,
  type TriangleShellSlope,
} from './triangle-boundary';
export type { TriangleShellEdgeLoad, TriangleShellSlope } from './triangle-boundary';

/** Three translation coordinates per vertex. */
export interface TriangleShellNode extends StructureNode {
  /** Displacement targets in metres on restrained axes. */
  readonly prescribed?: Vec;
}

/** Kirchhoff–Love layers have no transverse shear deformation. */
export type TriangleShellLayer = Omit<ShellLayer, 'shear13' | 'shear23'>;
interface Face {
  /** Three counterclockwise nodes viewed from the positive layer side. */
  readonly nodes: readonly number[];
  /** Signed coordinate of the bottom surface, measured from the mesh in metres. Defaults to −h/2. */
  readonly bottom?: number;
  /** Uniform dead pressure in Pa along the positive reference normal. */
  readonly pressure?: number;
  /** Follower pressure in Pa, positive along the current face normal. */
  readonly followerPressure?: number;
  /** Measure follower pressure per current (default) or reference area. */
  readonly pressureArea?: 'current' | 'reference';
}
/** An isotropic face or an ordered layup, from bottom to top. */
export type TriangleShellElement = Face &
  (
    | {
        readonly thickness: number;
        readonly density: number;
        readonly young: number;
        readonly poisson: number;
      }
    | { readonly layers: readonly TriangleShellLayer[] }
  );

/** Exact virtual work or the reference-height force approximation in Chrono 10 BST. */
export type TriangleShellFormulation = 'variational' | 'chrono-10';
export interface TriangleShellOptions {
  readonly nodes: readonly TriangleShellNode[];
  readonly elements: readonly TriangleShellElement[];
  /** Scatter distributed loads to the face vertices (default) or reproduce
   * the active-only local indexing of ChLoad in Chrono 10. */
  readonly loadAssembly?: 'consistent' | 'chrono-10';
  /** Distributed boundary forces in N/m. */
  readonly edgeLoads?: readonly TriangleShellEdgeLoad[];
  /** Prescribed tangent planes on stationary exterior edges. */
  readonly slopes?: readonly TriangleShellSlope[];
  /** Defaults to variational. */
  readonly formulation?: TriangleShellFormulation;
  /** Lump one third of each face's mass on each vertex by default. */
  readonly massModel?: 'lumped' | 'consistent';
  readonly gravity?: Vec;
  /** Mass-proportional damping, per second. */
  readonly damping?: number;
}

interface Triangle {
  /** Main nodes, then any unique opposite vertices in the one-ring stencil. */
  readonly nodes: readonly number[];
  /** Neighbouring face at the edge opposite each local vertex, or −1 for a boundary. */
  readonly neighbours: readonly number[];
  readonly area: number;
  readonly hinges: readonly TriangleHinge[];
  readonly gradients: readonly Vec[];
  readonly basis: readonly Vec[];
  readonly reference: readonly Vec[];
  readonly section: Section;
  readonly stiffness: readonly Vec[];
}
/** Assembled triangle shell, with Cartesian displacement, velocity and reaction buffers. */
export interface TriangleShell {
  readonly type: 'triangle-shell';
  readonly formulation: TriangleShellFormulation;
  readonly elements: readonly Triangle[];
  readonly boundary: readonly Boundary[];
  readonly loadAssembly: 'consistent' | 'chrono-10';
  /** Target follower pressures in Pa, one per triangle. */
  readonly followerPressure: Float64Array;
  readonly previousFollowerPressure: Float64Array;
  /** Scale factors in edgeLoads order. */
  readonly edgeScale: Float64Array;
  readonly previousEdgeScale: Float64Array;
  /** Target boundary rotations in radians, in slopes order. */
  readonly slopeAngle: Float64Array;
  readonly previousSlopeAngle: Float64Array;
  readonly rest: Float64Array;
  readonly free: readonly number[];
  /** Row-sum mass per vertex in kg. */
  readonly mass: Float64Array;
  readonly massMatrix?: CsrMatrix;
  readonly damping: number;
  readonly load: Float64Array;
  readonly previousLoad: Float64Array;
  readonly prescribed: Float64Array;
  readonly displacement: Float64Array;
  readonly velocity: Float64Array;
  readonly reaction: Float64Array;
  time: number;
}
export interface SparseTriangleShell extends Omit<TriangleShell, 'type'> {
  readonly type: 'sparse-triangle-shell';
}
type Model = TriangleShell | SparseTriangleShell;

/** Midplane strain, curvature and laminate resultants in the reference surface axes. */
export interface TriangleShellResult {
  /** Unit normal in current world axes. */
  readonly normal: number[];
  /** Signed dihedral angle opposite each corner in radians, zero on free edges. */
  readonly angles: number[];
  /** Green membrane strains xx, yy and engineering xy. */
  readonly strain: number[];
  /** Curvature changes xx, yy and engineering twist, in 1/m. */
  readonly curvature: number[];
  /** Membrane force per length, N/m. */
  readonly membrane: number[];
  /** Bending and twisting moments per length, N. */
  readonly moment: number[];
  readonly layers: readonly ShellLayerResponse[];
}
export interface TriangleShellResponse {
  /** Integrated elastic energy in J. Diagnostic in the Chrono 10 convention. */
  elastic: number;
  internal: Float64Array;
  tangent: number[][];
  elements: TriangleShellResult[];
  /** Support moments on the shell, in N m about the specified boundary edge directions. */
  slopeReactions: Float64Array;
  /** Actual constant face rotations from rest about the prescribed slope axes, in radians. */
  slopeRotations: Float64Array;
}
export interface SparseTriangleShellResponse extends Omit<TriangleShellResponse, 'tangent'> {
  tangent: CsrMatrix;
}
type Output = Omit<TriangleShellResponse, 'tangent'>;
const axes = [0, 1, 2];
const coordinates = (v: Float64Array, i: number) => [v[3 * i]!, v[3 * i + 1]!, v[3 * i + 2]!];

function laminate(face: TriangleShellElement): Section {
  let plies: ShellLayer[];
  if ('layers' in face) {
    if (!Array.isArray(face.layers)) throw new TypeError('Expected triangle shell layers');
    plies = face.layers.map((layer: TriangleShellLayer) => {
      fields('triangle shell layer', layer, [
        'young1',
        'young2',
        'poisson12',
        'shear12',
        'density',
        'thickness',
        'angle',
      ]);
      // Reuse the laminate A,B,D integration. Transverse entries never
      // participate in the Kirchhoff–Love energy, forces or tangent.
      return { ...layer, shear13: layer.shear12, shear23: layer.shear12 };
    });
  } else {
    const { young, poisson, density, thickness } = face;
    scalar('poisson', poisson, 'finite');
    if (poisson <= -1 || poisson >= 0.5) throw new RangeError('Expected −1 < poisson < 0.5');
    const g = scalar('young', young) / (2 * (1 + poisson));
    plies = [
      {
        young1: young,
        young2: young,
        poisson12: poisson,
        shear12: g,
        shear13: g,
        shear23: g,
        density,
        thickness,
      },
    ];
  }
  const s = section(plies);
  if (face.bottom === undefined) return s;
  const z = scalar('bottom', face.bottom, 'finite') - s.layers[0]!.bottom;
  // Move the section integration origin without changing the reference mesh.
  return {
    ...s,
    layers: s.layers.map((p) => ({ ...p, bottom: p.bottom + z, top: p.top + z })),
    coupling: s.coupling.map((r, i) => r.map((v, j) => v + z * s.membrane[i]![j]!)),
    bending: s.bending.map((r, i) =>
      r.map((v, j) => v + 2 * z * s.coupling[i]![j]! + z * z * s.membrane[i]![j]!)
    ),
    firstMoment: s.firstMoment + z * s.massPerArea,
    secondMoment: s.secondMoment + 2 * z * s.firstMoment + z * z * s.massPerArea,
  };
}

function adjacency(faces: readonly TriangleShellElement[], count: number) {
  const edges = new Map<string, { face: number; opposite: number; first: number }>();
  const seen = new Set<string>();
  const neighbours = faces.map(() => [-1, -1, -1]);
  for (const [j, face] of faces.entries()) {
    fields('triangle shell element', face, [
      'nodes',
      'pressure',
      'followerPressure',
      'pressureArea',
      'bottom',
      ...(face && 'layers' in face ? ['layers'] : ['thickness', 'density', 'young', 'poisson']),
    ]);
    const ids = face.nodes;
    if (!Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3)
      throw new RangeError('Expected three distinct triangle shell nodes');
    for (const id of ids)
      if (!Number.isSafeInteger(id) || id < 0 || id >= count)
        throw new RangeError('Invalid triangle shell node');
    const key = [...ids].sort((a, b) => a - b).join(',');
    if (seen.has(key)) throw new RangeError('Duplicate triangle shell face');
    seen.add(key);
    for (const i of axes) {
      const b = ids[(i + 1) % 3]!,
        c = ids[(i + 2) % 3]!;
      const label = b < c ? b + ',' + c : c + ',' + b;
      const pair = edges.get(label);
      if (!pair) edges.set(label, { face: j, opposite: i, first: b });
      else {
        if (neighbours[pair.face]![pair.opposite] !== -1)
          throw new RangeError('Nonmanifold triangle shell edge');
        if (pair.first === b) throw new RangeError('Inconsistent triangle shell winding');
        neighbours[pair.face]![pair.opposite] = j;
        neighbours[j]![i] = pair.face;
      }
    }
  }
  return neighbours;
}
function prepare(
  faces: readonly TriangleShellElement[],
  index: number,
  neighbours: number[],
  rest: Float64Array,
  native: boolean
): Triangle {
  const face = faces[index]!,
    nodes = [...face.nodes];
  const opposite = neighbours.map((j) => {
    if (j < 0) return -1;
    const d = faces[j]!.nodes.find((v) => !face.nodes.includes(v))!;
    if (!nodes.includes(d)) nodes.push(d);
    return nodes.indexOf(d);
  });
  const origin = coordinates(rest, nodes[0]!);
  const reference = nodes.map((id) => sub(coordinates(rest, id), origin));
  const a = reference[1]!,
    b = reference[2]!,
    c = cross(a, b);
  const length = Math.hypot(...a),
    twiceArea = Math.hypot(...c);
  const size = Math.max(length, Math.hypot(...b), Math.hypot(...sub(a, b)));
  if (!(twiceArea > 64 * Number.EPSILON * size ** 2 && Number.isFinite(twiceArea)))
    throw new RangeError('Degenerate triangle shell face');
  const x = scale(a, 1 / length),
    z = scale(c, 1 / twiceArea),
    y = cross(z, x);
  const fraction = dot(x, b) / length,
    height = twiceArea / length;
  const gradients = [
    [-1 / length, (fraction - 1) / height],
    [1 / length, -fraction / height],
    [0, 1 / height],
  ];
  const hinges: TriangleHinge[] = [];
  for (const i of axes)
    if (opposite[i]! >= 0)
      hinges.push(triangleHinge(reference, i, opposite[i]!, gradients[i]!, native));
  const s = laminate(face);
  const stiffness = [
    ...axes.map((i) => [...s.membrane[i]!, ...s.coupling[i]!]),
    ...axes.map((i) => [...s.coupling[i]!, ...s.bending[i]!]),
  ];
  if (!stiffness.flat().every(Number.isFinite))
    throw new RangeError('Nonfinite triangle shell section');
  return {
    nodes,
    neighbours,
    area: twiceArea / 2,
    gradients,
    hinges,
    basis: [x, y, z],
    reference,
    section: s,
    stiffness,
  };
}

function initialize(options: TriangleShellOptions, sparse: boolean) {
  fields('triangle shell', options, [
    'nodes',
    'elements',
    'formulation',
    'massModel',
    'loadAssembly',
    'edgeLoads',
    'slopes',
    'gravity',
    'damping',
  ]);
  const {
    nodes,
    elements,
    formulation = 'variational',
    massModel = 'lumped',
    damping = 0,
  } = options;
  if (formulation !== 'variational' && formulation !== 'chrono-10')
    throw new RangeError('Unknown triangle shell formulation');
  if (massModel !== 'lumped' && massModel !== 'consistent')
    throw new RangeError('Unknown massModel');
  if (!Array.isArray(nodes) || nodes.length < 3 || (!sparse && nodes.length > 512))
    throw new RangeError('Expected at least three triangle shell nodes, at most 512 for dense');
  if (!Array.isArray(elements) || !elements.length)
    throw new RangeError('Expected triangle shell elements');
  const n = 3 * nodes.length;
  const rest = new Float64Array(n),
    load = new Float64Array(n),
    mass = new Float64Array(nodes.length),
    prescribed = new Float64Array(n);
  const inertia = massModel === 'consistent' ? new Triplets(n) : undefined;
  const free: number[] = [];
  for (const [i, node] of nodes.entries()) {
    fields('triangle shell node', node, ['position', 'mass', 'load', 'prescribed', 'fixed']);
    rest.set(vector('position', node.position), 3 * i);
    if (node.load !== undefined) load.set(vector('load', node.load), 3 * i);
    if (node.prescribed !== undefined) prescribed.set(vector('prescribed', node.prescribed), 3 * i);
    if (node.mass !== undefined) mass[i] = scalar('mass', node.mass, 'nonNegative');
    if (node.fixed !== undefined && (!Array.isArray(node.fixed) || node.fixed.length !== 3))
      throw new TypeError('Expected three fixed flags');
    for (const k of axes) {
      inertia?.add(3 * i + k, 3 * i + k, mass[i]!);
      if (node.fixed !== undefined && typeof node.fixed[k] !== 'boolean')
        throw new TypeError('Expected three fixed flags');
      if (node.fixed?.[k]) continue;
      if (prescribed[3 * i + k] !== 0)
        throw new RangeError('Prescribed displacement requires a fixed axis');
      free.push(3 * i + k);
    }
  }
  const neighbours = adjacency(elements, nodes.length);
  const triangles = neighbours.map((adj, i) => {
    const face = prepare(elements, i, adj, rest, formulation === 'chrono-10');
    const pressure = elements[i]!.pressure;
    const traction = pressure === undefined ? 0 : scalar('pressure', pressure, 'finite');
    const m = scalar('face mass', face.area * face.section.massPerArea);
    for (const a of axes) {
      const j = face.nodes[a]!;
      mass[j]! += m / 3;
      for (const k of axes) {
        load[3 * j + k]! += (face.area * traction * face.basis[2]![k]!) / 3;
        if (inertia)
          for (const b of axes)
            inertia.add(3 * j + k, 3 * face.nodes[b]! + k, (m * (a === b ? 2 : 1)) / 12);
      }
    }
    return face;
  });
  const gravity = options.gravity === undefined ? [0, 0, 0] : vector('gravity', options.gravity);
  for (const [i, m] of mass.entries()) {
    scalar('triangle shell node mass', m);
    for (const k of axes) load[3 * i + k]! += m * gravity[k]!;
  }
  return {
    formulation,
    rest,
    free,
    mass,
    ...(inertia && { massMatrix: inertia.finish() }),
    load: finite(load),
    prescribed,
    damping: scalar('damping', damping, 'nonNegative'),
    elements: triangles,
    ...triangleBoundaries(options, triangles),
    time: 0,
    previousLoad: new Float64Array(n),
    displacement: new Float64Array(n),
    velocity: new Float64Array(n),
    reaction: new Float64Array(n),
  };
}

/** Build a dense rotation-free triangular shell. */
export function createTriangleShell(options: TriangleShellOptions): TriangleShell {
  return { type: 'triangle-shell', ...initialize(options, false) };
}
/** Build a sparse rotation-free triangular shell. */
export function createSparseTriangleShell(options: TriangleShellOptions): SparseTriangleShell {
  return { type: 'sparse-triangle-shell', ...initialize(options, true) };
}

// One constant membrane strain and a curvature inferred from all adjacent
// faces. B linearizes strain. W maps section resultants to virtual work.
// In the variational formulation W = B and the tangent is the exact Hessian.
function patch(
  face: Triangle,
  group: Boundary,
  targets: Float64Array,
  u: Float64Array,
  out: Output,
  insert: SpatialAdd,
  report: boolean
) {
  const { nodes, area, gradients, basis, stiffness, hinges } = face;
  const origin = coordinates(u, nodes[0]!);
  const shift = nodes.map((i) => sub(coordinates(u, i), origin));
  const current = face.reference.map((p, i) => add(p, shift[i]!));
  const normal = cross(current[1]!, current[2]!);
  const twiceArea = Math.hypot(...normal);
  if (!(twiceArea > 2e-12 * area && Number.isFinite(twiceArea)))
    throw new InvalidDeformation('Collapsed triangle shell face');
  const differential = (k: number) =>
    axes.map((j) => shift[1]![j]! * gradients[1]![k]! + shift[2]![j]! * gradients[2]![k]!);
  const dx = differential(0),
    dy = differential(1);
  const x = add(basis[0]!, dx),
    y = add(basis[1]!, dy);
  const strain = [
    dot(basis[0]!, dx) + 0.5 * dot(dx, dx),
    dot(basis[1]!, dy) + 0.5 * dot(dy, dy),
    dot(basis[0]!, dy) + dot(basis[1]!, dx) + dot(dx, dy),
  ];
  const bends = hinges.map((h) => edgeBending(h, current));
  for (const slope of group.slopes) {
    const bend = slopeBending(slope, current, targets[slope.id]!);
    bends.push(bend);
    if (report) out.slopeRotations[slope.id] = slope.orientation * bend.current;
  }
  const curvature = axes.map((j) => bends.reduce((s, e) => s + e.change * e.weight[j]!, 0));
  const strains = [...strain, ...curvature];
  const stress = stiffness.map((r) => dot(r, strains));
  const membrane = stress.slice(0, 3),
    moment = stress.slice(3);
  out.elastic += 0.5 * area * dot(stress, strains);
  const ids = nodes.flatMap((n) => [3 * n, 3 * n + 1, 3 * n + 2]);
  const B = ids.map((_, i) => {
    const g = gradients[Math.floor(i / 3)],
      j = i % 3;
    return g
      ? [g[0]! * x[j]!, g[1]! * y[j]!, g[0]! * y[j]! + g[1]! * x[j]!, 0, 0, 0]
      : [0, 0, 0, 0, 0, 0];
  });
  const W = B.map((r) => r.slice());
  for (const e of bends)
    for (const i of ids.keys())
      for (const j of axes) {
        B[i]![3 + j]! += e.weight[j]! * e.actual[i]!;
        W[i]![3 + j]! += e.weight[j]! * e.work[i]!;
      }
  const CB = B.map((v) => stiffness.map((r) => dot(r, v)));
  const moments = bends.map((e) => dot(e.weight, moment));
  for (const [i, gi] of ids.entries()) {
    const a = gradients[Math.floor(i / 3)];
    out.internal[gi]! += area * dot(W[i]!, stress);
    for (const [j, gj] of ids.entries()) {
      const b = gradients[Math.floor(j / 3)];
      let value = dot(W[i]!, CB[j]!);
      if (a && b && i % 3 === j % 3)
        value +=
          membrane[0]! * a[0]! * b[0]! +
          membrane[1]! * a[1]! * b[1]! +
          membrane[2]! * (a[0]! * b[1]! + a[1]! * b[0]!);
      for (let k = 0; k < bends.length; k++) value += moments[k]! * bends[k]!.derivative[i]![j]!;
      insert(gi, gj, area * value);
    }
  }
  if (report) {
    for (const slope of group.slopes)
      out.slopeReactions[slope.id] = -area * slope.orientation * dot(slope.weight, moment);
    const angles = [0, 0, 0];
    for (let j = 0; j < hinges.length; j++) angles[bends[j]!.index] = bends[j]!.current;
    out.elements.push({
      strain,
      curvature,
      membrane,
      moment,
      angles,
      normal: scale(normal, 1 / twiceArea),
      layers: face.section.layers.map((p) => layerResponse(p, strain, curvature, [0, 0])),
    });
  }
}
function assemble(
  s: Model,
  u: Float64Array,
  insert: SpatialAdd,
  report: boolean,
  targets = s.slopeAngle
) {
  if (u.length !== s.rest.length)
    throw new RangeError('Expected one displacement per degree of freedom');
  finite(u);
  finite(targets);
  const out: Output = {
    internal: new Float64Array(u.length),
    elastic: 0,
    elements: [],
    slopeReactions: new Float64Array(report ? targets.length : 0),
    slopeRotations: new Float64Array(report ? targets.length : 0),
  };
  for (const [i, face] of s.elements.entries())
    patch(face, s.boundary[i]!, targets, u, out, insert, report);
  finite(out.internal);
  if (!Number.isFinite(out.elastic))
    throw new InvalidDeformation('Nonfinite triangle shell energy');
  return out;
}

/** Evaluate section states, elastic energy, resistance and the dense tangent at a trial displacement. */
export function triangleShellResponse(
  s: TriangleShell,
  u: Float64Array = s.displacement
): TriangleShellResponse {
  if (s.type !== 'triangle-shell') throw new TypeError('Expected a dense triangle shell');
  const matrix = denseTangent(s.rest.length);
  return { ...assemble(s, u, matrix.add, true), tangent: matrix.finish() };
}
/** Evaluate the same response with a sparse Cartesian tangent. */
export function sparseTriangleShellResponse(
  s: SparseTriangleShell,
  u: Float64Array = s.displacement
): SparseTriangleShellResponse {
  const matrix = sparseTangent(s.rest.length);
  return { ...assemble(s, u, matrix.add, true), tangent: matrix.finish() };
}
/**
 * Additional nodal forces from follower pressures and edge loads. The tangent
 * is d(force)/du. Dead pressures, gravity and point loads remain in s.load.
 */
export function triangleShellLoadResponse(s: TriangleShell, u: Float64Array = s.displacement) {
  if (s.type !== 'triangle-shell') throw new TypeError('Expected a dense triangle shell');
  checkTriangleTargets(s);
  const matrix = denseTangent(s.rest.length);
  return { force: surfaceForces(s, s, u, matrix.add), tangent: matrix.finish() };
}
/** Additional pressures and line loads, with the sparse derivative of their nodal force. */
export function sparseTriangleShellLoadResponse(
  s: SparseTriangleShell,
  u: Float64Array = s.displacement
) {
  checkTriangleTargets(s);
  const matrix = sparseTangent(s.rest.length);
  return { force: surfaceForces(s, s, u, matrix.add), tangent: matrix.finish() };
}

// History holds the last accepted load increment. Every backtracking trial
// reuses the same targets until convergence. The tangent is K − dF/du.
function equilibrium(
  s: Model,
  u: Float64Array,
  insert: SpatialAdd,
  step: number,
  steps: number,
  dynamic: boolean
) {
  const targets = triangleTargets(s, step / steps, dynamic);
  const { internal, elastic } = assemble(s, u, insert, false, targets.slopeAngle);
  let potential: number | undefined = s.formulation === 'variational' ? elastic : undefined;
  let followerWork: ((to: Float64Array) => number) | undefined;
  if (targets.followerPressure.some(Boolean) || targets.edgeScale.some(Boolean)) {
    const force = surfaceForces(s, targets, u, (i, j, v) => insert(i, j, -v));
    // Integrate the work along each individual Newton trial. Simpson's
    // rule is exact for current-area pressure, whose oriented area vector
    // is quadratic along a straight displacement segment. This is a local
    // descent test, never a global potential for an open loaded patch.
    if (potential !== undefined && triangleFollower(s, targets))
      followerWork = (to) => {
        const mid = surfaceForces(
          s,
          targets,
          u.map((v, i) => 0.5 * (v + to[i]!))
        );
        const end = surfaceForces(s, targets, to);
        let work = 0;
        for (const i of s.free)
          work += ((to[i]! - u[i]!) * (force[i]! + 4 * mid[i]! + end[i]!)) / 6;
        return work;
      };
    for (let i = 0; i < internal.length; i++) {
      internal[i]! -= force[i]!;
      if (potential !== undefined && !followerWork) potential -= force[i]! * u[i]!;
    }
  }
  return { internal, potential, followerWork };
}
function dense(s: TriangleShell, options: SolidSolverOptions, dt?: number) {
  if (s.type !== 'triangle-shell') throw new TypeError('Expected a dense triangle shell');
  checkTriangleTargets(s);
  const { report } = solveNonlinear(
    s,
    {
      initial: 0,
      prescribed: s.prescribed,
      previousLoad: s.previousLoad,
      incrementalDynamics: true,
      evaluate(u, prior) {
        const matrix = denseTangent(s.rest.length);
        const { internal, potential, followerWork } = equilibrium(
          s,
          u,
          matrix.add,
          prior + 1,
          options.steps ?? 1,
          dt !== undefined
        );
        return {
          internal,
          tangent: matrix.finish(),
          history: prior + 1,
          ...(followerWork && { followerWork }),
          ...(potential !== undefined && { strainEnergy: potential }),
        };
      },
    },
    options,
    dt
  );
  s.previousLoad.set(s.load);
  commitTriangleTargets(s);
  return report;
}
function sparse(s: SparseTriangleShell, options: SparseSpatialSolverOptions, dt?: number) {
  checkTriangleTargets(s);
  const { report } = solveSparseLU(
    s,
    0,
    (u, prior, insert) => {
      const { internal, potential, followerWork } = equilibrium(
        s,
        u,
        insert,
        prior + 1,
        options.steps ?? 1,
        dt !== undefined
      );
      return {
        internal,
        elements: prior + 1,
        ...(followerWork && { followerWork }),
        ...(potential !== undefined && { staticPotential: potential }),
      };
    },
    options,
    dt,
    true
  );
  s.previousLoad.set(s.load);
  commitTriangleTargets(s);
  return report;
}
/** Ramp loads and support displacements from their last accepted values. */
export function solveTriangleShell(s: TriangleShell, options: SolidSolverOptions = {}) {
  return dense(s, options);
}
/** Assemble and factor the reduced sparse Newton system for each correction. */
export function solveSparseTriangleShell(
  s: SparseTriangleShell,
  options: SparseSpatialSolverOptions = {}
) {
  return sparse(s, options);
}
/** Advance a triangle shell using implicit Euler. */
export function stepTriangleShell(s: TriangleShell, dt: number, options: SolidSolverOptions = {}) {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return dense(s, options, dt);
}
/** Implicit Euler with a sparse reduced system. */
export function stepSparseTriangleShell(
  s: SparseTriangleShell,
  dt: number,
  options: SparseSpatialSolverOptions = {}
) {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return sparse(s, options, dt);
}
/** Undamped modes of an equilibrated variational shell, including geometric stiffness. */
export function triangleShellModes(s: TriangleShell) {
  if (triangleFollower(s, s))
    throw new RangeError('Triangle shell modes cannot include follower loads');
  if (s.formulation !== 'variational')
    throw new RangeError('Triangle shell modes require variational forces');
  return eigenmodes(
    s.free,
    triangleShellResponse(s).tangent,
    (i, j) => s.massMatrix?.get(i, j) ?? (i === j ? s.mass[Math.floor(i / 3)]! : 0)
  );
}
/** Lowest modes of the symmetric sparse shell tangent. */
export function sparseTriangleShellModes(
  s: SparseTriangleShell,
  count: number,
  options: SparseModeOptions = {}
) {
  if (triangleFollower(s, s))
    throw new RangeError('Triangle shell modes cannot include follower loads');
  if (s.formulation !== 'variational')
    throw new RangeError('Triangle shell modes require variational forces');
  return sparseLinearModes(
    { ...s, stiffness: sparseTriangleShellResponse(s).tangent },
    count,
    options
  );
}
