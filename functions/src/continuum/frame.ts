import { multiply, transpose } from '@danielsimonjr/mathts-functions';
import {
  interpolateMass,
  localMatrices,
  sectionResult,
  type BeamShear,
  type BeamSectionResult,
  type TimoshenkoMassInterpolation,
} from './timoshenko';
export type { BeamShear, BeamSectionResult, TimoshenkoMassInterpolation } from './timoshenko';
import { matrixShapes, profileMatrices, profileSection, type BeamProfile } from './tapered-beam';
export type { BeamProfile } from './tapered-beam';
import { memberGeometry } from './beam-geometry';
import { fpmMaterial, type FpmFrameElement } from './beam-fpm';
export type { FpmBeamElement, FpmBeamSection, FpmFrameElement } from './beam-fpm';
import { readValue } from '../world/validate';
import { fields, finite, gravity, scalar, vector } from './common';
import { advance, energy, product } from './linear';
import { eigenmodes } from './modes';
import type { StructuralMode, StructureIntegrator } from './structure';

/** Node of a structural frame. */
export interface FrameNode {
  readonly position: readonly number[];
  /** Restrain translations x, y, z followed by rotations about x, y, z. */
  readonly fixed?: readonly boolean[];
  /** World force (N) followed by moment (N m). */
  readonly load?: readonly number[];
  /** Optional point mass (kg) and principal moments about world axes (kg m²). */
  readonly mass?: number;
  readonly inertia?: readonly number[];
}

/** Material, geometry and sectional centers at a beam station. */
export interface BeamSectionProperties {
  /** Young's modulus and shear modulus, in Pa. */
  readonly young: number;
  readonly shear: number;
  /** Effective transverse stiffnesses [κy GA, κz GA] in N along the local
   * Y and Z directions. Omit to retain Euler–Bernoulli bending. */
  readonly shearRigidity?: readonly number[];
  readonly density: number;
  readonly area: number;
  /** Right-handed orientation of the elastic Y,Z axes about local +X in
   * radians. Offsets remain in the member reference axes. */
  readonly elasticAngle?: number;
  /** Symmetric off-diagonal of the transverse stiffness matrix in the
   * elastic axes (N). Requires shearRigidity. */
  readonly shearCoupling?: number;
  /** Signed product of area ∫ y z dA about the elastic center (m⁴).
   * The corresponding off-diagonal bending rigidity is −E iyz. */
  readonly iyz?: number;
  /** Area moments about the elastic Y and Z axes, and torsion constant, in m⁴. */
  readonly iy: number;
  readonly iz: number;
  readonly torsion: number;
  /** Elastic and shear center offsets from the reference line, local [Y, Z] in m.
   * Both require shearRigidity. Default [0, 0]. */
  readonly elasticCenter?: readonly number[];
  readonly shearCenter?: readonly number[];
  /** Mass center relative to the reference line, local [Y, Z] in m.
   * The default location is [0, 0]. A prismatic member without shearRigidity
   * uses shear-rigid bending with rotary inertia (Rayleigh beam). */
  readonly massCenter?: readonly number[];
  /** Centroidal line inertias [Jyy,Jzz] about the mass axes (kg m).
   * Defaults to density times [iy,iz]. */
  readonly massInertia?: readonly number[];
  /** Mass-axis angle about local +X in radians. Defaults to elasticAngle. */
  readonly massAngle?: number;
  /** Signed centroidal product ∫ ρ y z dA in the mass axes (kg m).
   * Defaults to density times iyz, or zero with explicit massInertia. */
  readonly massProduct?: number;
}

/** Beam connection. Top-level properties describe the start section. */
export interface BeamElement extends BeamSectionProperties {
  /** Node indices from the start to the end of the member. */
  readonly nodes: readonly number[];
  /** A vector toward local +Y, projected onto the cross section. */
  readonly up: readonly number[];
  /** Overrides at the end. Rigidities, line inertias and center offsets vary
   * linearly, as do the angles in radians. Requires shearRigidity at the start. */
  readonly endSection?: Partial<BeamSectionProperties>;
}

/** Conventional frame member with a consistent kinetic interpolation. */
export interface FrameBeamElement extends BeamElement {
  /** Match elastic fields by default. The optional Chrono 10 mass convention
   * is restricted to uniform centered, axis-aligned Timoshenko sections. */
  readonly massInterpolation?: 'elastic' | 'chrono-10';
}

/** Geometry, loads and constraints of a frame. */
export interface FrameOptions {
  readonly nodes: readonly FrameNode[];
  readonly elements: readonly FrameBeamElement[];
  readonly gravity?: readonly number[];
  /** Mass-proportional damping coefficient in 1/s. */
  readonly damping?: number;
}

/** Mixed conventional and fully populated sections, including directional damping. */
export interface FrameInput extends Omit<FrameOptions, 'elements'> {
  readonly elements: readonly (FrameBeamElement | FpmFrameElement)[];
}

type Matrix = readonly (readonly number[])[];
interface BeamData {
  readonly massInterpolation?: TimoshenkoMassInterpolation;
  readonly dofs: readonly number[];
  readonly transform: Matrix;
  readonly stiffness: Matrix;
  readonly weight: Float64Array;
  readonly rigiditiesPerLength: readonly number[];
  readonly transverse?: BeamShear;
  readonly profile?: BeamProfile;
  readonly length: number;
}

/** Assembled frame system and its current state. */
export interface Frame {
  readonly type: 'frame';
  readonly free: readonly number[];
  readonly elements: readonly BeamData[];
  readonly stiffness: Matrix;
  readonly mass: Matrix;
  /** Assembled directional section damping. Excludes mass-proportional damping. */
  readonly dampingMatrix?: Matrix;
  /** Undeformed xyz positions, one triple per node. */
  readonly rest: Float64Array;
  /** Six components per node, translations followed by rotations. */
  readonly displacement: Float64Array;
  readonly velocity: Float64Array;
  readonly reaction: Float64Array;
  readonly load: Float64Array;
  readonly damping: number;
  time: number;
}

const zeros = (n: number): number[][] =>
  Array.from({ length: n }, () => new Array<number>(n).fill(0));

function frameMaterial(member: FrameBeamElement | FpmFrameElement) {
  if (member && typeof member === 'object' && 'rigidityMatrix' in member) {
    return { ...fpmMaterial(member), mode: undefined };
  }
  const { massInterpolation: mode, ...beam } = member;
  return { beam, factors: undefined, mode };
}

/** Assemble a three-dimensional, small-displacement frame with a consistent mass matrix. */
export function createFrame(options: FrameInput): Frame {
  fields('frame', options, ['nodes', 'elements', 'gravity', 'damping']);
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || nodes.length < 2 || nodes.length > 256)
    throw new RangeError('Dense frame solver requires 2 to 256 nodes');
  if (!Array.isArray(elements) || !elements.length) throw new RangeError('Expected beam elements');
  const n = nodes.length * 6;
  const stiffness = zeros(n),
    mass = zeros(n);
  const rest = new Float64Array(nodes.length * 3),
    load = new Float64Array(n);
  const free: number[] = [];
  const points: number[][] = [];
  const g = options.gravity === undefined ? [0, 0, 0] : gravity(options.gravity);
  const acceleration = new Float64Array(n);
  for (const [a, node] of nodes.entries()) {
    fields('frame node', node, ['position', 'fixed', 'load', 'mass', 'inertia']);
    const position = vector('position', node.position);
    points.push(position);
    rest.set(position, 3 * a);
    acceleration.set(g, 6 * a);
    if (node.load !== undefined)
      load.set(readValue('load', node.load, { components: 6, rule: 'finite' }), 6 * a);
    const m = node.mass === undefined ? 0 : scalar('mass', node.mass, 'nonNegative');
    const inertia =
      node.inertia === undefined
        ? [0, 0, 0]
        : readValue('inertia', node.inertia, { components: 3, rule: 'nonNegative' });
    if (node.fixed !== undefined && (!Array.isArray(node.fixed) || node.fixed.length !== 6))
      throw new TypeError('Expected six fixed flags');
    for (let j = 0; j < 6; j++) {
      if (node.fixed !== undefined && typeof node.fixed[j] !== 'boolean')
        throw new TypeError('Expected six fixed flags');
      const i = 6 * a + j;
      if (!node.fixed?.[j]) free.push(i);
      mass[i]![i] = j < 3 ? m : inertia[j - 3]!;
    }
  }
  const assembled: BeamData[] = [];
  let dampingMatrix: number[][] | undefined;
  for (const member of elements) {
    const { beam, factors, mode } = frameMaterial(member);
    const { ids, length: l, basis, transverse, profile } = memberGeometry(beam, points);
    const matrix = 'rigidityMatrix' in beam;
    const transform = zeros(12);
    const dofs = Array.from({ length: 12 }, (_, i) => 6 * ids[Math.floor(i / 6)]! + (i % 6));
    for (let offset = 0; offset < 12; offset += 3) {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) transform[offset + i]![offset + j] = basis[i]![j]!;
    }
    const local =
      matrix || profile
        ? profileMatrices(profile!, l, factors)
        : { ...localMatrices(beam, l, transverse), damping: undefined };
    const massInterpolation = matrix
      ? undefined
      : interpolateMass(mode, beam, l, transverse, local.mass);
    const transposeT = transpose(transform);
    function assemble(matrix: number[][], global: number[][]): void {
      const rotated = multiply(multiply(transposeT, matrix), transform) as number[][];
      for (const [a, i] of dofs.entries()) {
        for (const [b, j] of dofs.entries()) global[i]![j]! += rotated[a]![b]!;
      }
    }
    assemble(local.stiffness, stiffness);
    assemble(local.mass, mass);
    if (local.damping) assemble(local.damping, (dampingMatrix ??= zeros(n)));
    const localG = product(
      transform,
      Float64Array.from(dofs, (i) => acceleration[i]!)
    );
    assembled.push({
      dofs,
      transform,
      stiffness: local.stiffness,
      length: l,
      rigiditiesPerLength: matrix
        ? [0, 3, 4, 5].map((i) => profile!.start.rigidity[i]! / l)
        : [
            (beam.young * beam.area) / l,
            (beam.shear * beam.torsion) / l,
            (beam.young * beam.iy) / l,
            (beam.young * beam.iz) / l,
          ],
      ...(transverse && { transverse }),
      ...(massInterpolation && { massInterpolation }),
      ...(profile && { profile }),
      weight: finite(product(local.mass, localG)),
    });
  }
  if (
    !stiffness.every((row) => row.every(Number.isFinite)) ||
    !mass.every((row) => row.every(Number.isFinite)) ||
    (dampingMatrix && !dampingMatrix.every((row) => row.every(Number.isFinite)))
  )
    throw new RangeError('Non-finite frame matrix');
  const weight = product(mass, acceleration);
  for (let i = 0; i < n; i++) load[i]! += weight[i]!;
  return {
    type: 'frame',
    rest,
    stiffness,
    mass,
    ...(dampingMatrix && { dampingMatrix }),
    free,
    load: finite(load),
    elements: assembled,
    time: 0,
    damping: options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative'),
    displacement: new Float64Array(n),
    velocity: new Float64Array(n),
    reaction: new Float64Array(n),
  };
}

/** Solve for the static response of the frame. */
export function solveFrame(frame: Frame): void {
  advance(frame);
}

/** Reactions are sampled at the midpoint or end of the step, respectively. */
export function stepFrame(
  frame: Frame,
  dt: number,
  method: StructureIntegrator = 'implicit-midpoint'
): void {
  scalar('dt', dt);
  scalar('time', frame.time + dt);
  if (method !== 'implicit-midpoint' && method !== 'backward-euler')
    throw new RangeError('Unknown frame integrator');
  advance(frame, dt, method);
}

/** Compute the vibration modes of the free frame coordinates. */
export function frameModes(frame: Frame): StructuralMode[] {
  const { free, mass, stiffness } = frame;
  return eigenmodes(free, stiffness, (i, j) => mass[i]![j]!);
}

/** Return kinetic and elastic energy for the current frame. */
export function frameEnergy(frame: Frame): { kinetic: number; elastic: number } {
  return energy(frame);
}

/** Local elastic end forces and moments minus equivalent distributed self-weight loads. */
export function frameForces(frame: Frame): Float64Array[] {
  return frame.elements.map(({ transform, dofs, stiffness, weight }) => {
    const u = Float64Array.from(dofs, (i) => frame.displacement[i]!);
    return finite(product(stiffness, product(transform, u)).map((f, i) => f - weight[i]!));
  });
}

/** Sample the interpolated displacement, rotation, strains and elastic
 * section forces. Use frameForces for reactions including self-weight. */
export function frameSection(frame: Frame, element: number, t: number): BeamSectionResult {
  const e = frame.elements[element];
  if (!Number.isSafeInteger(element) || !e) throw new RangeError('Invalid frame element');
  const u = product(
    e.transform,
    Float64Array.from(e.dofs, (id) => frame.displacement[id]!)
  );
  const i = e.dofs[0]! / 2;
  const origin = Array.from(frame.rest.slice(i, i + 3));
  if (e.profile) return profileSection(e.profile, t, e.length, origin, e.transform, u);
  return sectionResult(t, e.length, origin, e.transform, u, e.rigiditiesPerLength, e.transverse);
}

/** Local 6x12 section displacement and strain operators at t in [0,1],
 * and interpolated 6x6 constitutive matrices. FPM members only. Apply
 * shape transpose to a local wrench for a work-equivalent point load. */
export function fpmShapeFunctions(frame: Frame, element: number, t: number) {
  const e = frame.elements[element];
  if (!Number.isSafeInteger(element) || !e?.profile?.formulation)
    throw new RangeError('Expected an FPM beam element');
  return matrixShapes(e.profile, e.length, t);
}
