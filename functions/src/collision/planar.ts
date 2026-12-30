/** Convex core distance and penetration in the xy plane. */
import { COLLISION_DEFAULTS } from '@danielsimonjr/physjs-core';
import { add, dot, length, neg, scale, sub, unit, type Vec } from './vector';
import { rememberSimplex, type PlanarPair, type SimplexWork } from './simplex-cache';

type Vertices = readonly number[][];

/**
 * Traverse a convex core from its lowest, leftmost vertex. The directions
 * of its edges then increase from zero through one turn. Negating both
 * coordinates preserves winding. A segment contributes two opposing edges.
 */
function boundary(vertices: Vertices, sign: number) {
  let offset = 0;
  for (let i = 1; i < vertices.length; i++) {
    const a = vertices[i]!,
      b = vertices[offset]!;
    if (sign * (a[1]! - b[1]!) < 0 || (a[1] === b[1] && sign * (a[0]! - b[0]!) < 0)) offset = i;
  }
  const index = (i: number) => (offset + i) % vertices.length;
  const at = (i: number) => vertices[index(i)]!;
  const count = vertices.length === 1 ? 0 : vertices.length;
  const direction = (i: number) => {
    if (i >= count) return Infinity;
    const a = at(i),
      b = at(i + 1);
    const angle = Math.atan2(sign * (b[1]! - a[1]!), sign * (b[0]! - a[0]!));
    return angle < 0 ? angle + 2 * Math.PI : angle;
  };
  return { at, index, direction, count };
}

/** Reproject the last Minkowski edge onto the new transforms. The resulting
 * segment is always inside the difference. Its closest point is globally
 * optimal only if both witnesses lie on opposing support planes. */
function projectEdge(a: Vertices, b: Vertices, pairs: readonly PlanarPair[]) {
  const [i, j] = pairs[0]!;
  let coreA = a[i]!,
    coreB = b[j]!;
  if (pairs.length > 1) {
    const [k, l] = pairs[1]!;
    const u = sub(a[k]!, coreA),
      v = sub(b[l]!, coreB);
    const edge = sub(u, v);
    const squared = dot(edge, edge);
    if (!squared) return;
    const t = Math.max(0, Math.min(1, -dot(sub(coreA, coreB), edge) / squared));
    coreA = add(coreA, scale(u, t));
    coreB = add(coreB, scale(v, t));
  }
  const span = sub(coreB, coreA);
  const gap = length(span);
  if (!(gap > COLLISION_DEFAULTS.tolerance) || !Number.isFinite(gap)) return;
  const normal = scale(span, 1 / gap);
  const slack = Math.min(
    0.01 * COLLISION_DEFAULTS.tolerance,
    64 * Number.EPSILON * Math.max(1, gap)
  );
  const supports = (vertices: Vertices, p: Vec, sign: number) => {
    for (const q of vertices) {
      const gain = (q[0]! - p[0]!) * normal[0]! + (q[1]! - p[1]!) * normal[1]!;
      if (!(sign * gain <= slack)) return false;
    }
    return true;
  };
  if (!supports(a, coreA, 1) || !supports(b, coreB, -1)) return;
  return { gap, normal, coreA, coreB };
}

/**
 * Merge the two edge lists to visit A - B in linear time. The distance
 * from the origin to its boundary is the core gap outside and the minimum
 * translation depth inside. Interpolate both witnesses on the same edge.
 */
export function planarCores(a: Vertices, b: Vertices, work?: SimplexWork) {
  if (work?.seed?.kind === 'planar') {
    work.stats.iterations++;
    const answer = projectEdge(a, b, work.seed.pairs);
    if (answer) {
      work.stats.warmStarts++;
      rememberSimplex(work, work.seed);
      return answer;
    }
    work.stats.fallbacks++;
  }
  let best: readonly PlanarPair[] | undefined;
  const A = boundary(a, 1),
    B = boundary(b, -1);
  let i = 0,
    j = 0;
  let coreA = A.at(0),
    coreB = B.at(0);
  let squared = Infinity,
    inside = true,
    positiveSide = false;
  let outward = [0, 1, 0];
  while (i < A.count || j < B.count) {
    if (work) work.stats.iterations++;
    const fromA = i,
      fromB = j;
    const pa = A.at(i),
      pb = B.at(j);
    const da = A.direction(i),
      db = B.direction(j);
    if (da <= db) i++;
    if (db <= da) j++;
    const u = sub(A.at(i), pa),
      v = sub(B.at(j), pb);
    const start = sub(pa, pb),
      edge = sub(u, v);
    const norm2 = dot(edge, edge);
    if (!norm2) continue;
    const side = start[0]! * edge[1]! - start[1]! * edge[0]!;
    if (side < 0) inside = false;
    if (side > 0) positiveSide = true;
    const t = Math.max(0, Math.min(1, -dot(start, edge) / norm2));
    const closest = add(start, scale(edge, t));
    const d2 = dot(closest, closest);
    if (d2 >= squared) continue;
    squared = d2;
    if (work) {
      const first: PlanarPair = [A.index(fromA), B.index(fromB)];
      const last: PlanarPair = [A.index(i), B.index(j)];
      best = t === 0 ? [first] : t === 1 ? [last] : [first, last];
    }
    coreA = add(pa, scale(u, t));
    coreB = add(pb, scale(v, t));
    outward = scale([edge[1]!, -edge[0]!, 0], 1 / Math.sqrt(norm2));
  }
  const d = sub(coreA, coreB);
  const distance = length(d);
  // Degenerate cores have no interior.
  const penetration = inside && positiveSide;
  const normal = unit(penetration ? d : neg(d), COLLISION_DEFAULTS.tolerance) ?? outward;
  if (work && best && !penetration && distance > COLLISION_DEFAULTS.tolerance)
    rememberSimplex(work, { kind: 'planar', pairs: best });
  return { normal, gap: penetration ? -distance : distance, coreA, coreB };
}

/** Most aligned outward edge. A segment has a normal on either side. */
export function planarFeature(vertices: Vertices, normal: Vec) {
  let alignment = -Infinity;
  let points = [vertices[0]!];
  if (vertices.length > 1)
    for (let i = 0; i < vertices.length; i++) {
      const a = vertices[i]!,
        b = vertices[(i + 1) % vertices.length]!;
      const edge = sub(b, a);
      const direction = unit([edge[1]!, -edge[0]!, 0]);
      if (!direction) continue;
      const cosine = dot(direction, normal);
      if (cosine > alignment) {
        alignment = cosine;
        points = [a, b];
      }
    }
  return { alignment, points };
}
