import { type CsrMatrix, det, inv } from '@danielsimonjr/mathts-functions';
import { add, dot, length, scale, sub } from '../collision/vector';
import { eigenmodes } from './modes';
import { sparseStructureModes, type SparseModeOptions } from './sparse-modes';
import {
  Triplets,
  solveTangent,
  sparseControls,
  type SparseSolverOptions,
  type SparseSolveReport,
} from './sparse-solver';
import { InvalidDeformation, solveNonlinear } from './nonlinear';
import { fields, finite, scalar } from './common';
import {
  createStructure,
  createSparseStructure,
  type StructuralElement,
  type StructuralMode,
  type Structure,
  type StructureOptions,
} from './structure';

export type SolidMaterial = 'neo-hookean' | 'stvk';

export interface SolidOptions extends StructureOptions {
  /** Compressible neo-Hookean (default) or Saint Venant–Kirchhoff tetrahedra. */
  readonly material?: SolidMaterial;
}

/** A total Lagrangian mesh. Displacements and loads are measured in world axes. */
export interface Solid extends Omit<Structure, 'type' | 'stiffness'> {
  readonly type: 'solid';
  readonly material: SolidMaterial;
}

export interface SparseSolid extends Omit<Solid, 'type'> {
  readonly type: 'sparse-solid';
}

function validateSolid(options: SolidOptions) {
  fields('solid', options, ['material', 'nodes', 'elements', 'gravity', 'damping']);
  const { material = 'neo-hookean', ...mesh } = options;
  if (material !== 'neo-hookean' && material !== 'stvk')
    throw new RangeError('Unknown hyperelastic material');
  return { material, mesh };
}

export function createSolid(options: SolidOptions): Solid {
  const { material, mesh } = validateSolid(options);
  // Share mesh validation, shape gradients, gravity and lumped mass with linear structures.
  const { stiffness: _linear, ...state } = createStructure(mesh);
  return { ...state, type: 'solid', material };
}

export function createSparseSolid(options: SolidOptions): SparseSolid {
  const { material, mesh } = validateSolid(options);
  const { stiffness: _linear, ...state } = createSparseStructure(mesh);
  return { ...state, type: 'sparse-solid', material };
}

export type SolidElementResponse =
  | { type: 'truss'; strain: number; stress: number; force: number }
  | {
      type: 'tetra';
      /** Current volume divided by reference volume. */
      jacobian: number;
      /** Deformation gradient F. */
      deformation: number[][];
      /** First Piola–Kirchhoff stress in Pa. */
      piola: number[][];
      /** Cauchy stress in Pa. */
      stress: number[][];
    };

export interface SolidResponse {
  elastic: number;
  /** Gradient of the stored energy in N. */
  internal: Float64Array;
  /** Hessian of the stored energy in N/m, including geometric stiffness. */
  tangent: number[][];
  elements: SolidElementResponse[];
}

export interface SparseSolidResponse extends Omit<SolidResponse, 'tangent'> {
  /** Full Cartesian tangent in N/m, including supported axes. */
  tangent: CsrMatrix;
}

interface Assembly extends Omit<SolidResponse, 'tangent'> {
  add: (row: number, column: number, value: number) => void;
}

const axes = [0, 1, 2];
const tensor = (entry: (i: number, j: number) => number): number[][] =>
  axes.map((i) => axes.map((j) => entry(i, j)));
const apply = (matrix: number[][], x: readonly number[]): number[] =>
  matrix.map((row) => dot(row, x));

function trussResponse(
  element: Extract<StructuralElement, { type: 'truss' }>,
  u: number[][],
  result: Assembly
): void {
  const { nodes, axis, length: initial, young, area } = element;
  const edge = add(scale(axis, initial), sub(u[1]!, u[0]!));
  const current = length(edge);
  if (!(current > initial * 1e-12)) throw new InvalidDeformation('Collapsed truss');
  const direction = scale(edge, 1 / current);
  const strain = (current - initial) / initial;
  const stress = young * strain;
  const force = stress * area;
  result.elastic += 0.5 * force * (current - initial);
  result.elements.push({ type: 'truss', strain, stress, force });
  const geometric = force / current;
  const block = tensor(
    (i, j) =>
      ((young * area) / initial - geometric) * direction[i]! * direction[j]! +
      (i === j ? geometric : 0)
  );
  for (const [a, node] of nodes.entries()) {
    for (const i of axes) {
      const row = 3 * node + i;
      result.internal[row]! += (a === 0 ? -force : force) * direction[i]!;
      for (const [b, other] of nodes.entries()) {
        for (const j of axes) result.add(row, 3 * other + j, (a === b ? 1 : -1) * block[i]![j]!);
      }
    }
  }
}

function tetraResponse(
  element: Extract<StructuralElement, { type: 'tetra' }>,
  u: number[][],
  material: SolidMaterial,
  result: Assembly
): void {
  const { gradients, nodes, lambda, mu, volume } = element;
  const f = tensor((i, j) =>
    u.reduce((sum, ua, a) => sum + ua[i]! * gradients[a]![j]!, i === j ? 1 : 0)
  );
  const jacobian = det(f) as number;
  if (!Number.isFinite(jacobian) || jacobian <= 1e-12)
    throw new InvalidDeformation('Collapsed or inverted tetrahedron');

  let piola: number[][];
  let block: (a: number, b: number) => number[][];
  if (material === 'neo-hookean') {
    const inverse = inv(f) as number[][];
    const logJ = Math.log(jacobian);
    const coefficient = lambda * logJ - mu;
    const invariant = f.reduce((sum, row) => sum + dot(row, row), 0);
    result.elastic += volume * (0.5 * mu * (invariant - 3) - mu * logJ + 0.5 * lambda * logJ ** 2);
    piola = tensor((i, j) => mu * f[i]![j]! + coefficient * inverse[j]![i]!);
    const inverseTranspose = tensor((i, j) => inverse[j]![i]!);
    const spatial = gradients.map((g) => apply(inverseTranspose, g));
    // Differentiate P = μ F + (λ log J − μ) F⁻ᵀ in each nodal direction.
    block = (a, b) => {
      const x = spatial[a]!,
        y = spatial[b]!;
      const diagonal = mu * dot(gradients[a]!, gradients[b]!);
      return tensor(
        (i, j) => (i === j ? diagonal : 0) + lambda * x[i]! * y[j]! - coefficient * x[j]! * y[i]!
      );
    };
  } else {
    // E = (FᵀF − I)/2, second Piola stress S = 2μE + λ tr(E) I and P = FS.
    const columns = tensor((i, j) => f[j]![i]!);
    const strain = tensor((i, j) => 0.5 * (dot(columns[i]!, columns[j]!) - (i === j ? 1 : 0)));
    const trace = axes.reduce((sum, i) => sum + strain[i]![i]!, 0);
    const second = tensor((i, j) => 2 * mu * strain[i]![j]! + (i === j ? lambda * trace : 0));
    result.elastic += 0.5 * volume * dot(second.flat(), strain.flat());
    piola = tensor((i, j) => dot(f[i]!, second[j]!));
    const left = tensor((i, j) => dot(f[i]!, f[j]!));
    const transformed = gradients.map((g) => apply(f, g));
    block = (a, b) => {
      const x = transformed[a]!,
        y = transformed[b]!;
      const geometric = dot(gradients[a]!, apply(second, gradients[b]!));
      const factor = mu * dot(gradients[a]!, gradients[b]!);
      return tensor(
        (i, j) =>
          (i === j ? geometric : 0) +
          factor * left[i]![j]! +
          lambda * x[i]! * y[j]! +
          mu * x[j]! * y[i]!
      );
    };
  }
  const stress = tensor((i, j) => dot(piola[i]!, f[j]!) / jacobian);
  result.elements.push({ type: 'tetra', jacobian, deformation: f, piola, stress });
  for (const [a, node] of nodes.entries()) {
    const force = apply(piola, gradients[a]!);
    for (const i of axes) result.internal[3 * node + i]! += volume * force[i]!;
    for (const [b, other] of nodes.entries()) {
      const k = block(a, b);
      for (const i of axes) {
        const row = 3 * node + i;
        for (const j of axes) result.add(row, 3 * other + j, volume * k[i]![j]!);
      }
    }
  }
}

function assemble(
  s: Solid | SparseSolid,
  u: Float64Array,
  add: Assembly['add']
): Omit<SolidResponse, 'tangent'> {
  if (u.length !== s.rest.length)
    throw new RangeError('Expected one displacement per degree of freedom');
  finite(u);
  const result: Assembly = {
    elastic: 0,
    internal: new Float64Array(u.length),
    add,
    elements: [],
  };
  for (const element of s.elements) {
    const local = element.nodes.map((node) => Array.from(u.subarray(3 * node, 3 * node + 3)));
    if (element.type === 'truss') trussResponse(element, local, result);
    else tetraResponse(element, local, s.material, result);
  }
  finite(result.internal);
  if (!Number.isFinite(result.elastic)) throw new RangeError('Non-finite hyperelastic response');
  return { elastic: result.elastic, internal: result.internal, elements: result.elements };
}

/** Evaluate energy, stresses, residual forces and the exact tangent without modifying the mesh. */
export function solidResponse(s: Solid, u: Float64Array = s.displacement): SolidResponse {
  const tangent = Array.from({ length: s.rest.length }, () =>
    new Array<number>(s.rest.length).fill(0)
  );
  const result = assemble(s, u, (i, j, value) => {
    tangent[i]![j]! += value;
  });
  if (!tangent.every((row) => row.every(Number.isFinite)))
    throw new RangeError('Non-finite hyperelastic response');
  return { ...result, tangent };
}

/** Evaluate the same energy and stress law with a sparse full tangent. */
export function sparseSolidResponse(
  s: SparseSolid,
  u: Float64Array = s.displacement
): SparseSolidResponse {
  const entries = new Triplets(s.rest.length);
  const result = assemble(s, u, (i, j, value) => entries.add(i, j, value));
  return { ...result, tangent: entries.finish() };
}

export interface SolidSolverOptions {
  /** Equal load increments in statics, equal time increments in dynamics. Defaults to 1. */
  readonly steps?: number;
  /** Newton corrections per increment. Defaults to 30. */
  readonly maxIterations?: number;
  /** Relative to the initial free residual of each increment. Defaults to 1e-9. */
  readonly relativeTolerance?: number;
  /** Absolute residual tolerance in N. Defaults to 1e-9. */
  readonly absoluteTolerance?: number;
}

export interface SolidSolveResult {
  /** Total accepted Newton corrections. */
  iterations: number;
  /** Total rejected trial corrections. */
  backtracks: number;
  /** Euclidean norm of the final free residual in N. */
  residual: number;
}

function solve(s: Solid, options: SolidSolverOptions, dt?: number): SolidSolveResult {
  return solveNonlinear(
    s,
    {
      initial: null,
      evaluate: (u) => ({ ...solidResponse(s, u), history: null }),
    },
    options,
    dt
  ).report;
}

/** Solve finite-deformation equilibrium using Newton load stepping, then zero the velocities. */
export function solveSolid(s: Solid, options: SolidSolverOptions = {}): SolidSolveResult {
  return solve(s, options);
}

/** Implicit finite-deformation dynamics with constant external load and mass damping. */
export function stepSolid(
  s: Solid,
  dt: number,
  options: SolidSolverOptions = {}
): SolidSolveResult {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solve(s, options, dt);
}

/** Linearize around the current configuration, including geometric prestress. */
export function solidModes(s: Solid): StructuralMode[] {
  const { tangent } = solidResponse(s);
  return eigenmodes(s.free, tangent, (i, j) => (i === j ? s.mass[Math.floor(i / 3)]! : 0));
}

export interface SparseSolidSolverOptions extends SolidSolverOptions {
  /** Inner MINRES controls, separate from the outer Newton convergence tolerances. */
  readonly linear?: SparseSolverOptions;
}
export interface SparseSolidSolveResult extends SolidSolveResult {
  /** One residual report per accepted Newton correction, in chronological order. */
  readonly linear: readonly SparseSolveReport[];
}

function solveSparse(
  s: SparseSolid,
  options: SparseSolidSolverOptions,
  dt?: number
): SparseSolidSolveResult {
  fields('sparse solid solver', options, [
    'steps',
    'maxIterations',
    'relativeTolerance',
    'absoluteTolerance',
    'linear',
  ]);
  const { linear = {}, ...newton } = options;
  const controls = sparseControls(linear, s.free.length);
  const index = new Int32Array(s.rest.length).fill(-1);
  for (const [k, i] of s.free.entries()) index[i] = k;
  const reports: SparseSolveReport[] = [];
  const { report } = solveNonlinear(
    s,
    {
      initial: null,
      evaluate(u) {
        // Eliminate fixed axes while assembling. The full internal force is
        // retained for reaction recovery, including prescribed support offsets.
        const entries = new Triplets(s.free.length);
        const response = assemble(s, u, (row, col, value) => {
          const i = index[row]!,
            j = index[col]!;
          if (i >= 0 && j >= 0) entries.add(i, j, value);
        });
        return {
          history: null,
          internal: response.internal,
          tangent(inertia, rhs) {
            for (const [i, v] of inertia.entries()) entries.add(i, i, v);
            const result = solveTangent(entries.finish(), rhs, controls);
            reports.push(result.report);
            return result.x;
          },
        };
      },
    },
    newton,
    dt
  );
  return { ...report, linear: reports };
}

export function solveSparseSolid(
  s: SparseSolid,
  options: SparseSolidSolverOptions = {}
): SparseSolidSolveResult {
  return solveSparse(s, options);
}

export function stepSparseSolid(
  s: SparseSolid,
  dt: number,
  options: SparseSolidSolverOptions = {}
): SparseSolidSolveResult {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solveSparse(s, options, dt);
}

/** Lowest undamped modes about the current finite-strain configuration. */
export function sparseSolidModes(s: SparseSolid, count: number, options: SparseModeOptions = {}) {
  const { tangent } = sparseSolidResponse(s);
  return sparseStructureModes(
    { ...s, type: 'sparse-structure', stiffness: tangent },
    count,
    options
  );
}
