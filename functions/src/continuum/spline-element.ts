import { resultantJets, sectionEnergy, type VisitSection } from './section-differential';
import { quaternionMultiply, quaternionConjugate } from '@danielsimonjr/mathts-functions';
import { rotationVector } from '../multibody/spherical';
import { cosseratTrial, cosseratWidth, type CosseratResponse } from './cosserat';
import {
  regular,
  splineShape,
  weighted,
  type SplineShape,
  type SplineSpan,
} from './spline-geometry';
import {
  splineFrame,
  differential,
  type Differential,
  type SplineWorkspace,
} from './spline-rotation';
import type { SpatialMember, SpatialMemberResult } from './spatial-element';
import type { Vector } from './beam-differential';
import { inner } from './shell-distance';
import { readValue } from '../world/validate';
import type { SpatialBeam, SparseSpatialBeam } from './spatial-beam';
import { validateSpatial } from './spatial-system';

/** Material state at one Gauss station of a spline span. */
export interface SplineStation extends SplineShape {
  /** World-space point and material directors. */
  position: number[];
  axes: number[][];
  cosserat: CosseratResponse;
}

function controls(member: SpatialMember, u: Float64Array, q: Float64Array) {
  const s = member.spline!;
  const rotations = member.nodes.map((i, j) =>
    quaternionMultiply(Array.from(q.subarray(4 * i, 4 * i + 4)), s.rotations[j]!)
  );
  const changes = member.nodes.map((i) => Array.from(u.subarray(3 * i, 3 * i + 3)));
  const points = s.points.map((v, j) => v.map((x, k) => x + changes[j]![k]!));
  regular(s.polynomials, points);
  return { rotations, points, changes };
}

// Apply the shape derivative to differences from the first control point.
function gradient(D: Differential, points: number[][], G: number[], vary: boolean) {
  return [0, 1, 2].map((k) => {
    const v = D.variable(0);
    for (let i = 1; i < points.length; i++) {
      v[0]! += G[i]! * (points[i]![k]! - points[0]![k]!);
      if (vary) {
        v[1 + 6 * i + k] = G[i]!;
        v[1 + k]! -= G[i]!;
      }
    }
    return v;
  });
}

function kinematics(
  D: Differential,
  s: SplineSpan,
  axes: number[][],
  points: number[][],
  rotations: number[][],
  vary: boolean
) {
  const basis = splineFrame(D, s, axes, rotations, vary);
  function sample(shape: SplineShape) {
    const { q, axes, curvature } = basis.frame(shape);
    const dr = gradient(D, points, shape.gradient, vary);
    return { dr, q, axes, strain: [...axes.map((v) => D.dot(v, dr)), ...curvature] };
  }
  return { sample, localRotations: basis.localRotations };
}

function reference(D: Differential, s: SplineSpan, axes: number[][], shape: SplineShape) {
  const mark = D.mark();
  const { sample } = kinematics(D, s, axes, s.points, s.rotations, false);
  const data = sample(shape);
  const rest = { strain: D.values(data.strain), rotation: D.values(data.q) };
  D.reset(mark);
  return rest;
}

/** Prepare only fixed-reference geometry. Material histories live on the model. */
export function prepareSpline(span: SplineSpan, axes: number[][]) {
  const D = differential(new Map());
  return span.stations.map((p) => reference(D, span, axes, p).strain);
}

function measure(data: ReturnType<ReturnType<typeof kinematics>['sample']>, rest: number[]) {
  for (const [i, x] of data.strain.entries()) x[0]! -= rest[i]!;
}

function distributed(
  D: Differential,
  shape: SplineShape,
  dr: Vector,
  axes: Vector[],
  strain: Vector,
  section: CosseratResponse
) {
  const { combine, scale, variable, cross } = D;
  const loads = resultantJets(D, strain, section);
  const world = (i: number) =>
    combine(
      combine(scale(axes[0]!, loads[i]!), scale(axes[1]!, loads[i + 1]!)),
      scale(axes[2]!, loads[i + 2]!)
    );
  const F = world(0),
    M = world(3),
    couple = cross(dr, F);
  // Work-conjugate translations and basis-weighted independent spins.
  return shape.gradient.flatMap((g, j) => [
    ...scale(F, variable(g)),
    ...combine(scale(M, variable(g)), couple, -shape.basis[j]!),
  ]);
}

export function visitSpline(
  member: SpatialMember,
  u: Float64Array,
  q: Float64Array,
  work: SplineWorkspace,
  visit: VisitSection
) {
  const s = member.spline!,
    n = member.nodes.length * 6;
  const { rotations, points } = controls(member, u, q);
  const D = differential(work, member.cosserat!.momentRule === 'average' ? -n : n);
  const { sample } = kinematics(D, s, member.axes, points, rotations, true);
  const mark = D.mark();
  for (const shape of s.stations) {
    D.reset(mark);
    const { axes, strain, dr } = sample(shape);
    visit(D, shape, axes, strain, dr);
  }
}

export function splineElement(
  member: SpatialMember,
  u: Float64Array,
  q: Float64Array,
  history: Float64Array,
  work: SplineWorkspace
) {
  const s = member.spline!,
    law = member.cosserat!;
  const { rotations, points } = controls(member, u, q);
  const n = member.nodes.length * 6;
  const average = law.momentRule === 'average';
  const D = differential(work, average ? -n : n);
  const { sample, localRotations } = kinematics(D, s, member.axes, points, rotations, true);
  const endActions = new Array<number>(n).fill(0);
  const tangent = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let elastic = 0,
    length = 0,
    twist = 0,
    strain = 0,
    axialForce = 0,
    torsionMoment = 0;
  const stations: SplineStation[] = [];
  const mark = D.mark();
  for (const [j, shape] of s.stations.entries()) {
    D.reset(mark);
    const data = sample(shape);
    measure(data, s.reference[j]!);
    const section = cosseratTrial(law, D.values(data.strain), history, j, shape.t, s.reference[j]);
    const w = shape.weight;
    elastic += w * section.elastic;
    length += w * Math.hypot(...D.values(data.dr));
    strain += w * section.strain[0]!;
    axialForce += w * section.stress[0]!;
    twist += w * section.strain[3]!;
    torsionMoment += w * section.stress[3]!;
    stations.push({
      ...shape,
      basis: shape.basis.slice(),
      gradient: shape.gradient.slice(),
      position: weighted(shape.basis, points),
      axes: data.axes.map(D.values),
      cosserat: section,
    });
    if (average) {
      const actions = distributed(D, shape, data.dr, data.axes, data.strain, section);
      for (const [i, v] of actions.entries()) {
        endActions[i]! += w * v[0]!;
        for (let k = 0; k < n; k++) tangent[i]![k]! += w * v[k + 1]!;
      }
    } else {
      const potential = sectionEnergy(D, data.strain, section, 1);
      const a = D.actionsFromEnergy(potential, w);
      for (let i = 0; i < n; i++) {
        endActions[i]! += a.endActions[i]!;
        for (let k = 0; k < n; k++) tangent[i]![k]! += a.tangent[i]![k]!;
      }
    }
  }
  D.reset(mark);
  let axes = stations.find((p) => p.t === 0.5)?.axes;
  if (!axes) {
    const value = differential(work);
    axes = splineFrame(value, s, member.axes, rotations)
      .frame(splineShape(s, 0.5))
      .axes.map(value.values);
  }
  const result: SpatialMemberResult = {
    length,
    axes,
    twist,
    localRotations,
    endActions,
    stations,
    strain: strain / member.length,
    axialForce: axialForce / member.length,
    torsionMoment: torsionMoment / member.length,
  };
  return { elastic, tangent, result, extension: length - member.length };
}

export function splineSection(
  member: SpatialMember,
  u: Float64Array,
  q: Float64Array,
  history: Float64Array,
  t: number
) {
  if (!Number.isFinite(t) || t < 0 || t > 1)
    throw new RangeError('Expected spline coordinate in [0,1]');
  const s = member.spline!,
    law = member.cosserat!;
  const j = s.stations.findIndex((p) => Math.abs(p.t - t) < 1e-13);
  if (j < 0 && cosseratWidth(law))
    throw new RangeError('Query plastic spline sections at a Gauss station');
  const shape = s.stations[j] ?? splineShape(s, t);
  const { rotations, points, changes } = controls(member, u, q);
  const D = differential(new Map());
  const rest = reference(D, s, member.axes, shape);
  const { sample } = kinematics(D, s, member.axes, points, rotations, false);
  const data = sample(shape);
  measure(data, rest.strain);
  const axes = data.axes.map(D.values);
  const cosserat = cosseratTrial(
    law,
    D.values(data.strain),
    history,
    Math.max(0, j),
    shape.t,
    rest.strain
  );
  const d = weighted(shape.basis, changes);
  const a = rotationVector(
    quaternionMultiply(D.values(data.q), quaternionConjugate(rest.rotation))
  );
  const { stress, elasticStrain } = cosserat;
  return {
    cosserat,
    axes,
    position: weighted(shape.basis, points),
    displacement: axes.map((v) => inner(v, d)),
    rotation: axes.map((v) => inner(v, a)),
    strain: cosserat.strain.slice(0, 3),
    curvature: cosserat.strain.slice(3),
    force: stress.slice(0, 3),
    moment: stress.slice(3),
    elasticDensity: cosserat.elastic,
    shearDensity:
      cosserat.shearElastic ??
      0.5 * (stress[1]! * elasticStrain[1]! + stress[2]! * elasticStrain[2]!),
  };
}

/** Geometry and basis data at a point of an elastic or plastic span. */
export interface SplineFrame extends Omit<SplineShape, 'weight'> {
  position: number[];
  /** Local X,Y,Z directors in world coordinates. */
  axes: number[][];
  /** Current tangent divided by reference arc length, dr/ds. */
  derivative: number[];
}
type Model = SpatialBeam | SparseSpatialBeam;
function at(model: Model, element: number, t: number, vary: boolean) {
  const member = model.elements[element];
  if (!Number.isSafeInteger(element) || !member?.spline)
    throw new RangeError('Expected a spline span index');
  if (!Number.isFinite(t) || t < 0 || t > 1)
    throw new RangeError('Expected spline coordinate in [0,1]');
  validateSpatial(model, model.displacement, model.rotation);
  const s = member.spline;
  const { points, rotations } = controls(member, model.displacement, model.rotation);
  const shape = splineShape(s, t);
  const D = differential(new Map(), vary ? -6 * member.nodes.length : 0);
  const { q, axes } = splineFrame(D, s, member.axes, rotations, vary).frame(shape);
  return { member, points, shape, D, q, axes };
}

/** Sample the centerline and orientation without interpolating any plastic histories. */
export function spatialBeamSplineFrame(model: Model, element: number, t: number): SplineFrame {
  const { shape, points, axes, D } = at(model, element, t, false);
  const { basis, gradient: g, jacobian } = shape;
  return {
    t,
    basis,
    gradient: g,
    jacobian,
    position: weighted(basis, points),
    axes: axes.map(D.values),
    derivative: D.values(gradient(D, points, g, false)),
  };
}

/** Project a point force and couple (six world components) onto the active
 * controls in member node order. Evaluate at the current pose, without
 * mutating the model. This is not a follower-load tangent. */
export function spatialBeamSplineLoad(
  model: Model,
  element: number,
  t: number,
  load: readonly number[]
): number[] {
  const wrench = readValue('spline point load', load, { components: 6, rule: 'finite' });
  const { member, shape, D, q } = at(model, element, t, true);
  const F = wrench.slice(0, 3),
    M = wrench.slice(3);
  const inv = quaternionConjugate(D.values(q));
  const actions = shape.basis.flatMap((N, i) => {
    if (member.cosserat!.momentRule === 'average') return wrench.map((v) => v * N);
    // Virtual spin in world axes is twice the vector part of
    // (variation of q) times conjugate(q).
    const moments = [0, 1, 2].map((k) => {
      const dq = q.map((v) => v[1 + 6 * i + 3 + k]!);
      return 2 * inner(M, quaternionMultiply(dq, inv).slice(1));
    });
    return [...F.map((v) => v * N), ...moments];
  });
  if (!actions.every(Number.isFinite)) throw new RangeError('Non-finite spline point load');
  return actions;
}
