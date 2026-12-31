/**
 * Narrowphase: the separation of two proxies and their contact manifold. The
 * planar path merges convex edge lists. In 3D two analytic cores
 * use MathTS `segmentSegmentClosest`, anything else GJK and, on overlap, EPA.
 * The radii are added afterwards, so every shape is a core swept by a radius.
 */

import { segmentSegmentClosest } from '@danielsimonjr/mathts-functions';
import { COLLISION_DEFAULTS, type ContactPoint } from '@danielsimonjr/physjs-core';
import { planarCores, planarFeature } from './planar';
import { epa, gjk, type GjkSampling } from './gjk';
import type { SimplexWork } from './simplex-cache';
import { isAnalytic, type Proxy } from './proxy';
import { AXES, add, cross, dot, length, neg, scale, sub, unit, type Vec } from './vector';

/** How two proxies sit relative to each other. */
export interface Proximity {
  /** Signed gap before adding the two rounding radii, in metres. */
  readonly coreGap: number;
  /** Gap between the surfaces, metres; negative when they overlap. */
  readonly separation: number;
  /** Unit normal from A to B. */
  readonly normal: number[];
  /** Point of A's surface nearest B (deepest in B on overlap). */
  readonly pointA: number[];
  /** Point of B's surface nearest A. */
  readonly pointB: number[];
}

/** A stable separating direction for coincident cores. */
function fallbackNormal(A: Proxy, B: Proxy): number[] {
  // A flat Minkowski difference cannot seed an EPA tetrahedron. A point
  // inside a triangular core exits through a face even when off centre.
  const plane = A.planeNormal ?? (B.planeNormal && neg(B.planeNormal));
  if (plane) {
    const delta = sub(B.support(neg(plane)), A.support(plane));
    return dot(delta, plane) < 0 ? neg(plane) : plane;
  }
  const { tolerance } = COLLISION_DEFAULTS;
  const across = A.ends && sub(A.ends[1], A.ends[0]);
  const perpendicular =
    across && AXES.map((axis) => unit(cross(across, axis), tolerance)).find((d) => d !== undefined);
  return unit(sub(B.center, A.center), tolerance) ?? perpendicular ?? [...AXES[1]!];
}

/** Canonical axis sign because a capsule half turn swaps its ends. */
function canonicalAxis(axis: Vec) {
  const n = unit(axis);
  if (!n) return;
  const k = Math.abs(n[0]!) > 0.5 ? 0 : Math.abs(n[1]!) > 0.5 ? 1 : 2;
  return n[k]! < 0 ? neg(n) : n;
}

function axisSpan(a: Vec, b: Vec) {
  return Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!), Math.abs(a[2]! - b[2]!));
}

/** Core separation by closest points between segments (points are degenerate segments). */
function analyticCores(A: Proxy, B: Proxy) {
  const [a0, a1] = A.ends!;
  const [b0, b1] = B.ends!;
  const { distance: gap, point1: coreA, point2: coreB } = segmentSegmentClosest(a0, a1, b0, b1);
  const separation = sub(coreB, coreA);
  const { tolerance } = COLLISION_DEFAULTS;
  // Near-parallel axes can lose about half the digits in a closest-point
  // solve. Recheck small gaps using the unsquared sine of the angle below.
  const tiny =
    A.core === 'segment' && B.core === 'segment'
      ? Math.sqrt(Number.EPSILON) * Math.max(1, axisSpan(a0, a1), axisSpan(b0, b1))
      : tolerance;
  const normal = unit(separation, tiny);
  if (normal) return { gap, normal, coreA, coreB };

  // At a core intersection the centre line can run along a capsule.
  // A separating translation must instead be normal to both axes.
  const a = sub(a1, a0),
    b = sub(b1, b0);
  const hA = 0.5 * length(a),
    hB = 0.5 * length(b);
  const eps = 64 * Number.EPSILON;
  const roundoff = eps * Math.max(1, hA, hB);
  const u = canonicalAxis(a),
    v = canonicalAxis(b);
  if (u && v) {
    const N = cross(u, v);
    const sine = length(N);
    if (sine > eps) {
      const across = scale(N, 1 / sine);
      const d = sub(B.center, A.center);
      // Project the two infinite axes into their common plane. Use the
      // line solution only when both witnesses lie on the finite segments.
      const s = dot(cross(d, v), across) / sine;
      const t = dot(cross(d, u), across) / sine;
      if (Math.abs(s) <= hA + roundoff && Math.abs(t) <= hB + roundoff) {
        const signed = dot(d, across);
        return {
          gap: Math.abs(signed),
          normal: signed < -roundoff ? neg(across) : across,
          coreA: add(A.center, scale(u, s)),
          coreB: add(B.center, scale(v, t)),
        };
      }
      return { gap, normal: unit(separation, roundoff) ?? across, coreA, coreB };
    }
  }
  const radial = unit(separation, roundoff);
  if (radial) return { gap, normal: radial, coreA, coreB };

  // Choose a common midpoint on collinear segments and a perpendicular
  // that reverses on swapping the arguments, except for identical shapes.
  const axis = u && v ? canonicalAxis(add(u, dot(u, v) < 0 ? neg(v) : v)) : (u ?? v);
  if (!axis)
    return { gap, normal: unit(separation) ?? [0, A.radius < B.radius ? -1 : 1, 0], coreA, coreB };
  const offset = dot(sub(B.center, A.center), axis);
  const midpoint = 0.5 * (Math.max(-hA, offset - hB) + Math.min(hA, offset + hB));
  const reference = Math.abs(axis[0]!) < 0.8 ? AXES[0]! : AXES[1]!;
  const perpendicular = unit(cross(axis, reference))!;
  const order = Math.abs(hA - hB) > roundoff ? hA - hB : A.radius - B.radius || offset;
  return {
    gap,
    normal: order < 0 ? neg(perpendicular) : perpendicular,
    coreA: add(A.center, scale(axis, midpoint)),
    coreB: add(B.center, scale(axis, midpoint - offset)),
  };
}

/** Core separation by GJK, or minus the EPA depth when the cores overlap. */
function supportCores(A: Proxy, B: Proxy, work?: SimplexWork, sample?: GjkSampling) {
  const result = gjk(A, B, work, sample);
  if (!result.overlap) {
    const normal =
      unit(sub(result.pointB, result.pointA), COLLISION_DEFAULTS.tolerance) ?? fallbackNormal(A, B);
    return { gap: result.distance, normal, coreA: result.pointA, coreB: result.pointB };
  }
  const deep = epa(A, B, result.simplex);
  if (deep === undefined) {
    return { gap: 0, normal: fallbackNormal(A, B), coreA: result.pointA, coreB: result.pointB };
  }
  return { gap: -deep.depth, normal: deep.normal, coreA: deep.pointA, coreB: deep.pointB };
}

/** Separation, normal and surface points of two proxies. */
export function proximity(A: Proxy, B: Proxy, work?: SimplexWork, sample?: GjkSampling): Proximity {
  if (work) work.stats.evaluations++;
  if (A.halfSpace || B.halfSpace) {
    if (A.halfSpace && B.halfSpace)
      throw new RangeError('two half-spaces have no finite contact manifold');
    const plane = A.halfSpace ? A : B;
    const solid = A.halfSpace ? B : A;
    const n = plane.halfSpace!;
    const core = solid.support(neg(n));
    if (solid.planar && solid.planar.length > 1) core[2] = 0;
    const coreGap = dot(n, sub(core, plane.center));
    const projected = sub(core, scale(n, coreGap));
    const surface = sub(core, scale(n, solid.radius));
    return {
      coreGap,
      separation: coreGap - solid.radius,
      normal: A.halfSpace ? n : neg(n),
      pointA: A.halfSpace ? projected : surface,
      pointB: A.halfSpace ? surface : projected,
    };
  }
  const cores =
    A.planar && B.planar
      ? planarCores(A.planar, B.planar, work)
      : isAnalytic(A.core) && isAnalytic(B.core)
        ? analyticCores(A, B)
        : supportCores(A, B, work, sample);
  const { normal } = cores;
  return {
    coreGap: cores.gap,
    separation: cores.gap - A.radius - B.radius,
    normal,
    pointA: add(cores.coreA, scale(normal, A.radius)),
    pointB: sub(cores.coreB, scale(normal, B.radius)),
  };
}

/**
 * Keeps the points of a polyline (closed when it has three or more points) on
 * the side of the plane through `origin` that `inward` points to.
 */
export function clip(points: readonly number[][], origin: Vec, inward: Vec): number[][] {
  const side = (p: Vec) => dot(sub(p, origin), inward);
  const cut = (p: number[], q: number[]) => {
    const [sp, sq] = [side(p), side(q)];
    return add(p, scale(sub(q, p), sp / (sp - sq)));
  };
  if (points.length === 1) return side(points[0]!) >= 0 ? [points[0]!] : [];
  if (points.length === 2) {
    const [p, q] = points as [number[], number[]];
    const [pIn, qIn] = [side(p) >= 0, side(q) >= 0];
    if (pIn && qIn) return [p, q];
    if (pIn) return [p, cut(p, q)];
    return qIn ? [cut(p, q), q] : [];
  }
  // Sutherland-Hodgman over the closed polygon.
  const out: number[][] = [];
  points.forEach((q, i) => {
    const p = points[(i + points.length - 1) % points.length]!;
    const [pIn, qIn] = [side(p) >= 0, side(q) >= 0];
    if (pIn !== qIn) out.push(cut(p, q));
    if (qIn) out.push(q);
  });
  return out;
}

/** Side planes of a reference feature: a face's edges, or a segment's two ends. */
function sidePlanes(reference: readonly number[][], normal: Vec): [number[], number[]][] {
  if (reference.length === 2) {
    const along = sub(reference[1]!, reference[0]!);
    return [
      [reference[0]!, along],
      [reference[1]!, neg(along)],
    ];
  }
  const centroid = scale(
    reference.reduce<number[]>((acc, p) => add(acc, p), [0, 0, 0]),
    1 / reference.length
  );
  return reference.map((p, i) => {
    const q = reference[(i + 1) % reference.length]!;
    const inward = cross(normal, sub(q, p));
    return [p, dot(inward, sub(centroid, p)) >= 0 ? inward : neg(inward)];
  });
}

/** Keeps `count` points: the deepest, then each time the one farthest from those kept. */
function reduce(points: ContactPoint[], count: number): ContactPoint[] {
  const sorted = [...points].sort((a, b) => b.depth - a.depth);
  if (sorted.length <= count) return sorted;
  const kept = [sorted.shift()!];
  while (kept.length < count) {
    const spread = (p: ContactPoint) =>
      Math.min(...kept.map((k) => length(sub(p.position, k.position))));
    const next = sorted.reduce((a, b) => (spread(b) > spread(a) ? b : a));
    kept.push(next);
    sorted.splice(sorted.indexOf(next), 1);
  }
  return kept.sort((a, b) => b.depth - a.depth);
}

const toPoint = (p: Vec, depth: number): ContactPoint => ({
  position: [p[0]!, p[1]!, p[2]!],
  depth,
});

export function witnessPoint(near: Proximity): ContactPoint {
  return toPoint(scale(add(near.pointA, near.pointB), 0.5), -near.separation);
}

/**
 * Contact points of two proxies within `margin`: the incident feature clipped
 * against the reference feature's side planes (the feature with more points is
 * the reference). Falls back to the single closest-point pair.
 */
export function manifoldPoints(
  A: Proxy,
  B: Proxy,
  near: Proximity,
  margin: number,
  preservePlaneOrder = false
): ContactPoint[] {
  const { normal } = near;
  if (A.halfSpace || B.halfSpace) {
    const plane = A.halfSpace ? A : B;
    const solid = A.halfSpace ? B : A;
    const n = plane.halfSpace!;
    const toward = neg(n);
    const feature = solid.planar
      ? planarFeature(solid.planar, toward).points
      : solid.feature(toward);
    const points: ContactPoint[] = [];
    for (const p of feature) {
      const gap = dot(n, sub(p, plane.center)) - solid.radius;
      if (gap <= margin) points.push(toPoint(sub(p, scale(n, solid.radius + gap / 2)), -gap));
    }
    if (
      preservePlaneOrder &&
      points.length > 0 &&
      points.length <= COLLISION_DEFAULTS.maxManifoldPoints
    )
      return points;
    return points.length
      ? reduce(points, COLLISION_DEFAULTS.maxManifoldPoints)
      : [witnessPoint(near)];
  }
  const edgeA = A.planar && B.planar && planarFeature(A.planar, normal);
  const edgeB = A.planar && B.planar && planarFeature(B.planar, neg(normal));
  // Rounded corners meet at a unique witness unless an edge is normal
  // to the separating direction. Avoid clipping against a slanted edge.
  if (
    edgeA &&
    edgeB &&
    Math.max(edgeA.alignment, edgeB.alignment) < 1 - COLLISION_DEFAULTS.tolerance
  )
    return [witnessPoint(near)];
  const featureA = edgeA?.points ?? A.feature(normal);
  const featureB = edgeB?.points ?? B.feature(neg(normal));
  // In 3D only parallel segments can share an extended contact. Clipping
  // against the ends of a crossed edge would admit points far off that edge.
  if (!edgeA && featureA.length === 2 && featureB.length === 2) {
    const u = sub(featureA[1]!, featureA[0]!);
    const v = sub(featureB[1]!, featureB[0]!);
    if (length(cross(u, v)) > COLLISION_DEFAULTS.tolerance * length(u) * length(v))
      return [witnessPoint(near)];
  }
  const referenceIsA =
    edgeA && edgeB ? edgeA.alignment >= edgeB.alignment : featureA.length >= featureB.length;
  const [ref, inc] = referenceIsA ? [featureA, featureB] : [featureB, featureA];
  const [refProxy, incProxy] = referenceIsA ? [A, B] : [B, A];
  const toward = referenceIsA ? normal : neg(normal);
  const points: ContactPoint[] = [];
  if (ref.length > 1) {
    // A face clips and measures along its own normal; a segment along the contact normal.
    const faceNormal =
      ref.length > 2 ? unit(cross(sub(ref[1]!, ref[0]!), sub(ref[2]!, ref[0]!))) : undefined;
    const plane =
      faceNormal === undefined
        ? toward
        : dot(faceNormal, toward) < 0
          ? neg(faceNormal)
          : faceNormal;
    const clipped = sidePlanes(ref, plane).reduce(
      (poly, [origin, inward]) => clip(poly, origin, inward),
      inc
    );
    for (const q of clipped) {
      const gap = dot(sub(q, ref[0]!), plane) - refProxy.radius - incProxy.radius;
      if (gap <= margin)
        points.push(toPoint(sub(q, scale(plane, incProxy.radius + gap / 2)), -gap));
    }
  }
  if (points.length === 0) {
    points.push(witnessPoint(near));
  }
  return reduce(points, COLLISION_DEFAULTS.maxManifoldPoints);
}

/**
 * Clip an incident proxy against a triangle face along a projected face normal.
 * Returns an empty array if the incident feature does not overlap the triangle
 * within `margin`, avoiding unprojected witness fallbacks across flat seams.
 */
export function projectedTriangleManifold(
  A: Proxy,
  B: Proxy,
  triangleIsA: boolean,
  worldNormal: Vec,
  margin: number
): ContactPoint[] {
  const refProxy = triangleIsA ? A : B;
  const incProxy = triangleIsA ? B : A;
  const plane = triangleIsA ? worldNormal : neg(worldNormal);
  const ref = refProxy.feature(plane);
  if (ref.length < 3) return [];
  const inc = incProxy.feature(neg(plane));
  const planes = sidePlanes(ref, plane);
  let clipped: number[][];
  if (inc.length === 1) {
    const q = inc[0]!;
    const inside = planes.every(([origin, inward]) => {
      const tol = COLLISION_DEFAULTS.tolerance * Math.max(1, length(inward));
      return dot(sub(q, origin), inward) >= -tol;
    });
    clipped = inside ? [q] : [];
  } else {
    clipped = planes.reduce((poly, [origin, inward]) => clip(poly, origin, inward), inc);
  }
  const points: ContactPoint[] = [];
  for (const q of clipped) {
    const gap = dot(sub(q, ref[0]!), plane) - refProxy.radius - incProxy.radius;
    if (gap <= margin) points.push(toPoint(sub(q, scale(plane, incProxy.radius + gap / 2)), -gap));
  }
  return points.length ? reduce(points, COLLISION_DEFAULTS.maxManifoldPoints) : [];
}
