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
import {
  shellKinetic as spatialKinetic,
  rotaryVelocity,
  rotaryMomentum,
  firstMoment,
  nodeMomentum,
} from './spatial-inertia';
import { add as plus, cross, dot } from '../collision/vector';
import { sectionResult, type BeamSectionResult } from './timoshenko';
import { addOffsetInertia, profileLump, profileSection } from './tapered-beam';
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
    let first: Float64Array | undefined;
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
      if (transverse || profile) {
        // Integrate each end’s share of the reference section tensor.
        // Rotate to the common nodal reference axes before assembly.
        rotaryProducts ??= new Float64Array(nodes.length * 3);
        const half = 0.5 * density * length;
        for (const [side, i] of ids.entries()) {
          if (
            profile &&
            (profile.start.massCenter.some(Boolean) || profile.end.massCenter.some(Boolean))
          ) {
            first ??= new Float64Array(nodes.length * 3);
            addOffsetInertia(
              profile,
              length,
              side,
              massLumping === 'endpoint',
              basis,
              i,
              mass,
              rotaryProducts,
              first
            );
          }
          const lump = profile && profileLump(profile, length, side, massLumping === 'endpoint');
          const nodalMass = lump ? lump[0]! : half * area;
          const inertia = lump
            ? [lump[1]! + lump[2]!, lump[1]!, lump[2]!]
            : [half * (iy + iz), half * iy, half * iz];
          for (let k = 0; k < 3; k++) {
            mass[6 * i + k]! += nodalMass;
            if (lump?.[3]) {
              const y = basis[1]!,
                z = basis[2]!,
                j = (k + 1) % 3;
              mass[6 * i + 3 + k]! += 2 * lump[3] * y[k]! * z[k]!;
              rotaryProducts[3 * i + k]! += lump[3] * (y[k]! * z[j]! + z[k]! * y[j]!);
            }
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
    return first;
  });
  const model = {
    ...state,
    elements: members,
    ...(rotaryProducts && { rotaryProducts: finite(rotaryProducts) }),
  };
  // Reject offsets so large that roundoff erases a centroidal inertia.
  if (model.eccentric)
    for (let node = 0; node < nodes.length; node++)
      rotaryVelocity(model, node, [1, 0, 0, 0], [0, 0, 0]);
  return model;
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

/** The current nodal inertia and momentum. World components use the same
 * translation-then-rotation order as the spatial load and velocity arrays. */
export interface SpatialBeamInertia {
  readonly matrix: number[][];
  /** Vector from the node to its mass center, in world axes (m). */
  readonly offset: number[];
  readonly linearMomentum: number[];
  /** Angular momentum about the node, in kg m²/s. */
  readonly angularMomentum: number[];
  /** Angular momentum about the mass center, in kg m²/s. */
  readonly spin: number[];
  readonly kinetic: number;
}

/** Evaluate the world 6 × 6 inertia, momentum and kinetic energy at one node. */
export function spatialBeamInertia(s: Model, node: number): SpatialBeamInertia {
  if (!Number.isSafeInteger(node) || node < 0 || node >= s.mass.length / 6)
    throw new RangeError('Invalid spatial beam node');
  const q = Array.from(s.rotation.subarray(4 * node, 4 * node + 4));
  if (!Number.isFinite(q[0]) || !(Math.abs(Math.hypot(...q) - 1) <= 1e-10))
    throw new RangeError('Expected unit beam quaternion');
  const i = 6 * node;
  const v = Array.from(s.velocity.subarray(i, i + 3)),
    w = Array.from(s.velocity.subarray(i + 3, i + 6));
  const m = s.mass[i]!,
    d = firstMoment(s, node, q);
  const matrix = Array.from({ length: 6 }, () => [0, 0, 0, 0, 0, 0]);
  for (let a = 0; a < 3; a++) {
    matrix[a]![a] = m;
    const axis = [0, 0, 0];
    axis[a] = 1;
    const coupling = cross(d, axis),
      rotary = rotaryMomentum(s, node, q, axis);
    for (let b = 0; b < 3; b++) {
      matrix[3 + b]![a] = matrix[a]![3 + b] = coupling[b]!;
      matrix[3 + b]![3 + a] = rotary[b]!;
    }
  }
  const { offset, linear, spin } = nodeMomentum(s, node, q, v, w);
  const angularMomentum = plus(spin, cross(offset, linear));
  const kinetic = 0.5 * (dot(linear, linear) / m + dot(w, spin));
  if (!Number.isFinite(kinetic) || !matrix.every((r) => r.every(Number.isFinite)))
    throw new RangeError('Non-finite beam inertia');
  return { matrix, offset, linearMomentum: linear, angularMomentum, spin, kinetic };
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
