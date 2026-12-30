// Spatial shell loads at the midsurface or a material depth. A face
// corner follows the nodal director. Rotational forces and both mixed
// tangent blocks are pulled back from that same material point.
import { quaternionRotate, type CsrMatrix } from '@danielsimonjr/mathts-functions';
import { fields, finite, scalar, vector } from './common';
import { cross } from './ancf-beam-kinematics';
import { inner } from './shell-distance';
import { surfaceQuadrature } from './ancf-shell-element';
import { InvalidDeformation } from './nonlinear';
import { weighted } from './shell-reference';
import { shape } from './shell';
import { wetQuadrature } from './shell-wetting';
import { validateSpatial, type SpatialLaw, type SpatialState } from './spatial-system';
import { denseTangent, sparseTangent, type SpatialAdd } from './spatial-linear';
import type { SpatialShell, SparseSpatialShell } from './spatial-shell';

type V = number[];
type VectorField = readonly number[] | readonly (readonly number[])[];
type Model = SpatialShell | SparseSpatialShell;
type Panel = SpatialShell['elements'][number];
type Order = keyof typeof surfaceQuadrature;
const ids = [0, 1, 2, 3],
  xyz = [0, 1, 2],
  axis = xyz.map((i) => xyz.map((j) => (i === j ? 1 : 0)));
const zero = [0, 0, 0];
const add = (a: V, b: V) => [a[0]! + b[0]!, a[1]! + b[1]!, a[2]! + b[2]!];
const sub = (a: V, b: V) => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
const times = (a: V, b: number) => [b * a[0]!, b * a[1]!, b * a[2]!];
const norm = (a: V) => Math.hypot(...a);
const triple = (a: Float64Array, i: number) => Array.from(a.subarray(i, i + 3));
const relative = (x: V[]) => x.map((v) => sub(v, x[0]!));

/** Still fluid pressure vanishes at the plane through point normal to gravity. */
export interface ShellHydrostaticLoad {
  /** Fluid density in kg/m³. */
  readonly density: number;
  /** Any point on the free surface, in world metres. */
  readonly point: readonly number[];
  /** Nonzero world acceleration toward increasing depth in m/s². */
  readonly gravity: readonly number[];
  /** Clip to the immersed region by default. Fixed Gauss sampling is
   * available for native comparison and reference-area loads. */
  readonly integration?: 'clipped' | 'gauss';
}

/** A field on one quadrilateral. Use uniform values or one value per
 * corner in the same order as the element's nodes. */
export interface SpatialShellSurfaceLoad {
  readonly element: number;
  /** Position through the thickness from −1 to +1. Defaults to zero. */
  readonly zeta?: number;
  /** Signed pressure along the current positive normal in Pa. */
  readonly pressure?: number | readonly number[];
  readonly hydrostatic?: ShellHydrostaticLoad;
  /** World force per unit area in N/m². */
  readonly traction?: VectorField;
  /** World couple density in N m/m². */
  readonly couple?: VectorField;
  readonly area?: 'current' | 'reference';
  readonly order?: Order;
  /** Chrono 10 Reissner4 nominal area, node-axis moments and active blocks.
   * Applies only to midsurface fields. */
  readonly convention?: 'consistent' | 'chrono-10';
  /** Multiplier on all components, initially one. */
  readonly scale?: number;
}
interface Water {
  point: V;
  gradient: V;
  clip: boolean;
}
interface Field {
  element: number;
  z: number;
  pressure: V;
  traction: V[];
  couple: V[];
  water?: Water;
  ordinary: boolean;
  reference: boolean;
  order: Order;
  native?: { area: number; blocks: number[] };
}
export interface SpatialSurfaceState {
  readonly fields: readonly Field[];
  readonly target: Float64Array;
  readonly previous: Float64Array;
}
export interface SpatialSurfaceResponse {
  /** Equivalent world forces and moments in global DOF order. */
  readonly force: Float64Array;
  /** Before active-control mapping, in the same world axes. */
  readonly projected: Float64Array;
  /** Current wetted area in m² per field with a hydrostatic component. */
  readonly wetArea: Float64Array;
  /** Derivative of force with respect to translations and left rotations. */
  readonly tangent: number[][];
}
export interface SparseSpatialSurfaceResponse extends Omit<SpatialSurfaceResponse, 'tangent'> {
  readonly tangent: CsrMatrix;
}

function vectors(key: string, x: VectorField) {
  if (Array.isArray(x) && x.length === 4) return Array.from(x, (v) => vector(key, v));
  return Array<V>(4).fill(vector(key, x));
}

function hydrostatic(h: ShellHydrostaticLoad, current: boolean): Water {
  fields('hydrostatic load', h, ['point', 'density', 'gravity', 'integration']);
  const { integration = current ? 'clipped' : 'gauss' } = h;
  if (integration !== 'clipped' && integration !== 'gauss')
    throw new RangeError('Invalid hydrostatic integration');
  if (integration === 'clipped' && !current)
    throw new RangeError('Clipped waterline requires current area');
  const point = vector('free surface point', h.point);
  const gradient = times(
    vector('hydrostatic gravity', h.gravity),
    scalar('fluid density', h.density)
  );
  scalar('hydrostatic pressure gradient', norm(gradient));
  return { point, gradient, clip: integration === 'clipped' };
}

export function surfaceState(
  s: SpatialState,
  panels: readonly Panel[],
  inputs: readonly SpatialShellSurfaceLoad[]
) {
  if (!Array.isArray(inputs)) throw new TypeError('Expected spatial shell surfaceLoads array');
  if (!inputs.length) return {};
  const active = new Set(s.free.map((k) => Math.floor(k / 6)));
  const target = new Float64Array(inputs.length);
  const values = Array.from(inputs, (f: SpatialShellSurfaceLoad, index): Field => {
    fields('shell surface load', f, [
      'element',
      'zeta',
      'pressure',
      'traction',
      'couple',
      'hydrostatic',
      'order',
      'area',
      'convention',
      'scale',
    ]);
    const { element, zeta = 0, pressure = 0, convention = 'consistent', area = 'current' } = f;
    const e = panels[element];
    if (!Number.isSafeInteger(element) || !e)
      throw new RangeError('Invalid spatial shell surface element');
    if (Math.abs(scalar('surface zeta', zeta, 'finite')) > 1)
      throw new RangeError('Expected zeta between -1 and 1');
    if (convention !== 'consistent' && convention !== 'chrono-10')
      throw new RangeError('Invalid shell load convention');
    if (area !== 'current' && area !== 'reference') throw new RangeError('Invalid shell load area');
    const compat = convention === 'chrono-10';
    if (compat && (!e.reissner || zeta || f.area !== undefined))
      throw new RangeError('Chrono 10 loading requires a Reissner midsurface with native area');
    const { order = compat ? 1 : 4 } = f;
    if (!Number.isInteger(order) || !Object.hasOwn(surfaceQuadrature, order))
      throw new RangeError('Invalid shell surface quadrature order');
    const ordinary = f.pressure !== undefined || f.traction !== undefined || f.couple !== undefined;
    if (!ordinary && f.hydrostatic === undefined)
      throw new RangeError('Missing spatial shell surface field');
    const p = Array.isArray(pressure)
      ? Array.from(pressure, (x) => scalar('corner pressure', x, 'finite'))
      : Array<number>(4).fill(scalar('pressure', pressure, 'finite'));
    if (p.length !== 4) throw new RangeError('Expected four shell corner pressures');
    const z = zeta * e.section.layers[e.section.layers.length - 1]!.top;
    target[index] = scalar('shell field scale', f.scale === undefined ? 1 : f.scale, 'finite');
    let native: Field['native'];
    if (compat) {
      let cursor = 0;
      const blocks = e.nodes.map((node) => (active.has(node) ? cursor++ : -1));
      const x = relative(e.nodes.map((j) => triple(s.rest, 3 * j)));
      const { dr, ds } = shape(e.section, 0, 0);
      const area = scalar('native panel area', norm(weighted(dr, x)) * norm(weighted(ds, x)));
      native = { area, blocks };
    }
    return {
      element,
      pressure: p,
      order,
      z,
      ordinary,
      reference: area === 'reference',
      ...(native && { native }),
      traction: vectors('surface traction', f.traction === undefined ? zero : f.traction),
      couple: vectors('surface couple', f.couple === undefined ? zero : f.couple),
      ...(f.hydrostatic !== undefined && {
        water: hydrostatic(f.hydrostatic, !compat && area === 'current'),
      }),
    };
  });
  return { surfaceState: { fields: values, target, previous: new Float64Array(target.length) } };
}

/** Change one surface multiplier at the next static or dynamic solve. */
export function setSpatialShellSurfaceScale(s: Model, index: number, scale: number) {
  if (!Number.isSafeInteger(index) || !s.surfaceState?.fields[index])
    throw new RangeError('Invalid surface load index');
  s.surfaceState.target[index] = scalar('shell field scale', scale, 'finite');
}

function panelLoad(
  s: Model,
  field: Field,
  u: Float64Array,
  q: Float64Array,
  scale: number,
  external: Float64Array,
  insert: SpatialAdd,
  projected?: Float64Array
) {
  const e = s.elements[field.element]!,
    nodes = e.nodes;
  const rotations = nodes.map((i) => Array.from(q.subarray(4 * i, 4 * i + 4)));
  const d = nodes.map((_, i) => times(e.reference?.d[i] ?? e.section.z, field.z));
  const arms = d.map((v, i) => (field.z ? quaternionRotate(rotations[i]!, v) : zero));
  const points = nodes.map((id, i) =>
    add(add(triple(s.rest, 3 * id), triple(u, 3 * id)), arms[i]!)
  );
  const x = relative(points);
  const reference = field.reference
    ? relative(nodes.map((j, i) => add(triple(s.rest, 3 * j), d[i]!)))
    : undefined;
  const water = field.water;
  const head = water
    ? points.map((v) =>
        scalar('hydrostatic pressure', inner(water.gradient, sub(v, water.point)), 'finite')
      )
    : undefined;
  // Integrate in 12 face coordinates, then pull the complete derivative
  // back to the shell DOFs once per field.
  const Q = new Float64Array(24),
    K = new Float64Array(24 * 12);
  let wet = 0;
  function station(r: number, t: number, w: number, waterOnly: boolean) {
    const { n, dr, ds } = shape(e.section, r, t);
    const a = weighted(dr, x),
      b = weighted(ds, x);
    const A = cross(a, b),
      J = norm(A);
    if (!(J > 1e-12 * norm(a) * norm(b)) || !Number.isFinite(J))
      throw new InvalidDeformation('Degenerate loaded shell face');
    const normal = times(A, 1 / J);
    const ref = reference
      ? norm(cross(weighted(dr, reference), weighted(ds, reference)))
      : undefined;
    if (ref !== undefined && !(ref > 0 && Number.isFinite(ref)))
      throw new InvalidDeformation('Invalid reference shell face');
    const area = field.native?.area ?? ref ?? J;
    const headValue =
      head && (waterOnly || !water!.clip) ? n.reduce((p, y, i) => p + y * head[i]!, 0) : 0;
    const immersed = headValue > 0;
    if (immersed && !waterOnly) wet += w * J;
    if (waterOnly && !immersed) return;
    const p =
      (waterOnly ? 0 : n.reduce((p, y, i) => p + y * field.pressure[i]!, 0)) +
      Math.max(0, headValue);
    const traction = waterOnly ? zero : weighted(n, field.traction);
    const M = waterOnly ? zero : weighted(n, field.couple);
    const F = add(traction, times(normal, p));
    const factor = n.map((v) => w * scale * v);
    for (const i of ids)
      for (const k of xyz) {
        Q[6 * i + k]! += factor[i]! * area * F[k]!;
        Q[6 * i + 3 + k]! += factor[i]! * area * M[k]!;
      }
    for (const j of ids)
      for (const k of xyz) {
        const dA = add(times(cross(axis[k]!, b), dr[j]!), times(cross(a, axis[k]!), ds[j]!));
        const dJ = inner(normal, dA),
          dArea = field.native || reference ? 0 : dJ;
        const dn = times(sub(dA, times(normal, dJ)), 1 / J);
        const dp = immersed ? water!.gradient[k]! * n[j]! : 0;
        const dF = add(times(F, dArea), times(add(times(dn, p), times(normal, dp)), area));
        for (const i of ids)
          for (const c of xyz) {
            const index = (6 * i + c) * 12 + 3 * j + k;
            K[index]! += factor[i]! * dF[c]!;
            K[index + 36]! += factor[i]! * dArea * M[c]!;
          }
      }
  }
  if (field.ordinary || !water?.clip) {
    const rule = surfaceQuadrature[field.order];
    for (const [r, w] of rule) for (const [t, v] of rule) station(r, t, w * v, false);
  }
  // p=0 on the moving boundary, so the first derivative has no boundary
  // work term. Integrate the differentiated traction on the same wet cells.
  if (water?.clip) {
    wetQuadrature(head!, (r, t, w) => station(r, t, w, true));
    // p (x_r × x_s) is polynomial along each clipped column. The
    // norm of x_r × x_s on a warped panel needs higher-order integration
    // for the reported area. Skip that diagnostic during Newton iterations.
    if (projected)
      wetQuadrature(
        head!,
        (r, t, w) => {
          const { dr, ds } = shape(e.section, r, t);
          wet += w * norm(cross(weighted(dr, x), weighted(ds, x)));
        },
        true
      );
  }

  const put = (out: Float64Array, k: number, v: V) => {
    for (const j of xyz) out[k + j]! += v[j]!;
  };
  for (const [i, id] of nodes.entries()) {
    const row = 6 * id,
      arm = arms[i]!;
    const turn = (M: V) => (field.native ? quaternionRotate(rotations[i]!, M) : M);
    const moment = (k: number) => add(turn(triple(Q, 6 * k + 3)), cross(arm, triple(Q, 6 * k)));
    if (projected) {
      put(projected, row, triple(Q, 6 * i));
      put(projected, row + 3, moment(i));
    }
    const source = field.native?.blocks[i] ?? i;
    if (source < 0) continue;
    const F = triple(Q, 6 * source),
      M = moment(source);
    put(external, row, F);
    put(external, row + 3, M);
    for (const [j, b] of nodes.entries())
      for (let k = 0; k < (field.z || field.native ? 6 : 3); k++) {
        const spin = k >= 3 ? axis[k - 3]! : zero;
        const dx = k < 3 ? axis[k]! : cross(spin, arms[j]!);
        const change = (r: number) =>
          xyz.map((c) => {
            const index = 12 * (6 * source + r + c) + 3 * j;
            return K[index]! * dx[0]! + K[index + 1]! * dx[1]! + K[index + 2]! * dx[2]!;
          });
        const dF = change(0);
        let dM = add(turn(change(3)), cross(arm, dF));
        if (i === j && k >= 3) dM = add(dM, field.native ? cross(spin, M) : cross(dx, F));
        for (const l of xyz) {
          if (dF[l]) insert(row + l, 6 * b + k, dF[l]!);
          if (dM[l]) insert(row + 3 + l, 6 * b + k, dM[l]!);
        }
      }
  }
  return wet;
}

export function surfaceLaw(
  s: Model,
  state: SpatialSurfaceState
): NonNullable<SpatialLaw<unknown>['wrenches']> {
  finite(state.target);
  finite(state.previous);
  return (u, q, t, dynamic, external, add) => {
    for (const [i, f] of state.fields.entries()) {
      const scale = dynamic
        ? state.target[i]!
        : state.target[i]! * t + (1 - t) * state.previous[i]!;
      if (scale) panelLoad(s, f, u, q, scale, external, (i, j, v) => add(i, j, -v));
    }
  };
}

function response(s: Model, u: Float64Array, q: Float64Array, insert: SpatialAdd) {
  validateSpatial(s, u, q);
  const data = s.surfaceState,
    force = new Float64Array(s.mass.length),
    projected = force.slice();
  const wetArea = new Float64Array(data?.fields.length ?? 0);
  if (data) {
    finite(data.target);
    for (const [i, f] of data.fields.entries())
      wetArea[i] = panelLoad(s, f, u, q, data.target[i]!, force, insert, projected);
  }
  return { force: finite(force), projected: finite(projected), wetArea: finite(wetArea) };
}

/** Distributed fields only, excluding the legacy uniform pressure array. */
export function spatialShellSurfaceResponse(
  s: SpatialShell,
  u = s.displacement,
  q = s.rotation
): SpatialSurfaceResponse {
  const K = denseTangent(s.mass.length);
  return { ...response(s, u, q, K.add), tangent: K.finish() };
}
/** Sparse distributed load derivative, excluding uniform element pressure. */
export function sparseSpatialShellSurfaceResponse(
  s: SparseSpatialShell,
  u = s.displacement,
  q = s.rotation
): SparseSpatialSurfaceResponse {
  const K = sparseTangent(s.mass.length);
  return { ...response(s, u, q, K.add), tangent: K.finish() };
}
