import { advanceOrientation } from '../multibody/spherical';
// Sliding spline supports. Exact guides intersect the current centerline
// with a transverse plane. Condensing that scalar parameter leaves two
// bilateral constraints and includes the curvature of the sliding path.
import { quaternionConjugate, quaternionRotate } from '@danielsimonjr/mathts-functions';
import { readValue } from '../world/validate';
import { fields, finite, vector } from './common';
import { InvalidDeformation } from './nonlinear';
import { roots, inner } from './shell-distance';
import { splineShape, weighted } from './spline-geometry';
import type { SpatialMember } from './spatial-element';
import type { SpatialBeam, SparseSpatialBeam } from './spatial-beam';
import { rotationJacobian, type SpatialConstraints } from './spatial-system';
import type { SpatialAdd } from './spatial-linear';

type Model = SpatialBeam | SparseSpatialBeam;
type V = number[];
const xyz = [0, 1, 2];

/** Two frictionless constraints, free to slide through a prescribed or node-mounted outlet. */
export interface SpatialBeamSlider {
  /** Index of the spline in options.elements, before span expansion. */
  readonly member: number;
  /** Optional separate node carrying the outlet. Its origin, inertia and
   * angular degrees of freedom are part of the same spatial solve. */
  readonly frame?: number;
  /** Outlet location in reference world metres. */
  readonly position: readonly number[];
  /** Reference scalar-first unit quaternion. Local X follows the guide axis. */
  readonly rotation?: readonly number[];
  /** Exact intersection with normal reactions by default. The native rule
   * samples six points per span and constrains transverse velocity increments in dynamics. */
  readonly rule?: 'normal' | 'chrono-10';
}
interface Guide {
  readonly frame?: number;
  readonly member: number;
  readonly spans: readonly number[];
  readonly axes: readonly V[];
  readonly rule: 'normal' | 'chrono-10';
}
/** Sliding support data. Target and previous positions are in reference world axes.
 * Multipliers are in the Y and Z directions of each outlet (N). */
export interface BeamSliderData {
  readonly guides: readonly Guide[];
  readonly target: Float64Array;
  readonly previous: Float64Array;
  readonly multipliers: Float64Array;
}
export interface SpatialBeamSliderResult {
  /** Compiled element index, span coordinate and original knot parameter. */
  readonly element: number;
  readonly t: number;
  readonly parameter: number;
  /** Last accepted outlet position and actual point on the beam, world m. */
  readonly position: V;
  readonly point: V;
  readonly tangent: V;
  /** Point minus outlet, in local outlet axes. */
  readonly offset: V;
  /** World force on beam and opposite force and moment on the support,
   * reduced to the prescribed outlet (N and N m). */
  readonly force: V;
  readonly reaction: V;
  readonly moment: V;
  /** Optional carrier node and reaction couple about its center in world axes. */
  readonly frame?: number;
  readonly frameMoment?: V;
  /** World forces on active controls, in element order. */
  readonly nodes: readonly number[];
  readonly forces: V[];
}

export function sliderState(
  members: SpatialMember[],
  inputs: readonly SpatialBeamSlider[],
  nodeCount: number
) {
  if (!Array.isArray(inputs)) throw new TypeError('Expected slider array');
  if (!inputs.length) return {};
  const target = new Float64Array(3 * inputs.length);
  const guides = Array.from(inputs, (input: SpatialBeamSlider, i): Guide => {
    fields('beam slider', input, ['member', 'position', 'rotation', 'rule', 'frame']);
    const { member, frame, rule = 'normal' } = input;
    if (!Number.isSafeInteger(member) || member < 0) throw new RangeError('Invalid slider member');
    if (rule !== 'normal' && rule !== 'chrono-10') throw new RangeError('Invalid slider rule');
    const spans = members.flatMap((e, j) => (e.spline?.member === member ? [j] : []));
    if (!spans.length) throw new RangeError('A slider requires a spline member');
    if (
      frame !== undefined &&
      (!Number.isSafeInteger(frame) ||
        frame < 0 ||
        frame >= nodeCount ||
        spans.some((i) => members[i]!.nodes.includes(frame)))
    )
      throw new RangeError('Expected a slider frame node outside its spline');
    const q =
      input.rotation === undefined
        ? [1, 0, 0, 0]
        : readValue('slider rotation', input.rotation, { components: 4, rule: 'finite' });
    if (Math.abs(Math.hypot(...q) - 1) > 1e-12)
      throw new RangeError('Expected a unit slider quaternion');
    const axes = xyz.map((j) =>
      quaternionRotate(
        q,
        xyz.map((k) => (k === j ? 1 : 0))
      )
    );
    target.set(vector('slider position', input.position), 3 * i);
    return { member, spans, axes, rule, ...(frame !== undefined && { frame }) };
  });
  return {
    sliderState: {
      guides,
      target,
      previous: target.slice(),
      multipliers: new Float64Array(2 * guides.length),
    },
  };
}

function check(s: Model, i: number) {
  if (!Number.isSafeInteger(i) || !s.sliderState?.guides[i])
    throw new RangeError('Invalid slider index');
  return s.sliderState;
}
/** Move an outlet along a straight reference path over the next solve or step. */
export function setSpatialBeamSlider(s: Model, i: number, position: readonly number[]) {
  const data = check(s, i);
  data.target.set(vector('slider position', position), 3 * i);
}
const triple = (v: Float64Array, i: number) => Array.from(v.subarray(3 * i, 3 * i + 3));
const cross = (a: V, b: V) =>
  xyz.map((i) => a[(i + 1) % 3]! * b[(i + 2) % 3]! - a[(i + 2) % 3]! * b[(i + 1) % 3]!);
const sub = (a: V, b: V) => a.map((x, j) => x - b[j]!);
const times = (a: V, b: number) => a.map((x) => x * b);
const plus = (a: V, b: V) => a.map((x, j) => x + b[j]!);

function select(s: Model, g: Guide, u: Float64Array, origin: V) {
  const axis = g.axes[0]!;
  let best = Infinity,
    selected: { element: number; t: number; points: V[] } | undefined;
  for (const element of g.spans) {
    const e = s.elements[element]!,
      span = e.spline!;
    const points = e.nodes.map((n, i) => plus(sub(span.points[i]!, origin), triple(u, n)));
    if (g.rule === 'chrono-10') {
      for (let i = 0; i <= 5; i++) {
        const t = i / 5;
        const d = Math.hypot(...weighted(splineShape(span, t).basis, points));
        if (d < best) {
          best = d;
          selected = { element, t, points };
        }
      }
      continue;
    }
    // Find every crossing, including shared knot endpoints. A second
    // distinct crossing is ambiguous and must be split into another member.
    const z = points.map((p) => inner(p, axis));
    const a = span.polynomials[0]!.map((_, k) =>
      z.reduce((v, x, i) => v + x * span.polynomials[i]![k]!, 0)
    );
    const tol = 128 * Number.EPSILON * Math.max(e.length, ...z.map(Math.abs));
    if (a.every((v) => Math.abs(v) <= tol))
      throw new InvalidDeformation('Spline lies in slider plane');
    const start = Math.abs(a[0]!) <= tol,
      end = Math.abs(a.reduce((v, x) => v + x, 0)) <= tol;
    const hits = roots(a).filter((t) => !((start && t < 1e-10) || (end && 1 - t < 1e-10)));
    if (start) hits.unshift(0);
    if (end) hits.push(1);
    for (const t of hits) {
      if (selected) {
        if (t === 0 && selected.element === element - 1 && selected.t === 1) continue;
        throw new InvalidDeformation('Multiple slider plane crossings');
      }
      selected = { element, t, points };
    }
  }
  if (!selected) throw new InvalidDeformation('Slider outside spline');
  return selected;
}

function station(s: Model, g: Guide, u: Float64Array, origin: V) {
  const { element, t, points } = select(s, g, u, origin);
  const e = s.elements[element]!,
    span = e.spline!,
    axis = g.axes[0]!;
  const { basis: N, gradient, jacobian } = splineShape(span, t);
  const D = times(gradient, jacobian);
  const second = span.polynomials.map((row) =>
    row.slice(2).reduce((v, x, i) => v + x * (i + 2) * (i + 1) * t ** i, 0)
  );
  second[0] = -second.slice(1).reduce((v, x) => v + x, 0);
  const difference = weighted(N, points);
  const d = points.map((p) => sub(p, points[0]!));
  const tangent = weighted(D, d),
    curvature = weighted(second, d);
  const length = Math.hypot(...tangent);
  const slope = inner(tangent, axis);
  const precise = g.rule === 'normal';
  if (!(length > 0) || (precise && Math.abs(slope) <= 1e-9 * length))
    throw new InvalidDeformation('Singular slider crossing');
  // For a transverse axis b the condensed constraint gradient is
  // N_i [b - (b · r') a/(a · r')], a normal to the moving beam.
  const directions = g.axes
    .slice(1)
    .map((b) => (precise ? sub(b, times(axis, inner(b, tangent) / slope)) : b));
  const parameter = (1 - t) * span.interval[0]! + t * span.interval[1]!;
  return {
    element,
    t,
    parameter,
    e,
    difference,
    tangent: times(tangent, 1 / length),
    derivative: tangent,
    curvature,
    N,
    D,
    directions,
    slope,
  };
}

export function validateSliderPose(
  s: Model,
  u: Float64Array,
  q: Float64Array,
  previous: Float64Array
) {
  if (s.sliderState)
    for (const [i, g] of s.sliderState.guides.entries()) {
      const outlet = placed(s, g, u, q, triple(previous, i));
      station(s, outlet.guide, u, outlet.position);
    }
}

/** Resolve the accepted support reaction on the current deformed spline. */
export function spatialBeamSlider(s: Model, i: number): SpatialBeamSliderResult {
  const data = check(s, i),
    {
      guide: g,
      position,
      offset,
    } = placed(s, data.guides[i]!, s.displacement, s.rotation, triple(data.previous, i));
  const { element, t, parameter, e, difference, tangent, N, directions } = station(
    s,
    g,
    s.displacement,
    position
  );
  const force = weighted(Array.from(data.multipliers.subarray(2 * i, 2 * i + 2)), directions);
  const reaction = times(force, -1);
  return {
    element,
    t,
    parameter,
    position,
    point: plus(position, difference),
    tangent,
    offset: g.axes.map((b) => inner(b, difference)),
    force,
    reaction,
    moment: cross(difference, reaction),
    ...(offset && { frame: g.frame!, frameMoment: cross(plus(offset, difference), reaction) }),
    nodes: e.nodes.slice(),
    forces: N.map((x) => times(force, x)),
  };
}

export function sliderLaw(s: Model, data: BeamSliderData): SpatialConstraints {
  finite(data.previous);
  finite(data.target);
  finite(data.multipliers);
  return {
    multipliers: data.multipliers,
    residual(u, base, velocity, end, h, lambda, rotation, baseQ, motion, internal, add) {
      const result: number[] = [];
      for (const [i, reference] of data.guides.entries()) {
        const p = triple(data.previous, i),
          q = triple(data.target, i);
        const {
          guide: g,
          position: origin,
          offset,
        } = placed(s, reference, u, rotation, plus(times(p, 1 - end), times(q, end)));
        const slot = station(s, g, u, origin);
        const { e, difference, N, D, directions, curvature, slope } = slot;
        const axis = g.axes[0]!,
          precise = g.rule === 'normal';
        // The native implicit link suppresses only the transverse velocity
        // change at the selected sample. Existing drift survives a handoff.
        const gap =
          h && !precise
            ? weighted(
                N,
                e.nodes.map((n) =>
                  xyz.map((k) => u[3 * n + k]! - base[3 * n + k]! - h * velocity[6 * n + k]!)
                )
              )
            : difference;
        // Convert constraint distances to force-sized residuals. This only
        // scales the two equations, so the unknowns retain force units.
        const scale = Math.max(
          1,
          e.stiffness[0]!,
          h ? e.nodes.reduce((v, n) => v + s.mass[6 * n]!, 0) / (h * h) : 0
        );
        if (g.frame !== undefined) {
          coupledStation(
            g.frame,
            g,
            offset!,
            slot,
            i,
            lambda,
            scale,
            h,
            motion,
            velocity,
            baseQ,
            rotation,
            internal,
            add,
            result
          );
          continue;
        }
        const columns = e.nodes.flatMap((n, j) =>
          xyz.map((k) => ({ id: 6 * n + k, j, k, dt: precise ? (-N[j]! * axis[k]!) / slope : 0 }))
        );
        for (const [a, b] of directions.entries()) {
          const row = 2 * i + a,
            force = lambda[row]!,
            id = internal.length + row;
          result.push(-scale * inner(g.axes[1 + a]!, gap));
          const curve = inner(b, curvature);
          for (const x of columns) {
            const d = N[x.j]! * b[x.k]!;
            internal[x.id]! -= force * d;
            add(x.id, id, -d);
            add(id, x.id, -scale * d);
            // Hessian of the moving constraint after eliminating t.
            if (precise && force)
              for (const y of columns) {
                const second =
                  D[x.j]! * b[x.k]! * y.dt + D[y.j]! * b[y.k]! * x.dt + curve * x.dt * y.dt;
                add(x.id, y.id, -force * second);
              }
          }
        }
      }
      return result;
    },
  };
}

type Station = ReturnType<typeof station>;
const quat = (q: Float64Array, node: number) => Array.from(q.subarray(4 * node, 4 * node + 4));
function placed(s: Model, g: Guide, u: Float64Array, q: Float64Array, reference: V) {
  if (g.frame === undefined) return { guide: g, position: reference };
  const rest = triple(s.rest, g.frame),
    center = plus(rest, triple(u, g.frame));
  const rotation = quat(q, g.frame);
  const axes = g.axes.map((a) => quaternionRotate(rotation, a));
  const offset = quaternionRotate(rotation, sub(reference, rest));
  return { guide: { ...g, axes }, position: plus(center, offset), offset };
}

// The support frame's independent increments are translations and left
// world rotations. The outlet plane rotates with it. At a fixed parameter,
// measured in this frame, the relative virtual movement is d − w × arm.
function coupledStation(
  frame: number,
  guide: Guide,
  offset: V,
  slot: Station,
  i: number,
  lambda: Float64Array,
  scale: number,
  h: number,
  motion: Float64Array,
  velocity: Float64Array,
  baseQ: Float64Array,
  q: Float64Array,
  internal: Float64Array,
  add: SpatialAdd,
  result: number[]
) {
  const { e, N, D, difference, directions, slope, derivative, curvature } = slot;
  const arm = plus(offset, difference);
  const axis = guide.axes[0]!,
    normal = guide.rule === 'normal';
  const zero = [0, 0, 0],
    id = 6 * frame;
  const basis = xyz.map((j) => xyz.map((k) => (k === j ? 1 : 0)));
  function column(index: number, d: V, dPrime: V, w: V = zero) {
    const relative = sub(d, cross(w, arm));
    const dt = normal ? -inner(axis, relative) / slope : 0;
    const dr = plus(d, times(derivative, dt));
    const slopeChange = sub(plus(dPrime, times(curvature, dt)), cross(w, derivative));
    return { index, relative, d, dPrime, w, dt, dr, slopeChange };
  }
  const columns = e.nodes.flatMap((node, j) =>
    basis.map((b, k) => column(6 * node + k, times(b, N[j]!), times(b, D[j]!)))
  );
  for (const [j, v] of basis.entries()) {
    columns.push(column(id + j, times(v, -1), zero));
    columns.push(column(id + j + 3, zero, zero, v));
  }
  const sampled = h && !normal;
  const delta = (node: number) =>
    xyz.map((k) => motion[6 * node + k]! - h * velocity[6 * node + k]!);
  // Approximate the native incremental projection in the predicted
  // body frame. The subsequent Newton iterations still update the force
  // Jacobian and moment arms at the current pose.
  const spin = xyz.map((k) => motion[id + 3 + k]!);
  const oldSpin = xyz.map((k) => velocity[id + 3 + k]!);
  const start = quat(baseQ, frame),
    current = quat(q, frame);
  const predicted = sampled ? advanceOrientation(start, oldSpin, h) : current;
  const predict = (v: V) =>
    quaternionRotate(predicted, quaternionRotate(quaternionConjugate(current), v));
  const increment = sampled ? sub(weighted(N, e.nodes.map(delta)), delta(frame)) : zero;
  const predictorArm = sub(arm, increment);
  const change = sampled ? sub(predict(spin), times(oldSpin, h)) : zero;
  const gap = sampled ? sub(increment, cross(change, predictorArm)) : difference;
  const jac = sampled ? rotationJacobian(spin) : [];
  for (const [j, b] of directions.entries()) {
    const row = 2 * i + j,
      force = lambda[row]!,
      r = internal.length + row;
    const dbasis = sampled ? predict(b) : guide.axes[1 + j]!;
    result.push(-scale * inner(dbasis, gap));
    for (const x of columns) {
      const J = inner(b, x.relative);
      internal[x.index]! -= force * J;
      add(x.index, r, -J);
      let gradient = J;
      if (sampled) {
        const dw = predict(
          sub(
            jac.map((d) => inner(d, x.w)),
            cross(x.w, spin)
          )
        );
        const dg = sub(x.d, cross(dw, predictorArm));
        gradient = inner(dbasis, dg);
      }
      add(r, x.index, -scale * gradient);
    }
    if (force)
      for (const y of columns) {
        const db = cross(y.w, b);
        const normalChange = normal ? sub(db, times(axis, inner(b, y.slopeChange) / slope)) : db;
        for (const x of columns) {
          const dx = sub(times(x.dPrime, y.dt), cross(x.w, y.dr));
          const dJ = inner(normalChange, x.relative) + inner(b, dx);
          add(x.index, y.index, -force * dJ);
        }
      }
  }
}
