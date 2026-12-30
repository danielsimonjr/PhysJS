/** Contact between disjoint patches of an ANCF cable network. */
import { cross } from '../collision/vector';
import type { AncfCable, SparseAncfCable } from './ancf-cable';
import { cableLaw, subset, validateContact, type AncfCableContact } from './ancf-contact';
import { pairControls, pairFoot, nearerPair, clear } from './ancf-distance';
import { shape, blend } from './ancf-shape';
import { fields, finite, scalar } from './common';
import { InvalidDeformation } from './nonlinear';
import { inner, checkPanelSweep } from './shell-distance';
import type { SpatialAdd } from './spatial-linear';

type Model = AncfCable | SparseAncfCable;
type V = number[];
const zero = [0, 0, 0];
const xyz = [0, 1, 2];
const axes = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const plus = (x: V, y: V, c = 1) => xyz.map((i) => x[i]! + c * y[i]!);
const times = (x: V, c: number) => xyz.map((i) => x[i]! * c);

/** One nearest crossing between two nonadjacent sets of element indices. */
export interface AncfCablePair {
  readonly a: readonly number[];
  readonly b: readonly number[];
}
export interface AncfCableSelfContact extends Omit<AncfCableContact, 'spheres'> {
  readonly pairs: readonly AncfCablePair[];
}
export interface AncfCableContactSide {
  readonly element: number;
  readonly parameter: number;
  readonly position: V;
  /** Resultant on this side and bending couple at its centerline. */
  readonly force: V;
  readonly moment: V;
}
export interface AncfCablePairPoint {
  readonly pair: number;
  readonly a: AncfCableContactSide;
  readonly b: AncfCableContactSide;
  /** From A to B. */
  readonly normal: V;
  readonly depth: number;
  readonly normalForce: number;
  readonly slipSpeed: number;
  readonly sliding: boolean;
  readonly pressureEnergy: number;
  readonly dampingPower: number;
  readonly frictionPower: number;
}
export interface AncfCablePairReport {
  readonly points: readonly AncfCablePairPoint[];
  readonly load: Float64Array;
  readonly pressureEnergy: number;
  readonly dampingPower: number;
  readonly frictionPower: number;
}
export function selfInput(
  contact: AncfCableSelfContact,
  elements: Model['elements']
): AncfCableSelfContact {
  validateContact(contact, 'pairs');
  scalar('combined radius', 2 * contact.cableRadius);
  if (!Array.isArray(contact.pairs) || !contact.pairs.length)
    throw new RangeError('Expected cable contact pairs');
  const seen: { a: Set<number>; b: Set<number> }[] = [];
  const pairs = Array.from(contact.pairs, (pair: AncfCablePair) => {
    fields('cable pair', pair, ['a', 'b']);
    if (!Array.isArray(pair.a) || !Array.isArray(pair.b))
      throw new RangeError('Expected two cable patches');
    const a = subset(pair.a, elements.length),
      b = subset(pair.b, elements.length);
    const nodes = new Set(a.flatMap((i) => elements[i]!.nodes));
    if (b.some((i) => elements[i]!.nodes.some((j) => nodes.has(j))))
      throw new RangeError('Cable contact patches share a node');
    for (const r of seen)
      if (
        (a.some((i) => r.a.has(i)) && b.some((j) => r.b.has(j))) ||
        (a.some((i) => r.b.has(i)) && b.some((j) => r.a.has(j)))
      )
        throw new RangeError('Repeated cable element pair');
    seen.push({ a: new Set(a), b: new Set(b) });
    return { a, b };
  });
  return { ...contact, pairs };
}
function side(
  m: Model,
  u: Float64Array,
  velocity: Float64Array | undefined,
  element: number,
  parameter: number
) {
  const e = m.elements[element]!,
    { N, T, R } = shape(parameter, e.length);
  const origin = xyz.map((k) => m.rest[e.dofs[k]!]! + u[e.dofs[k]!]!);
  const q = e.dofs.map((id, j) => m.rest[id]! + u[id]! - (j % 6 < 3 ? origin[j % 3]! : 0));
  const v = e.dofs.map((id) => velocity?.[id] ?? 0);
  const s = blend(q, T),
    ss = inner(s, s),
    w = blend(v, T);
  if (!(ss > 1e-20)) throw new InvalidDeformation('Singular cable pair slope');
  return {
    element,
    parameter,
    N,
    T,
    R,
    dofs: e.dofs,
    position: plus(origin, blend(q, N)),
    s,
    ss,
    w,
    b: blend(q, R),
    v: blend(v, N),
    w2: blend(v, R),
    spin: times(cross(s, w), 1 / ss),
  };
}
type Side = ReturnType<typeof side>;

// Fit the common angular velocity to two material slope rates. When
// tangents approach parallel, use the rotating line of centers to
// recover the missing spin. The transpose below conserves virtual work.
function frame(a: Side, b: Side, n: V, d: number, dv: V, enabled: boolean) {
  const cosine = inner(a.s, b.s) / Math.sqrt(a.ss * b.ss);
  const transition = Math.max(0, 1 - (1 - cosine * cosine) / 0.04);
  const weight = transition ** 2;
  const project = (v: V) => plus(v, n, -inner(v, n));
  const G = axes.map((v) =>
    plus(
      plus(plus(times(v, 2), a.s, -inner(v, a.s) / a.ss), b.s, -inner(v, b.s) / b.ss),
      project(v),
      weight
    )
  );
  const rows = xyz.map((i) => cross(G[(i + 1) % 3]!, G[(i + 2) % 3]!));
  const det = inner(G[0]!, rows[0]!);
  if (enabled && !(det > 1e-12)) throw new InvalidDeformation('Indeterminate cable friction frame');
  const solve = (v: V) => (enabled ? rows.map((r) => inner(v, r) / det) : zero);
  const omega = solve(plus(plus(a.spin, b.spin), cross(n, dv), weight / d));
  return { omega, solve, cosine, transition, weight, project };
}
function vary(p: Side, X: number, r: V, t: V, inverseStep: number) {
  const ds = plus(t, p.b, X),
    dss = 2 * inner(p.s, ds);
  const dv = plus(times(r, inverseStep), p.w, X);
  const dw = plus(times(t, inverseStep), p.w2, X);
  const spin = times(plus(plus(cross(ds, p.w), cross(p.s, dw)), p.spin, -dss), 1 / p.ss);
  const projection = (v: V) =>
    plus(
      times(ds, -inner(p.s, v) / p.ss),
      p.s,
      ((inner(p.s, v) * dss) / p.ss - inner(ds, v)) / p.ss
    );
  return { ds, dss, dv, spin, projection };
}
function crossing(
  m: Model,
  u: Float64Array,
  config: AncfCableSelfContact,
  hit: NonNullable<ReturnType<typeof nearerPair>>,
  pair: number,
  velocity: Float64Array | undefined,
  dt: number,
  inverseStep: number,
  load: Float64Array,
  add: SpatialAdd
): AncfCablePairPoint {
  const { delta, distance: d } = hit,
    radius = 2 * config.cableRadius,
    depth = radius - d;
  if (depth > radius * (config.maxPenetrationFraction ?? 0.9))
    throw new InvalidDeformation('Excessive cable pair penetration');
  const a = side(m, u, velocity, hit.a, hit.t),
    b = side(m, u, velocity, hit.b, hit.u);
  const normal = times(delta, 1 / d),
    dv = plus(b.v, a.v, -1);
  const { omega, solve, cosine, transition, weight, project } = frame(
    a,
    b,
    normal,
    d,
    dv,
    !!(dt && config.friction)
  );
  const relative = plus(dv, cross(omega, delta), -1);
  const law = cableLaw(config, normal, depth, relative, dt, inverseStep);
  const couple = solve(cross(law.force, delta));
  const force = plus(law.force, cross(couple, normal), weight / d);
  const patches = [a, b];
  const g = patches.map((p) => times(cross(couple, p.s), 1 / p.ss));
  const [A, B] = patches.map((p, k) => {
    const sign = k === 0 ? -1 : 1;
    for (const [j, id] of p.dofs.entries()) {
      const l = Math.floor(j / 3),
        i = j % 3;
      load[id]! += sign * p.N[l]! * force[i]! + p.T[l]! * g[k]![i]!;
    }
    return {
      element: p.element,
      parameter: p.parameter,
      position: p.position,
      force: times(force, sign),
      moment: cross(p.s, g[k]!),
    };
  });
  const point = {
    pair,
    a: A!,
    b: B!,
    normal,
    depth,
    normalForce: law.normalForce,
    slipSpeed: law.slipSpeed,
    sliding: law.sliding,
    pressureEnergy: law.energy,
    dampingPower: law.loss,
    frictionPower: law.slipLoss,
  };
  if (!law.normalForce) return point;
  // Differentiate the stationarity conditions of 1/2 |rB-rA|².
  // Endpoints fix one or both material coordinates.
  const aa = a.ss - inner(a.b, delta),
    bb = b.ss + inner(b.b, delta),
    ab = -inner(a.s, b.s);
  const freeA = hit.t > 0 && hit.t < 1,
    freeB = hit.u > 0 && hit.u < 1;
  const det = aa * bb - ab * ab;
  const stationary = (p: Side) => Math.abs(inner(p.s, delta)) < 1e-11 * d * Math.sqrt(p.ss);
  if (
    (freeA && !(aa > 1e-12 * a.ss)) ||
    (freeB && !(bb > 1e-12 * b.ss)) ||
    ((freeA || stationary(a)) && (freeB || stationary(b)) && !(det > 1e-12 * a.ss * b.ss))
  )
    throw new InvalidDeformation(
      'Non-isolated cable pair contact. Refine the spans or change patches.'
    );
  for (const p of patches)
    for (const [j, col] of p.dofs.entries()) {
      const axis = axes[j % 3]!,
        l = Math.floor(j / 3);
      const r = times(axis, p.N[l]!),
        t = times(axis, p.T[l]!);
      const slopeA = p === a ? t : zero,
        slopeB = p === b ? t : zero;
      const grad = times(r, p === a ? -1 : 1);
      const h = inner(grad, a.s) + inner(slopeA, delta),
        k = -inner(grad, b.s) - inner(slopeB, delta);
      const x = freeA ? (freeB ? (bb * h - ab * k) / det : h / aa) : 0;
      const y = freeB ? (freeA ? (aa * k - ab * h) / det : k / bb) : 0;
      const dd = plus(plus(grad, a.s, -x), b.s, y);
      const distance = inner(normal, dd),
        dn = times(plus(dd, normal, -distance), 1 / d);
      const va = vary(a, x, p === a ? r : zero, slopeA, inverseStep),
        vb = vary(b, y, p === b ? r : zero, slopeB, inverseStep);
      const ddv = plus(vb.dv, va.dv, -1);
      const dc =
        (inner(va.ds, b.s) + inner(a.s, vb.ds)) / Math.sqrt(a.ss * b.ss) -
        0.5 * cosine * (va.dss / a.ss + vb.dss / b.ss);
      const dw = 100 * transition * cosine * dc;
      const dwOverD = (dw - (weight * distance) / d) / d;
      const dG = (v: V) =>
        plus(
          plus(plus(va.projection(v), vb.projection(v)), project(v), dw),
          plus(times(dn, inner(v, normal)), normal, inner(v, dn)),
          -weight
        );
      const rhs = plus(
        plus(plus(va.spin, vb.spin), cross(normal, dv), dwOverD),
        plus(cross(dn, dv), cross(normal, ddv)),
        weight / d
      );
      const domega = solve(plus(rhs, dG(omega), -1));
      const drelative = plus(ddv, plus(cross(domega, delta), cross(omega, dd)), -1);
      const df = law.derivative(dn, -distance, drelative);
      const dm = solve(plus(plus(cross(df, delta), cross(law.force, dd)), dG(couple), -1));
      const dforce = plus(
        plus(df, cross(couple, normal), dwOverD),
        plus(cross(dm, normal), cross(couple, dn)),
        weight / d
      );
      for (const [i, q] of patches.entries()) {
        const sign = i === 0 ? -1 : 1,
          X = i === 0 ? x : y,
          v = i === 0 ? va : vb;
        const dg = times(plus(plus(cross(dm, q.s), cross(couple, v.ds)), g[i]!, -v.dss), 1 / q.ss);
        for (const [index, row] of q.dofs.entries()) {
          const j = Math.floor(index / 3),
            axis = index % 3;
          const value =
            sign * (q.N[j]! * dforce[axis]! + X * q.T[j]! * force[axis]!) +
            q.T[j]! * dg[axis]! +
            X * q.R[j]! * g[i]![axis]!;
          if (!Number.isFinite(value))
            throw new InvalidDeformation('Non-finite cable pair tangent');
          add(row, col, -value);
        }
      }
    }
  return point;
}

/** Assemble contact as an external generalized force and its negative
 * displacement derivative, including the implicit velocity variation. */
export function cablePairs(
  m: Model,
  u: Float64Array,
  config: AncfCableSelfContact,
  velocity: Float64Array | undefined,
  dt: number,
  inverseStep: number,
  add: SpatialAdd,
  previous?: Float64Array
): AncfCablePairReport {
  const load = new Float64Array(u.length),
    points: AncfCablePairPoint[] = [];
  let pressureEnergy = 0,
    dampingPower = 0,
    frictionPower = 0;
  const diameter = 2 * config.cableRadius;
  for (const [index, pair] of config.pairs.entries()) {
    if (previous)
      for (const a of pair.a)
        for (const b of pair.b) {
          const start = pairControls(m, previous, a, b),
            end = pairControls(m, u, a, b);
          if (!clear([...start, ...end], diameter))
            checkPanelSweep(
              start,
              end,
              diameter,
              config.maxPenetrationFraction ?? 0.9,
              pairFoot,
              'cable'
            );
        }
    const hit = nearerPair(m, u, pair.a, pair.b, diameter);
    if (!hit) continue;
    const point = crossing(m, u, config, hit, index, velocity, dt, inverseStep, load, add);
    points.push(point);
    pressureEnergy += point.pressureEnergy;
    dampingPower += point.dampingPower;
    frictionPower += point.frictionPower;
  }
  return {
    load: finite(load),
    points,
    pressureEnergy: scalar('pair energy', pressureEnergy, 'nonNegative'),
    dampingPower: scalar('pair damping', dampingPower, 'nonNegative'),
    frictionPower: scalar('pair sliding', frictionPower, 'nonNegative'),
  };
}
