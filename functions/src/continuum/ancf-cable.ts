/** Spatial two-node cable with absolute positions and absolute material
 * derivatives. Cubic Hermite interpolation is shared by shape queries,
 * consistent inertia, external loads and nonlinear strain integration. */
import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import { cross, dot, scale, length } from '../collision/vector';
import { readValue } from '../world/validate';
import { fields, scalar, vector, finite } from './common';
import { InvalidDeformation, solveNonlinear, solveSparseNonlinear } from './nonlinear';
import { denseTangent, sparseTangent, type SpatialAdd } from './spatial-linear';
import { Triplets } from './sparse-solver';
import type { SolidSolverOptions, SparseSolidSolverOptions } from './solid';
import type { Structure } from './structure';

/** One six-coordinate ANCF node. Adjacent elements share their material slope. */
export interface AncfCableNode {
  readonly position: readonly number[];
  /** Initial derivative with respect to unstretched arc length. */
  readonly slope: readonly number[];
  /** Translation xyz, then slope xyz. */
  readonly fixed?: readonly boolean[];
  /** Target changes to position and slope, on restrained coordinates. */
  readonly prescribed?: readonly number[];
  /** Force (N) then generalized force conjugate to slope (N m). */
  readonly load?: readonly number[];
  /** Additional translational point mass in kg. */
  readonly mass?: number;
}

export interface AncfCableElement {
  /** Start and end nodes, oriented with the material coordinate. */
  readonly nodes: readonly number[];
  /** Stress-free length in m, defaulting to the initial chord. */
  readonly length?: number;
  readonly young: number;
  readonly density: number;
  readonly area: number;
  /** Geometric second moment of area for either bending axis, in m⁴. */
  readonly inertia: number;
  /** Dead force per unit unstretched length in world N/m. */
  readonly lineLoad?: readonly number[];
}

export interface AncfCableOptions {
  readonly nodes: readonly AncfCableNode[];
  readonly elements: readonly AncfCableElement[];
  /** Uniform acceleration in m/s², default zero. */
  readonly gravity?: readonly number[];
  /** Mass-proportional damping rate, in 1/s. */
  readonly damping?: number;
}

interface Element {
  readonly nodes: readonly number[];
  readonly dofs: readonly number[];
  readonly length: number;
  readonly axial: number;
  readonly bending: number;
  readonly linearDensity: number;
}

/** Cubic cable with consistent inertia. State vectors have six entries
 * per node, ordered position xyz then slope xyz. */
export interface AncfCable extends Omit<Structure, 'type' | 'elements' | 'stiffness'> {
  readonly type: 'ancf-cable';
  readonly elements: readonly Element[];
  readonly massMatrix: CsrMatrix;
  /** Diagonal of the consistent matrix. Includes both positions and slopes. */
  readonly mass: Float64Array;
  readonly totalMass: number;
  readonly previousLoad: Float64Array;
  readonly prescribed: Float64Array;
}
export interface SparseAncfCable extends Omit<AncfCable, 'type'> {
  readonly type: 'sparse-ancf-cable';
}
type Model = AncfCable | SparseAncfCable;
type V = number[];
const xyz = [0, 1, 2];
const six = (name: string, x: unknown) => readValue(name, x, { components: 6, rule: 'finite' });

function initialize(options: AncfCableOptions, sparse: boolean) {
  fields('ANCF cable', options, ['nodes', 'elements', 'gravity', 'damping']);
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || nodes.length < 2 || (!sparse && nodes.length > 256))
    throw new RangeError('Expected at least two nodes, up to 256 for a dense cable');
  if (!Array.isArray(elements) || elements.length === 0)
    throw new RangeError('Expected cable elements');
  const gravity = options.gravity === undefined ? [0, 0, 0] : vector('gravity', options.gravity);
  const damping =
    options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative');
  const n = 6 * nodes.length;
  const matrix = new Triplets(n);
  const rest = new Float64Array(n),
    prescribed = new Float64Array(n),
    load = new Float64Array(n);
  const free: number[] = [];
  let totalMass = 0;
  for (const [i, node] of nodes.entries()) {
    fields('cable node', node, ['position', 'slope', 'mass', 'fixed', 'prescribed', 'load']);
    const base = 6 * i;
    rest.set(vector('position', node.position), base);
    rest.set(vector('slope', node.slope), base + 3);
    const fixed: readonly boolean[] | undefined = node.fixed;
    if (
      fixed !== undefined &&
      (!Array.isArray(fixed) ||
        fixed.length !== 6 ||
        !Array.from(fixed).every((x) => typeof x === 'boolean'))
    )
      throw new TypeError('Expected six cable restraints');
    if (node.prescribed !== undefined) prescribed.set(six('prescribed', node.prescribed), base);
    if (node.load !== undefined) load.set(six('load', node.load), base);
    for (let k = 0; k < 6; k++)
      if (!fixed?.[k]) {
        if (prescribed[base + k]) throw new RangeError('Motion requires fixed cable coordinates');
        free.push(base + k);
      }
    if (node.mass !== undefined) {
      const m = scalar('point mass', node.mass, 'nonNegative');
      totalMass += m;
      for (const k of xyz) {
        matrix.add(base + k, base + k, m);
        load[base + k]! += m * gravity[k]!;
      }
    }
  }
  const members: Element[] = [];
  for (const input of elements) {
    fields('cable element', input, [
      'nodes',
      'length',
      'young',
      'area',
      'inertia',
      'density',
      'lineLoad',
    ]);
    const ids: readonly number[] = input.nodes;
    if (
      !Array.isArray(ids) ||
      ids.length !== 2 ||
      ids[0] === ids[1] ||
      !Array.from(ids).every((i) => Number.isSafeInteger(i) && i >= 0 && i < nodes.length)
    )
      throw new RangeError('Expected two distinct cable nodes');
    const dofs = ids.flatMap((i) => Array.from({ length: 6 }, (_, k) => 6 * i + k));
    const chord = Math.hypot(...xyz.map((k) => rest[dofs[6 + k]!]! - rest[dofs[k]!]!));
    const L = scalar('unstretched length', input.length === undefined ? chord : input.length);
    const area = scalar('area', input.area),
      young = scalar('Young modulus', input.young);
    const axial = scalar('axial stiffness', young * area);
    const bending = scalar('bending stiffness', young * scalar('area moment', input.inertia));
    const linearDensity = scalar('linear density', area * scalar('density', input.density));
    const mass = scalar('element mass', linearDensity * L);
    totalMass += mass;
    const line = input.lineLoad === undefined ? [0, 0, 0] : vector('lineLoad', input.lineLoad);
    const element = { nodes: ids.slice(), dofs, length: L, axial, bending, linearDensity };
    members.push(element);
    // Exact integrals of the four shape functions and their products.
    const weights = [0.5, L / 12, 0.5, -L / 12];
    const block = [
      [156, 22 * L, 54, -13 * L],
      [22 * L, 4 * L * L, 13 * L, -3 * L * L],
      [54, 13 * L, 156, -22 * L],
      [-13 * L, -3 * L * L, -22 * L, 4 * L * L],
    ];
    for (let i = 0; i < 4; i++)
      for (const k of xyz) {
        const id = dofs[3 * i + k]!;
        load[id]! += weights[i]! * (mass * gravity[k]! + L * line[k]!);
        for (let j = 0; j < 4; j++) matrix.add(id, dofs[3 * j + k]!, (mass * block[i]![j]!) / 420);
      }
  }
  const massMatrix = matrix.finish();
  const mass = Float64Array.from({ length: n }, (_, i) => massMatrix.get(i, i));
  if (mass.some((x) => !(x > 0)))
    throw new RangeError('Every cable node must belong to an element');
  const state = {
    elements: members,
    rest,
    mass,
    massMatrix,
    load: finite(load),
    totalMass: scalar('mass', totalMass),
    free,
    prescribed,
    previousLoad: new Float64Array(n),
    displacement: new Float64Array(n),
    velocity: new Float64Array(n),
    reaction: new Float64Array(n),
    damping,
    time: 0,
  };
  for (const e of members) regular(local(state.rest, state.displacement, e), e.length);
  return state;
}

/** Construct a dense nonlinear ANCF cable. */
export function createAncfCable(options: AncfCableOptions): AncfCable {
  return { type: 'ancf-cable', ...initialize(options, false) };
}
/** Construct a cable whose inertia and force derivatives use sparse storage. */
export function createSparseAncfCable(options: AncfCableOptions): SparseAncfCable {
  return { type: 'sparse-ancf-cable', ...initialize(options, true) };
}

function local(rest: Float64Array, u: Float64Array, e: Element) {
  return e.dofs.map((id, k) => {
    if (k < 3) return 0;
    if (k >= 6 && k < 9) {
      const a = e.dofs[k - 6]!;
      return rest[id]! - rest[a]! + (u[id]! - u[a]!);
    }
    return rest[id]! + u[id]!;
  });
}

// A vanishing tangent makes curvature undefined even between quadrature
// points. Bound the quadratic derivative by its three Bernstein controls,
// subdividing only when their component ranges still contain the origin.
function regular(x: V, L: number) {
  const a = x.slice(3, 6),
    b = x.slice(9, 12);
  const mid = xyz.map((k) => (3 * x[k + 6]!) / L - a[k]! - b[k]!);
  const average = (u: V, v: V) => xyz.map((k) => (u[k]! + v[k]!) / 2);
  function check(p: V, q: V, r: V, depth: number) {
    for (const k of xyz)
      if (Math.min(p[k]!, q[k]!, r[k]!) > 1e-10 || Math.max(p[k]!, q[k]!, r[k]!) < -1e-10) return;
    if (depth === 40)
      throw new InvalidDeformation('A cable tangent vanishes or cannot be resolved');
    const u = average(p, q),
      v = average(q, r),
      w = average(u, v);
    check(p, u, w, depth + 1);
    check(w, v, r, depth + 1);
  }
  check(a, mid, b, 0);
}

function shape(t: number, L: number) {
  const s = 1 - t;
  return {
    N: [s * s * (1 + 2 * t), L * t * s * s, t * t * (1 + 2 * s), -L * t * t * s],
    T: [(-6 * t * s) / L, s * (1 - 3 * t), (6 * t * s) / L, t * (3 * t - 2)],
    R: [(12 * t - 6) / (L * L), (6 * t - 4) / L, (6 - 12 * t) / (L * L), (6 * t - 2) / L],
  };
}
function blend(x: V, a: V) {
  return xyz.map((k) => a[0]! * x[k]! + a[1]! * x[k + 3]! + a[2]! * x[k + 6]! + a[3]! * x[k + 9]!);
}
function point(s: Model, index: number, t: number) {
  if (!Number.isSafeInteger(index) || !s.elements[index])
    throw new RangeError('Invalid cable element index');
  if (!Number.isFinite(t) || t < 0 || t > 1) throw new RangeError('Use a cable parameter in [0,1]');
  const e = s.elements[index]!;
  return { e, ...shape(t, e.length) };
}

/** Section state at fraction t of the element's material length, from node A to B. */
export function ancfCableSection(s: Model, index: number, t: number) {
  const { e, N, T, R } = point(s, index, t);
  const x = local(s.rest, s.displacement, e);
  regular(x, e.length);
  const p = blend(x, N);
  const position = p.map((value, k) => value + s.rest[e.dofs[k]!]! + s.displacement[e.dofs[k]!]!);
  const velocity = blend(
    e.dofs.map((i) => s.velocity[i]!),
    N
  );
  const slope = blend(x, T),
    second = blend(x, R),
    stretch = length(slope);
  const strain = (dot(slope, slope) - 1) / 2;
  const curvatureVector = scale(cross(slope, second), 1 / stretch ** 3);
  const curvature = length(curvatureVector);
  return {
    position,
    velocity,
    slope,
    tangent: scale(slope, 1 / stretch),
    stretch,
    strain,
    curvatureVector,
    curvature,
    axialForce: e.axial * strain,
    bendingMoment: e.bending * curvature,
  };
}

/** Generalized nodal load doing the work of a world point force at fraction t. */
export function ancfCablePointLoad(s: Model, index: number, t: number, force: readonly number[]) {
  const { e, N } = point(s, index, t),
    f = vector('force', force);
  const out = new Float64Array(s.load.length);
  for (const [i, id] of e.dofs.entries()) out[id] = f[i % 3]! * N[Math.floor(i / 3)]!;
  return finite(out);
}

// Green strain squared is degree eight in the material parameter. Use
// five Gauss points for extension and three for geometric curvature.
const quadrature = [
  ...[0, -1, 1, -2, 2].map((i) => {
    const s = Math.abs(i) === 2 ? 1 : -1;
    const x = i === 0 ? 0 : Math.sign(i) * Math.sqrt((5 + 2 * s * Math.sqrt(10 / 7)) / 9);
    const weight = i === 0 ? 128 / 225 : (322 - 13 * s * Math.sqrt(70)) / 900;
    return { t: (1 + x) / 2, weight: weight / 2, axial: true };
  }),
  ...[0, -1, 1].map((i) => ({
    t: (1 + i * Math.sqrt(0.6)) / 2,
    weight: i ? 5 / 18 : 4 / 9,
    axial: false,
  })),
];

function assemble(s: Model, u: Float64Array, add: SpatialAdd) {
  if (u.length !== s.rest.length) throw new RangeError('Invalid cable state length');
  finite(u);
  const internal = new Float64Array(u.length);
  let extension = 0,
    bending = 0;
  for (const e of s.elements) {
    const x = local(s.rest, u, e);
    regular(x, e.length);
    for (const sample of quadrature) {
      const { T, R } = shape(sample.t, e.length);
      const v = blend(x, T),
        r = blend(x, R);
      const a = dot(v, v),
        b = dot(v, r),
        c = dot(r, r);
      const w = sample.weight * e.length;
      const EA = sample.axial ? w * e.axial : 0;
      const EI = sample.axial ? 0 : w * e.bending;
      // 2 ε = a−1 and κ² = (ac−b²)/a³. Differentiate the scalar
      // function of (a,b,c) twice. The second derivatives of a,b,c
      // themselves give the geometric part of the tangent.
      extension += (EA * (a - 1) ** 2) / 8;
      if (EI) {
        const binormal = cross(v, r);
        bending += (EI * dot(binormal, binormal)) / (2 * a ** 3);
      }
      const fa = (EA * (a - 1)) / 4 + EI * (-c / a ** 3 + (1.5 * b * b) / a ** 4);
      const fb = (-EI * b) / a ** 3,
        fc = (0.5 * EI) / a ** 2;
      const faa = EA / 4 + EI * ((3 * c) / a ** 4 - (6 * b * b) / a ** 5),
        fab = (3 * EI * b) / a ** 4,
        fac = -EI / a ** 3;
      const columns = e.dofs.map((id, i) => {
        const k = i % 3,
          n = Math.floor(i / 3),
          t = T[n]!,
          u = R[n]!;
        const A = 2 * t * v[k]!,
          B = t * r[k]! + u * v[k]!,
          C = 2 * u * r[k]!;
        internal[id]! += fa * A + fb * B + fc * C;
        return { id, k, t, u, A, B, C };
      });
      for (const [i, p] of columns.entries()) {
        const da = faa * p.A + fab * p.B + fac * p.C;
        const db = fab * p.A + fac * p.B;
        const dc = fac * p.A;
        for (let j = 0; j <= i; j++) {
          const q = columns[j]!;
          let h = da * q.A + db * q.B + dc * q.C;
          if (p.k === q.k)
            h += 2 * fa * p.t * q.t + fb * (p.t * q.u + p.u * q.t) + 2 * fc * p.u * q.u;
          if (!Number.isFinite(h)) throw new InvalidDeformation('Non-finite cable tangent');
          add(p.id, q.id, h);
          if (j !== i) add(q.id, p.id, h);
        }
      }
    }
  }
  return {
    internal: finite(internal),
    extension,
    bending,
    strainEnergy: scalar('strain energy', extension + bending, 'nonNegative'),
  };
}

function kinetic(s: Model) {
  const momentum = s.massMatrix.matvec(Array.from(finite(s.velocity)));
  return 0.5 * s.velocity.reduce((value, x, i) => value + x * momentum[i]!, 0);
}

/** Evaluate elastic forces, energy and the full tangent without updating the model. */
export function ancfCableResponse(s: AncfCable, u = s.displacement) {
  const matrix = denseTangent(s.rest.length);
  const result = assemble(s, u, matrix.add);
  return { ...result, kinetic: kinetic(s), tangent: matrix.finish() };
}
/** Sparse equivalent with all coordinates, including constrained ones, in CSR. */
export function sparseAncfCableResponse(s: SparseAncfCable, u = s.displacement) {
  const matrix = sparseTangent(s.rest.length);
  const result = assemble(s, u, matrix.add);
  return { ...result, kinetic: kinetic(s), tangent: matrix.finish() };
}

function solve(s: AncfCable, options: SolidSolverOptions, dt?: number) {
  finite(s.load);
  finite(s.previousLoad);
  const { report } = solveNonlinear(
    s,
    {
      initial: null,
      massPerDof: true,
      previousLoad: s.previousLoad,
      prescribed: s.prescribed,
      evaluate(u) {
        const matrix = denseTangent(s.rest.length);
        const result = assemble(s, u, matrix.add);
        return { ...result, history: null, tangent: matrix.finish() };
      },
    },
    options,
    dt
  );
  s.previousLoad.set(s.load);
  return report;
}
function solveSparse(s: SparseAncfCable, options: SparseSolidSolverOptions, dt?: number) {
  finite(s.load);
  finite(s.previousLoad);
  const { report } = solveSparseNonlinear(
    s,
    {
      initial: null,
      massPerDof: true,
      previousLoad: s.previousLoad,
      prescribed: s.prescribed,
      evaluate(u, _history, add) {
        return { ...assemble(s, u, add), history: null };
      },
    },
    options,
    dt
  );
  s.previousLoad.set(s.load);
  return report;
}
/** Incremental static equilibrium of a cubic cable. */
export function solveAncfCable(s: AncfCable, options: SolidSolverOptions = {}) {
  return solve(s, options);
}
/** Incremental equilibrium using reduced sparse Jacobians. */
export function solveSparseAncfCable(s: SparseAncfCable, options: SparseSolidSolverOptions = {}) {
  return solveSparse(s, options);
}
/** Advance a cable with the full consistent mass matrix and backward Euler. */
export function stepAncfCable(s: AncfCable, dt: number, options: SolidSolverOptions = {}) {
  return solve(s, options, scalar('dt', dt));
}
/** Sparse implicit cable dynamics. */
export function stepSparseAncfCable(
  s: SparseAncfCable,
  dt: number,
  options: SparseSolidSolverOptions = {}
) {
  return solveSparse(s, options, scalar('dt', dt));
}
