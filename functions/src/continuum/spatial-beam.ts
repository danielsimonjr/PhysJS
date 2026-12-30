import { fields, finite, scalar } from './common';
import {
  spatialState,
  spatialRotation,
  validateSpatial,
  solveSpatial,
  type SpatialNode,
  type SpatialState,
} from './spatial-system';
import { InvalidDeformation } from './nonlinear';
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

/** Build the spatial beam and its nodal state. */
export function createSpatialBeam(options: SpatialBeamOptions): SpatialBeam {
  fields('spatial beam', options, ['nodes', 'elements', 'gravity', 'damping']);
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || nodes.length < 2 || nodes.length > 256)
    throw new RangeError('Dense spatial beam solver requires 2 to 256 nodes');
  if (!Array.isArray(elements) || !elements.length)
    throw new RangeError('Expected spatial beam elements');
  const members: SpatialMember[] = [];
  const state = spatialState(options, (points, mass) => {
    for (const beam of elements) {
      const { ids, edge, length, basis } = beamGeometry(beam, points);
      const { young, shear, area, iy, iz, torsion, density } = beam;
      const stiffness = [young * area, shear * torsion, young * iy, young * iz].map((v) =>
        scalar('section stiffness', v / length)
      );
      members.push({ nodes: [...ids], chord: edge, axes: basis, length, stiffness });
      for (const i of ids)
        for (let k = 0; k < 6; k++)
          mass[6 * i + k]! += 0.5 * density * length * (k < 3 ? area : iy + iz);
    }
  });
  return { ...state, type: 'spatial-beam', elements: members };
}

/** Read the rotation of a beam node. */
export function spatialBeamRotation(s: SpatialBeam, i: number) {
  return spatialRotation(s, i);
}

/** Evaluate the beam response for the current state. */
export function spatialBeamResponse(
  s: SpatialBeam,
  displacement = s.displacement,
  rotation = s.rotation
): SpatialBeamResponse {
  const n = s.mass.length;
  validateSpatial(s, displacement, rotation);
  const internal = new Float64Array(n),
    tangent = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let elastic = 0;
  const elements: SpatialMemberResult[] = [];
  for (const e of s.elements) {
    const local = spatialElement(e, displacement, rotation);
    const dofs = Array.from({ length: 12 }, (_, i) => 6 * e.nodes[i < 6 ? 0 : 1]! + (i % 6));
    for (const [a, i] of dofs.entries()) {
      internal[i]! += local.result.endActions[a]!;
      for (const [b, j] of dofs.entries()) tangent[i]![j]! += local.tangent[a]![b]!;
    }
    elements.push(local.result);
    elastic += local.elastic;
  }
  const kinetic = s.velocity.reduce((sum, v, k) => sum + 0.5 * s.mass[k]! * v * v, 0);
  finite(internal);
  if (
    !Number.isFinite(elastic) ||
    !Number.isFinite(kinetic) ||
    !tangent.every((r) => r.every(Number.isFinite))
  )
    throw new RangeError('Non-finite spatial beam response');
  return { elastic, kinetic, internal, tangent, elements };
}

function solve(s: SpatialBeam, options: SolidSolverOptions, dt?: number) {
  return solveSpatial(
    s,
    options,
    {
      evaluate: (u, q) => spatialBeamResponse(s, u, q),
      checkBranch(a, b) {
        if (a.some((e, i) => Math.abs(e.twist - b[i]!.twist) >= Math.PI))
          throw new InvalidDeformation(
            'Excessive twist increment. Refine the mesh or the loading path.'
          );
      },
    },
    dt
  );
}

/** Solve the spatial beam equilibrium equations. */
export function solveSpatialBeam(
  s: SpatialBeam,
  options: SolidSolverOptions = {}
): SolidSolveResult {
  return solve(s, options);
}

/** Backward Euler with isotropic lumped node inertia and full spatial increments. */
export function stepSpatialBeam(
  s: SpatialBeam,
  dt: number,
  options: SolidSolverOptions = {}
): SolidSolveResult {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solve(s, options, dt);
}
