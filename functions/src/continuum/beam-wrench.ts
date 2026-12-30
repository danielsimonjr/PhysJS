// Point and line loads in material coordinates. Use the same interpolated
// angular variations as distributed inertia, including the Lie bracket in
// the derivative of each physical spin column.
import { quaternionMultiply, quaternionRotate } from '@danielsimonjr/mathts-functions';
import { readValue } from '../world/validate';
import { fields, finite, scalar, vector } from './common';
import { InvalidDeformation } from './nonlinear';
import { cross } from './ancf-beam-kinematics';
import { inner } from './shell-distance';
import { weighted, splineShape, quadrature, type SplineSpan } from './spline-geometry';
import {
  differential,
  splineFrame,
  type Differential,
  type SplineWorkspace,
} from './spline-rotation';
import { spinMap } from './spline-inertia';
import { validateSpatial, type SpatialLaw } from './spatial-system';
import type { SpatialAdd } from './spatial-linear';
import type { SpatialMember } from './spatial-element';
import type { SpatialBeam, SparseSpatialBeam } from './spatial-beam';

type V = number[];
type Model = SpatialBeam | SparseSpatialBeam;
const xyz = [0, 1, 2];
const axes = xyz.map((i) => xyz.map((j) => (i === j ? 1 : 0)));
const zero = [0, 0, 0];
const add = (a: V, b: V) => a.map((x, k) => x + b[k]!);
const times = (v: V, t: number) => v.map((x) => x * t);
const triple = (v: Float64Array, i: number) => Array.from(v.subarray(i * 3, i * 3 + 3));
const six = (x: unknown) => readValue('beam wrench', x, { components: 6, rule: 'finite' });
const coordinate = (x: unknown) => {
  const t = scalar('beam load position', x, 'nonNegative');
  if (t > 1) throw new RangeError('Expected a beam load position in [0,1]');
  return t;
};

/** A moving point wrench, or a uniform load per reference metre.
 * Coordinates run over the entire member in normalized knot space. */
export type SpatialBeamWrench = {
  /** Index in options.elements, before span expansion. */
  readonly member: number;
  /** Three forces followed by three moments, in N and N m for point loads. */
  readonly wrench: readonly number[];
  /** 'section' makes both vectors follow the instantaneous directors. */
  readonly frame?: 'world' | 'section';
  /** Material offset from the centerline in local metres. */
  readonly offset?: readonly number[];
  /** The default enforces exact virtual work. The native rule selects
   * midpoint line integration, nodal body-axis moments and Chrono 10
   * active block indexing. Fully fixed controls can shift the applied load. */
  readonly convention?: 'variational' | 'chrono-10';
} & (
  | { readonly at: number; readonly interval?: never }
  | { readonly interval: readonly number[]; readonly at?: never }
);

interface Support {
  element: number;
  lo: number;
  hi: number;
  blocks?: number[];
}
interface Wrench {
  member: number;
  interval?: V;
  spans: Support[];
  follower: boolean;
  native: boolean;
  offset: V;
}
export interface SpatialWrenchState {
  readonly entries: readonly Wrench[];
  readonly target: Float64Array;
  readonly previous: Float64Array;
  readonly at: Float64Array;
  readonly previousAt: Float64Array;
}
export interface SpatialWrenchStation {
  /** Expanded element and its local coordinate. */
  readonly element: number;
  readonly t: number;
  /** Normalized coordinate on the full member. */
  readonly parameter: number;
  /** One for a point, integration length in m for a distributed load. */
  readonly weight: number;
  readonly position: V;
  readonly axes: V[];
  /** Integrated world action about the offset point. */
  readonly force: V;
  readonly couple: V;
}
export interface SpatialWrenchResult {
  readonly stations: SpatialWrenchStation[];
  /** Equivalent global load with six world components per model node. */
  readonly nodal: Float64Array;
  /** Before any native active-block mapping, in world axes per node. */
  readonly projected: Float64Array;
  /** Net force and moment of the nodal action about the world origin. */
  readonly force: V;
  readonly moment: V;
}

function support(members: SpatialMember[], member: number, active?: Set<number>): Support[] {
  if (!Number.isSafeInteger(member) || member < 0) throw new RangeError('Invalid wrench member');
  let index = -1;
  const ids: number[] = [];
  for (const [i, e] of members.entries()) {
    index = e.spline?.member ?? index + 1;
    if (index === member) ids.push(i);
  }
  if (!ids.length || !members[ids[0]!]!.cosserat)
    throw new RangeError('A spatial wrench requires a Cosserat member');
  const first = members[ids[0]!]!.spline?.interval[0] ?? 0;
  const last = members[ids[ids.length - 1]!]!.spline?.interval[1] ?? 1;
  return ids.map((element) => {
    const [a, b] = members[element]!.spline?.interval ?? [0, 1];
    const lo = (a! - first) / (last - first),
      hi = (b! - first) / (last - first);
    if (!(hi > lo)) throw new RangeError('Unresolved beam load interval');
    if (!active) return { element, lo, hi };
    const e = members[element]!;
    if (!e.spline) throw new RangeError('Native beam loading requires a spline member');
    // Measured ChLoadContainer mapping: advance the projected block
    // cursor only for active nodes. A fully fixed control otherwise
    // shifts every subsequent generalized force in this span.
    let cursor = 0;
    const blocks = e.nodes.map((id) => (active.has(id) ? cursor++ : -1));
    return { element, lo, hi, blocks };
  });
}

export function wrenchState(
  members: SpatialMember[],
  inputs: readonly SpatialBeamWrench[],
  free: readonly number[]
) {
  if (!Array.isArray(inputs)) throw new TypeError('Expected wrenches array');
  if (!inputs.length) return {};
  const active = new Set(free.map((i) => Math.floor(i / 6)));
  const target = new Float64Array(inputs.length * 6),
    at = new Float64Array(inputs.length);
  const entries = Array.from(inputs, (input: SpatialBeamWrench, i): Wrench => {
    fields('beam wrench', input, [
      'member',
      'wrench',
      'frame',
      'offset',
      'at',
      'interval',
      'convention',
    ]);
    const { member, offset, frame = 'world', convention = 'variational' } = input;
    if (frame !== 'world' && frame !== 'section') throw new RangeError('Invalid wrench frame');
    if (convention !== 'variational' && convention !== 'chrono-10')
      throw new RangeError('Invalid wrench convention');
    if ((input.at === undefined) === (input.interval === undefined))
      throw new RangeError('Specify exactly one of at and interval');
    let interval: V | undefined;
    if (input.at !== undefined) at[i] = coordinate(input.at);
    else {
      interval = readValue('beam load interval', input.interval, {
        components: 2,
        rule: 'finite',
      }).map(coordinate);
      if (!(interval[1]! > interval[0]!)) throw new RangeError('Expected increasing load interval');
    }
    target.set(six(input.wrench), 6 * i);
    return {
      member,
      spans: support(members, member, convention === 'chrono-10' ? active : undefined),
      ...(interval && { interval }),
      offset: offset === undefined ? zero.slice() : vector('wrench offset', offset),
      follower: frame === 'section',
      native: convention === 'chrono-10',
    };
  });
  return {
    wrenchState: {
      entries,
      target,
      previous: new Float64Array(target.length),
      at,
      previousAt: at.slice(),
    },
  };
}

function check(s: Model, i: number) {
  if (!Number.isSafeInteger(i) || !s.wrenchState?.entries[i])
    throw new RangeError('Invalid spatial wrench index');
  return s.wrenchState;
}

/** Set the load target, optionally moving a point to another material coordinate. */
export function setSpatialBeamWrench(s: Model, i: number, wrench: readonly number[], at?: number) {
  const data = check(s, i);
  const values = six(wrench);
  if (at !== undefined) {
    if (data.entries[i]!.interval)
      throw new RangeError('A distributed wrench has a fixed interval');
    data.at[i] = coordinate(at);
  }
  data.target.set(values, 6 * i);
}

export function validateWrenchPositions(data: SpatialWrenchState, values: Float64Array) {
  for (const [i, e] of data.entries.entries())
    if (coordinate(values[i]) && e.interval)
      throw new RangeError('A distributed wrench has a fixed interval');
}

// Geodesic interpolation reduces to the two-node Cosserat midpoint at t=1/2.
function geometry(s: Model, e: SpatialMember, member: number): SplineSpan {
  if (e.spline) return e.spline;
  return {
    member,
    degree: 1,
    interval: [0, 1],
    polynomials: [
      [1, -1],
      [0, 1],
    ],
    points: e.nodes.map((i) => triple(s.rest, i)),
    rotations: [
      [1, 0, 0, 0],
      [1, 0, 0, 0],
    ],
    rotationRule: 'cumulative',
    stations: [],
    reference: [],
  };
}

// ChElementBeamIGA.EvaluateSectionFrame normalizes the quaternion blend.
function nativeFrame(D: Differential, rotations: V[], N: V) {
  const sum = rotations.reduce(
    (q, r, i) => D.combine(q, D.orientationJet(r, 3 * i), N[i]!),
    [0, 0, 0, 0].map(() => D.variable(0))
  );
  const a = D.linear(D.product(sum[0]!, sum[0]!), D.dot(sum.slice(1), sum.slice(1)));
  if (!(a[0]! > 1e-14)) throw new InvalidDeformation('Singular native beam load orientation');
  return D.scale(sum, D.inverseLength(a));
}

function apply(
  s: Model,
  e: Wrench,
  w: V,
  at: number,
  u: Float64Array,
  q: Float64Array,
  work: SplineWorkspace,
  external: Float64Array,
  insert?: SpatialAdd,
  capture?: SpatialWrenchStation[],
  projected?: Float64Array
) {
  const range = e.interval;
  for (const { element, lo, hi, blocks } of e.spans) {
    const a = range ? Math.max(range[0]!, lo) : at,
      b = range ? Math.min(range[1]!, hi) : at;
    if (range ? b <= a : at < lo || at > hi || (at === hi && hi !== 1)) continue;
    const member = s.elements[element]!,
      ids = member.nodes;
    const span = geometry(s, member, e.member);
    const points = ids.map((id, j) => add(span.points[j]!, triple(u, id)));
    const rotations = ids.map((id, j) =>
      quaternionMultiply(Array.from(q.subarray(4 * id, 4 * id + 4)), span.rotations[j]!)
    );
    const second = !!insert && !e.native;
    const D = differential(work, (second ? 3 : -3) * ids.length);
    const interpolate = e.native
      ? undefined
      : splineFrame(D, span, member.axes, rotations, 'rotations');
    const mark = D.mark();
    const rule = range && !e.native ? quadrature[span.degree - 1]! : ([[0.5, 1]] as const);
    for (const [x, y] of rule) {
      D.reset(mark);
      const parameter = a + x * (b - a),
        t = (parameter - lo) / (hi - lo);
      const shape = splineShape(span, t, (y * (b - a)) / (hi - lo));
      const N = shape.basis,
        weight = range ? shape.weight : 1;
      const rotation = e.native ? nativeFrame(D, rotations, N) : interpolate!.frame(shape).q;
      const map = spinMap(D, rotation, second);
      const frame = member.axes.map((axis) => quaternionRotate(map.q, axis));
      const offset = weighted(e.offset, frame);
      const load = (v: V) => times(e.follower ? weighted(v, frame) : v, weight);
      const F = load(w.slice(0, 3)),
        M = load(w.slice(3)),
        L = add(M, cross(offset, F));
      capture?.push({
        element,
        t,
        parameter,
        weight,
        position: add(weighted(N, points), offset),
        axes: frame,
        force: F,
        couple: M,
      });
      const shares = blocks ? blocks.map((j) => (j < 0 ? 0 : N[j]!)) : N;
      const n = 3 * ids.length;
      const row = (i: number) => 6 * ids[Math.floor(i / 3)]! + (i % 3);
      const local = (i: number, v: V) =>
        quaternionRotate(rotations[Math.floor(i / 3)]!, weighted(v, member.axes));
      for (let i = 0; i < n; i++) {
        const j = Math.floor(i / 3);
        const index = row(i);
        const m = e.native ? local(i, L)[i % 3]! : 0;
        external[index]! += shares[j]! * F[i % 3]!;
        external[index + 3]! += e.native ? shares[j]! * m : inner(map.cols[i]!, L);
        if (projected) {
          projected[index]! += N[j]! * F[i % 3]!;
          projected[index + 3]! += e.native ? N[j]! * m : inner(map.cols[i]!, L);
        }
      }
      if (!insert) continue;
      for (let k = 0; k < n; k++) {
        const spin = map.cols[k]!;
        const dF = e.follower ? cross(spin, F) : zero;
        const dL = e.follower ? cross(spin, L) : cross(cross(spin, offset), F);
        for (let i = 0; i < n; i++) {
          const j = Math.floor(i / 3),
            index = row(i),
            column = row(k) + 3;
          if (e.follower) insert(index, column, -shares[j]! * dF[i % 3]!);
          let dMoment: number;
          if (e.native) {
            const axesChange = j === Math.floor(k / 3) ? cross(axes[k % 3]!, local(i, L)) : zero;
            dMoment = shares[j]! * (local(i, dL)[i % 3]! + axesChange[i % 3]!);
          } else dMoment = inner(map.cols[i]!, dL) + inner(map.derivative!(i, k), L);
          insert(index + 3, column, -dMoment);
        }
      }
    }
  }
}

/** Project the target or last accepted load on the current configuration.
 * This query leaves the model unchanged. */
export function spatialBeamWrench(
  s: Model,
  i: number,
  which: 'target' | 'accepted' = 'target'
): SpatialWrenchResult {
  const data = check(s, i);
  if (which !== 'target' && which !== 'accepted') throw new RangeError('Invalid wrench stage');
  validateSpatial(s, s.displacement, s.rotation);
  const w = which === 'target' ? data.target : data.previous;
  const at = coordinate((which === 'target' ? data.at : data.previousAt)[i]);
  const nodal = new Float64Array(s.mass.length),
    projected = new Float64Array(s.mass.length),
    stations: SpatialWrenchStation[] = [];
  apply(
    s,
    data.entries[i]!,
    Array.from(w.subarray(6 * i, 6 * i + 6)),
    at,
    s.displacement,
    s.rotation,
    new Map(),
    nodal,
    undefined,
    stations,
    projected
  );
  finite(projected);
  finite(nodal);
  let force = zero.slice(),
    moment = zero.slice();
  for (let j = 0; j < s.rest.length / 3; j++) {
    const x = add(triple(s.rest, j), triple(s.displacement, j)),
      F = triple(nodal, 2 * j);
    force = add(force, F);
    moment = add(moment, add(triple(nodal, 2 * j + 1), cross(x, F)));
  }
  return { nodal, projected, force, moment, stations };
}

export function wrenchLaw(
  s: Model,
  data: SpatialWrenchState,
  work: SplineWorkspace
): NonNullable<SpatialLaw<unknown>['wrenches']> {
  finite(data.target);
  finite(data.previous);
  validateWrenchPositions(data, data.at);
  validateWrenchPositions(data, data.previousAt);
  return (u, q, t, dynamic, external, insert) => {
    const lerp = (a: number, b: number) => a * (1 - t) + b * t;
    for (const [i, e] of data.entries.entries()) {
      const w = Array.from(data.target.subarray(6 * i, 6 * i + 6), (x, j) =>
        dynamic ? x : lerp(data.previous[6 * i + j]!, x)
      );
      if (w.some(Boolean))
        apply(s, e, w, lerp(data.previousAt[i]!, data.at[i]!), u, q, work, external, insert);
    }
  };
}
