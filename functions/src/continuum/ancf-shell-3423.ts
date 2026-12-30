/** Assumed natural strain and five enhanced modes per 3423 ply.
 * Each Green strain is a quadratic form in eight nodal vectors. Condense
 * the small linear enhancement problem on its coefficients once, so that
 * forces, strain rates and both derivatives use the same projection. */
import { inv } from '@danielsimonjr/mathts-functions';
import { stress, type Station } from './ancf-beam-element';
import type { AncfBeamLayerState } from './ancf-beam-material';
import { shellStation, type AncfShellPanel } from './ancf-shell-element';
import { bilinear } from './ancf-shell-bilinear';
import type { SpatialAdd } from './spatial-linear';

type V = number[];
type Forms = V[]; // One symmetric 8 x 8 Hessian per component, row major.
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const eight = range(8),
  six = range(6),
  five = range(5),
  coeff = range(64);
const axes = [
  [0, 0],
  [1, 1],
  [2, 2],
  [0, 1],
  [0, 2],
  [1, 2],
] as const;
export interface AssumedPanel {
  readonly modes: Forms[];
  readonly forms: Forms[];
}
const zero = (n: number) => Array<number>(n).fill(0);
function dot(a: V, b: V) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i]! * b[i]!;
  return sum;
}
function axpy(a: V, x: number, b: V) {
  for (let i = 0; i < a.length; i++) a[i]! += x * b[i]!;
}
function combine(a: V, h: Forms) {
  const row = zero(64);
  for (let i = 0; i < a.length; i++) axpy(row, a[i]!, h[i]!);
  return row;
}
// Engineering strain order is xx yy zz xy xz yz. In the chart, shear is
// twice tensor shear. Diagonal terms use a single dyad.
function dyad(a: V, b?: V) {
  return coeff.map((k) => {
    const i = k >> 3,
      j = k % 8;
    return b ? a[i]! * b[j]! + a[j]! * b[i]! : a[i]! * a[j]!;
  });
}
function chart(e: AncfShellPanel, p: Station) {
  // Reconstruct the material-coordinate gradients in the station basis by
  // differentiating the chart itself with the existing shape gradients.
  const dual = [zero(3), zero(3), zero(3)];
  for (const i of [1, 2]) axpy(dual[0]!, e.lengthX, p.gradients[2 * i]!);
  for (const i of [2, 3]) axpy(dual[1]!, e.lengthY, p.gradients[2 * i]!);
  for (const i of [1, 3, 5, 7]) axpy(dual[2]!, 1, p.gradients[i]!);
  return axes.map(([i, j]) =>
    axes.map(([a, b]) => {
      const ab = dual[a]![i]! * dual[b]![j]!,
        ba = dual[b]![i]! * dual[a]![j]!;
      return (i === j ? 1 : 2) * (a === b ? ab : (ab + ba) / 2);
    })
  );
}
function tiedShear(e: AncfShellPanel, axis: number) {
  return [0, 1].map((t) => {
    const { dx, dy, dz } = bilinear(e, axis ? t : 0.5, axis ? 0.5 : t, 0);
    return dyad(axis ? dy : dx, dz);
  });
}
function station(e: AncfShellPanel, p: Station, l: AncfBeamLayerState, z: number, center: Station) {
  const raw = p.N,
    u = raw[2]! + raw[4]!,
    v = raw[4]! + raw[6]!;
  const { dx, dy } = bilinear(e, u, v, z);
  const xz = tiedShear(e, 0),
    yz = tiedShear(e, 1);
  const zz = zero(64);
  // Chrono 10 stores ties in tensor-grid order, then interpolates them
  // with cyclic shape weights. The physical option uses cyclic ties too.
  const ids = e.formulation === 'chrono-10' ? [1, 3, 7, 5] : [1, 3, 5, 7];
  for (const [i, id] of ids.entries()) zz[9 * id] = raw[2 * i]!;
  const natural = [
    dyad(dx),
    dyad(dy),
    zz,
    dyad(dx, dy),
    combine([1 - v, v], xz),
    combine([1 - u, u], yz),
  ];
  const h = chart(e, p).map((row) => combine(row, natural));
  const T = chart(e, center),
    x = 2 * u - 1,
    y = 2 * v - 1;
  // Center each ply's enhanced thickness mode to preserve constant
  // stress for unsymmetric layups. Replay uses the entire stack coordinate.
  const t =
    e.formulation === 'chrono-10'
      ? (2 * z) / e.thickness
      : (2 * (z - e.midsurfaceOffset - l.offset)) / l.thickness;
  const factors = [x, y, x, y, t],
    component = [0, 1, 3, 3, 2];
  const modes = five.map((i) =>
    T.map((row) => (row[component[i]!]! * factors[i]! * center.jacobian) / p.jacobian)
  );
  return { h, modes };
}
function enhance(h: Forms, G: V[], parameters: Forms) {
  return h.map((row, i) => {
    const out = row.slice();
    for (const k of five) axpy(out, G[k]![i]!, parameters[k]!);
    return out;
  });
}
function center(e: AncfShellPanel, l: AncfBeamLayerState) {
  return shellStation(
    e,
    e.initial,
    0.5,
    0.5,
    e.formulation === 'chrono-10' ? 0 : e.midsurfaceOffset + l.offset,
    l
  );
}
export function prepareAssumed(e: AncfShellPanel): AssumedPanel {
  const modes: Forms[] = [],
    forms: Forms[] = [];
  for (const layer of e.layers) {
    const c = center(e, layer);
    const gram = five.map(() => zero(5)),
      rhs = five.map(() => zero(64));
    const start = layer.index * (e.points.length / e.layers.length);
    const sites = e.points.slice(start, start + e.points.length / e.layers.length).map((p) => {
      const z = p.N[1]! + p.N[3]! + p.N[5]! + p.N[7]!;
      const at = station(e, p, layer, z, c);
      for (const i of five) {
        const cg = stress(layer, at.modes[i]!, false, true);
        for (const j of five) gram[i]![j]! += p.weight * dot(cg, at.modes[j]!);
        axpy(rhs[i]!, -p.weight, combine(cg, at.h));
      }
      return at;
    });
    // Solve the scaled per-ply stationarity equation
    // (Σ Gᵀ C G dV) α = −Σ Gᵀ C ε_ANS dV for all quadratic coefficients.
    const scale = five.map((i) => 1 / Math.sqrt(gram[i]![i]!));
    const normalized = gram.map((row, i) => row.map((x, j) => x * scale[i]! * scale[j]!));
    const inverse = inv(normalized) as V[];
    const parameters = inverse.map((row, i) =>
      combine(
        row.map((x, j) => x * scale[i]! * scale[j]!),
        rhs
      )
    );
    if (parameters.some((row) => row.some((x) => !Number.isFinite(x))))
      throw new RangeError('Singular 3423 strain modes');
    modes.push(parameters);
    for (const at of sites) forms.push(enhance(at.h, at.modes, parameters));
  }
  return { modes, forms };
}
function product(h: V, q: V[]) {
  const out = zero(24);
  for (const i of eight)
    for (const j of eight) {
      const w = h[8 * i + j]!,
        a = q[j]!;
      out[3 * i]! += w * a[0]!;
      out[3 * i + 1]! += w * a[1]!;
      out[3 * i + 2]! += w * a[2]!;
    }
  return out;
}
function fields(H: Forms, initial: V[], u: V[], v?: V[]) {
  // ε = (q0 + u/2)ᵀ H u avoids subtracting squared rest lengths.
  const mid = initial.flatMap((a, i) => a.map((x, k) => x + 0.5 * u[i]![k]!));
  const current = initial.map((a, i) => a.map((x, k) => x + u[i]![k]!));
  const b = H.map((h) => product(h, current));
  const strain = H.map((h) => dot(mid, product(h, u)));
  const vel = v?.flat();
  const rate = vel ? b.map((row) => dot(row, vel)) : zero(H.length);
  return { strain, rate, b };
}
export function modeValues(H: Forms, initial: V[], u: V[], v: V[]) {
  const { strain, rate } = fields(H, initial, u, v);
  return { parameters: strain, rates: rate };
}
export function assumedState(
  e: AncfShellPanel,
  a: AssumedPanel,
  p: Station,
  layer: AncfBeamLayerState,
  z: number,
  u: V[],
  v: V[],
  tied: boolean
) {
  const { h, modes } = station(e, p, layer, z, center(e, layer));
  return fields(tied ? h : enhance(h, modes, a.modes[layer.index]!), e.initial, u, v);
}
export function assumedAssembly(
  e: AncfShellPanel,
  a: AssumedPanel,
  u: V[],
  v: V[] | undefined,
  internal: Float64Array,
  add: SpatialAdd,
  inverse: number,
  D?: SpatialAdd
) {
  let energy = 0,
    power = 0;
  const K = new Float64Array(24 * 24),
    R = D && v ? new Float64Array(24 * 24) : undefined;
  for (const [id, p] of e.points.entries()) {
    const { layer, weight } = p,
      beta = layer.alphaDamp;
    const H = a.forms[id]!;
    const { strain, rate, b } = fields(H, e.initial, u, v);
    const bv = beta && v ? H.map((h) => product(h, v)) : undefined;
    const C = (x: V) => stress(layer, x, false, true);
    const elastic = C(strain),
      viscous = C(rate);
    energy += 0.5 * weight * dot(strain, elastic);
    power += weight * beta * dot(rate, viscous);
    const total = elastic.map((x, i) => weight * (x + beta * viscous[i]!));
    const geometric = combine(total, H);
    for (let j = 0; j < 24; j++) {
      const column = six.map((k) => b[k]![j]!);
      internal[e.dofs[j]!]! += dot(total, column);
      const mat = C(column);
      const kv = bv ? C(six.map((k) => bv[k]![j]!)) : undefined;
      for (const k of six) {
        // d ε̇ / d q_j includes H v. At an implicit stage d v / d q=I/dt.
        const d = weight * ((1 + beta * inverse) * mat[k]! + beta * (kv?.[k] ?? 0));
        const dr = weight * beta * mat[k]!,
          bk = b[k]!;
        for (let i = 0; i < 24; i++) {
          K[i * 24 + j]! += bk[i]! * d;
          if (R) R[i * 24 + j]! += bk[i]! * dr;
        }
      }
      for (let i = j % 3; i < 24; i += 3)
        K[i * 24 + j]! += geometric[8 * Math.floor(i / 3) + Math.floor(j / 3)]!;
    }
  }
  for (const [i, row] of e.dofs.entries())
    for (const [j, col] of e.dofs.entries()) {
      add(row, col, K[i * 24 + j]!);
      if (R) D!(row, col, R[i * 24 + j]!);
    }
  return { energy, power };
}
