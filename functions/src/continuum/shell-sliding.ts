/** Finite sliding of released shell faces. Contact uses a material point
 * on the bottom of the upper ply and the current top of a lower panel. */
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import { fields, scalar } from './common';
import { InvalidDeformation } from './nonlinear';
import { corners } from './shell';
import type { CohesiveLaw, CohesivePoint, Panel } from './cohesive';
import type { SpatialAdd } from './spatial-linear';

/** Finite sliding contact after complete local decohesion. */
export interface ShellSliding {
  /** Coulomb coefficient. Zero selects frictionless sliding. */
  readonly friction: number;
  /** Retain elastic traction across increments (default), or use only
   * the latest relative displacement, as in Chrono 10 SMC OneStep. */
  readonly memory?: 'elastic' | 'one-step';
  /** Other top faces onto which a released point may slide, by panel index. */
  readonly neighbors?: readonly number[];
}

/** Projection and dry friction at a released upper material point. */
export interface ShellSlidingPoint {
  /** Current lower panel and its natural coordinates. No panel outside the selected faces. */
  readonly panel: number | null;
  readonly coordinates?: number[];
  readonly state: 'outside' | 'open' | 'smooth' | 'stick' | 'slip';
  /** Cumulative friction loss per reference area in J/m², including the trial. */
  readonly frictionDissipation: number;
}

export interface SlidingBase {
  rest: Float64Array;
  displacement: Float64Array;
  rotation: Float64Array;
  slidingHistory: Float64Array;
}

/** Check the explicit search surface and copy it into the material model. */
export function readSliding(input: ShellSliding, lower: number, upper: number, panels: Panel[]) {
  fields('sliding', input, ['friction', 'neighbors', 'memory']);
  const { memory = 'elastic' } = input;
  if (memory !== 'elastic' && memory !== 'one-step') throw new RangeError('Invalid sliding memory');
  const friction = scalar('friction', input.friction, 'nonNegative');
  const ids = new Set([lower]);
  if (input.neighbors === undefined) return { friction, memory };
  if (!Array.isArray(input.neighbors)) throw new TypeError('Expected sliding neighbor indices');
  const neighbors = Array.from(input.neighbors, (id: number) => {
    if (!Number.isInteger(id) || id < 0 || id >= panels.length || id === upper || ids.has(id))
      throw new RangeError('Invalid sliding neighbor');
    ids.add(id);
    return id;
  });
  return { friction, memory, neighbors };
}

const xyz = [0, 1, 2];
type V = number[];
function dot(x: V, y: V) {
  return x[0]! * y[0]! + x[1]! * y[1]! + x[2]! * y[2]!;
}
function cross(x: V, y: V) {
  return [
    x[1]! * y[2]! - x[2]! * y[1]!,
    x[2]! * y[0]! - x[0]! * y[2]!,
    x[0]! * y[1]! - x[1]! * y[0]!,
  ];
}
const sub = (x: V, y: V) => xyz.map((k) => x[k]! - y[k]!);
const weighted = (v: V[], w: V) => xyz.map((k) => v.reduce((sum, x, i) => sum + x[k]! * w[i]!, 0));
const rs = corners.map(([i, j]) => (i * j) / 4);

// Project p onto a current bilinear patch. The stationarity equations are
// q_r · (p−q) = q_s · (p−q) = 0. A minimum requires positive local Hessian.
function project(p: V, x: V[], up: V, extrapolate = false) {
  let r = 0,
    s = 0;
  const mixed = weighted(x, rs);
  for (let it = 0; it < 20; it++) {
    const n = corners.map(([i, j]) => ((1 + r * i) * (1 + s * j)) / 4);
    const nr = corners.map(([i, j]) => (i * (1 + s * j)) / 4);
    const ns = corners.map(([i, j]) => (j * (1 + r * i)) / 4);
    const a = weighted(x, nr),
      b = weighted(x, ns),
      g = sub(p, weighted(x, n));
    const aa = dot(a, a),
      bb = dot(b, b),
      h = dot(a, b) - dot(g, mixed);
    const det = aa * bb - h * h;
    if (!(det > 1e-14 * aa * bb)) return;
    const f = dot(a, g),
      l = dot(b, g);
    const dr = (bb * f - h * l) / det,
      ds = (aa * l - h * f) / det;
    if (Math.max(Math.abs(dr), Math.abs(ds)) <= 1e-12) {
      if (!extrapolate && (Math.abs(r) > 1 + 1e-11 || Math.abs(s) > 1 + 1e-11)) return;
      const normal = cross(a, b),
        size = Math.hypot(...normal);
      if (!(size > 0 && dot(normal, up) > 1e-10 * size)) return;
      return { r, s, n, nr, ns, a, b, g, aa, bb, h, det, distance: dot(normal, g) / size };
    }
    r += dr;
    s += ds;
    if (!Number.isFinite(r + s) || Math.abs(r) > 8 || Math.abs(s) > 8) return;
  }
  return;
}
type Foot = NonNullable<ReturnType<typeof project>>;

// First derivatives with respect to 15 Cartesian coordinates, the upper
// point followed by the four lower face corners. Entry zero is the value.
type D = Float64Array;
type Vector = D[];
function constant(x: number, i = 0) {
  const d = new Float64Array(16);
  d[0] = x;
  if (i) d[i] = 1;
  return d;
}
function combine(x: D, a: number, y: D, b: number) {
  const d = new Float64Array(16);
  for (let i = 0; i < 16; i++) d[i] = x[i]! * a + y[i]! * b;
  return d;
}
const plus = (x: D, y: D) => combine(x, 1, y, 1);
const minus = (x: D, y: D) => combine(x, 1, y, -1);
function product(x: D, y: D) {
  const d = combine(x, y[0]!, y, x[0]!);
  d[0] = x[0]! * y[0]!;
  return d;
}
function power(x: D, a: number) {
  const y = x[0]! ** a;
  if (!Number.isFinite(y)) throw new InvalidDeformation('Singular sliding surface');
  const d = x.map((v) => (v * a * y) / x[0]!);
  d[0] = y;
  return d;
}
const vec = (x: V, slot?: number) =>
  x.map((v, i) => constant(v, slot === undefined ? 0 : 1 + slot * 3 + i));
const value = (x: Vector) => x.map((d) => d[0]!);
const mul = (x: Vector, f: D) => x.map((q) => product(q, f));
const add = (x: Vector, y: Vector) => x.map((v, i) => plus(v, y[i]!));
const diff = (x: Vector, y: Vector) => x.map((v, i) => minus(v, y[i]!));
const inner = (x: Vector, y: Vector) => x.map((v, i) => product(v, y[i]!)).reduce(plus);
function perp(x: Vector, y: Vector) {
  return xyz.map((k) => {
    const i = (k + 1) % 3,
      j = (k + 2) % 3;
    return minus(product(x[i]!, y[j]!), product(x[j]!, y[i]!));
  });
}
const unit = (x: Vector) => mul(x, power(inner(x, x), -0.5));
const blend = (x: Vector[], n: D[]) => x.map((v, i) => mul(v, n[i]!)).reduce(add);
function interpolation(hit: Foot) {
  const { aa, bb, h, det } = hit,
    r = constant(hit.r),
    s = constant(hit.s);
  // Implicit differentiation of the projection. Include the change of
  // both surface tangents at fixed coordinates in the right hand side.
  for (let i = 0; i < 15; i++) {
    const a = Math.floor(i / 3) - 1,
      k = i % 3;
    const f = a < 0 ? hit.a[k]! : hit.nr[a]! * hit.g[k]! - hit.n[a]! * hit.a[k]!;
    const g = a < 0 ? hit.b[k]! : hit.ns[a]! * hit.g[k]! - hit.n[a]! * hit.b[k]!;
    r[i + 1] = (bb * f - h * g) / det;
    s[i + 1] = (aa * g - h * f) / det;
  }
  const nr = corners.map(([i], a) => combine(constant(i), 0.25, s, rs[a]!));
  const ns = corners.map(([, j], a) => combine(constant(j), 0.25, r, rs[a]!));
  const n = corners.map(([i], a) => product(plus(constant(i), r), nr[a]!));
  return { n, nr, ns, r, s };
}
function frame(x: Vector[], shape: ReturnType<typeof interpolation>) {
  const a = blend(x, shape.nr),
    b = blend(x, shape.ns),
    n = unit(perp(a, b));
  const t = unit(a);
  return { q: blend(x, shape.n), a, b, n, t, v: perp(n, t) };
}

interface Face {
  panel: Panel;
  x: V[];
  previous: V[];
  arms: V[];
}
function face(
  base: SlidingBase,
  panel: Panel,
  directors: V[],
  u: Float64Array,
  sign: number,
  origin: number
): Face {
  const h = -sign * panel.section.layers[0]!.bottom;
  const arms = directors.map((d) => d.map((v) => v * h));
  const position = (i: number, w: Float64Array, arm: V) =>
    xyz.map(
      (k) =>
        base.rest[3 * i + k]! -
        base.rest[3 * origin + k]! +
        (w[3 * i + k]! - w[3 * origin + k]!) +
        arm[k]!
    );
  const x = panel.nodes.map((i, a) => position(i, u, arms[a]!));
  const previous = panel.nodes.map((i, a) => {
    const q = Array.from(base.rotation.subarray(4 * i, 4 * i + 4));
    const d = quaternionRotate(q, panel.reference?.d[a] ?? panel.section.z);
    return position(
      i,
      base.displacement,
      d.map((v) => h * v)
    );
  });
  return { panel, x, previous, arms };
}

// Chain the 15-variable derivative through translations and current
// director offsets. The additional moment derivative is (δθ × arm) × f.
function scatter(
  upper: Face,
  weights: V,
  lower: Face,
  forces: Vector[],
  area: number,
  internal: Float64Array,
  entry: SpatialAdd
) {
  const cols: { index: number; slot: number; dir: V }[] = [];
  for (const side of [upper, lower]) {
    for (const [a, node] of side.panel.nodes.entries()) {
      const arm = side.arms[a]!,
        w = side === upper ? weights[a]! : 1;
      const slot = side === upper ? 0 : a + 1;
      const f = value(forces[slot]!).map((v) => v * w * area);
      const m = cross(arm, f),
        proj = dot(arm, f);
      for (const k of xyz) {
        const i = 6 * node + k,
          axis = xyz.map((j) => (j === k ? w : 0));
        internal[i]! += f[k]!;
        internal[i + 3]! += m[k]!;
        cols.push({ index: i, slot, dir: axis }, { index: i + 3, slot, dir: cross(axis, arm) });
        for (const l of xyz) entry(i + 3, 6 * node + 3 + l, arm[k]! * f[l]! - (k === l ? proj : 0));
      }
    }
  }
  for (const row of cols) {
    const f = forces[row.slot]!;
    for (const col of cols) {
      let v = 0;
      for (let i = 0; i < 3; i++)
        if (row.dir[i])
          for (let j = 0; j < 3; j++)
            if (col.dir[j]) v += row.dir[i]! * f[i]![1 + 3 * col.slot + j]! * col.dir[j]!;
      if (v !== 0) entry(row.index, col.index, area * v);
    }
  }
}

/** Assemble a released point and report trial state without modifying history. */
export function slidingPoint(
  law: CohesiveLaw,
  panels: readonly Panel[],
  directors: V[][],
  base: SlidingBase,
  u: Float64Array,
  id: number,
  weights: V,
  area: number,
  peak: number,
  newlyFailed: boolean,
  internal: Float64Array,
  entry: SpatialAdd
): CohesivePoint {
  const opt = law.sliding!,
    kn = law.normalStiffness,
    kt = law.shearStiffness;
  const oneStep = opt.memory === 'one-step';
  const old = oneStep ? [0, 0, 0] : Array.from(base.slidingHistory.subarray(4 * id, 4 * id + 3));
  const loss = base.slidingHistory[4 * id + 3]!;
  const origin = panels[law.upper]!.nodes[0]!;
  const surface = (i: number, sign: number) =>
    face(base, panels[i]!, directors[i]!, u, sign, origin);
  const upper = surface(law.upper, -1);
  const p = weighted(upper.x, weights),
    up = weighted(directors[law.upper]!, weights);
  let selected: { panel: number; lower: Face; hit: Foot } | undefined;
  for (const panel of [law.lower, ...(opt.neighbors ?? [])]) {
    const lower = surface(panel, 1);
    const hit = project(p, lower.x, up);
    if (hit && (!selected || Math.abs(hit.distance) < Math.abs(selected.hit.distance)))
      selected = { panel, lower, hit };
  }
  const zero = [0, 0, 0];
  const release = loss + 0.5 * kt * dot(old, old);
  const empty = {
    area,
    peak,
    damage: 1,
    elastic: 0,
    dissipated: law.fractureEnergy + release,
    slip: zero,
    traction: zero,
  };
  if (!selected)
    return {
      ...empty,
      gap: zero,
      opening: 0,
      normal: zero,
      sliding: { panel: null, state: 'outside', frictionDissipation: release },
    };
  const { panel, lower, hit } = selected;
  const shape = interpolation(hit),
    now = frame(
      lower.x.map((x, i) => vec(x, i + 1)),
      shape
    );
  const gap = diff(vec(p, 0), now.q),
    g = inner(gap, now.n);
  const coordinates = [hit.r, hit.s];
  // Choose the compressive derivative at initial closure. Tolerate roundoff
  // relative to face size without extending attraction across a finite gap.
  const tol = 64 * Number.EPSILON * Math.hypot(...hit.a, ...hit.b);
  if (g[0]! > tol)
    return {
      ...empty,
      gap: value(gap),
      normal: value(now.n),
      opening: g[0]!,
      sliding: { panel, coordinates, state: 'open', frictionDissipation: release },
    };
  if (Math.abs(g[0]!) <= tol) g[0] = 0;
  const normal = mul(now.n, product(constant(kn), g));
  const prev = frame(
    lower.previous.map((x) => vec(x)),
    shape
  );
  const oldPoint = weighted(upper.previous, weights);
  // Express the last lower material point relative to the last upper
  // position in the old frame. Transport the elastic slip and the new
  // increment into the current tangent plane, removing rigid spin.
  const relative = diff(prev.q, vec(oldPoint));
  // For a point arriving across a positive gap, charge only the part
  // of a linear closing path spent in contact. OneStep uses the full step.
  let fraction = constant(1);
  if (!oneStep && !newlyFailed && opt.friction) {
    const from = project(oldPoint, lower.previous, value(prev.n), true);
    if (!from) fraction = constant(0);
    else {
      let opening = from.distance;
      const exterior = Math.max(Math.abs(from.r), Math.abs(from.s)) > 1 + 1e-11;
      if (exterior) {
        // If an adjacent face already supported this point, the spring
        // traverses a seam. Otherwise integrate only after edge entry.
        let seam = false;
        for (const other of [law.lower, ...(opt.neighbors ?? [])]) {
          if (other === panel) continue;
          const prevHit = project(oldPoint, surface(other, 1).previous, value(prev.n));
          if (prevHit) {
            opening = prevHit.distance;
            seam = true;
            break;
          }
        }
        if (!seam) {
          for (const [before, current] of [
            [from.r, shape.r],
            [from.s, shape.s],
          ] as const) {
            if (Math.abs(before) <= 1 + 1e-11) continue;
            const f = product(
              minus(current, constant(Math.sign(before))),
              power(minus(current, constant(before)), -1)
            );
            if (f[0]! < fraction[0]!) fraction = f[0]! <= 0 ? constant(0) : f;
          }
        }
      }
      if (opening > tol) {
        const f = product(g, power(minus(g, constant(opening)), -1));
        if (f[0]! < fraction[0]!) fraction = f;
      }
    }
  }
  const offset = add(mul(relative, fraction), vec(old));
  const trial =
    newlyFailed || !opt.friction
      ? vec(zero)
      : add(mul(now.t, inner(prev.t, offset)), mul(now.v, inner(prev.v, offset)));
  if (Math.hypot(...value(trial)) < tol) for (const component of trial) component[0] = 0;
  const norm = Math.hypot(...value(trial));
  const radius = product(constant((-opt.friction * kn) / kt), g);
  const slide = norm > radius[0]!;
  const elastic = slide ? mul(trial, product(radius, power(inner(trial, trial), -0.5))) : trial;
  const slip = value(elastic),
    friction = mul(elastic, constant(kt));
  const frictionDissipation =
    loss +
    (oneStep
      ? kt * Math.min(radius[0]!, norm) * norm
      : slide
        ? kt * radius[0]! * (norm - radius[0]!)
        : 0);
  const traction = add(normal, friction);
  // Lower reaction at the same point p as the upper force, including the
  // lever arm through the signed gap. The virtual work is
  // f · (δp − ΣNᵢ δxᵢ − g δn). This cancels the spurious friction couple.
  const inv = power(inner(perp(now.a, now.b), now.n), -1);
  const r = product(inv, inner(perp(now.b, now.n), friction));
  const s = product(inv, inner(perp(now.n, now.a), friction));
  const reaction = shape.n.map((w, i) => {
    const shift = plus(product(r, shape.nr[i]!), product(s, shape.ns[i]!));
    return diff(mul(now.n, product(g, shift)), mul(traction, w));
  });
  scatter(upper, weights, lower, [traction, ...reaction], area, internal, entry);
  return {
    area,
    peak,
    damage: 1,
    traction: value(traction),
    gap: value(gap),
    normal: value(now.n),
    opening: g[0]!,
    slip,
    elastic: 0.5 * (kn * g[0]! ** 2 + (oneStep ? 0 : kt * dot(slip, slip))),
    dissipated: law.fractureEnergy + frictionDissipation,
    sliding: {
      panel,
      coordinates,
      state: !opt.friction ? 'smooth' : slide ? 'slip' : 'stick',
      frictionDissipation,
    },
  };
}
