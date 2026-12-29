/** Exact polynomial volume moments of sphere-swept polyhedra and triangles. */
import { roundedMesh, type RoundedHull } from './rounded-hull';
import { add, cross, dot, length, scale, sub, type Vec } from './vector';

const axes = [0, 1, 2];

/**
 * Partition by the nearest core feature. Accumulate volume, first moment and
 * the full second moment Q = ∫x xᵀ dV. The inertia tensor about the centroid
 * is density times tr(Q) I − Q after translating Q to that centroid.
 */
export function roundedHullMass(shape: RoundedHull, density: number) {
  const { points, vertices, faces, edges, triangle } = roundedMesh(shape);
  const r = shape.borderRadius;
  const origin = points[0]!;
  const local = points.map((v) => sub(v, origin));
  let volume = 0,
    first = [0, 0, 0];
  const Q = axes.map(() => [0, 0, 0]);
  function outer(a: Vec, b: Vec, weight: number) {
    for (const i of axes) for (const j of axes) Q[i]![j]! += weight * a[i]! * b[j]!;
  }
  function symmetric(a: Vec, b: Vec, weight: number) {
    outer(a, b, weight);
    outer(b, a, weight);
  }
  function part(amount: number, center: Vec) {
    volume += amount;
    first = add(first, scale(center, amount));
  }

  // The solid angle of each vertex normal patch is its angular defect.
  const defect = new Map([...vertices].map((i) => [i, 2 * Math.PI]));
  for (const { indices, normal } of faces) {
    const a = local[indices[0]]!,
      b = local[indices[1]]!,
      c = local[indices[2]]!;
    const sum = add(add(a, b), c);
    const area = length(cross(sub(b, a), sub(c, a))) / 2;
    const tet = triangle ? 0 : (area * dot(a, normal)) / 3;
    const prism = area * r;
    part(tet, scale(sum, 1 / 4));
    part(prism, add(scale(sum, 1 / 3), scale(normal, r / 2)));
    // Uniform barycentric second moments on tetrahedra and triangular faces.
    for (const v of [sum, a, b, c]) outer(v, v, tet / 20 + prism / 12);
    symmetric(sum, normal, (prism * r) / 6);
    outer(normal, normal, (prism * r * r) / 3);
    indices.forEach((i, k) => {
      const u = sub(local[indices[(k + 1) % 3]!]!, local[i]!);
      const v = sub(local[indices[(k + 2) % 3]!]!, local[i]!);
      const angle = Math.atan2(length(cross(u, v)), dot(u, v));
      defect.set(i, defect.get(i)! - angle);
    });
  }

  for (const { i, j, normal: n, tangent: t, angle } of edges) {
    // Circular sector swept along the edge. Integrate in the orthonormal
    // basis (n,t) from the first face normal to the next one.
    const a = local[i]!,
      b = local[j]!;
    const e = sub(b, a),
      l = length(e),
      mid = scale(add(a, b), 0.5);
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const amount = (l * angle * r * r) / 2;
    const radial = scale(add(scale(n, s), scale(t, 1 - c)), (l * r ** 3) / 3);
    part(amount, mid);
    first = add(first, radial);
    outer(mid, mid, amount);
    outer(e, e, amount / 12);
    symmetric(mid, radial, 1);
    const factor = (l * r ** 4) / 8;
    outer(n, n, factor * (angle + s * c));
    outer(t, t, factor * (angle - s * c));
    symmetric(n, t, factor * s * s);

    // Each spherical vertex patch has first angular moment −½ Σ θ u
    // by the spherical divergence theorem (u points along an outgoing
    // edge). Opposite ends cancel in the global first moment. Translating
    // their second moments leaves this one edge contribution.
    outer(e, e, (r ** 4 * angle) / (4 * l));
  }
  for (const [i, angle] of defect) {
    const amount = (angle * r ** 3) / 3;
    part(amount, local[i]!);
    outer(local[i]!, local[i]!, amount);
  }
  // The unshifted spherical patches tile the entire ball.
  for (const i of axes) Q[i]![i]! += (4 * Math.PI * r ** 5) / 15;

  const center = scale(first, 1 / volume);
  outer(center, center, -volume);
  const inertia = axes.map((i) =>
    axes.map(
      (j) =>
        density *
        (i === j
          ? Q[(i + 1) % 3]![(i + 1) % 3]! + Q[(i + 2) % 3]![(i + 2) % 3]!
          : -0.5 * (Q[i]![j]! + Q[j]![i]!))
    )
  );
  if (!(volume > 0) || ![volume, ...center, ...inertia.flat()].every(Number.isFinite))
    throw new RangeError('invalid rounded hull mass properties');
  return {
    dims: 3,
    mass: density * volume,
    centroid: add(origin, center),
    centroidFromFirst: center,
    inertia,
  };
}
