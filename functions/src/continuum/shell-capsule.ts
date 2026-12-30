/** Finite-spine geometry, swept separation and moving-witness derivatives. */
import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate,
  quaternionSlerp,
} from '@danielsimonjr/mathts-functions';
import { add, sub, scale, cross, length } from '../collision/vector';
import { InvalidDeformation } from './nonlinear';
import { weighted } from './shell-reference';
import { closestPanel, closestTriangles, inner, type PanelFoot } from './shell-distance';

type V = number[];
export interface CapsuleFoot extends PanelFoot {
  /** Center plus parameter times the rotated half-axis. */
  parameter: number;
  feature: 'cap' | 'barrel' | 'parallel';
}

/** Minimum on a segment against the full patch. With the axial
 * coordinate free, eliminate it by projecting the patch onto the plane
 * perpendicular to the axis. Retain every stationary candidate since
 * the best one on the infinite line may lie outside the finite spine. */
export function closestCapsule(x: V[], axis: V, triangles: boolean): CapsuleFoot {
  const project = triangles ? closestTriangles : closestPanel;
  const h = length(axis),
    n = scale(axis, 1 / h);
  const cap = (s: number): CapsuleFoot => ({
    ...project(x.map((v) => sub(v, scale(axis, s)))),
    parameter: s,
    feature: 'cap',
  });
  const list = [cap(-1), cap(1)];
  const all: PanelFoot[] = [];
  project(
    x.map((v) => sub(v, scale(n, inner(v, n)))),
    all
  );
  for (const p of all) {
    const y = weighted(p.weights, x);
    const s = inner(y, n) / h;
    if (Math.abs(s) >= 1) continue;
    const delta = sub(y, scale(axis, s));
    list.push({ ...p, parameter: s, feature: 'barrel', delta, distance: length(delta) });
  }
  let best = list[0]!;
  for (const p of list) if (p.distance < best.distance) best = p;
  // Parallel line contact is nonunique. Use one centered resultant over
  // the entire closest interval to avoid an arbitrary overturning moment.
  const tol = 128 * Number.EPSILON * Math.max(h, ...x.map(length));
  let lo = best.parameter,
    hi = lo;
  for (const p of list)
    if (p.distance - best.distance <= tol) {
      lo = Math.min(lo, p.parameter);
      hi = Math.max(hi, p.parameter);
    }
  if ((hi - lo) * h > tol) {
    const mid = cap(0.5 * (lo + hi));
    if (mid.distance - best.distance <= tol) return { ...mid, feature: 'parallel' };
  }
  return best;
}

/** Linear center and corner motion, shortest spherical interpolation
 * of the capsule frame. Use a support plane bound expanded by the
 * maximum arc sagitta so grazing slides need no temporal sampling. */
export function checkCapsuleSweep(
  start: V[],
  end: V[],
  halfAxis: readonly number[],
  q0: V,
  q1: V,
  thickness: number,
  maxPenetration: number,
  triangles: boolean
) {
  const delta = quaternionMultiply(q1, quaternionConjugate(q0));
  const angle = 2 * Math.atan2(Math.hypot(...delta.slice(1)), Math.abs(delta[0]!));
  if (angle >= Math.PI - 1e-12)
    throw new InvalidDeformation('Ambiguous capsule sweep rotation. Reduce the step.');
  const radius = Math.hypot(...halfAxis);
  const travel = Math.max(...start.map((x, i) => length(sub(x, end[i]!)))) + angle * radius;
  function at(t: number) {
    const corners = start.map((x, i) => add(scale(x, 1 - t), scale(end[i]!, t)));
    const q = t === 0 ? q0 : t === 1 ? q1 : quaternionSlerp(q0, q1, t);
    const axis = quaternionRotate(q, [...halfAxis]);
    return { t, corners, axis, foot: closestCapsule(corners, axis, triangles) };
  }
  const a = at(0),
    b = at(1);
  const cutoff =
    thickness *
    (1 -
      (Math.min(a.foot.distance, b.foot.distance) >= thickness * (1 - 1e-12)
        ? Math.min(1e-7, maxPenetration)
        : maxPenetration));
  let budget = 1024;
  function check(p: ReturnType<typeof at>, q: ReturnType<typeof at>, depth: number) {
    if (Math.min(p.foot.distance, q.foot.distance) < cutoff)
      throw new InvalidDeformation(
        'Unresolved swept shell capsule contact. Reduce the step or increase stiffness.'
      );
    const span = q.t - p.t;
    if (p.foot.distance + q.foot.distance - travel * span >= 2 * cutoff) return;
    const sag = radius * (1 - Math.cos(0.5 * angle * span));
    for (const {
      foot: { delta, distance },
    } of [p, q]) {
      const bound = (cutoff + sag) * distance;
      if (
        [p, q].every((r) =>
          r.corners.every((v) => inner(v, delta) >= bound + Math.abs(inner(r.axis, delta)))
        )
      )
        return;
    }
    if (--budget < 0 || depth >= 40)
      throw new InvalidDeformation('Indeterminate capsule sweep. Reduce the step.');
    const m = at((p.t + q.t) / 2);
    check(p, m, depth + 1);
    check(m, q, depth + 1);
  }
  check(a, b, 0);
}

export interface CapsuleWitness {
  axis: V;
  previousAxis: V;
  parameter: number;
  free: boolean;
}

/** Differentiate the free closest coordinates of a spine and a panel.
 * Eliminate the panel coordinates with the projected inverse already
 * used by sphere contact, then solve the scalar axial Schur complement.
 * At a cap or an exactly parallel tie hold the selected parameter fixed. */
export function capsuleMotion(
  witness: CapsuleWitness,
  delta: V,
  weights: V,
  a: V,
  b: V,
  nu: V,
  nv: V,
  invU: number,
  invV: number,
  invUV: number
) {
  const { axis, previousAxis, parameter: s, free } = witness;
  const ax = inner(a, axis),
    bx = inner(b, axis);
  const uAxis = invU * ax + invUV * bx,
    vAxis = invUV * ax + invV * bx;
  const norm2 = inner(axis, axis),
    pivot = norm2 - ax * uAxis - bx * vAxis;
  if (free && !(pivot > 1e-13 * norm2))
    throw new InvalidDeformation('Degenerate capsule contact projection');
  const arm = scale(axis, s);
  const cols = [];
  for (const [j, w] of [-1, ...weights].entries())
    for (const spin of [false, true])
      for (let k = 0; k < 3; k++) {
        const e = [0, 0, 0];
        e[k] = 1;
        const dAxis = spin && j === 0 ? cross(e, axis) : [0, 0, 0];
        const dy = spin ? scale(dAxis, -s) : scale(e, w);
        const gu = inner(dy, a) + (j && !spin ? nu[j - 1]! * delta[k]! : 0);
        const gv = inner(dy, b) + (j && !spin ? nv[j - 1]! * delta[k]! : 0);
        const ds = free
          ? (inner(dy, axis) + inner(delta, dAxis) - uAxis * gu - vAxis * gv) / pivot
          : 0;
        const U = ds * uAxis - invU * gu - invUV * gv;
        const V = ds * vAxis - invUV * gu - invV * gv;
        const dr = sub(sub(sub(scale(axis, ds), dy), scale(a, U)), scale(b, V));
        cols.push({
          U,
          V,
          dr,
          dArm: add(scale(dAxis, s), scale(axis, ds)),
          dOldArm: scale(previousAxis, ds),
        });
      }
  return { arm, cols };
}
