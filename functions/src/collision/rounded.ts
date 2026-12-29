/** A border adds to the core support radius in proximity, contact and sweep queries. */
import {
  COLLISION_DEFAULTS,
  type RoundedBoxShape,
  type RoundedCylinderShape,
  type RoundedPolygonShape,
  type RoundedRectangleShape,
} from '@danielsimonjr/physjs-core';
import { BOX_KERNEL, type LocalHit, type ShapeKernel } from './kernels';
import { KERNELS_2D } from './kernels2d';
import { ROUND_KERNEL } from './round';
import { add, dot, length, neg, scale, sub, unit, type Vec } from './vector';

type Box = RoundedBoxShape | RoundedRectangleShape;

function coreBox(s: Box) {
  const halfExtents = Array.from(s.halfExtents);
  if (s.type === 'roundedRectangle') halfExtents.push(COLLISION_DEFAULTS.planarHalfDepth);
  return { type: 'box', halfExtents } as const;
}

/** First intersection with a sphere, allowing a non-unit projected ray. */
function entry(offset: Vec, speed: Vec, r: number) {
  const speed2 = dot(speed, speed);
  if (dot(offset, offset) <= r * r) return 0;
  const approach = -dot(offset, speed);
  if (approach <= 0) return;
  const t = approach / speed2;
  const closest = add(offset, scale(speed, t));
  const chord2 = r * r - dot(closest, closest);
  if (chord2 < -16 * Number.EPSILON * r * r) return;
  return Math.max(0, t - Math.sqrt(Math.max(0, chord2) / speed2));
}

/**
 * Between successive crossings of the core's slab planes the same coordinates
 * are clamped by the closest-point projection. Distance to a face, edge or
 * corner is therefore the length of a linear function of ray travel.
 */
function boxRay(shape: Box, o: Vec, d: Vec): LocalHit | undefined {
  const h = coreBox(shape).halfExtents;
  const r = shape.borderRadius;
  const cuts = [0];
  let exit = Infinity;
  for (let i = 0; i < 3; i++) {
    if (!d[i]) {
      if (Math.abs(o[i]!) > h[i]! + r) return;
      continue;
    }
    for (const sign of [-1, 1]) {
      const t = (sign * h[i]! - o[i]!) / d[i]!;
      if (t > 0) cuts.push(t);
    }
    exit = Math.min(exit, (Math.sign(d[i]!) * (h[i]! + r) - o[i]!) / d[i]!);
  }
  if (exit < 0) return;
  cuts.push(exit);
  cuts.sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const lo = cuts[i - 1]!,
      hi = cuts[i]!;
    if (lo > exit) return;
    const middle = add(o, scale(d, (lo + hi) / 2));
    const offset = add(o, scale(d, lo));
    const speed = [...d];
    for (let j = 0; j < 3; j++) {
      if (Math.abs(middle[j]!) <= h[j]!) offset[j] = speed[j] = 0;
      else offset[j]! -= Math.sign(middle[j]!) * h[j]!;
    }
    const dt = entry(offset, speed, r);
    if (dt === undefined || lo + dt > hi) continue;
    const t = lo + dt;
    return { t, normal: t === 0 ? neg(d) : unit(add(offset, scale(speed, dt)))! };
  }
  return;
}

const roundedBox: ShapeKernel<Box> = {
  radius: (s) => s.borderRadius,
  support: (s, d) => BOX_KERNEL.support(coreBox(s), d),
  feature(s, d) {
    const box = coreBox(s);
    const point = BOX_KERNEL.support(box, d);
    // Keep a nearly parallel resting face available for manifold clipping.
    // Other directions select the actual supporting edge or vertex.
    const alignment = COLLISION_DEFAULTS.featureAlignment * length(d);
    const free = d.flatMap((x, i) => (Math.abs(x) <= alignment ? [i] : []));
    if (free.length > 1) return BOX_KERNEL.feature(box, d);
    if (!free.length) return [point];
    const other = [...point];
    other[free[0]!]! *= -1;
    return [point, other];
  },
  halfExtents: (s) => coreBox(s).halfExtents.map((x) => x + s.borderRadius),
  raycast: boxRay,
};

const corePolygon = (s: RoundedPolygonShape) =>
  ({
    type: 'polygon',
    vertices: s.vertices,
  }) as const;

const roundedPolygon: ShapeKernel<RoundedPolygonShape> = {
  check: (s) =>
    KERNELS_2D.polygon.check!({ type: 'polygon', vertices: s.vertices.map((v) => Array.from(v)) }),
  radius: (s) => s.borderRadius,
  support: (s, d) => KERNELS_2D.polygon.support(corePolygon(s), d),
  feature: (s, d) => KERNELS_2D.polygon.feature(corePolygon(s), d),
  halfExtents: (s) => KERNELS_2D.polygon.halfExtents(corePolygon(s)).map((x) => x + s.borderRadius),
  raycast(s, o, d) {
    // The swept boundary consists of the translated edges and vertex arcs.
    // Whole vertex discs lie inside the solid, so the first entry is valid.
    const vs = s.vertices.map((v) => [v[0]!, v[1]!, 0]);
    const r = s.borderRadius;
    let best: LocalHit | undefined;
    let inside = true;
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i]!;
      const edge = sub(vs[(i + 1) % vs.length]!, v);
      const n = unit([edge[1]!, -edge[0]!, 0])!;
      const offset = sub(o, v);
      const dist = dot(n, offset);
      const rate = dot(n, d);
      const onEdge = (t: number) => {
        const along = dot(edge, add(offset, scale(d, t)));
        return along >= 0 && along <= dot(edge, edge);
      };
      if (dist > 0) inside = false;
      if (dist >= 0 && dist <= r && onEdge(0)) return { t: 0, normal: neg(d) };
      if (rate < 0 && dist > r) {
        const t = (r - dist) / rate;
        if ((!best || t < best.t) && onEdge(t)) best = { t, normal: n };
      }
      const t = entry(offset, d, r);
      if (t === 0) return { t, normal: neg(d) };
      if (t !== undefined && (!best || t < best.t))
        best = { t, normal: unit(add(offset, scale(d, t)))! };
    }
    return inside ? { t: 0, normal: neg(d) } : best;
  },
};

const coreCylinder = (s: RoundedCylinderShape) =>
  ({
    type: 'cylinder',
    radius: s.radius,
    halfHeight: s.halfHeight,
  }) as const;

const roundedCylinder: ShapeKernel<RoundedCylinderShape> = {
  radius: (s) => s.borderRadius,
  support: (s, d) => ROUND_KERNEL.support(coreCylinder(s), d),
  feature(s, d) {
    const alignment = COLLISION_DEFAULTS.featureAlignment * length(d);
    const face =
      Math.hypot(d[0]!, d[2]!) <= alignment
        ? [0, d[1]!, 0]
        : Math.abs(d[1]!) <= alignment
          ? [d[0]!, 0, d[2]!]
          : d;
    return ROUND_KERNEL.feature(coreCylinder(s), face);
  },
  halfExtents: (s) => ROUND_KERNEL.halfExtents(coreCylinder(s)).map((x) => x + s.borderRadius),
  raycast(s, o, d) {
    // Begin at the enclosing box to retain precision for distant rays. The
    // distance to the convex core is convex along the ray. Its tangent
    // supplies a lower bound on travel to the first root, even at grazing.
    const { radius, halfHeight, borderRadius: r } = s;
    const bound = BOX_KERNEL.raycast(
      { type: 'box', halfExtents: [radius + r, halfHeight + r, radius + r] },
      o,
      d
    );
    if (!bound) return;
    const start = add(o, scale(d, bound.t));
    let travel = 0;
    const tolerance = 16 * Number.EPSILON * Math.max(radius + r, halfHeight + r);
    for (let i = 0; i < 64; i++) {
      const p = add(start, scale(d, travel));
      const rho = Math.hypot(p[0]!, p[2]!);
      const k = rho > radius ? (rho - radius) / rho : 0;
      const delta = [
        p[0]! * k,
        Math.sign(p[1]!) * Math.max(0, Math.abs(p[1]!) - halfHeight),
        p[2]! * k,
      ];
      const gap = length(delta) - r;
      if (gap <= tolerance) {
        const t = bound.t + travel;
        return { t, normal: t === 0 ? neg(d) : (unit(delta) ?? neg(d)) };
      }
      const closing = -dot(delta, d) / (gap + r);
      if (closing <= 0) return;
      travel += gap / closing;
    }
    return;
  },
};

export const ROUNDED_KERNELS = {
  roundedBox,
  roundedRectangle: roundedBox,
  roundedPolygon,
  roundedCylinder,
};
