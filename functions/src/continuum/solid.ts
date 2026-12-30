import {
  condenseRubber,
  rubberPoint,
  type MooneyRivlinMaterial,
  type MooneyRivlinResponse,
} from './mooney-rivlin';
export {
  mooneyRivlin,
  type MooneyRivlinMaterial,
  type MooneyRivlinResponse,
} from './mooney-rivlin';
import {
  addEASForceDefect,
  condenseEnhancement,
  enhancementAt,
  type HexaStrainResult,
} from './hexa-enhancement';
import { type CsrMatrix, det, inv } from '@danielsimonjr/mathts-functions';
import { add, dot, length, scale, sub } from '../collision/vector';
import { checkHexaTrial, hexaGradients, natural } from './hexahedron';
import { eigenmodes } from './modes';
import { rotatingCell, cornerLaw, pointLaw, type CorotationalStress } from './corotational';
export type { CorotationalStress } from './corotational';
import type { SpatialLinearOptions } from './spatial-linear';
import { solveSparseLU } from './sparse-lu';
import { sparseStructureModes, type SparseModeOptions } from './sparse-modes';
import { Triplets, type SparseSolverOptions, type SparseSolveReport } from './sparse-solver';
import { InvalidDeformation, solveNonlinear, solveSparseNonlinear } from './nonlinear';
import { fields, finite, scalar, vector } from './common';
import {
  barycentric,
  checkQuadraticTrial,
  tetraGradients,
  type TetraGeometry,
} from './quadratic-tetra';
import {
  createStructure,
  createSparseStructure,
  type StructuralElement,
  type StructuralMode,
  type Structure,
  type StructureOptions,
} from './structure';

/** Constitutive parameters for solid elements. */
export type SolidMaterial = 'neo-hookean' | 'stvk' | 'corotational' | 'mooney-rivlin';

/** Rotation at each integration point (default), or the Chrono 10 element frame. */
export type SolidCorotation = 'pointwise' | 'chrono-10';

/** Request the symmetric rotated linear stiffness for comparison or modal analysis. */
export interface SolidTangentOptions {
  readonly freezeRotation?: boolean;
}

/** Mesh and material inputs for a solid. */
export interface SolidOptions extends Omit<StructureOptions, 'quadraticConvention'> {
  /** For Mooney–Rivlin, specify C01/(C10+C01) on each volume element.
   * Use mooneyRivlin(c10,c01,bulkModulus?) to derive the input fields. */
  readonly elements: readonly (StructureOptions['elements'][number] & {
    readonly secondInvariantFraction?: number;
  })[];
  /** Compressible neo-Hookean (default), Saint Venant–Kirchhoff, Mooney–Rivlin or corotational solids. */
  readonly material?: SolidMaterial;
  /** Only for corotational materials. The Chrono convention uses its own linear quadrature and default lumped mass. */
  readonly corotation?: SolidCorotation;
}

/** A total Lagrangian mesh. Displacements and loads are measured in world axes. */
export interface Solid extends Omit<Structure, 'type' | 'stiffness'> {
  readonly type: 'solid';
  /** Resolved material constants on each Mooney–Rivlin volume element. */
  readonly elements: readonly (StructuralElement & {
    readonly mooneyRivlin?: MooneyRivlinMaterial;
  })[];
  readonly material: SolidMaterial;
  readonly corotation?: SolidCorotation;
}

/** Solid model with sparse system matrices. */
export interface SparseSolid extends Omit<Solid, 'type'> {
  readonly type: 'sparse-solid';
}

function validateSolid(options: SolidOptions) {
  fields('solid', options, [
    'material',
    'corotation',
    'nodes',
    'elements',
    'gravity',
    'damping',
    'massModel',
  ]);
  const { material = 'neo-hookean', corotation, ...mesh } = options;
  if (
    material !== 'neo-hookean' &&
    material !== 'stvk' &&
    material !== 'corotational' &&
    material !== 'mooney-rivlin'
  )
    throw new RangeError('Unknown hyperelastic material');
  if (
    corotation !== undefined &&
    (material !== 'corotational' || (corotation !== 'pointwise' && corotation !== 'chrono-10'))
  )
    throw new RangeError('Invalid corotation for solid material');
  if (
    material !== 'stvk' &&
    material !== 'mooney-rivlin' &&
    Array.isArray(mesh.elements) &&
    mesh.elements.some((e) => e?.type === 'hexa' && e.enhancedStrain !== undefined)
  )
    throw new RangeError('enhancedStrain requires stvk or mooney-rivlin for finite rotations');
  if (material === 'mooney-rivlin' && Array.isArray(mesh.elements)) {
    mesh.elements = mesh.elements.map((e) => {
      if (e?.type !== 'tetra' && e?.type !== 'hexa') return e;
      const { secondInvariantFraction, ...volume } = e;
      if (scalar('secondInvariantFraction', secondInvariantFraction, 'nonNegative') > 1)
        throw new RangeError('secondInvariantFraction must lie in [0,1]');
      return volume;
    });
  }
  return {
    material,
    corotation,
    mesh:
      corotation === 'chrono-10' ? { ...mesh, quadraticConvention: 'chrono-10' as const } : mesh,
  };
}

function withRubber(elements: Structure['elements'], options: SolidOptions) {
  if (options.material !== 'mooney-rivlin') return elements;
  return elements.map((e, i) => {
    if (e.type === 'truss') return e;
    const f = options.elements[i]!.secondInvariantFraction!;
    const bulkModulus = scalar('rubber bulk modulus', e.lambda + (2 * e.mu) / 3);
    const mooneyRivlin = { c10: (e.mu * (1 - f)) / 2, c01: (e.mu * f) / 2, bulkModulus };
    return { ...e, mooneyRivlin };
  });
}

/** Initialize the dense solid model from its material and mesh. */
export function createSolid(options: SolidOptions): Solid {
  const { material, corotation, mesh } = validateSolid(options);
  // Share mesh validation, shape gradients, gravity and inertia with linear structures.
  const { stiffness: _linear, ...state } = createStructure(mesh);
  return {
    ...state,
    elements: withRubber(state.elements, options),
    type: 'solid',
    material,
    ...(corotation && { corotation }),
  };
}

/** Initialize the sparse solid model from its material and mesh. */
export function createSparseSolid(options: SolidOptions): SparseSolid {
  const { material, corotation, mesh } = validateSolid(options);
  const { stiffness: _linear, ...state } = createSparseStructure(mesh);
  return {
    ...state,
    elements: withRubber(state.elements, options),
    type: 'sparse-solid',
    material,
    ...(corotation && { corotation }),
  };
}

/** Local response at the parametric center of one solid element. */
export type SolidElementResponse =
  | { type: 'truss'; strain: number; stress: number; force: number }
  | (({ type: 'tetra' } | { type: 'hexa' }) & {
      /** Current volume divided by reference volume. */
      jacobian: number;
      /** Deformation gradient F. */
      deformation: number[][];
      /** First Piola–Kirchhoff stress in Pa. In the Chrono 10 element frame, rotated local stress. */
      piola: number[][];
      /** Cauchy stress in Pa. The Chrono 10 nominal stress push-forward can be nonsymmetric. */
      stress: number[][];
      /** Local frame and stress for the corotational material. */
      corotational?: CorotationalStress;
      enhancement?: HexaStrainResult;
      mooneyRivlin?: MooneyRivlinResponse;
    });

type Cell = Extract<Solid['elements'][number], { type: 'tetra' | 'hexa' }>;
function condense(element: Cell, u: number[][], tangent = true) {
  if (!element.hexa || !element.enhancement) return;
  return element.mooneyRivlin
    ? condenseRubber(element.enhancement, u, element.mooneyRivlin, tangent)
    : condenseEnhancement(element.enhancement, u, true, tangent);
}

/** Response of the dense solid model. */
export interface SolidResponse {
  /** Elastic energy in J. A diagnostic for the Chrono cell frame. */
  elastic: number;
  /** Internal forces in N. The energy gradient except in the Chrono cell-frame convention. */
  internal: Float64Array;
  /** Derivative of the forces in N/m, or frozen-frame stiffness when requested. */
  tangent: number[][];
  elements: SolidElementResponse[];
}

/** Response of the sparse solid model. */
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

function cellResponse(
  element: Cell,
  u: number[][],
  material: SolidMaterial,
  result?: Assembly,
  sample: TetraGeometry['integration'][number] = element,
  cell?: ReturnType<typeof rotatingCell>,
  freeze = false,
  enhancement?: HexaStrainResult
): Extract<SolidElementResponse, { type: 'tetra' | 'hexa' }> {
  const { nodes, lambda, mu } = element;
  const { gradients, volume, physicalGradients = gradients } = sample;
  const local = cell?.residual ?? u;
  const f = tensor((i, j) =>
    local.reduce(
      (sum, ua, a) =>
        sum +
        (ua[i]! - (element.hexa?.dimensions && a >= 8 ? 0 : local[0]![i]!)) *
          physicalGradients[a]![j]!,
      (i === j ? 1 : 0) + (cell?.affine[i]![j] ?? 0)
    )
  );
  const jacobian = det(f) as number;
  if (!Number.isFinite(jacobian) || jacobian <= 1e-12)
    throw new InvalidDeformation(
      element.type === 'hexa'
        ? 'Collapsed or inverted hexahedron'
        : 'Collapsed or inverted tetrahedron'
    );

  let piola: number[][];
  let block: (a: number, b: number) => number[][];
  let corotational: CorotationalStress | undefined;
  let mooneyRivlin: MooneyRivlinResponse | undefined;
  if (element.mooneyRivlin) {
    const state = rubberPoint(element.mooneyRivlin, f, gradients, enhancement?.addition, !!result);
    mooneyRivlin = state.rubber;
    if (result) result.elastic += volume * mooneyRivlin.energyDensity;
    ({ piola, block } = state);
  } else if (material === 'corotational') {
    const state = cell?.corner
      ? cornerLaw(cell.corner, gradients, lambda, mu, freeze)
      : pointLaw(f, gradients, lambda, mu, freeze);
    if (result) result.elastic += volume * state.energy;
    ({ piola, block, corotational } = state);
  } else if (material === 'neo-hookean') {
    const inverse = inv(f) as number[][];
    const logJ = Math.log(jacobian);
    const coefficient = lambda * logJ - mu;
    const invariant = f.reduce((sum, row) => sum + dot(row, row), 0);
    if (result)
      result.elastic +=
        volume * (0.5 * mu * (invariant - 3) - mu * logJ + 0.5 * lambda * logJ ** 2);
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
    const strain = tensor(
      (i, j) =>
        0.5 * (dot(columns[i]!, columns[j]!) - (i === j ? 1 : 0)) +
        (enhancement?.addition[i]![j] ?? 0)
    );
    const trace = axes.reduce((sum, i) => sum + strain[i]![i]!, 0);
    const second = tensor((i, j) => 2 * mu * strain[i]![j]! + (i === j ? lambda * trace : 0));
    if (result) result.elastic += 0.5 * volume * dot(second.flat(), strain.flat());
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
  const state = {
    type: element.type,
    jacobian,
    deformation: f,
    piola,
    stress,
    ...(corotational && { corotational }),
    ...(mooneyRivlin && { mooneyRivlin }),
    ...(enhancement && { enhancement }),
  } as const;
  if (!result) return state;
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
  return state;
}

function curvedResponse(
  element: Cell,
  u: number[][],
  model: Solid | SparseSolid,
  result: Assembly,
  freeze: boolean
) {
  const { material } = model;
  const geometry = (element.hexa ?? element.quadratic)!;
  if (element.hexa) checkHexaTrial(element.hexa, u);
  else checkQuadraticTrial(element.quadratic!, u);
  const frame = frameFor(model, element, u);
  // Reduce quadrature contributions before adding the local element entries.
  // This keeps sparse assembly independent of the number of quadrature points.
  const size = 3 * element.nodes.length;
  const tangent = new Float64Array(size * size);
  const local: Assembly = {
    elastic: 0,
    internal: new Float64Array(size),
    elements: [],
    add: (i, j, v) => {
      tangent[size * i + j]! += v;
    },
  };
  const cell = { ...element, nodes: element.nodes.map((_, i) => i) };
  const eas = condense(element, u);
  for (const [k, sample] of geometry.integration.entries())
    cellResponse(cell, u, material, local, sample, frame, freeze, eas?.station(k));
  const indices = element.nodes.flatMap((a) => axes.map((i) => 3 * a + i));
  for (const [a, i] of indices.entries()) {
    result.internal[i]! += local.internal[a]!;
    for (const [b, j] of indices.entries())
      result.add(i, j, tangent[size * a + b]! - (eas?.correction(a, b) ?? 0));
  }
  result.elastic += local.elastic;
  result.elements.push(
    cellResponse(
      element,
      u,
      material,
      undefined,
      element.hexa ? element : sampleAt(element, [0.25, 0.25, 0.25, 0.25]),
      frame,
      false,
      element.hexa && element.enhancement && eas
        ? enhancementAt(element.hexa, element.enhancement, [0, 0, 0], eas.parameters)
        : undefined
    )
  );
}

function sampleAt(element: Extract<StructuralElement, { type: 'tetra' }>, l: number[]) {
  const gradients = tetraGradients(element, l, true);
  const physicalGradients = element.quadratic?.stiffnessMaps
    ? tetraGradients(element, l)
    : gradients;
  return { gradients, physicalGradients, volume: element.volume };
}

function frameFor(s: Solid | SparseSolid, e: Cell, u: number[][]) {
  if (s.material !== 'corotational' || (!e.quadratic && !e.hexa)) return;
  const points = e.nodes.map((id) => Array.from(s.rest.subarray(3 * id, 3 * id + 3)));
  const center = e.quadratic?.stiffnessMaps
    ? tetraGradients(e, [0.25, 0.25, 0.25, 0.25])
    : e.gradients;
  return rotatingCell(points, u, center, s.corotation === 'chrono-10');
}

/** Stress and deformation at the barycentric coordinates of B,C,D for a
 * tetrahedron or at natural coordinates (r,s,t) in [−1,1]³ for a brick. */
export function solidStressAt(
  s: Solid | SparseSolid,
  index: number,
  coordinates: readonly number[],
  displacement: Float64Array = s.displacement
) {
  const e = s.elements[index];
  if (!Number.isSafeInteger(index) || (e?.type !== 'tetra' && e?.type !== 'hexa'))
    throw new RangeError('Expected tetrahedron index or hexahedron index');
  if (displacement.length !== s.rest.length)
    throw new RangeError('Expected one displacement per degree of freedom');
  const u = e.nodes.map((i) => Array.from(displacement.subarray(3 * i, 3 * i + 3)));
  if (e.quadratic) checkQuadraticTrial(e.quadratic, u);
  if (e.hexa) checkHexaTrial(e.hexa, u);
  const frame = frameFor(s, e, u);
  if (!e.hexa)
    return cellResponse(e, u, s.material, undefined, sampleAt(e, barycentric(coordinates)), frame);
  const x = natural(coordinates);
  const point = { gradients: hexaGradients(e.hexa, x), volume: e.volume };
  const enhanced = e.enhancement
    ? enhancementAt(e.hexa, e.enhancement, x, condense(e, u, false)!.parameters)
    : undefined;
  return cellResponse(e, u, s.material, undefined, point, frame, false, enhanced);
}

/** Compare the eight local resistance vectors with the raw Project Chrono 10
 * EAS convention at an imposed configuration. Pass the nominal axis lengths
 * used by SetInertFlexVec. The raw resistance can violate balance on skewed
 * cells. Newton solves and reactions always use the energy derivative. */
export function chronoHexaEASForces(
  s: Solid | SparseSolid,
  index: number,
  dimensions: readonly number[],
  displacement: Float64Array = s.displacement
) {
  const e = s.elements[index];
  if (
    !Number.isSafeInteger(index) ||
    e?.type !== 'hexa' ||
    e.enhancement?.basis.rule !== 'chrono-10' ||
    (s.material !== 'stvk' && s.material !== 'mooney-rivlin')
  )
    throw new RangeError('Expected a chrono-10 enhanced strain hexahedron');
  const size = vector('dimensions', dimensions);
  if (size.some((x) => x <= 0)) throw new RangeError('Expected positive nominal dimensions');
  if (displacement.length !== s.rest.length)
    throw new RangeError('Expected one displacement per degree of freedom');
  const u = e.nodes.map((i) => Array.from(displacement.subarray(3 * i, 3 * i + 3)));
  checkHexaTrial(e.hexa, u);
  const eas = condense(e, u, false)!;
  const internal = new Float64Array(24),
    correction = new Float64Array(24);
  for (const [k, sample] of e.hexa.integration.entries()) {
    const { deformation, piola } = cellResponse(
      e,
      u,
      s.material,
      undefined,
      sample,
      undefined,
      false,
      eas.station(k)
    );
    for (const [a, g] of sample.gradients.entries())
      for (const i of axes) internal[3 * a + i]! += sample.volume * dot(piola[i]!, g);
    addEASForceDefect(correction, e.hexa, sample, size, deformation, piola);
  }
  const native = finite(internal.map((x, i) => x + correction[i]!));
  const resultant = axes.map((i) =>
    native.reduce((total, x, j) => (j % 3 === i ? total + x : total), 0)
  );
  return { internal, correction, native, resultant };
}

function assemble(
  s: Solid | SparseSolid,
  u: Float64Array,
  add: Assembly['add'],
  freeze = false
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
    else if (element.quadratic || element.hexa) curvedResponse(element, local, s, result, freeze);
    else
      result.elements.push(
        cellResponse(element, local, s.material, result, element, undefined, freeze)
      );
  }
  finite(result.internal);
  if (!Number.isFinite(result.elastic)) throw new RangeError('Non-finite hyperelastic response');
  return { elastic: result.elastic, internal: result.internal, elements: result.elements };
}

function freezeFrame(s: Solid | SparseSolid, options: SolidTangentOptions) {
  fields('solid tangent', options, ['freezeRotation']);
  const { freezeRotation = false } = options;
  if (typeof freezeRotation !== 'boolean' || (freezeRotation && s.material !== 'corotational'))
    throw new RangeError('freezeRotation requires a corotational solid');
  return freezeRotation;
}

/** Evaluate energy, stresses, residual forces and tangent without modifying the mesh. */
export function solidResponse(
  s: Solid,
  u: Float64Array = s.displacement,
  options: SolidTangentOptions = {}
): SolidResponse {
  const tangent = Array.from({ length: s.rest.length }, () =>
    new Array<number>(s.rest.length).fill(0)
  );
  const result = assemble(
    s,
    u,
    (i, j, value) => {
      tangent[i]![j]! += value;
    },
    freezeFrame(s, options)
  );
  if (!tangent.every((row) => row.every(Number.isFinite)))
    throw new RangeError('Non-finite hyperelastic response');
  return { ...result, tangent };
}

/** Evaluate the same energy and stress law with a sparse full tangent. */
export function sparseSolidResponse(
  s: SparseSolid,
  u: Float64Array = s.displacement,
  options: SolidTangentOptions = {}
): SparseSolidResponse {
  const entries = new Triplets(s.rest.length);
  const result = assemble(s, u, (i, j, value) => entries.add(i, j, value), freezeFrame(s, options));
  return { ...result, tangent: entries.finish() };
}

/** Controls for the solid equilibrium solver. */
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

/** Result of a solid equilibrium calculation. */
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
      incrementalDynamics: s.material === 'corotational',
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

/** Undamped modes of the exact tangent, or frozen frame stiffness for the Chrono 10 convention. */
export function solidModes(s: Solid): StructuralMode[] {
  const { tangent } = solidResponse(s, s.displacement, {
    freezeRotation: s.corotation === 'chrono-10',
  });
  return eigenmodes(
    s.free,
    tangent,
    (i, j) => s.massMatrix?.get(i, j) ?? (i === j ? s.mass[Math.floor(i / 3)]! : 0)
  );
}

/** Controls for the sparse solid solver. */
export interface SparseSolidSolverOptions extends SolidSolverOptions {
  /** Inner MINRES controls, or LU ordering and refinement for Chrono 10 element frames. */
  readonly linear?: SparseSolverOptions & SpatialLinearOptions;
}
/** Result of a sparse solid calculation. */
export interface SparseSolidSolveResult extends SolidSolveResult {
  /** One residual report per accepted Newton correction. LU reports include
   * the number of stored factor entries and count triangular solve pairs. */
  readonly linear: readonly (SparseSolveReport & { readonly factorNonzeros?: number })[];
}

function solveSparse(
  s: SparseSolid,
  options: SparseSolidSolverOptions,
  dt?: number
): SparseSolidSolveResult {
  if (
    s.corotation === 'chrono-10' &&
    s.elements.some((e) => e.type === 'hexa' || (e.type === 'tetra' && e.quadratic))
  ) {
    return solveSparseLU(
      s,
      null,
      (u, _, add) => ({ internal: assemble(s, u, add).internal, elements: null }),
      options,
      dt,
      true
    ).report;
  }
  return solveSparseNonlinear(
    s,
    {
      initial: null,
      incrementalDynamics: s.material === 'corotational',
      evaluate(u, _, add) {
        const { internal } = assemble(s, u, add);
        return { internal, history: null };
      },
    },
    options,
    dt
  ).report;
}

/** Find the equilibrium of a sparse solid. */
export function solveSparseSolid(
  s: SparseSolid,
  options: SparseSolidSolverOptions = {}
): SparseSolidSolveResult {
  return solveSparse(s, options);
}

/** Advance a sparse solid by one time step. */
export function stepSparseSolid(
  s: SparseSolid,
  dt: number,
  options: SparseSolidSolverOptions = {}
): SparseSolidSolveResult {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solveSparse(s, options, dt);
}

/** Lowest undamped modes. The Chrono 10 convention freezes frame rotation for this symmetric solve. */
export function sparseSolidModes(s: SparseSolid, count: number, options: SparseModeOptions = {}) {
  const { tangent } = sparseSolidResponse(s, s.displacement, {
    freezeRotation: s.corotation === 'chrono-10',
  });
  return sparseStructureModes(
    { ...s, type: 'sparse-structure', stiffness: tangent },
    count,
    options
  );
}
