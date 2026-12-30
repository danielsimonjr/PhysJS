import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import { add, cross, dot, scale, sub, unit } from '../collision/vector';
import { fit } from './soft-cluster-frame';
import { matchingSelections } from './soft-match-set';
import type { SoftBody } from './soft-body';
import type { SoftSpring } from './soft-mesh';
import { softPieces } from './soft-cut';
import { cellSeams } from './soft-cell-split';
import { ropeSeams } from './soft-rope-split';

interface Node {
  position: number[];
  velocity: number[] | Float64Array;
  inverse: number;
}
const zero = () => [0, 0, 0];
const pad = (x: ArrayLike<number>) => [x[0]!, x[1]!, x[2] ?? 0];
function weights(s: SoftBody, ids: number[]) {
  const mass = ids.reduce((sum, i) => sum + s.masses[i]!, 0);
  return ids.map((i) => s.masses[i]! / mass);
}
function mean(w: number[], v: number[][]) {
  const first = v[0]!;
  return add(
    first,
    v.reduce((sum, x, i) => add(sum, scale(sub(x, first), w[i]!)), zero())
  );
}
function center(w: number[], v: number[][]) {
  const c = mean(w, v);
  return v.map((x) => sub(x, c));
}
function covariance(w: number[], x: number[][], y: number[][]) {
  const H = [zero(), zero(), zero()];
  for (const [i, m] of w.entries())
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) H[k]![j]! += m * x[i]![k]! * y[i]![j]!;
  return H;
}
function longest(v: number[][]) {
  return v.reduce((a, b) => (dot(a, a) >= dot(b, b) ? a : b));
}
function goals(w: number[], x: number[][], r: number[][], planar: boolean) {
  const axes = fit(covariance(w, x, r), planar);
  if (axes) return r.map((p) => quaternionRotate(axes.rotation, p));
  // A line has a unique target direction but no twist. Only use the
  // one-dimensional fit if the rest offsets actually lie on a line.
  const line = unit(longest(r));
  if (!line || r.some((v) => dot(cross(v, line), cross(v, line)) > 1e-20 * dot(v, v))) return;
  const extent = r.map((p) => dot(p, line));
  const dir = unit(x.reduce((sum, v, i) => add(sum, scale(v, w[i]! * extent[i]!)), zero()));
  return dir && extent.map((t) => scale(dir, t));
}

function match(s: SoftBody, nodes: Node[], ids: number[], spring: SoftSpring, dt: number) {
  const free = ids.filter((i) => nodes[i]!.inverse > 0);
  if (!spring.hertz || !free.length || ids.length < 2) return;
  const dims = s.world.dims,
    planar = dims === 2;
  // Pin positions participate in the orientation target. Only the mobile
  // particles define the translation and spin removed from velocity.
  const w = weights(s, ids);
  const r = center(
    w,
    ids.map((i) => pad(s.rest[i]!))
  );
  const x = center(
    w,
    ids.map((i) => pad(nodes[i]!.position))
  );
  const target = goals(w, x, r, planar);
  if (!target) return;
  const theta = 2 * Math.PI * spring.hertz * dt,
    b = theta + 2 * spring.dampingRatio;
  if (!theta) return;
  const strength = 1 / (1 + 1 / (theta * b));
  const bias = ids.flatMap((i, j) =>
    nodes[i]!.inverse ? [scale(sub(target[j]!, x[j]!), theta / (dt * b))] : []
  );
  const wf = weights(s, free);
  const local = center(
    wf,
    free.map((i) => pad(nodes[i]!.position))
  );
  const C = covariance(wf, local, local);
  const inertia = fit(C, planar);
  // For a line only transverse angular velocity affects its particles.
  const trace = C[0]![0]! + C[1]![1]! + C[2]![2]!;
  function deformation(input: number[][]) {
    const v = center(wf, input);
    const moment = local.reduce((sum, q, i) => add(sum, scale(cross(q, v[i]!), wf[i]!)), zero());
    let omega = inertia ? inertia.inverse(moment) : scale(moment, trace > 0 ? 1 / trace : 0);
    if (inertia && !planar) {
      // Refine the spectral solve for nearly equal principal moments.
      // The spatial inertia about the centroid is trace(C) I - C.
      const residual = moment.map((value, k) => value - trace * omega[k]! + dot(C[k]!, omega));
      omega = add(omega, inertia.inverse(residual));
    }
    return v.map((u, j) => sub(u, cross(omega, local[j]!)));
  }
  // The exact mass-weighted polar fit is torque-free. Remove its
  // numerical rigid component only when no external pin supplies a reaction.
  const drive = free.length === ids.length ? deformation(bias) : bias;
  const delta = free.map(zero);
  return () => {
    const relative = deformation(free.map((i) => pad(nodes[i]!.velocity)));
    for (const [j, i] of free.entries()) {
      const velocity = nodes[i]!.velocity;
      const deform = relative[j]!;
      const previous = delta[j]!;
      for (let k = 0; k < dims; k++) {
        const next = strength * (previous[k]! + drive[j]![k]! - deform[k]!);
        velocity[k]! += next - previous[k]!;
        previous[k] = next;
      }
    }
  };
}

/** One implicit velocity block per nonempty selection and surviving piece. */
export function shapeMatches(s: SoftBody, nodes: Node[], dt: number) {
  const selections = matchingSelections(s);
  const blocks: (() => void)[] = [];
  if (!s.shapeMatching && !selections.length) return blocks;
  const pieces =
    s.topologyVersion &&
    (ropeSeams.has(s) || cellSeams.has(s) || s.edges.some((e) => !e.active && !e.bend))
      ? softPieces(s)
      : [s.particles.map((_, i) => i)];
  const append = (ids: number[], spring: SoftSpring) => {
    const sweep = match(s, nodes, ids, spring, dt);
    if (sweep) blocks.push(sweep);
  };
  if (s.shapeMatching) for (const piece of pieces) append(piece, s.shapeMatching);
  for (const [selection, spring] of selections) {
    const chosen = new Set(selection.particles);
    for (const piece of pieces)
      append(
        piece.filter((i) => chosen.has(i)),
        spring
      );
  }
  return blocks;
}
