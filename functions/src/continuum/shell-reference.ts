/** Bilinear reference surface and its local orthonormal material frame. */
import { add, cross, dot, length, scale, sub, unit } from '../collision/vector';
import { vector } from './common';
import { corners, shape, type Facet } from './shell';

type Directors = readonly (readonly number[])[];
/** Reference geometry of a shell panel. */
export interface PanelReference {
  offsets: number[][];
  edge: number[];
  a: number[][];
  b: number[][];
  d: number[][];
}

function direction(v: number[]) {
  const u = unit(v);
  if (!u || !u.every(Number.isFinite)) throw new RangeError('Invalid shell reference direction');
  return u;
}

function projected(edge: number[], normal: number[]) {
  return direction(cross(cross(normal, edge), normal));
}

/** Form a weighted sum of three-component vectors. */
export function weighted(w: number[], v: number[][]) {
  const out = [0, 0, 0];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) out[k]! += w[i]! * v[i]![k]!;
  return out;
}

/** Construct the reference frame and offsets for one shell panel. */
export function panelReference(
  e: Facet,
  points: number[][],
  directors?: Directors
): PanelReference | undefined {
  if (!e.warped && directors === undefined) return;
  if (directors !== undefined && (!Array.isArray(directors) || directors.length !== 4))
    throw new RangeError('Expected four shell directors');
  const origin = points[e.dofs[0]! / 6]!;
  const offsets = corners.map((_, i) => sub(points[e.dofs[6 * i]! / 6]!, origin));
  const edge = direction(offsets[1]!);
  const d = corners.map(([r, t], i) => {
    const { dr, ds } = shape(e, r, t);
    const normal = direction(cross(weighted(dr, offsets), weighted(ds, offsets)));
    if (!directors) return normal;
    const v = direction(vector('shell director', directors[i]));
    if (!(dot(normal, v) > 1e-8))
      throw new RangeError('Shell director must point out of the positive face');
    return v;
  });
  const a = d.map((axis) => projected(edge, axis));
  return { offsets, edge, a, b: d.map((axis, i) => cross(axis, a[i]!)), d };
}

/** Compute the tangent plane from derivatives along the two panel coordinates. */
export function tangentPlane(ref: PanelReference, dr: number[], ds: number[]) {
  const tr = weighted(dr, ref.offsets);
  const ts = weighted(ds, ref.offsets);
  const normal = direction(cross(tr, ts));
  const x = projected(ref.edge, normal);
  const y = cross(normal, x);
  return {
    xr: dot(tr, x),
    yr: dot(tr, y),
    xs: dot(ts, x),
    ys: dot(ts, y),
    jacobian: length(cross(tr, ts)),
  };
}

/** Reference geometry at one sample point of the shell. */
export interface ReferencePoint {
  /** Covariant components at the midsurface and their first thickness derivatives. */
  initial: number[];
  /** Interpolated director and its local derivatives in the tangent frame. */
  d: number[];
  dx: number[];
  dy: number[];
  /** Jacobian on the upper face of a potential cohesive interface. */
  upperArea: number;
}

/** Evaluate the reference geometry at the supplied panel coordinates. */
export function referencePoint(
  ref: PanelReference,
  n: number[],
  dx: number[],
  dy: number[],
  area: number,
  half: number
): ReferencePoint {
  const x = weighted(dx, ref.offsets),
    y = weighted(dy, ref.offsets),
    z = cross(x, y);
  const d = weighted(n, ref.d),
    du = weighted(dx, ref.d),
    dv = weighted(dy, ref.d);
  const local = (v: number[]) => [dot(x, v), dot(y, v), dot(z, v)];
  // The reference volume Jacobian is quadratic in depth. Check the
  // entire thickness at this station, including any interior minimum.
  const face = (h: number) => cross(add(x, scale(du, h)), add(y, scale(dv, h)));
  const top = face(half);
  const a = dot(z, d);
  const b = dot(cross(x, dv), d) + dot(cross(du, y), d);
  const c = dot(cross(du, dv), d);
  const h = c > 0 ? Math.max(-half, Math.min(half, -b / (2 * c))) : 0;
  if (!(Math.min(a, dot(top, d), dot(face(-half), d), a + h * (b + c * h)) > 1e-8))
    throw new RangeError('Folded shell reference thickness');
  // Accumulate exactly as in the strain evaluation to retain a stress-free
  // reference even for large membrane or bending stiffnesses.
  const product = (u: number[], v: number[]) => u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!;
  function projection(f: number[], w: number[], directions = ref.d, factor = 1, start = 0) {
    return directions.reduce((sum, v, i) => sum + w[i]! * factor * product(v, f), start);
  }
  const initial = [
    0.5 * product(x, x),
    0.5 * product(y, y),
    product(x, y),
    projection(x, dx),
    projection(y, dy),
    projection(y, dx, ref.d, 1, projection(x, dy)),
    projection(x, n, ref.b, -0.5, projection(y, n, ref.a, 0.5)),
  ];
  return { initial, d: local(d), dx: local(du), dy: local(dv), upperArea: area * length(top) };
}
