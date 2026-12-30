import type { NumericInput } from '@danielsimonjr/physjs-core';
import { directionToLocal, pointToLocal, pointToWorld, type Pose } from './pose';
import { add, cross, dot, neg, scale, sub, type Vec } from './vector';

/** List the corners in the face's native local plane, independent of its sign. */
function face(pose: Pose, half: NumericInput, normal: Vec) {
  const n = directionToLocal(pose, normal);
  const axis = n.findIndex((x) => Math.abs(x) > 1 - 1e-12);
  if (axis < 0) return;
  const a = axis === 1 ? 0 : 1;
  const b = axis === 2 ? 0 : 2;
  if (Math.abs(n[a]!) > 1e-8 || Math.abs(n[b]!) > 1e-8) return;
  const vertices = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ].map(([u, v]) => {
    const point = [0, 0, 0];
    point[a] = u! * half[a]!;
    point[b] = v! * half[b]!;
    point[axis] = Math.sign(n[axis]!) * half[axis]!;
    return pointToWorld(pose, point);
  });
  const edges = vertices.map((start, i) => ({ start, delta: sub(vertices[(i + 1) % 4]!, start) }));
  function contains(point: Vec) {
    const q = pointToLocal(pose, point);
    return Math.abs(q[a]!) <= half[a]! + 1e-10 && Math.abs(q[b]!) <= half[b]! + 1e-10;
  }
  return { vertices, edges, contains };
}

/**
 * Ordered character contacts for parallel box faces. Unlike the reduced rigid
 * contact manifold, sequential pushes can use every vertex of the intersection
 * polygon. Project onto the obstacle so each lever arm ends on its surface.
 */
export function parallelBoxPatch(
  character: Pose,
  characterHalf: NumericInput,
  obstacle: Pose,
  obstacleHalf: NumericInput,
  normal: Vec
) {
  const a = face(character, characterHalf, normal);
  const b = face(obstacle, obstacleHalf, neg(normal));
  if (!a || !b) return;
  const gap = dot(sub(b.vertices[0]!, a.vertices[0]!), normal);
  const contacts: { point: number[]; gap: number }[] = [];
  function insert(point: number[]) {
    if (!contacts.some((c) => c.point.every((x, k) => Math.abs(x - point[k]!) < 1e-10)))
      contacts.push({ point, gap });
  }
  for (const point of a.vertices) if (b.contains(point)) insert(add(point, scale(normal, gap)));
  // A corner shared by the two shapes is a witness for each of them.
  // Only the subsequent edge crossings should skip existing vertices.
  for (const point of b.vertices) if (a.contains(point)) contacts.push({ point, gap });

  // Traverse obstacle edges first. The order matters because each response
  // updates the obstacle's angular velocity for the following contact.
  const area = (u: Vec, v: Vec) => dot(cross(u, v), normal);
  for (const outer of b.edges)
    for (const inner of a.edges) {
      const det = area(outer.delta, inner.delta);
      if (
        Math.abs(det) <=
        32 *
          Number.EPSILON *
          Math.sqrt(dot(inner.delta, inner.delta) * dot(outer.delta, outer.delta))
      )
        continue;
      const r = sub(inner.start, outer.start);
      const u = area(r, inner.delta) / det;
      const v = area(r, outer.delta) / det;
      if (u > 0 && u < 1 && v > 0 && v < 1) insert(add(outer.start, scale(outer.delta, u)));
    }
  return contacts.length ? contacts : undefined;
}
