import { add, cross, dot, length, scale, sub } from '../collision/vector';

/** Unsigned interior angle about AB between the two opposite vertices.
 * Its gradients are orthogonal to the edge. Balance force and moment
 * by distributing each face contribution to the edge endpoints. */
export function foldAngle(p: readonly number[][]) {
  const a = p[0]!,
    d = sub(p[1]!, a),
    dd = dot(d, d);
  if (!(dd > 0)) return;
  const ray = (x: number[]) => {
    const v = sub(x, a),
      t = dot(d, v) / dd;
    const r = sub(v, scale(d, t)),
      l = length(r);
    return { t, l, u: scale(r, l ? 1 / l : 0) };
  };
  const c = ray(p[2]!),
    e = ray(p[3]!);
  if (!c.l || !e.l) return;
  const normal = cross(c.u, e.u),
    sin = length(normal);
  const value = Math.atan2(sin, dot(c.u, e.u));
  // The unsigned angle is nondifferentiable at a flat or fully
  // folded rest state. Avoid an arbitrary impulse at the cusp.
  if (sin <= 1e-12) return { value };
  const gc = scale(cross(c.u, normal), 1 / (sin * c.l));
  const ge = scale(cross(normal, e.u), 1 / (sin * e.l));
  const ga = add(scale(gc, c.t - 1), scale(ge, e.t - 1));
  const gb = add(scale(gc, -c.t), scale(ge, -e.t));
  return { value, gradient: [ga, gb, gc, ge] };
}
