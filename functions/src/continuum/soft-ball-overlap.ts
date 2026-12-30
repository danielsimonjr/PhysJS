/** Intersection moments with a ball, without polygonizing its boundary. */
import { COLLISION_DEFAULTS } from '@danielsimonjr/physjs-core';
import { add, cross, dot, length, scale, sub, unit } from '../collision/vector';
import { nearest } from './soft-skin-query';
import { shellMoments, type Shell } from './soft-overlap';

const { tolerance } = COLLISION_DEFAULTS;

// Coordinates below are relative to the ball center, in units of its radius.
// A planar patch contributes its measure and first moment inside the ball.
// Its exterior contributes a signed angle on the circle or unit sphere.
/** Oriented circular section integral for an edge in tangent coordinates.
 * h is the signed distance along the outward normal. */
export function diskEdge(h: number, u: number, v: number, radius: number) {
  const a = Math.min(u, v),
    b = Math.max(u, v);
  const rho = Math.sqrt(Math.max(0, (radius - h) * (radius + h)));
  const lo = Math.max(a, -rho),
    hi = Math.min(b, rho);
  const turn = (i: number, j: number) => Math.atan2(h * (j - i), h * h + i * j);
  if (lo >= hi) return { size: 0, midpoint: 0, angle: turn(a, b) };
  return { size: hi - lo, midpoint: (lo + hi) / 2, angle: turn(a, lo) + turn(hi, b) };
}

function segment(x: number[][], n: number[], h: number) {
  const tangent = [-n[1]!, n[0]!, 0];
  const { size, midpoint, angle } = diskEdge(h, dot(x[0]!, tangent), dot(x[1]!, tangent), 1);
  const moment = scale(add(scale(n, h), scale(tangent, midpoint)), size);
  return { size, moment, angle };
}

function triangle(x: number[][], n: number[], h: number) {
  const foot = scale(n, h);
  const rho2 = Math.max(0, 1 - h * h);
  const rho = Math.sqrt(rho2);
  const y = x.map((p) => sub(p, foot));
  if (dot(cross(sub(y[1]!, y[0]!), sub(y[2]!, y[0]!)), n) < 0) y.reverse();
  let size = 0,
    angle = 0,
    moment = [0, 0, 0];
  // Decompose the face into signed triangles about the plane projection
  // of the center. An edge split at both disk crossings bounds either
  // a fully interior triangle or a circular sector plus an exterior wedge.
  for (let i = 0; i < 3; i++) {
    const a = y[i]!,
      b = y[(i + 1) % 3]!;
    const e = sub(b, a);
    const l2 = dot(e, e);
    if (!l2) continue;
    const middle = -dot(a, e) / l2;
    const closest = add(a, scale(e, middle));
    const half2 = (rho2 - dot(closest, closest)) / l2;
    const cuts = [0];
    if (half2 > 0)
      for (const t of [middle - Math.sqrt(half2), middle + Math.sqrt(half2)])
        if (t > 0 && t < 1) cuts.push(t);
    cuts.push(1);
    let u = a;
    for (let k = 1; k < cuts.length; k++) {
      const v = k === cuts.length - 1 ? b : add(a, scale(e, cuts[k]!));
      const det = dot(n, cross(u, v));
      const sum = add(u, v);
      if (half2 > 0 && dot(sum, sum) < 4 * rho2) {
        size += det / 2;
        moment = add(moment, scale(sum, det / 6));
      } else {
        const product = dot(u, v);
        const turn = Math.atan2(det, product);
        if (rho2 > 0) {
          size += (rho2 * turn) / 2;
          // Integrate the radial first moment from the first ray to the last.
          const start = unit(u),
            end = unit(v);
          if (start && end) {
            const arc = cross(sub(end, start), n);
            moment = add(moment, scale(arc, (rho2 * rho) / 3));
          }
        }
        if (h !== 0) {
          const H = Math.abs(h);
          const denom = (Math.hypot(H, length(u)) + H) * (Math.hypot(H, length(v)) + H) + product;
          // Solid angle of the full triangle from the ball center, minus
          // the projected sector (a fraction of a spherical cap).
          angle += Math.sign(h) * (2 * Math.atan2(det, denom) - (1 - Math.min(1, H)) * turn);
        }
      }
      u = v;
    }
  }
  return { size, moment: add(moment, scale(foot, size)), angle };
}

// A shallow cap has nearly cancelling boundary terms. When one half-space
// suffices, evaluate the circular segment or spherical cap directly.
function cap(a: Shell, origin: number[], axis: number[], depth: number, r: number) {
  const h = depth - r,
    rho = Math.sqrt(depth * (2 * r - depth));
  for (const { n, x } of a.faces) {
    // Maximize n.x over the cap. The support lies at the ball's pole
    // in direction n, or on the rim when that pole was cut off.
    const c = dot(axis, n);
    const limit = r * c <= h ? r : h * c + rho * length(cross(axis, n));
    if (limit > dot(n, sub(x[0]!, origin)) + tolerance) return;
  }
  let measure: number, moment: number, slope: number;
  if (a.source.s.world.dims === 2) {
    const t = 2 * Math.asin(Math.sqrt(depth / (2 * r)));
    measure =
      r *
      r *
      (t < 0.01
        ? t ** 3 * (2 / 3 - t * t * (2 / 15 - (t * t * 4) / 315))
        : t - Math.sin(t) * Math.cos(t));
    moment = (2 * rho ** 3) / 3;
    slope = 2 * rho;
  } else {
    measure = Math.PI * depth ** 2 * (r - depth / 3);
    moment = (Math.PI * rho ** 4) / 4;
    slope = Math.PI * rho ** 2;
  }
  return {
    point: sub(origin, scale(axis, moment / measure)),
    measure,
    normal: axis,
    depth: measure / slope,
  };
}

/** Compute the intersection of a soft shell and a ball. */
export function ballIntersection(a: Shell, center: readonly number[], radius: number) {
  const d = a.source.s.world.dims;
  const origin = [...center];
  let escape = Infinity,
    axis = [0, 0, 0];
  for (const f of a.faces) {
    const depth = radius + dot(f.n, sub(f.x[0]!, origin));
    if (depth <= tolerance) return;
    if (depth < escape) {
      escape = depth;
      axis = f.n;
    }
  }
  if (escape >= 2 * radius)
    return {
      point: origin,
      normal: axis,
      depth: escape,
      measure: (d === 2 ? Math.PI : (4 * Math.PI) / 3) * radius ** d,
    };
  // Integrate fully submerged shells in their own local coordinates. A
  // large, distant ball center is a poor origin for the moment calculation.
  if (a.points.every((p) => length(sub(p, origin)) <= radius)) {
    const full = shellMoments(a);
    if (!full) return;
    return { point: full.point, normal: axis, depth: escape, measure: full.measure };
  }
  const single = cap(a, origin, axis, escape, radius);
  if (single) return single;
  // A sphere outside the solid can miss all faces at a corner, even while
  // overlapping every supporting half-space.
  if (
    escape < radius &&
    !a.faces.some((f) => nearest(f.x, origin, f.n).distance < radius - tolerance)
  )
    return;

  let measure = 0,
    area = 0,
    moment = [0, 0, 0],
    gradient = [0, 0, 0];
  for (const f of a.faces) {
    const x = f.x.map((p) => scale(sub(p, origin), 1 / radius));
    const h = dot(x[0]!, f.n);
    const patch = d === 2 ? segment(x, f.n, h) : triangle(x, f.n, h);
    area += patch.size + patch.angle;
    measure += h * patch.size + patch.angle;
    gradient = add(gradient, scale(f.n, patch.size));
    moment = add(moment, scale(patch.moment, h));
  }
  // Divergence theorem. The spherical part of the first moment needs
  // integral(x dA) there. On the unit sphere x=n and total normal flux
  // over the closed boundary vanishes, giving exactly -gradient.
  measure /= d;
  if (!(measure > 0 && measure * radius > (tolerance * area) / d)) return;
  const point = add(origin, scale(sub(moment, gradient), radius / ((d + 1) * measure)));
  // Extremely shallow multi-plane contacts can lose significant digits.
  // Keep ordinary feature contact when the candidate centroid is invalid.
  if (
    !point.every(Number.isFinite) ||
    length(sub(point, origin)) > radius + tolerance ||
    a.faces.some((f) => dot(f.n, sub(point, f.x[0]!)) > tolerance)
  )
    return;
  const slope = length(gradient);
  const regular = slope > 1e-10 * area;
  return {
    point,
    measure: measure * radius ** d,
    normal: regular ? scale(gradient, 1 / slope) : axis,
    depth: regular ? (radius * measure) / slope : escape,
  };
}
