/** Geometry of an ideal cable tangent to circular pulley grooves. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { add, cross, dot, length, scale, sub, unit } from '../collision/vector';
import { scalar, vector } from '../continuum/common';

/** Radius, axis and winding direction for a cable guide. */
export interface PulleyOptions {
  /** Positive pitch radius, metres. Omit for a point guide. */
  readonly radius?: number;
  /** Local axis on a link or world axis for a fixed point. Default +Z. */
  readonly axis?: NumericInput;
  /** Viewed from the tip of the positive axis along the cable A to B. */
  readonly winding?: 'ccw' | 'cw';
}

/** Resolved geometry and winding of a pulley. */
export interface Wheel {
  planar: boolean;
  radius: number;
  axis: number[];
  winding: 'ccw' | 'cw';
}

/** Validate the guide settings and resolve a wheel for a finite radius. */
export function pulley(options: PulleyOptions, planar: boolean): Wheel | undefined {
  const { radius, axis, winding = 'ccw' } = options;
  if (radius === undefined) {
    if (axis !== undefined || options.winding !== undefined)
      throw new TypeError('guide axis and winding require a pulley radius');
    return;
  }
  if (winding !== 'ccw' && winding !== 'cw')
    throw new TypeError('expected ccw or cw pulley winding');
  const direction = axis === undefined ? [0, 0, 1] : unit(vector('pulley axis', axis));
  if (!direction?.every(Number.isFinite) || !direction.some(Boolean))
    throw new RangeError('invalid pulley axis');
  return { planar, radius: scalar('pulley radius', radius), axis: direction, winding };
}

interface Site {
  position: number[];
  velocity: number[];
  wheel: Wheel | undefined;
}

const tolerance = 1e-9;
const signed = (w: Wheel) => (w.winding === 'ccw' ? w.radius : -w.radius);
const tangentPoint = (p: Site, u: number[]) =>
  p.wheel ? sub(p.position, scale(cross(p.wheel.axis, u), signed(p.wheel))) : p.position;

/** For tangent direction u, the radial offset at a wheel is
 * -signedRadius (axis × u). Subtracting these offsets gives the
 * signed sine of the turn from centre line to tangent. */
function span(a: Site, b: Site) {
  const delta = sub(b.position, a.position);
  const wheel = a.wheel ?? b.wheel;
  if (!wheel) {
    const distance = length(delta);
    // At a collapsed span use the one-sided derivative of the length,
    // choosing the zero subgradient when both points are stationary.
    const direction =
      distance > 0 ? scale(delta, 1 / distance) : (unit(sub(b.velocity, a.velocity)) ?? [0, 0, 0]);
    return { direction, distance, start: a.position, end: b.position };
  }
  const axis = wheel.axis;
  if (wheel.planar && Math.hypot(axis[0]!, axis[1]!) > tolerance)
    throw new RangeError('planar pulley axis must align with Z');
  if (b.wheel && length(cross(axis, b.wheel.axis)) > tolerance)
    throw new RangeError('adjacent cable pulleys require parallel axes');
  const axial = dot(delta, axis);
  const planar = sub(delta, scale(axis, axial));
  const d = length(planar);
  if (Math.abs(axial) > tolerance * d) throw new RangeError('cable span outside pulley plane');
  const minimum = (a.wheel?.radius ?? 0) + (b.wheel?.radius ?? 0);
  if (!(d > minimum * (1 + tolerance)) || !Number.isFinite(d))
    throw new RangeError('insufficient cable pulley clearance');
  const ra = a.wheel ? signed(a.wheel) : 0;
  const rb = b.wheel ? signed(b.wheel) * Math.sign(dot(b.wheel.axis, axis)) : 0;
  const sin = (ra - rb) / d;
  const cos = Math.sqrt((1 - sin) * (1 + sin));
  const radial = scale(planar, 1 / d);
  const direction = add(scale(radial, cos), scale(cross(axis, radial), sin));
  return {
    direction,
    distance: d * cos,
    start: tangentPoint(a, direction),
    end: tangentPoint(b, direction),
  };
}

type Span = ReturnType<typeof span>;

/** Two nonparallel disks intersect only if their intervals along the
 * intersection line of their planes overlap. */
function overlap(a: Site, b: Site) {
  const wa = a.wheel!,
    wb = b.wheel!;
  const delta = sub(b.position, a.position);
  const reach = (wa.radius + wb.radius) * (1 + tolerance);
  if (length(delta) > reach) return false;
  const line = cross(wa.axis, wb.axis);
  const sin = length(line);
  if (sin < tolerance) return Math.abs(dot(delta, wa.axis)) < tolerance * reach;
  const ra = Math.abs(dot(delta, wb.axis)) / (sin * wa.radius);
  const rb = Math.abs(dot(delta, wa.axis)) / (sin * wb.radius);
  if (ra > 1 || rb > 1) return false;
  const extent = wa.radius * Math.sqrt(1 - ra * ra) + wb.radius * Math.sqrt(1 - rb * rb);
  return Math.abs(dot(delta, line)) <= sin * (extent + tolerance * reach);
}

/** A span that crosses another pulley would require an additional wrap. */
function cutsDisk({ start, end }: Span, centre: Site) {
  const { radius, axis } = centre.wheel!;
  const a = sub(start, centre.position),
    b = sub(end, centre.position);
  const da = dot(a, axis),
    db = dot(b, axis);
  const delta = sub(end, start);
  const epsilon = tolerance * radius;
  let t: number;
  if (Math.abs(da) <= epsilon && Math.abs(db) <= epsilon) {
    const d2 = dot(delta, delta);
    t = d2 > 0 ? Math.max(0, Math.min(1, -dot(a, delta) / d2)) : 0;
  } else {
    if ((da > epsilon && db > epsilon) || (da < -epsilon && db < -epsilon)) return false;
    t = Math.max(0, Math.min(1, da / (da - db)));
  }
  return length(add(a, scale(delta, t))) < radius - epsilon;
}

function arc(wheel: Wheel, before: Span, after: Span): PulleyArc {
  const { axis, winding, radius } = wheel;
  const incoming = before.direction,
    outgoing = after.direction;
  const sine = dot(axis, cross(incoming, outgoing)) * (winding === 'ccw' ? 1 : -1);
  const turn = Math.atan2(sine, dot(incoming, outgoing));
  if (!(Math.abs(turn) > tolerance)) throw new RangeError('ambiguous zero or full pulley wrap');
  const angle = turn < 0 ? turn + 2 * Math.PI : turn;
  return {
    axis: [...axis],
    radius,
    winding,
    entry: before.end,
    exit: after.start,
    angle,
    arcLength: angle * radius,
  };
}

/** Construct the straight spans and pulley arcs along a cable route. */
export function cablePath(points: Site[]) {
  const spans: Span[] = [];
  for (let i = 1; i < points.length; i++) spans.push(span(points[i - 1]!, points[i]!));
  const arcs = points.map((p, i) => {
    if (!p.wheel) return;
    for (let j = 0; j < i - 1; j++) {
      const other = points[j]!;
      if (other.wheel && overlap(p, other)) throw new RangeError('overlapping cable pulleys');
    }
    for (const [j, s] of spans.entries())
      if (j !== i - 1 && j !== i && cutsDisk(s, p))
        throw new RangeError('cable crosses another pulley');
    return arc(p.wheel, spans[i - 1]!, spans[i]!);
  });
  return { spans, arcs };
}
/** Geometry of the part of a cable in contact with a pulley. */
export interface PulleyArc {
  readonly axis: number[];
  readonly radius: number;
  readonly winding: 'ccw' | 'cw';
  readonly entry: number[];
  readonly exit: number[];
  readonly angle: number;
  readonly arcLength: number;
}

/** Reject a centre chord passing through an attached disk even when
 * both endpoints are valid. Subdivide rapid turns and direction changes. */
export function checkWrapStep(
  start: { points: Site[]; arcs: (PulleyArc | undefined)[] },
  end: { points: Site[]; arcs: (PulleyArc | undefined)[] }
) {
  for (const [i, arc] of start.arcs.entries()) {
    if (!arc) continue;
    if (Math.abs(arc.angle - end.arcs[i]!.angle) > Math.PI)
      throw new RangeError('cable wrap branch changed within one step');
    for (const j of [i - 1, i + 1]) {
      const relative = (points: Site[]) => sub(points[j]!.position, points[i]!.position);
      const x = relative(start.points),
        delta = sub(relative(end.points), x);
      const d2 = dot(delta, delta);
      if (d2 === 0) continue;
      const t = -dot(x, delta) / d2;
      const minimum = arc.radius + (start.points[j]!.wheel?.radius ?? 0);
      if (t > 0 && t < 1 && length(add(x, scale(delta, t))) <= minimum * (1 + tolerance))
        throw new RangeError('insufficient pulley clearance during step');
    }
  }
}
