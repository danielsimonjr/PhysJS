import { det, inv } from '@danielsimonjr/mathts-functions';
import { add, length, neg, sub } from '../collision/vector';

/** Reference volume and constant world gradients for a four-node tetrahedron. */
export function linearTetra(points: number[][]) {
  const edges = points.slice(1).map((p) => sub(p, points[0]!));
  const volume = Math.abs(det(edges) as number) / 6;
  if (!Number.isFinite(volume) || volume <= Number.EPSILON * Math.max(...edges.map(length)) ** 3)
    throw new RangeError('Degenerate tetrahedron');
  const inverse = inv(edges) as number[][];
  const gradients = [0, 1, 2].map((i) => inverse.map((row) => row[i]!));
  gradients.unshift(neg(gradients.reduce(add)));
  return { gradients, volume };
}
