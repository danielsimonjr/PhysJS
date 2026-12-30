import type { NumericInput } from '@danielsimonjr/physjs-core';
import { directionToLocal, pointToLocal, pointToWorld, type Pose } from './pose';
import { add, cross, dot, neg, scale, sub, type Vec } from './vector';

/** List the corners in the face's native local plane, independent of its sign. */
function face(pose: Pose, half: NumericInput, normal: Vec) {
  const n = directionToLocal(pose, normal);
  const axis = n.reduce((k, x, i) => (Math.abs(x) > Math.abs(n[k]!) ? i : k), 0);
  const height = Math.sign(n[axis]!) * half[axis]!;
  const aligned = Math.abs(n[axis]!) > 1 - 1e-12;
  const a = axis === 1 ? 0 : 1;
  const b = axis === 2 ? 0 : 2;

  const vertices = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ].map(([u, v]) => {
    const point = [0, 0, 0];
    point[a] = u! * half[a]!;
    point[b] = v! * half[b]!;
    point[axis] = height;
    return pointToWorld(pose, point);
  });
  const edges = vertices.map((start, i) => ({ start, delta: sub(vertices[(i + 1) % 4]!, start) }));
  function contains(point: Vec) {
    const q = pointToLocal(pose, point);
    return Math.abs(q[a]!) <= half[a]! + 1e-10 && Math.abs(q[b]!) <= half[b]! + 1e-10;
  }
  // Signed distance to this face measured along the contact normal.
  function distance(point: Vec) {
    return (height - pointToLocal(pose, point)[axis]!) / n[axis]!;
  }
  return { vertices, edges, contains, distance, aligned };
}

/**
 * Ordered character contacts for box faces. Unlike the reduced rigid
 * contact manifold, sequential pushes can use every vertex of the intersection
 * polygon. Project onto the obstacle so each lever arm ends on its surface.
 */
export function boxFacePatch(
  character: Pose,
  characterHalf: NumericInput,
  obstacle: Pose,
  obstacleHalf: NumericInput,
  normal: Vec,
  margin: number
) {
  const a = face(character, characterHalf, normal);
  const b = face(obstacle, obstacleHalf, neg(normal));
  // Keep edge-edge closest pairs on the general manifold path.
  if (!a.aligned && !b.aligned) return;
  const contacts: { point: number[]; gap: number }[] = [];
  function insert(point: number[], gap: number) {
    if (
      gap <= margin &&
      !contacts.some((c) => c.point.every((x, k) => Math.abs(x - point[k]!) < 1e-10))
    )
      contacts.push({ point, gap });
  }
  // The separation changes across tilted faces. Only points within the
  // prediction band contribute to the ordered sequence of impulses.
  for (const point of a.vertices) {
    const gap = -b.distance(point);
    const q = add(point, scale(normal, gap));
    if (b.contains(q)) insert(q, gap);
  }
  // A shared corner provides a witness for each face.
  for (const point of b.vertices) {
    const gap = -a.distance(point);
    if (gap <= margin && a.contains(add(point, scale(normal, -gap)))) contacts.push({ point, gap });
  }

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
      if (u > 0 && u < 1 && v > 0 && v < 1) {
        const point = add(outer.start, scale(outer.delta, u));
        insert(point, -a.distance(point));
      }
    }
  return contacts.length ? contacts : undefined;
}
