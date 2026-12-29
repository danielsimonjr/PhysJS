import { det, inv, lusolve } from '@danielsimonjr/mathts-functions';
import { add, dot, length, scale, sub } from '../collision/vector';
import { eigenmodes } from './modes';
import { fields, finite, scalar } from './common';
import {
  createStructure,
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

export function createSolid(options: SolidOptions): Solid {
  fields('solid', options, ['material', 'nodes', 'elements', 'gravity', 'damping']);
  const { material = 'neo-hookean', ...mesh } = options;
  if (material !== 'neo-hookean' && material !== 'stvk')
    throw new RangeError('Unknown hyperelastic material');
  // Share mesh validation, shape gradients, gravity and lumped mass with linear structures.
  const { stiffness: _linear, ...state } = createStructure(mesh);
  return { ...state, type: 'solid', material };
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

const axes = [0, 1, 2];
const tensor = (entry: (i: number, j: number) => number): number[][] =>
  axes.map((i) => axes.map((j) => entry(i, j)));
const apply = (matrix: number[][], x: readonly number[]): number[] =>
  matrix.map((row) => dot(row, x));

class InvalidDeformation extends RangeError {}

function trussResponse(
  element: Extract<StructuralElement, { type: 'truss' }>,
  u: number[][],
  result: SolidResponse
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
        for (const j of axes)
          result.tangent[row]![3 * other + j]! += (a === b ? 1 : -1) * block[i]![j]!;
      }
    }
  }
}

function tetraResponse(
  element: Extract<StructuralElement, { type: 'tetra' }>,
  u: number[][],
  material: SolidMaterial,
  result: SolidResponse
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
        const row = result.tangent[3 * node + i]!;
        for (const j of axes) row[3 * other + j]! += volume * k[i]![j]!;
      }
    }
  }
}

/** Evaluate energy, stresses, residual forces and the exact tangent without modifying the mesh. */
export function solidResponse(s: Solid, u: Float64Array = s.displacement): SolidResponse {
  if (u.length !== s.rest.length)
    throw new RangeError('Expected one displacement per degree of freedom');
  finite(u);
  const result: SolidResponse = {
    elastic: 0,
    internal: new Float64Array(u.length),
    tangent: Array.from({ length: u.length }, () => new Array<number>(u.length).fill(0)),
    elements: [],
  };
  for (const element of s.elements) {
    const local = element.nodes.map((node) => Array.from(u.subarray(3 * node, 3 * node + 3)));
    if (element.type === 'truss') trussResponse(element, local, result);
    else tetraResponse(element, local, s.material, result);
  }
  finite(result.internal);
  if (
    !Number.isFinite(result.elastic) ||
    !result.tangent.every((row) => row.every(Number.isFinite))
  )
    throw new RangeError('Non-finite hyperelastic response');
  return result;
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

function count(name: string, value: number): number {
  if (!Number.isSafeInteger(value) || value <= 0) throw new RangeError('Invalid ' + name);
  return value;
}

function solve(s: Solid, options: SolidSolverOptions, dt?: number): SolidSolveResult {
  fields('solver', options, ['steps', 'maxIterations', 'relativeTolerance', 'absoluteTolerance']);
  const steps = count('steps', options.steps === undefined ? 1 : options.steps);
  const limit = count(
    'maxIterations',
    options.maxIterations === undefined ? 30 : options.maxIterations
  );
  const { relativeTolerance = 1e-9, absoluteTolerance = 1e-9 } = options;
  scalar('relativeTolerance', relativeTolerance, 'nonNegative');
  scalar('absoluteTolerance', absoluteTolerance, 'nonNegative');
  if (relativeTolerance >= 1) throw new RangeError('Expected relativeTolerance < 1');
  const h = dt === undefined ? 0 : scalar('time increment', dt / steps);
  const { free, load, mass, damping } = s;
  let u: Float64Array = s.displacement.slice();
  const velocity = new Float64Array(u.length);
  if (h) for (const i of free) velocity[i] = s.velocity[i]!;
  const report = { iterations: 0, backtracks: 0, residual: 0 };
  const reaction = new Float64Array(u.length);
  const inertia = free.map((i) => (h ? (mass[Math.floor(i / 3)]! * (1 / h + damping)) / h : 0));
  for (let step = 1; step <= steps; step++) {
    const initial = u;
    const fraction = h ? 1 : step / steps;
    // Backward Euler eliminates v_next = (u_next − u_previous)/h.
    const evaluate = (trial: Float64Array) => {
      const response = solidResponse(s, trial);
      const residual = free.map((i, k) => {
        const dynamic = h
          ? inertia[k]! * (trial[i]! - initial[i]!) - (mass[Math.floor(i / 3)]! * velocity[i]!) / h
          : 0;
        return response.internal[i]! - fraction * load[i]! + dynamic;
      });
      const norm = scalar('residual norm', Math.hypot(...residual), 'nonNegative');
      return { response, residual, norm };
    };
    let state = evaluate(u);
    const tolerance = absoluteTolerance + relativeTolerance * state.norm;
    for (let iteration = 0; state.norm > tolerance; iteration++) {
      if (iteration === limit) throw new RangeError('Solid Newton iteration limit exceeded');
      const k = free.map((i, a) =>
        free.map((j) => state.response.tangent[i]![j]! + (i === j ? inertia[a]! : 0))
      );
      const direction = lusolve(
        k,
        state.residual.map((r) => -r)
      ) as number[][];
      // Backtrack on the residual norm, retaining the last admissible configuration.
      let accepted = false;
      for (let alpha = 1; alpha >= 2 ** -20; alpha *= 0.5) {
        const trial = u.slice();
        for (const [a, i] of free.entries()) trial[i]! += alpha * direction[a]![0]!;
        try {
          const candidate = evaluate(trial);
          if (candidate.norm <= (1 - 1e-4 * alpha) * state.norm) {
            state = candidate;
            u = trial;
            accepted = true;
            report.iterations++;
            break;
          }
        } catch (error) {
          if (!(error instanceof InvalidDeformation)) throw error;
        }
        report.backtracks++;
      }
      if (!accepted) throw new RangeError('Solid Newton line search failed');
    }
    if (h) for (const i of free) velocity[i] = (u[i]! - initial[i]!) / h;
    if (step === steps) {
      report.residual = state.norm;
      for (let i = 0; i < u.length; i++) reaction[i] = state.response.internal[i]! - load[i]!;
      for (const i of free) reaction[i] = 0;
    }
  }
  // Commit after all increments converge, so a failed step can be retried.
  finite(velocity);
  finite(reaction);
  s.displacement.set(u);
  s.velocity.set(velocity);
  s.reaction.set(reaction);
  if (dt !== undefined) s.time += dt;
  return report;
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
