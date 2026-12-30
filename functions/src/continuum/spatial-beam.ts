import {
  wrenchState,
  wrenchLaw,
  type SpatialBeamWrench,
  type SpatialWrenchState,
} from './beam-wrench';
export {
  setSpatialBeamWrench,
  spatialBeamWrench,
  type SpatialBeamWrench,
  type SpatialWrenchStation,
  type SpatialWrenchResult,
  type SpatialWrenchState,
} from './beam-wrench';
import {
  faceLaw,
  faceTies,
  type SpatialFaceTie,
  type SpatialFaceTies,
  joinedSupports,
} from './spatial-face-tie';
export {
  spatialFaceTie,
  type SpatialFaceTie,
  type SpatialFaceTieResult,
  type SpatialFaceTies,
} from './spatial-face-tie';
import {
  sliderState,
  sliderLaw,
  validateSliderPose,
  type SpatialBeamSlider,
  type BeamSliderData,
} from './beam-slider';
export {
  setSpatialBeamSlider,
  spatialBeamSlider,
  type SpatialBeamSlider,
  type BeamSliderData,
  type SpatialBeamSliderResult,
} from './beam-slider';
import { bodyInertiaLaw, beamRotorNodes } from './beam-rotor';
import {
  bushingInput,
  elasticBushings,
  type SpatialBeamBushing,
  type SpatialBeamBushingResult,
  type BeamBushingData,
} from './beam-bushing';
export {
  spatialBeamBushingForces,
  type SpatialBeamBushing,
  type SpatialBeamBushingResult,
  type BeamBushingData,
} from './beam-bushing';
import { beamDampingLaw } from './beam-damping';
export {
  spatialBeamDamping,
  cosseratDampingResponse,
  type SpatialBeamDamping,
  type CosseratDampingResponse,
  type BeamDampingStation,
} from './beam-damping';
export {
  cosseratFiberSectionResponse,
  cosseratFiberProperties,
  type CosseratFiberMaterial,
  type CosseratFiberSection,
  type CosseratFiberResponse,
  type CosseratFiber,
  type CosseratFiberLaw,
} from './cosserat-fiber';
import { checkFiberOrientation } from './cosserat-fiber';
import { spanLaw } from './cosserat-matrix';
import {
  lineInertia,
  nodalInertias,
  lumpSpline,
  beamKinetic,
  beamInertiaLaw,
  type LumpedInertia,
} from './spline-inertia';
export {
  spatialBeamMass,
  type SpatialBeamMass,
  type DistributedInertia,
  type LumpedInertia,
} from './spline-inertia';
import { splineSpans, splineMass, splineShape, weighted } from './spline-geometry';
import { prepareSpline, splineElement, splineSection } from './spline-element';
import type { SplineWorkspace } from './spline-rotation';
export type { BeamSpline, SplineSpan, SplineShape } from './spline-geometry';
export {
  spatialBeamSplineFrame,
  spatialBeamSplineLoad,
  type SplineFrame,
  type SplineStation,
} from './spline-element';
import {
  cosseratLaw,
  cosseratWidth,
  validateCosseratHistory,
  type CosseratBeam,
  type CosseratResponse,
} from './cosserat';
import { restoreSpatialBeam, type SpatialBeamCheckpoint } from './beam-checkpoint';
export {
  cosseratSectionResponse,
  type CosseratBeam,
  type CosseratMatrix,
  type CosseratHistory,
  type CosseratDamping,
  type CosseratPlasticity,
  type CosseratResponse,
} from './cosserat';
export {
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  type SpatialBeamCheckpoint,
} from './beam-checkpoint';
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
import { sectionResult, beamShear, type BeamSectionResult } from './timoshenko';
import { addOffsetInertia, profileLump, profileSection } from './tapered-beam';
import { memberGeometry } from './beam-geometry';
import { fpmPlasticLaw, type FpmPlasticStation } from './beam-fpm-stations';
export type { FpmPlasticLaw, FpmPlasticStation } from './beam-fpm-stations';
import { spatialMaterial, type FpmSpatialElement } from './beam-fpm';
export type { FpmSpatialElement } from './beam-fpm';
import type { BeamElement } from './frame';
import type { SolidSolverOptions, SolidSolveResult } from './solid';
import { spatialElement, type SpatialMember, type SpatialMemberResult } from './spatial-element';

export type { SpatialMember, SpatialMemberResult } from './spatial-element';

/** Beam node in three dimensions. */
export interface SpatialBeamNode extends SpatialNode {
  /** Additional body inertia about the node in reference axes (kg m²).
   * Supply either this symmetric positive definite tensor or scalar inertia. */
  readonly inertiaTensor?: readonly (readonly number[])[];
}

/** Spatial element with optional finite-rotation midpoint interpolation. */
export interface SpatialBeamElement extends BeamElement {
  /** 'chrono-10' projects the mean Y director and rotates local end actions
   * directly. A stretched member with shear can then exert a net moment.
   * Defaults to the work-conjugate law. Requires a prismatic Timoshenko section. */
  readonly corotation?: 'energy' | 'chrono-10';
  /** Enable a linear or B-spline Cosserat element. Defaults to the ordinary corotational law. */
  readonly cosserat?: CosseratBeam;
}

/** Geometry, loads and solver inputs for a spatial beam. */
export interface SpatialBeamOptions {
  /** Angular balance for centered lumped nodes. Defaults to world angular
   * momentum. 'chrono-10' uses body spin and implicit gyroscopic torque. */
  readonly rotaryRule?: 'world' | 'chrono-10';
  /** Optional six-axis springs and dampers connecting offset material frames. */
  readonly bushings?: readonly SpatialBeamBushing[];
  /** Frictionless sliding supports on spline members. */
  readonly sliders?: readonly SpatialBeamSlider[];
  /** Attach points at signed offsets from moving triangles. */
  readonly faceTies?: readonly SpatialFaceTie[];
  /** Point or line wrenches on Cosserat members. */
  readonly wrenches?: readonly SpatialBeamWrench[];
  readonly nodes: readonly SpatialBeamNode[];
  readonly elements: readonly SpatialBeamElement[];
  /** Optional state transfer from an identical reference model, dense or sparse. */
  readonly checkpoint?: SpatialBeamCheckpoint;
  readonly gravity?: readonly number[];
  /** Tapered mass and rotary inertia lumping. 'linear' integrates the linear
   * shares of both nodes (default). 'endpoint' uses trapezoidal quadrature. */
  readonly massLumping?: 'linear' | 'endpoint';
  /** Mass-proportional damping in 1/s. */
  readonly damping?: number;
}

/** Mixed conventional, Cosserat and fully populated beam elements. */
export interface SpatialBeamInput extends Omit<SpatialBeamOptions, 'elements'> {
  readonly elements: readonly (SpatialBeamElement | FpmSpatialElement)[];
}

/** State of a three-dimensional beam model. */
export interface SpatialBeam extends SpatialState {
  readonly type: 'spatial-beam';
  readonly rotaryRule?: 'world' | 'chrono-10';
  readonly bushings?: readonly BeamBushingData[];
  readonly sliderState?: BeamSliderData;
  readonly faceState?: SpatialFaceTies;
  readonly wrenchState?: SpatialWrenchState;
  readonly elements: readonly SpatialMember[];
  /** Signed then accumulated history per plastic station. Six pairs or one pair per fiber. */
  readonly plasticHistory: Float64Array;
  /** Independent nodal masses outside the distributed inertia integrals.
   * Present only when at least one span has consistent mass. */
  readonly lumpedRemainder?: LumpedInertia[];
}

/** Computed response of a spatial beam. */
export interface SpatialBeamResponse {
  /** Elastic bushing loads, excluding damping. */
  readonly bushings?: SpatialBeamBushingResult[];
  readonly elastic: number;
  readonly kinetic: number;
  /** Recoverable hardening energy. */
  readonly hardening: number;
  /** Irreversible increment and total plastic dissipation, in J. */
  readonly dissipated: number;
  readonly dissipation: number;
  /** Trial plastic state. Evaluation does not advance the beam. */
  readonly plasticHistory: Float64Array;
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

function initialize(options: SpatialBeamInput, sparse: boolean) {
  fields('spatial beam', options, [
    'nodes',
    'elements',
    'gravity',
    'damping',
    'massLumping',
    'rotaryRule',
    'bushings',
    'sliders',
    'faceTies',
    'wrenches',
    'checkpoint',
  ]);
  const { massLumping, rotaryRule } = options;
  if (rotaryRule !== undefined && rotaryRule !== 'world' && rotaryRule !== 'chrono-10')
    throw new RangeError('Invalid spatial beam rotaryRule');
  if (massLumping !== undefined && massLumping !== 'linear' && massLumping !== 'endpoint')
    throw new RangeError('Expected linear or endpoint massLumping');
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || nodes.length < 2)
    throw new RangeError('Expected at least two spatial beam nodes');
  if (!sparse && nodes.length > 256)
    throw new RangeError('Dense spatial beam solver requires 2 to 256 nodes');
  if (
    !Array.isArray(elements) ||
    (!elements.length && !options.bushings?.length && !options.faceTies?.length)
  )
    throw new RangeError('Expected spatial beam elements');
  const members: SpatialMember[] = [];
  let historySize = 0;
  const deferred: Array<() => void> = [];
  let lumpedRemainder: LumpedInertia[] | undefined;
  let rotaryProducts: Float64Array | undefined;
  const rotors = beamRotorNodes(nodes);
  const state = spatialState({ ...options, nodes: rotors.nodes }, (points, mass) => {
    rotaryProducts = rotors.install(mass);
    let first: Float64Array | undefined;
    for (const [member, { cosserat: input, corotation, ...source }] of elements.entries()) {
      const { beam, dynamics, plasticity, endPlasticity, historyRule } =
        'rigidityMatrix' in source
          ? spatialMaterial(source)
          : {
              beam: source,
              dynamics: undefined,
              plasticity: undefined,
              endPlasticity: undefined,
              historyRule: undefined,
            };
      if (input !== undefined && 'rigidityMatrix' in beam)
        throw new RangeError('FPM beam sections cannot be combined with cosserat');
      const spans =
        input?.spline === undefined
          ? undefined
          : splineSpans(input.spline, beam.nodes, points, member);
      const section = spans
        ? { ...beam, nodes: [beam.nodes[0]!, beam.nodes[beam.nodes.length - 1]!] }
        : beam;
      const {
        ids,
        edge,
        length,
        basis,
        transverse: shearData,
        profile,
      } = memberGeometry(section, points);
      if (corotation !== undefined) {
        if (corotation !== 'energy' && corotation !== 'chrono-10')
          throw new RangeError('Expected energy or chrono-10 corotation');
        if (!shearData || profile || input !== undefined)
          throw new RangeError('corotation requires a centered prismatic Timoshenko section');
      }
      let transverse = shearData;
      const { young, shear, area, iy, iz, torsion, density } = beam;
      let stiffness = (
        profile?.formulation
          ? [0, 3, 4, 5].map((i) => profile.start.rigidity[i]!)
          : [young * area, shear * torsion, young * iy, young * iz]
      ).map((v) => scalar('section stiffness', v / length));
      let cosserat;
      if (input !== undefined) {
        if (!transverse && input?.rigidityMatrix === undefined && input?.fiberSection === undefined)
          throw new RangeError(
            'Cosserat members require shearRigidity, a rigidityMatrix or a fiberSection'
          );
        if (
          beam.endSection !== undefined ||
          beam.elasticCenter !== undefined ||
          beam.shearCenter !== undefined ||
          beam.iyz !== undefined ||
          beam.shearCoupling !== undefined ||
          beam.elasticAngle !== undefined
        )
          throw new RangeError(
            'Use a Cosserat rigidityMatrix for elastic section coupling or taper'
          );
        cosserat = cosseratLaw(
          transverse
            ? [young * area, ...transverse.rigidity, shear * torsion, young * iy, young * iz]
            : undefined,
          input,
          historySize
        );
        const matrixData = (C: number[][], L: number) => ({
          stiffness: [0, 3, 4, 5].map((i) => scalar('matrix stiffness', C[i]![i]! / L)),
          transverse: beamShear({ ...beam, shearRigidity: [C[1]![1]!, C[2]![2]!] }, L)!,
        });
        if (spans) {
          const line = lineInertia(basis, density, area, iy, iz, profile);
          if (line.offset.some(Boolean)) first ??= new Float64Array(nodes.length * 3);
          rotaryProducts ??= new Float64Array(nodes.length * 3);
          for (const { span, nodes: controls, length: L, shares, massPoints } of spans) {
            span.reference = prepareSpline(span, basis);
            if (cosserat.fiber?.greenVertices)
              for (const rest of span.reference)
                checkFiberOrientation(cosserat.fiber.greenVertices, rest);
            const local = spanLaw(
              cosserat,
              span.interval,
              spans[0]!.span.interval[0]!,
              spans[spans.length - 1]!.span.interval[1]!
            );
            const law = local.plasticity
              ? { ...local, plasticity: { ...local.plasticity, offset: historySize } }
              : local.fiber?.yielding
                ? { ...local, fiber: { ...local.fiber, offset: historySize } }
                : local;
            const start = splineShape(span, 0).basis,
              end = splineShape(span, 1).basis;
            const chord = weighted(
              end.map((v, i) => v - start[i]!),
              span.points.map((row) => row.map((x, k) => x - span.points[0]![k]!))
            );
            members.push({
              nodes: controls,
              axes: basis,
              chord,
              length: L,
              ...(law.rigidityMatrix
                ? matrixData(law.rigidityMatrix, L)
                : {
                    stiffness: stiffness.map((x) => scalar('span stiffness', x * (length / L))),
                    transverse: beamShear(beam, L)!,
                  }),
              spline: span,
              cosserat: law,
            });
            if (massPoints) {
              span.consistent = { ...line, stations: massPoints };
              deferred.push(() =>
                lumpSpline(controls, span, line, shares, mass, rotaryProducts!, first)
              );
            } else if (profile) {
              lumpSpline(controls, span, line, shares, mass, rotaryProducts, first);
            } else
              splineMass(
                controls,
                span,
                shares,
                basis,
                density,
                area,
                iy,
                iz,
                mass,
                rotaryProducts
              );
            historySize += 2 * cosseratWidth(law) * span.stations.length;
          }
          continue;
        }
        historySize += 2 * cosseratWidth(cosserat);
        if (cosserat.rigidityMatrix) {
          const data = matrixData(cosserat.rigidityMatrix, length);
          stiffness = data.stiffness;
          transverse = data.transverse;
        }
      }
      const fpmPlastic =
        plasticity === undefined
          ? undefined
          : fpmPlasticLaw(profile!, plasticity, endPlasticity, historySize, historyRule);
      if (fpmPlastic) historySize += 12 * fpmPlastic.count;
      members.push({
        ...(corotation === 'chrono-10' && { corotation }),
        ...(fpmPlastic && { fpmPlastic }),
        ...(cosserat && { cosserat }),
        nodes: [...ids],
        chord: edge,
        axes: basis,
        length,
        stiffness,
        ...(transverse && { transverse }),
        ...(profile && { profile }),
        ...(dynamics && { dynamics }),
      });
      if (transverse || profile) {
        // Integrate each end’s share of the reference section tensor.
        // Rotate to the common nodal reference axes before assembly.
        const products = (rotaryProducts ??= new Float64Array(nodes.length * 3));
        const assemble = () => {
          const half = profile ? 0 : 0.5 * density * length;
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
                products,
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
                products[3 * i + k]! += lump[3] * (y[k]! * z[j]! + z[k]! * y[j]!);
              }
              for (const [j, I] of inertia.entries()) {
                const axis = basis[j]!;
                const m = I * axis[k]!;
                mass[6 * i + 3 + k]! += m * axis[k]!;
                products[3 * i + k]! += m * axis[(k + 1) % 3]!;
              }
            }
          }
        };
        if (dynamics?.consistent) deferred.push(assemble);
        else assemble();
        continue;
      }
      for (const i of ids)
        for (let k = 0; k < 6; k++)
          mass[6 * i + k]! += 0.5 * density * length * (k < 3 ? area : iy + iz);
    }
    // Save all independent node contributions before assembling equivalent
    // row sums for reporting. The implicit solve never adds those sums twice.
    if (deferred.length) {
      first ??= new Float64Array(nodes.length * 3);
      lumpedRemainder = nodalInertias(mass, rotaryProducts, first);
      for (const assemble of deferred) assemble();
    }
    return first;
  });
  if (rotaryRule === 'chrono-10' && (lumpedRemainder || state.eccentric))
    throw new RangeError('The Chrono rotaryRule requires centered lumped beam inertia');
  const model = {
    ...state,
    ...(rotaryRule && { rotaryRule }),
    elements: members,
    ...(options.wrenches !== undefined && wrenchState(members, options.wrenches, state.free)),
    ...(options.faceTies !== undefined && faceTies(state, options.faceTies)),
    ...(options.sliders !== undefined && sliderState(members, options.sliders, nodes.length)),
    ...(options.bushings !== undefined && { bushings: bushingInput(state.rest, options.bushings) }),
    ...(lumpedRemainder && { lumpedRemainder }),
    plasticHistory: new Float64Array(historySize),
    ...(rotaryProducts && { rotaryProducts: finite(rotaryProducts) }),
  };
  // Reject offsets so large that roundoff erases a centroidal inertia.
  if (model.eccentric)
    for (let node = 0; node < nodes.length; node++)
      rotaryVelocity(model, node, [1, 0, 0, 0], [0, 0, 0]);
  return model;
}
/** Build the spatial beam and its nodal state. */
export function createSpatialBeam(options: SpatialBeamInput): SpatialBeam {
  const model: SpatialBeam = { ...initialize(options, false), type: 'spatial-beam' };
  if (options.checkpoint !== undefined) restoreSpatialBeam(model, options.checkpoint);
  else if (model.sliderState)
    validateSliderPose(model, model.displacement, model.rotation, model.sliderState.previous);
  return model;
}
/** Initialize the nodes and elements of a sparse spatial beam. */
export function createSparseSpatialBeam(options: SpatialBeamInput): SparseSpatialBeam {
  const model: SparseSpatialBeam = { ...initialize(options, true), type: 'sparse-spatial-beam' };
  if (options.checkpoint !== undefined) restoreSpatialBeam(model, options.checkpoint);
  else if (model.sliderState)
    validateSliderPose(model, model.displacement, model.rotation, model.sliderState.previous);
  return model;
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

/** Evaluate the world 6 × 6 inertia, momentum and kinetic energy at one node.
 * Use spatialBeamMass for beams with a distributed inertia. */
export function spatialBeamInertia(s: Model, node: number): SpatialBeamInertia {
  if (s.lumpedRemainder)
    throw new RangeError('Use spatialBeamMass to evaluate coupled control inertias');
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

function trial(
  e: SpatialMember,
  u: Float64Array,
  q: Float64Array,
  history: Float64Array,
  work: SplineWorkspace
) {
  return e.spline ? splineElement(e, u, q, history, work) : spatialElement(e, u, q, history);
}

function transfer(
  e: SpatialMember,
  r: SpatialMemberResult,
  history: Float64Array,
  integrate?: (point: CosseratResponse, weight: number) => void
) {
  if (e.fpmPlastic) {
    for (const [j, p] of r.fpmStations!.entries()) {
      const offset = e.fpmPlastic.start.offset + 12 * j;
      history.set(p.plasticStrain, offset);
      history.set(p.accumulated, offset + 6);
      integrate?.(p, p.weight);
    }
    return;
  }
  const law = e.cosserat;
  if (!law) return;
  const width = cosseratWidth(law);
  if (!width) return;
  const start = law.fiber?.offset ?? law.plasticity!.offset;
  function update(point: CosseratResponse, j: number, w: number) {
    const offset = start + 2 * width * j;
    history.set(point.plasticStrain, offset);
    history.set(point.accumulated, offset + width);
    integrate?.(point, w);
  }
  if (r.stations) for (const [j, p] of r.stations.entries()) update(p.cosserat, j, p.weight);
  else update(r.cosserat!, 0, e.length);
}

function assemble(
  s: Model,
  displacement: Float64Array,
  rotation: Float64Array,
  add: SpatialAdd,
  work: SplineWorkspace = new Map(),
  includeKinetic = true
) {
  validateSpatial(s, displacement, rotation);
  const internal = new Float64Array(s.mass.length);
  validateCosseratHistory(s.plasticHistory, s.elements);
  const plasticHistory = s.plasticHistory.slice();
  let elastic = 0,
    hardening = 0,
    dissipated = 0,
    dissipation = 0;
  const elements: SpatialMemberResult[] = [];
  for (const e of s.elements) {
    const local = trial(e, displacement, rotation, s.plasticHistory, work);
    transfer(e, local.result, plasticHistory, (section, w) => {
      hardening += w * section.hardening;
      dissipated += w * section.dissipated;
      dissipation += w * section.dissipation;
    });
    const dofs = Array.from(
      { length: 6 * e.nodes.length },
      (_, i) => 6 * e.nodes[Math.floor(i / 6)]! + (i % 6)
    );
    for (const [a, i] of dofs.entries()) {
      internal[i]! += local.result.endActions[a]!;
      for (const [b, j] of dofs.entries()) add(i, j, local.tangent[a]![b]!);
    }
    elements.push(local.result);
    elastic += local.elastic;
  }
  const bushings = s.bushings?.length
    ? elasticBushings(s, displacement, rotation, internal, add)
    : undefined;
  if (bushings) for (const b of bushings) elastic += b.energy;
  const kinetic = !includeKinetic
    ? 0
    : s.lumpedRemainder
      ? beamKinetic(s, rotation, displacement)
      : spatialKinetic(s, rotation);
  finite(internal);
  if (![elastic, kinetic, hardening, dissipated, dissipation].every(Number.isFinite))
    throw new RangeError('Non-finite spatial beam response');
  return {
    elastic,
    ...(bushings && { bushings }),
    kinetic,
    hardening,
    dissipated,
    dissipation,
    plasticHistory,
    internal,
    elements,
  };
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
  // Only an accepted Newton state advances work. A failed later substep
  // leaves every history array of the caller unchanged.
  const work = { ...s, plasticHistory: s.plasticHistory.slice() };
  const scratch: SplineWorkspace = new Map();
  const turns = s.bushings?.some((b) => b.angular)
    ? new WeakMap<SpatialMemberResult[], number[][]>()
    : undefined;
  const predicted = s.elements.filter(
    (e) =>
      e.cosserat?.historyRule === 'velocity-predictor' ||
      e.fpmPlastic?.historyRule === 'velocity-predictor'
  );
  const supports = joinedSupports(
    s.sliderState && sliderLaw(s, s.sliderState),
    s.faceState && faceLaw(s, s.faceState)
  );
  return {
    ...supports,
    ...(s.wrenchState && { wrenches: wrenchLaw(s, s.wrenchState, scratch) }),
    ...(predicted.length && {
      predict(u: Float64Array, q: Float64Array) {
        // Emulate the extra plastic excursion observed in implicit Chrono
        // trajectories without admitting arbitrary Newton iterates into history.
        validateCosseratHistory(work.plasticHistory, work.elements);
        for (const e of predicted) {
          const point = trial(e, u, q, work.plasticHistory, scratch);
          transfer(e, point.result, work.plasticHistory);
        }
      },
    }),
    ...(s.lumpedRemainder && { inertia: beamInertiaLaw(s, scratch) }),
    ...(s.rotaryRule === 'chrono-10' && { inertia: bodyInertiaLaw(s) }),
    ...((s.bushings?.some((b) => b.damped) ||
      s.elements.some((e) => e.cosserat?.damping || e.dynamics?.factors)) && {
      materialDamping: beamDampingLaw(s, scratch),
    }),
    residualOnly:
      !!s.wrenchState ||
      !!s.lumpedRemainder ||
      s.rotaryRule === 'chrono-10' ||
      s.bushings?.some((b) => b.convention === 'chrono-10') ||
      s.elements.some((e) => e.corotation === 'chrono-10' || e.cosserat?.momentRule === 'average'),
    evaluate: (u, q, add) => {
      const response = assemble(work, u, q, add, scratch, false);
      if (turns)
        turns.set(
          response.elements,
          response.bushings!.flatMap((b, i) => {
            if (!s.bushings![i]!.angular) return [];
            const rotation = b.deformation.slice(3),
              h = 0.5 * Math.hypot(...rotation);
            return [[Math.cos(h), ...rotation.map((x) => (h ? (x * Math.sin(h)) / (2 * h) : 0))]];
          })
        );
      return {
        ...response,
        elastic: response.elastic + response.hardening,
        accept: () => work.plasticHistory.set(response.plasticHistory),
      };
    },
    commit: () => {
      s.plasticHistory.set(work.plasticHistory);
      supports.commit?.();
      if (s.wrenchState) {
        s.wrenchState.previous.set(s.wrenchState.target);
        s.wrenchState.previousAt.set(s.wrenchState.at);
      }
      if (s.sliderState) s.sliderState.previous.set(s.sliderState.target);
    },
    checkBranch(a, b) {
      // Opposite principal lifts indicate a jump across the singular
      // relative half-turn, even if both samples are individually regular.
      if (turns) {
        const left = turns.get(a)!,
          right = turns.get(b)!;
        for (const [i, r] of left.entries())
          if (r.reduce((s, x, j) => s + x * right[i]![j]!, 0) <= 0)
            throw new InvalidDeformation(
              'Excessive bushing rotation increment or relative half-turn crossing'
            );
      }
      for (const [j, e] of a.entries())
        if (e.stations) {
          for (const [i, v] of e.localRotations.entries()) {
            const diff = v.map((x, k) => x - b[j]!.localRotations[i]![k]!);
            if (Math.hypot(...diff) >= Math.PI)
              throw new InvalidDeformation(
                'Excessive relative spline rotation. Refine the control net or load path.'
              );
          }
        } else if (e.cosserat) {
          const diff = e.localRotations[1]!.map((x, k) => x - b[j]!.localRotations[1]![k]!);
          if (2 * Math.hypot(...diff) >= Math.PI)
            throw new InvalidDeformation(
              'Excessive relative Cosserat rotation. Refine the mesh or load path.'
            );
        }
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

/** Backward Euler with nodal or distributed inertia and full spatial increments. */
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
 * actions for the full finite-rotation forces and moments at the nodes.
 * On a spline, element indexes the compiled span. Plastic sections require
 * a Gauss coordinate. Use spatialBeamSplineFrame for arbitrary points. */
export function spatialBeamSection(
  s: Model,
  element: number,
  t: number
): BeamSectionResult & { cosserat?: CosseratResponse; fpm?: FpmPlasticStation; axes?: number[][] } {
  const e = s.elements[element];
  if (!Number.isSafeInteger(element) || !e) throw new RangeError('Invalid spatial beam element');
  validateSpatial(s, s.displacement, s.rotation);
  validateCosseratHistory(s.plasticHistory, s.elements);
  if (e.spline) return splineSection(e, s.displacement, s.rotation, s.plasticHistory, t);
  const { result, extension } = spatialElement(e, s.displacement, s.rotation, s.plasticHistory);
  const k = 3 * e.nodes[0]!;
  const origin = [0, 1, 2].map((i) => s.rest[k + i]! + s.displacement[k + i]!);
  if (result.cosserat) {
    if (!Number.isFinite(t) || t < 0 || t > 1)
      throw new RangeError('Expected beam section parameter in [0,1]');
    const cosserat = result.cosserat;
    const v = cosserat.strain,
      stress = cosserat.stress;
    const strain = v.slice(0, 3),
      curvature = v.slice(3);
    const displacement = strain.map((x) => t * e.length * x);
    const rotation = curvature.map((x) => (t - 0.5) * e.length * x);
    const position = origin.map(
      (x, k) =>
        x +
        result.axes.reduce(
          (r, axis, i) => r + axis[k]! * (displacement[i]! + (i === 0 ? t * e.length : 0)),
          0
        )
    );
    return {
      cosserat,
      position,
      rotation,
      displacement,
      strain,
      curvature,
      force: stress.slice(0, 3),
      moment: stress.slice(3),
      elasticDensity: cosserat.elastic,
      shearDensity:
        cosserat.shearElastic ??
        0.5 * (stress[1]! * cosserat.elasticStrain[1]! + stress[2]! * cosserat.elasticStrain[2]!),
    };
  }
  const u = [0, 0, 0, ...result.localRotations[0]!, extension, 0, 0, ...result.localRotations[1]!];
  if (result.fpmStations) {
    const p = result.fpmStations.find(
      (point) => Number.isFinite(t) && Math.abs(t - point.t) <= 16 * Number.EPSILON
    );
    if (!p) throw new RangeError('Expected a plastic FPM Gauss station coordinate');
    const cut = profileSection(e.profile!, p.t, e.length, origin, result.axes, u);
    const { stress, elasticStrain } = p;
    return {
      ...cut,
      fpm: p,
      force: stress.slice(0, 3),
      moment: stress.slice(3),
      elasticDensity: p.elastic,
      shearDensity: 0.5 * (stress[1]! * elasticStrain[1]! + stress[2]! * elasticStrain[2]!),
    };
  }
  if (e.profile) return profileSection(e.profile, t, e.length, origin, result.axes, u);
  return sectionResult(t, e.length, origin, result.axes, u, e.stiffness, e.transverse);
}
