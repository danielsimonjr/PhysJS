// Point-to-triangle constraint with an optional material offset along the
// current normal. The positional and geometric parts use the same variation.
import { fields, finite, scalar } from './common';
import { readValue } from '../world/validate';
import { InvalidDeformation } from './nonlinear';
import type { SpatialState, SpatialConstraints } from './spatial-system';
import type { SpatialBeam, SparseSpatialBeam } from './spatial-beam';
import type { SpatialShell, SparseSpatialShell } from './spatial-shell';

type V = number[];
type Model = SpatialBeam | SparseSpatialBeam | SpatialShell | SparseSpatialShell;
const xyz = [0, 1, 2];
const unit = xyz.map((i) => xyz.map((j) => (i === j ? 1 : 0)));
const origin = [0, 0, 0];
const add = (a: V, b: V) => a.map((x, k) => x + b[k]!);
const sub = (a: V, b: V) => a.map((x, k) => x - b[k]!);
const times = (v: V, a: number) => v.map((x) => x * a);
const dot = (a: V, b: V) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const cross = (a: V, b: V) =>
  xyz.map((i) => a[(i + 1) % 3]! * b[(i + 2) % 3]! - a[(i + 2) % 3]! * b[(i + 1) % 3]!);
const norm = (x: V) => Math.hypot(...x);
const triple = (v: Float64Array, n: number) => Array.from(v.subarray(n * 3, n * 3 + 3));

/** Tie a point node to three moving corner nodes. Rotations remain free. */
export interface SpatialFaceTie {
  /** Point node. */
  readonly node: number;
  /** Ordered triangle indices, with normal (B-A) × (C-A). */
  readonly face: readonly number[];
  /** Three nonnegative barycentric weights summing to one. Defaults to
   * the reference projection of the point onto the triangle. */
  readonly weights?: readonly number[];
  /** Signed normal offset in m. Defaults to the point's reference height. */
  readonly offset?: number;
}
interface Tie {
  readonly nodes: readonly number[];
  readonly weights: readonly number[];
  readonly offset: number;
  readonly area2: number;
}
export interface SpatialFaceTies {
  readonly ties: readonly Tie[];
  /** XYZ forces on point nodes in world N. */
  readonly multipliers: Float64Array;
}
export interface SpatialFaceTieResult {
  readonly node: number;
  readonly face: readonly number[];
  readonly position: V;
  readonly target: V;
  readonly normal: V;
  readonly gap: V;
  readonly weights: readonly number[];
  readonly offset: number;
  readonly force: V;
  readonly reactions: V[];
}

function geometry(a: V, b: V, scale = 0) {
  const c = cross(a, b),
    area = norm(c);
  if (!(area > 1e-12 * Math.max(scale, norm(a) * norm(b))) || !Number.isFinite(area))
    throw new InvalidDeformation('Degenerate face tie triangle');
  return { area, n: times(c, 1 / area) };
}

export function faceTies(s: SpatialState, inputs: readonly SpatialFaceTie[]) {
  if (!Array.isArray(inputs)) throw new TypeError('Expected face tie array');
  if (!inputs.length) return {};
  const count = s.rest.length / 3;
  const ties = Array.from(inputs, (f: SpatialFaceTie): Tie => {
    fields('face tie', f, ['node', 'face', 'weights', 'offset']);
    const face = readValue('face tie corners', f.face, { components: 3, rule: 'finite' });
    const nodes = [f.node, ...face];
    if (
      new Set(nodes).size !== 4 ||
      nodes.some((n) => !Number.isSafeInteger(n) || n < 0 || n >= count)
    )
      throw new RangeError('Expected four distinct nodes for a face tie');
    const anchor = triple(s.rest, face[0]!);
    const relative = (k: number) => sub(triple(s.rest, k), anchor);
    const a = relative(face[1]!),
      b = relative(face[2]!),
      r = relative(f.node);
    const { area, n } = geometry(a, b);
    const u = dot(cross(r, b), n) / area,
      v = dot(cross(a, r), n) / area;
    const w =
      f.weights === undefined
        ? [1 - u - v, u, v]
        : readValue('face tie weights', f.weights, { components: 3, rule: 'finite' });
    if (
      w.some((x) => !Number.isFinite(x) || x < -1e-12) ||
      Math.abs(w[0]! + w[1]! + w[2]! - 1) > 1e-12
    )
      throw new RangeError('Expected face tie projection within triangle and unit weight sum');
    const weights = w.map((x) => Math.max(0, x)),
      total = weights.reduce((a, b) => a + b, 0);
    const offset = scalar(
      'face tie offset',
      f.offset === undefined ? dot(n, r) : f.offset,
      'finite'
    );
    return { nodes, weights: times(weights, 1 / total), offset, area2: area };
  });
  return { faceState: { ties, multipliers: new Float64Array(3 * ties.length) } };
}

function state(s: SpatialState, f: Tie, u: Float64Array) {
  const anchor = f.nodes[1]!;
  const X = triple(s.rest, anchor),
    dx = triple(u, anchor);
  const point = (j: number) => {
    const k = f.nodes[j]!;
    return add(sub(triple(s.rest, k), X), sub(triple(u, k), dx));
  };
  const a = point(2),
    b = point(3),
    r = point(0);
  const { area, n } = geometry(a, b, f.area2);
  const y = add(add(times(a, f.weights[1]!), times(b, f.weights[2]!)), times(n, f.offset));
  const P = (v: V) => sub(v, times(n, dot(v, n)));
  const columns = f.nodes.flatMap((node, i) =>
    unit.map((e, j) => {
      const da = times(e, i === 2 ? 1 : i === 1 ? -1 : 0);
      const db = times(e, i === 3 ? 1 : i === 1 ? -1 : 0);
      const c = add(cross(da, b), cross(a, db)),
        dn = times(P(c), 1 / area);
      const gradient = sub(times(e, i === 0 ? 1 : -f.weights[i - 1]!), times(dn, f.offset));
      return { index: node * 6 + j, i, j, gradient, da, db, dn, ratio: dot(n, c) / area };
    })
  );
  function second(x: (typeof columns)[number], z: (typeof columns)[number]) {
    const mixed = times(P(add(cross(x.da, z.db), cross(z.da, x.db))), 1 / area);
    return sub(
      sub(mixed, add(times(x.dn, z.ratio), times(z.dn, x.ratio))),
      times(n, dot(x.dn, z.dn))
    );
  }
  return {
    n,
    gap: sub(r, y),
    position: add(add(X, dx), r),
    target: add(add(X, dx), y),
    columns,
    second,
  };
}

export function validateFaceTies(s: SpatialState, data: SpatialFaceTies, u: Float64Array) {
  for (const f of data.ties) state(s, f, u);
}

/** Get the force on the point and the three equivalent forces on its triangle. */
export function spatialFaceTie(s: Model, i: number): SpatialFaceTieResult {
  const data = s.faceState,
    f = data?.ties[i];
  if (!Number.isSafeInteger(i) || !data || !f) throw new RangeError('Invalid face tie index');
  const { n: normal, gap, position, target, columns } = state(s, f, s.displacement);
  const force = triple(data.multipliers, i);
  const reactions = xyz.map(() => origin.slice());
  for (const col of columns) if (col.i) reactions[col.i - 1]![col.j] = dot(col.gradient, force);
  return {
    node: f.nodes[0]!,
    face: f.nodes.slice(1),
    position,
    target,
    normal,
    gap,
    weights: f.weights.slice(),
    offset: f.offset,
    force,
    reactions,
  };
}

export function faceLaw(s: SpatialState, data: SpatialFaceTies): SpatialConstraints {
  finite(data.multipliers);
  return {
    multipliers: data.multipliers,
    residual(u, _base, _velocity, _end, h, lambda, _q, _baseQ, _motion, internal, add) {
      const result: number[] = [];
      for (const [k, f] of data.ties.entries()) {
        const { gap, columns, second } = state(s, f, u);
        const force = triple(lambda, k),
          row = internal.length + 3 * k;
        const scale = h ? Math.max(1, ...f.nodes.map((i) => s.mass[6 * i]! / (h * h))) : 1;
        result.push(...times(gap, -scale));
        for (const x of columns) {
          internal[x.index]! -= dot(force, x.gradient);
          for (const j of xyz) {
            add(x.index, row + j, -x.gradient[j]!);
            add(row + j, x.index, -scale * x.gradient[j]!);
          }
          if (f.offset && x.i)
            for (const z of columns)
              if (z.i) add(x.index, z.index, f.offset * dot(force, second(x, z)));
        }
      }
      return result;
    },
  };
}

// Each constraint family numbers its multipliers immediately after the
// nodal DOFs. Reindex only those extra rows and columns on mixed models.
export function joinedSupports(a?: SpatialConstraints, b?: SpatialConstraints) {
  if (!a || !b) return a || b ? { constraints: (a ?? b)! } : {};
  const cut = a.multipliers.length;
  const multipliers = new Float64Array(cut + b.multipliers.length);
  multipliers.set(a.multipliers);
  multipliers.set(b.multipliers, cut);
  const constraints: SpatialConstraints = {
    multipliers,
    residual(u, base, velocity, end, h, lambda, q, baseQ, motion, internal, add) {
      const index = (i: number) => (i < internal.length ? i : i + cut);
      const first = a.residual(
        u,
        base,
        velocity,
        end,
        h,
        lambda.subarray(0, cut),
        q,
        baseQ,
        motion,
        internal,
        add
      );
      const second = b.residual(
        u,
        base,
        velocity,
        end,
        h,
        lambda.subarray(cut),
        q,
        baseQ,
        motion,
        internal,
        (i, j, v) => add(index(i), index(j), v)
      );
      return first.concat(second);
    },
  };
  return {
    constraints,
    commit() {
      a.multipliers.set(multipliers.subarray(0, cut));
      b.multipliers.set(multipliers.subarray(cut));
    },
  };
}
