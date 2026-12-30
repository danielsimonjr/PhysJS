/** Integrate exact transverse intersections along the collider's local Y axis. */
import {
  COLLISION_DEFAULTS,
  type Capsule2dShape,
  type CapsuleShape,
  type ConeShape,
  type CylinderShape,
} from '@danielsimonjr/physjs-core';
import {
  directionToLocal,
  directionToWorld,
  pointToLocal,
  pointToWorld,
  type Pose,
} from '../collision/pose';
import { dot, length, scale } from '../collision/vector';
import { diskEdge } from './soft-ball-overlap';
import { shellMoments, type Shell } from './soft-overlap';

type AxialShape = CapsuleShape | Capsule2dShape | CylinderShape | ConeShape;
const { tolerance } = COLLISION_DEFAULTS;
interface Profile {
  lo: number;
  hi: number;
  center: number;
  slope: number;
  round: boolean;
}

interface Plane {
  n: number[];
  h: number;
  radial: number;
  points: number[][];
}

// Coordinates are in units of radius. On each interval the section radius
// is either 1 + slope*(y-center) or sqrt(1-(y-center)^2).
function profiles(shape: AxialShape, h: number): Profile[] {
  const straight = { lo: -h, hi: h, center: 0, slope: 0, round: false };
  if (shape.type === 'cone')
    return [{ lo: -0.5 * h, hi: 1.5 * h, center: -0.5 * h, slope: -0.5 / h, round: false }];
  if (shape.type === 'cylinder') return [straight];
  return [
    { lo: -h - 1, hi: -h, center: -h, slope: 0, round: true },
    straight,
    { lo: h, hi: h + 1, center: h, slope: 0, round: true },
  ];
}

// Every section topology change is a vertex, an edge crossing the curved
// boundary or a supporting line tangent to its circular section. Solving for
// those heights prevents a narrow overlap from falling between quadrature nodes.
function events(faces: Plane[], profile: Profile, lo: number, hi: number) {
  const cuts = new Set([lo, hi]);
  function roots(y: number, dy: number, x: number, dx: number, z: number, dz: number, s: number) {
    if (!dy) return;
    const { center, slope, round } = profile;
    const r = s * (round ? y - center : 1 + slope * (y - center));
    const dr = s * (round ? dy : slope * dy);
    const sign = round ? 1 : -1;
    const a = dx * dx + dz * dz + sign * dr * dr;
    const b = x * dx + z * dz + sign * r * dr;
    const c = x * x + z * z + sign * r * r - (round ? s * s : 0);
    const disc = b * b - a * c;
    if (disc < 0) return;
    const q = -b - (b >= 0 ? 1 : -1) * Math.sqrt(disc);
    const ts = a === 0 ? (b === 0 ? [] : [-c / (2 * b)]) : q === 0 ? [-b / a] : [q / a, c / q];
    for (const t of ts)
      if (t > 0 && t < 1) {
        const at = y + t * dy;
        if (at > lo && at < hi) cuts.add(at);
      }
  }
  for (const { points, n, h, radial } of faces) {
    if (points.length === 3 && radial > 0)
      roots(lo, hi - lo, h - lo * n[1]!, -(hi - lo) * n[1]!, 0, 0, radial);
    for (let i = 0; i < points.length; i++) {
      const a = points[i]!,
        b = points[(i + 1) % points.length]!;
      if (a[1]! > lo && a[1]! < hi) cuts.add(a[1]!);
      if (a[1]! < b[1]! && b[1]! > lo && a[1]! < hi)
        roots(a[1]!, b[1]! - a[1]!, a[0]!, b[0]! - a[0]!, a[2]!, b[2]! - a[2]!, 1);
    }
  }
  return [...cuts].sort((a, b) => a - b);
}

function interval(faces: Plane[], y: number, r: number) {
  let lo = Infinity,
    hi = -Infinity;
  for (const f of faces) {
    const a = f.points[0]!,
      b = f.points[1]!;
    if (y < Math.min(a[1]!, b[1]!) || y >= Math.max(a[1]!, b[1]!)) continue;
    const x = a[0]! + (b[0]! - a[0]!) * ((y - a[1]!) / (b[1]! - a[1]!));
    lo = Math.min(lo, x);
    hi = Math.max(hi, x);
  }
  const lower = Math.max(-r, lo),
    upper = Math.min(r, hi);
  const area = upper - lower;
  if (area <= 0) return [0, 0, 0, 0, 0, 0];
  // A side coincident with the straight wall contributes the mean of the
  // one-sided derivatives. This avoids bias for equal-width sections.
  const weight = (x: number) => (Math.abs(x - r) < 1e-13 ? 0.5 : x < r ? 1 : 0);
  const left = weight(-lo),
    right = weight(hi);
  return [area, (area * (lower + upper)) / 2, 0, right - left, 0, 2 - left - right];
}

// Each cut triangle supplies one oriented edge of a convex XZ section.
// Integrate V, X and Z moments, the two transverse translation derivatives
// and the derivative with respect to changing radius (exposed arc length).
function disk(faces: Plane[], y: number, r: number, fromAbove = true) {
  let area = 0,
    mx = 0,
    mz = 0,
    gx = 0,
    gz = 0,
    arc = 0;
  const side = (v: number) => (fromAbove ? v > y : v >= y);
  for (const { points, n, radial } of faces) {
    if (!radial) continue;
    const nx = n[0]! / radial,
      nz = n[2]! / radial;
    let u: number | undefined;
    for (let i = 0; i < 3; i++) {
      const a = points[i]!,
        b = points[(i + 1) % 3]!;
      if (side(a[1]!) === side(b[1]!)) continue;
      const t = (y - a[1]!) / (b[1]! - a[1]!);
      const x = a[0]! + (b[0]! - a[0]!) * t,
        z = a[2]! + (b[2]! - a[2]!) * t;
      const v = nx * z - nz * x;
      if (u === undefined) {
        u = v;
        continue;
      }
      // Measure in the slice. Dividing the original plane equation by
      // radial would lose accuracy on nearly horizontal faces.
      const offset = nx * x + nz * z;
      const { size, midpoint, angle } = diskEdge(offset, u, v, r);
      const distance = offset * offset - r * r;
      area += offset * size + r * r * angle;
      mx += size * (nx * distance - nz * offset * midpoint);
      mz += size * (nz * distance + nx * offset * midpoint);
      gx += size * nx;
      gz += size * nz;
      arc += r * angle;
      break;
    }
  }
  if (area <= 128 * Number.EPSILON * r * r) return [0, 0, 0, 0, 0, 0];
  return [area / 2, mx / 3, mz / 3, gx, gz, arc];
}

// Embedded Gauss 7 / Kronrod 15 pair. A sine map flattens square-root
// endpoints; the spherical caps additionally use latitude as the parameter.
const rule = [
  [0, 0.20948214108472782, 0.4179591836734694],
  [0.20778495500789848, 0.2044329400752989, 0],
  [0.4058451513773972, 0.19035057806478542, 0.3818300505051189],
  [0.5860872354676911, 0.1690047266392679, 0],
  [0.7415311855993945, 0.14065325971552592, 0.27970539148927664],
  [0.8648644233597691, 0.10479001032225017, 0],
  [0.9491079123427585, 0.06309209262997854, 0.1294849661688697],
  [0.9914553711208126, 0.022935322010529224, 0],
] as const;

function integrate(profile: Profile, lo: number, hi: number, faces: Plane[], out: number[]) {
  const { center, slope, round } = profile;
  const parameter = (y: number) => (round ? Math.asin(Math.max(-1, Math.min(1, y - center))) : y);
  const first = parameter(lo),
    last = parameter(hi);
  const span = (last - first) / 2;
  const section = faces[0]!.points.length === 2 ? interval : disk;
  function sample(t: number) {
    const s = (Math.PI * t) / 2,
      phase = first + span * (1 + Math.sin(s));
    const jac = ((span * Math.PI) / 2) * Math.cos(s);
    const y = round ? center + Math.sin(phase) : phase;
    const r = round ? Math.cos(phase) : 1 + slope * (phase - center);
    const dy = round ? jac * r : jac;
    const dr = round ? -jac * Math.sin(phase) : jac * slope;
    const [area, mx, mz, gx, gz, arc] = section(faces, y, r);
    // On the curved wall the Y derivative is the exposed arc times dr.
    return [area! * dy, mx! * dy, area! * y * dy, mz! * dy, gx! * dy, arc! * dr, gz! * dy];
  }
  function bisect(mid: number, half: number, depth: number): boolean {
    const g = out.map(() => 0),
      k = out.map(() => 0);
    for (const [node, wk, wg] of rule) {
      const left = sample(mid - half * node),
        right = node ? sample(mid + half * node) : undefined;
      for (let j = 0; j < k.length; j++) {
        const sum = left[j]! + (right?.[j] ?? 0);
        k[j]! += wk * sum;
        g[j]! += wg * sum;
      }
    }
    const error = k.some((v, i) => Math.abs(v - g[i]!) > 2e-10 * (Math.abs(v) + span));
    if (error) {
      if (depth >= 10) return false;
      return (
        bisect(mid - half / 2, half / 2, depth + 1) && bisect(mid + half / 2, half / 2, depth + 1)
      );
    }
    for (let i = 0; i < out.length; i++) out[i]! += half * k[i]!;
    return true;
  }
  return bisect(0, 1, 0);
}

/** Signed distance into an axial collider, positive inside. The meridian
 * includes the caps and rim. The symmetry axis is not a boundary. */
export function axialDepth(point: number[], shape: AxialShape, pose: Pose) {
  const p = pointToLocal(pose, point);
  const r = shape.radius,
    h = shape.halfHeight;
  const rho = Math.hypot(p[0]!, p[2] ?? 0),
    y = p[1]!;
  const radial = rho - r,
    end = Math.abs(y) - h;
  if (shape.type === 'cylinder') {
    if (radial > 0 && end > 0) return -Math.hypot(radial, end);
    return -Math.max(radial, end);
  }
  if (shape.type !== 'cone') return r - Math.hypot(rho, Math.max(end, 0));
  // The pose is at the center of mass, one quarter of the height
  // from the base. Project onto the finite generator from rim to tip.
  const height = 2 * h,
    aboveBase = y + h / 2;
  const t = Math.min(1, Math.max(0, (height * aboveBase - r * radial) / (r * r + height * height)));
  const side = Math.hypot(radial + t * r, aboveBase - t * height);
  const base = Math.hypot(Math.max(radial, 0), aboveBase);
  const inside = aboveBase >= 0 && height * radial + r * aboveBase <= 0;
  return (inside ? 1 : -1) * Math.min(side, base);
}

/** Compute the intersection of a soft shell and an axial shape. */
export function axialIntersection(shell: Shell, shape: AxialShape, pose: Pose) {
  const r = shape.radius,
    h = shape.halfHeight / r;
  const dim = shell.source.s.world.dims;
  const capsule = shape.type === 'capsule' || shape.type === 'capsule2d';
  const cone = shape.type === 'cone';
  const profilesByY = profiles(shape, h);
  const support = (ny: number, radial: number) =>
    capsule
      ? 1 + h * Math.abs(ny)
      : cone
        ? Math.max(radial - 0.5 * h * ny, 1.5 * h * ny)
        : radial + h * Math.abs(ny);
  let escape = Infinity,
    axis = [0, 0, 0],
    inside = true;
  let min = Infinity,
    max = -Infinity;
  const faces: Plane[] = [];
  for (const f of shell.faces) {
    const n = directionToLocal(pose, f.n);
    const points = f.x.map((p) => scale(pointToLocal(pose, p), 1 / r));
    const radial = Math.hypot(n[0]!, n[2]!);
    const offset = dot(n, points[0]!);
    const depth = offset + support(-n[1]!, radial);
    if (depth * r <= tolerance) return;
    if (depth < escape) {
      escape = depth;
      axis = f.n;
    }
    if (offset < support(n[1]!, radial)) inside = false;
    faces.push({ n, h: offset, radial, points });
    for (const p of points) {
      min = Math.min(min, p[1]!);
      max = Math.max(max, p[1]!);
    }
  }
  if (inside) {
    const measure =
      dim === 2 ? Math.PI + 4 * h : Math.PI * ((2 * h) / (cone ? 3 : 1) + (capsule ? 4 / 3 : 0));
    return {
      point: [...pose.position],
      normal: axis,
      depth: escape * r,
      measure: measure * r ** dim,
    };
  }
  function contains(p: number[], margin = 0) {
    const radial = Math.hypot(p[0]!, p[2]!),
      y = p[1]!;
    if (capsule) return Math.hypot(radial, Math.max(0, Math.abs(y) - h)) <= 1 + margin;
    if (cone)
      return (
        y >= -0.5 * h - margin && 2 * h * radial + y <= 1.5 * h + margin * Math.hypot(1, 2 * h)
      );
    return Math.abs(y) <= h + margin && radial <= 1 + margin;
  }
  if (faces.every((f) => f.points.every((p) => contains(p)))) {
    const full = shellMoments(shell);
    if (!full) return;
    return { point: full.point, normal: axis, depth: escape * r, measure: full.measure };
  }
  const total = [0, 0, 0, 0, 0, 0, 0];
  for (const profile of profilesByY) {
    const lo = Math.max(min, profile.lo),
      hi = Math.min(max, profile.hi);
    if (!(hi > lo)) continue;
    const cuts = events(faces, profile, lo, hi);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1]!,
        b = cuts[i]!;
      if (b - a <= 128 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b))) continue;
      if (!integrate(profile, a, b, faces, total)) return;
    }
  }
  // The base and lid provide the Y derivative missing from the side wall.
  // At a coincident planar boundary average the two one-sided limits.
  if (!capsule) {
    const cap = (y: number) => (disk(faces, y, 1, true)[0]! + disk(faces, y, 1, false)[0]!) / 2;
    total[5]! += cap(profilesByY[0]!.lo) - (cone ? 0 : cap(h));
  }
  const measure = total[0]!;
  if (!(measure > 0) || !total.every(Number.isFinite)) return;
  const local = total.slice(1, 4).map((x) => x / measure);
  if (!contains(local, tolerance / r) || faces.some((f) => r * (dot(f.n, local) - f.h) > tolerance))
    return;
  const gradient = total.slice(4),
    slope = length(gradient);
  const regular = slope > 1e-9 * measure ** ((dim - 1) / dim);
  const depth = r * (regular ? measure / slope : escape);
  if (depth <= tolerance) return;
  return {
    point: pointToWorld(pose, scale(local, r)),
    measure: measure * r ** dim,
    normal: regular ? directionToWorld(pose, scale(gradient, 1 / slope)) : axis,
    depth,
  };
}
