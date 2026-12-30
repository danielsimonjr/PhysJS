import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import {
  denseTangent,
  sparseTangent,
  type SpatialAdd,
  type SparseSpatialSolverOptions,
} from './spatial-linear';
import { fields, finite, scalar } from './common';
import {
  spatialState,
  spatialRotation,
  validateSpatial,
  solveSpatial,
  solveSparseSpatial,
  type SpatialLaw,
  type SpatialNode,
  type SpatialState,
} from './spatial-system';
import { InvalidDeformation } from './nonlinear';
import { shellKinetic as spatialKinetic } from './spatial-inertia';
import { sectionResult, type BeamSectionResult } from './timoshenko';
import { profileLump, profileSection } from './tapered-beam';
import { beamGeometry } from './beam-geometry';
import type { BeamElement } from './frame';
import type { SolidSolverOptions, SolidSolveResult } from './solid';
import { spatialElement, type SpatialMember, type SpatialMemberResult } from './spatial-element';

export type { SpatialMember, SpatialMemberResult } from './spatial-element';

/** Beam node in three dimensions. */
export type SpatialBeamNode = SpatialNode;

/** Geometry, loads and solver inputs for a spatial beam. */
export interface SpatialBeamOptions {
  readonly nodes: readonly SpatialBeamNode[];
  readonly elements: readonly BeamElement[];
  readonly gravity?: readonly number[];
  /** Tapered mass and rotary inertia lumping. 'linear' integrates the linear
   * shares of both nodes (default). 'endpoint' uses trapezoidal quadrature. */
  readonly massLumping?: 'linear' | 'endpoint';
  /** Mass-proportional damping in 1/s. */
  readonly damping?: number;
}

/** State of a three-dimensional beam model. */
export interface SpatialBeam extends SpatialState {
  readonly type: 'spatial-beam';
  readonly elements: readonly SpatialMember[];
}

/** Computed response of a spatial beam. */
export interface SpatialBeamResponse {
  readonly elastic: number;
  readonly kinetic: number;
  readonly internal: Float64Array;
  /** Derivative of world forces and moments with respect to spatial increments. */
  readonly tangent: number[][];
  readonly elements: SpatialMemberResult[];
}

/** Spatial beam model with a sparse tangent matrix. */
export interface SparseSpatialBeam extends Omit<SpatialBeam, 'type'> {
  readonly type: 'sparse-spatial-beam';
}
/** Beam response with a sparse tangent matrix. */
export interface SparseSpatialBeamResponse extends Omit<SpatialBeamResponse, 'tangent'> {
  readonly tangent: CsrMatrix;
}
type Model = SpatialBeam | SparseSpatialBeam;

function initialize(options: SpatialBeamOptions, sparse: boolean) {
  fields('spatial beam', options, ['nodes', 'elements', 'gravity', 'damping', 'massLumping']);
  const { massLumping } = options;
  if (massLumping !== undefined && massLumping !== 'linear' && massLumping !== 'endpoint')
    throw new RangeError('Expected linear or endpoint massLumping');
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || nodes.length < 2)
    throw new RangeError('Expected at least two spatial beam nodes');
  if (!sparse && nodes.length > 256)
    throw new RangeError('Dense spatial beam solver requires 2 to 256 nodes');
  if (!Array.isArray(elements) || !elements.length)
    throw new RangeError('Expected spatial beam elements');
  const members: SpatialMember[] = [];
  let rotaryProducts: Float64Array | undefined;
  const state = spatialState(options, (points, mass) => {
    for (const beam of elements) {
      const { ids, edge, length, basis, transverse, profile } = beamGeometry(beam, points);
      const { young, shear, area, iy, iz, torsion, density } = beam;
      const stiffness = [young * area, shear * torsion, young * iy, young * iz].map((v) =>
        scalar('section stiffness', v / length)
      );
      members.push({
        nodes: [...ids],
        chord: edge,
        axes: basis,
        length,
        stiffness,
        ...(transverse && { transverse }),
        ...(profile && { profile }),
      });
      if (transverse) {
        // Integrate each end’s share of the reference section tensor.
        // Rotate to the common nodal reference axes before assembly.
        rotaryProducts ??= new Float64Array(nodes.length * 3);
        const half = 0.5 * density * length;
        for (const [side, i] of ids.entries()) {
          const lump = profile && profileLump(profile, length, side, massLumping === 'endpoint');
          const nodalMass = lump ? lump[0]! : half * area;
          const inertia = lump
            ? [lump[1]! + lump[2]!, lump[1]!, lump[2]!]
            : [half * (iy + iz), half * iy, half * iz];
          for (let k = 0; k < 3; k++) {
            mass[6 * i + k]! += nodalMass;
            for (const [j, I] of inertia.entries()) {
              const axis = basis[j]!;
              const m = I * axis[k]!;
              mass[6 * i + 3 + k]! += m * axis[k]!;
              rotaryProducts[3 * i + k]! += m * axis[(k + 1) % 3]!;
            }
          }
        }
        continue;
      }
      for (const i of ids)
        for (let k = 0; k < 6; k++)
          mass[6 * i + k]! += 0.5 * density * length * (k < 3 ? area : iy + iz);
    }
  });
  return {
    ...state,
    elements: members,
    ...(rotaryProducts && { rotaryProducts: finite(rotaryProducts) }),
  };
}
/** Build the spatial beam and its nodal state. */
export function createSpatialBeam(options: SpatialBeamOptions): SpatialBeam {
  return { ...initialize(options, false), type: 'spatial-beam' };
}
/** Initialize the nodes and elements of a sparse spatial beam. */
export function createSparseSpatialBeam(options: SpatialBeamOptions): SparseSpatialBeam {
  return { ...initialize(options, true), type: 'sparse-spatial-beam' };
}

/** Read the rotation of a beam node. */
export function spatialBeamRotation(s: Model, i: number) {
  return spatialRotation(s, i);
}

function assemble(s: Model, displacement: Float64Array, rotation: Float64Array, add: SpatialAdd) {
  validateSpatial(s, displacement, rotation);
  const internal = new Float64Array(s.mass.length);
  let elastic = 0;
  const elements: SpatialMemberResult[] = [];
  for (const e of s.elements) {
    const local = spatialElement(e, displacement, rotation);
    const dofs = Array.from({ length: 12 }, (_, i) => 6 * e.nodes[i < 6 ? 0 : 1]! + (i % 6));
    for (const [a, i] of dofs.entries()) {
      internal[i]! += local.result.endActions[a]!;
      for (const [b, j] of dofs.entries()) add(i, j, local.tangent[a]![b]!);
    }
    elements.push(local.result);
    elastic += local.elastic;
  }
  const kinetic = spatialKinetic(s, rotation);
  finite(internal);
  if (!Number.isFinite(elastic) || !Number.isFinite(kinetic))
    throw new RangeError('Non-finite spatial beam response');
  return { elastic, kinetic, internal, elements };
}

/** Evaluate the beam response for the current state. */
export function spatialBeamResponse(
  s: SpatialBeam,
  displacement = s.displacement,
  rotation = s.rotation
): SpatialBeamResponse {
  const matrix = denseTangent(s.mass.length);
  return { ...assemble(s, displacement, rotation, matrix.add), tangent: matrix.finish() };
}

/** Assemble the beam response and sparse tangent matrix. */
export function sparseSpatialBeamResponse(
  s: SparseSpatialBeam,
  displacement = s.displacement,
  rotation = s.rotation
): SparseSpatialBeamResponse {
  const matrix = sparseTangent(s.mass.length);
  return { ...assemble(s, displacement, rotation, matrix.add), tangent: matrix.finish() };
}

function law(s: Model): SpatialLaw<SpatialMemberResult> {
  return {
    evaluate: (u, q, add) => assemble(s, u, q, add),
    checkBranch(a, b) {
      if (a.some((e, i) => Math.abs(e.twist - b[i]!.twist) >= Math.PI))
        throw new InvalidDeformation(
          'Excessive twist increment. Refine the mesh or the loading path.'
        );
    },
  };
}

/** Solve the spatial beam equilibrium equations. */
export function solveSpatialBeam(
  s: SpatialBeam,
  options: SolidSolverOptions = {}
): SolidSolveResult {
  return solveSpatial(s, options, law(s));
}

/** Backward Euler with lumped node inertia and full spatial increments. */
export function stepSpatialBeam(
  s: SpatialBeam,
  dt: number,
  options: SolidSolverOptions = {}
): SolidSolveResult {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solveSpatial(s, options, law(s), dt);
}

/** Solve for equilibrium of a sparse spatial beam. */
export function solveSparseSpatialBeam(
  s: SparseSpatialBeam,
  options: SparseSpatialSolverOptions = {}
) {
  return solveSparseSpatial(s, options, law(s));
}

/** Advance a sparse spatial beam by one time step. */
export function stepSparseSpatialBeam(
  s: SparseSpatialBeam,
  dt: number,
  options: SparseSpatialSolverOptions = {}
) {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solveSparseSpatial(s, options, law(s), dt);
}

/** Sample the section relative to its corotating chord. The world position
 * includes the interpolated transverse deflection. Use the member end
 * actions for the full finite-rotation forces and moments at the nodes. */
export function spatialBeamSection(s: Model, element: number, t: number): BeamSectionResult {
  const e = s.elements[element];
  if (!Number.isSafeInteger(element) || !e) throw new RangeError('Invalid spatial beam element');
  validateSpatial(s, s.displacement, s.rotation);
  const { result, extension } = spatialElement(e, s.displacement, s.rotation);
  const k = 3 * e.nodes[0]!;
  const origin = [0, 1, 2].map((i) => s.rest[k + i]! + s.displacement[k + i]!);
  const u = [0, 0, 0, ...result.localRotations[0]!, extension, 0, 0, ...result.localRotations[1]!];
  if (e.profile) return profileSection(e.profile, t, e.length, origin, result.axes, u);
  return sectionResult(t, e.length, origin, result.axes, u, e.stiffness, e.transverse);
}
