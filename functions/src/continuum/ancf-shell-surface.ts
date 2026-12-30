/** Distributed loads on a constant-depth section of a fully parameterized shell. */
import { fields, finite, scalar, vector } from './common';
import { inner } from './shell-distance';
import { cross, blend } from './ancf-beam-kinematics';
import {
  interpolation,
  shellCoordinates,
  shellJacobian,
  surfaceQuadrature,
  type AncfShellPanel,
} from './ancf-shell-element';
import { InvalidDeformation } from './nonlinear';
import type { SpatialAdd } from './spatial-linear';
import type { AncfShell, SparseAncfShell, AncfShellInput } from './ancf-shell';

type V = number[];
type VectorField = readonly number[] | readonly (readonly number[])[];
type Model = AncfShell | SparseAncfShell;
const xyz = [0, 1, 2],
  zero = [0, 0, 0];
const directions = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
export type AncfShellLoadOrder = keyof typeof surfaceQuadrature;
/** Surface values are constant over the element or bilinear from its four corners. */
export interface AncfShellSurfaceLoad {
  readonly element: number;
  /** Through-thickness coordinate in [-1,1], default 0. */
  readonly zeta?: number;
  /** Positive along the chosen normal, in Pa. */
  readonly pressure?: number | readonly number[];
  /** World force per area in N/m². */
  readonly traction?: VectorField;
  /** World couple per area in N m/m², conjugate to local spatial spin. */
  readonly couple?: VectorField;
  /** Current or reference integration measure. */
  readonly area?: 'reference' | 'current';
  /** Geometric surface normal or unit material thickness gradient. */
  readonly normal?: 'geometric' | 'director';
  /** Gauss points along each material direction. */
  readonly order?: AncfShellLoadOrder;
  /** Initial multiplier for this field, default one. */
  readonly scale?: number;
}
interface Field {
  element: number;
  z: number;
  order: AncfShellLoadOrder;
  reference: boolean;
  director: boolean;
  pressure: V;
  traction: V[];
  couple: V[] | undefined;
}
export interface ShellSurfaceState {
  /** Uniform midsurface pressure per panel in Pa. */
  readonly followerPressure: Float64Array;
  readonly previousFollowerPressure: Float64Array;
  /** One target multiplier per entry of surfaceLoads. */
  readonly surfaceScale: Float64Array;
  readonly previousSurfaceScale: Float64Array;
  readonly loadAssembly: 'consistent' | 'chrono-10';
  readonly surfaces: readonly Field[];
  readonly surfaceRows: readonly (readonly number[])[];
}

function vectors(name: string, x: VectorField): V[] {
  if (Array.isArray(x) && x.length === 4) return Array.from(x, (v) => vector(name, v));
  return Array<V>(4).fill(vector(name, x));
}
function prepare(input: AncfShellSurfaceLoad, elements: AncfShellPanel[]): Field {
  fields('ANCF surface', input, [
    'element',
    'zeta',
    'order',
    'area',
    'normal',
    'pressure',
    'traction',
    'couple',
    'scale',
  ]);
  const { element, zeta = 0, area = 'current', pressure = 0 } = input;
  const e = elements[element];
  if (!Number.isSafeInteger(element) || !e) throw new RangeError('Invalid ANCF surface element');
  if (Math.abs(scalar('zeta', zeta, 'finite')) > 1)
    throw new RangeError('Expected surface zeta in [-1,1]');
  if (area !== 'reference' && area !== 'current') throw new TypeError('Invalid ANCF surface area');
  if (e.boundary && zeta !== 0) throw new RangeError('Use zeta zero on a brick boundary');
  const chrono = !e.boundary && e.family !== '3423' && e.formulation === 'chrono-10';
  const { normal = chrono ? 'director' : 'geometric', order = chrono ? 1 : 5 } = input;
  if (normal !== 'geometric' && normal !== 'director')
    throw new TypeError('Invalid ANCF pressure direction');
  if (!Number.isInteger(order) || !Object.hasOwn(surfaceQuadrature, order))
    throw new RangeError('Expected 1, 2, 3, 4, 5 or 7 Gauss points per direction');
  if (input.pressure === undefined && input.couple === undefined && input.traction === undefined)
    throw new RangeError('Specify a pressure, traction or couple');
  const p = Array.isArray(pressure)
    ? Array.from(pressure, (v) => scalar('pressure', v, 'finite'))
    : Array<number>(4).fill(scalar('pressure', pressure, 'finite'));
  if (p.length !== 4) throw new RangeError('Expected one pressure or four corner pressures');
  return {
    element,
    z: e.midsurfaceOffset + 0.5 * zeta * e.thickness,
    order,
    reference: area === 'reference',
    director: normal === 'director',
    pressure: p,
    traction: vectors('traction', input.traction === undefined ? zero : input.traction),
    couple: input.couple === undefined ? undefined : vectors('couple', input.couple),
  };
}
export function prepareShellSurfaces(
  options: Exclude<AncfShellInput, { family: '3843' }>,
  elements: AncfShellPanel[]
): ShellSurfaceState {
  const { surfaceLoads = [], loadAssembly = 'consistent' } = options;
  if (loadAssembly !== 'consistent' && loadAssembly !== 'chrono-10')
    throw new TypeError('Invalid ANCF load assembly');
  if (!Array.isArray(surfaceLoads)) throw new TypeError('Expected an array of surface loads');
  if (
    loadAssembly === 'chrono-10' &&
    options.nodes.some((n) => n.fixed?.some(Boolean) && !n.fixed.every(Boolean))
  )
    throw new RangeError('Chrono 10 load assembly requires whole-node supports');
  const followerPressure = new Float64Array(elements.length),
    surfaceScale = new Float64Array(surfaceLoads.length);
  const surfaces = elements.map((_, element) => {
    const {
      followerPressure: p = 0,
      pressureArea,
      pressureNormal,
      pressureOrder,
    } = options.elements[element]!;
    followerPressure[element] = scalar('followerPressure', p, 'finite');
    return prepare(
      {
        element,
        pressure: 1,
        ...(pressureArea !== undefined && { area: pressureArea }),
        ...(pressureNormal !== undefined && { normal: pressureNormal }),
        ...(pressureOrder !== undefined && { order: pressureOrder }),
      },
      elements
    );
  });
  for (const [i, input] of (surfaceLoads as readonly AncfShellSurfaceLoad[]).entries()) {
    surfaces.push(prepare(input, elements));
    surfaceScale[i] =
      input.scale === undefined ? 1 : scalar('surface scale', input.scale, 'finite');
  }
  // Chrono's ChLoad advances the local force index only on an active
  // node. Reproduce this packing only when explicitly requested.
  const surfaceRows = elements.map((e) =>
    loadAssembly === 'consistent'
      ? e.dofs
      : e.dofs.filter(
          (_, i) =>
            !options.nodes[e.nodes[Math.floor(i / (e.dofs.length / e.nodes.length))]!]!.fixed?.[0]
        )
  );
  return {
    surfaces,
    surfaceRows,
    loadAssembly,
    followerPressure,
    surfaceScale,
    previousFollowerPressure: new Float64Array(elements.length),
    previousSurfaceScale: new Float64Array(surfaceScale.length),
  };
}
export function checkShellSurfaces(s: Model) {
  finite(s.followerPressure);
  finite(s.previousFollowerPressure);
  finite(s.surfaceScale);
  finite(s.previousSurfaceScale);
}
export function commitShellSurfaces(s: Model) {
  s.previousFollowerPressure.set(s.followerPressure);
  s.previousSurfaceScale.set(s.surfaceScale);
}
function scales(s: Model, fraction: number) {
  const target = (x: number, prior: number) => fraction * x + (1 - fraction) * prior;
  return s.surfaces.map((_, i) =>
    i < s.elements.length
      ? target(s.followerPressure[i]!, s.previousFollowerPressure[i]!)
      : target(
          s.surfaceScale[i - s.elements.length]!,
          s.previousSurfaceScale[i - s.elements.length]!
        )
  );
}
function unit(v: V, d: number) {
  if (!(d > 0) || !Number.isFinite(d))
    throw new InvalidDeformation('Degenerate ANCF shell surface');
  return v.map((x) => x / d);
}
function quadrature(
  field: Field,
  e: AncfShellPanel,
  q: V[],
  scale: number,
  rows: readonly number[],
  out: Float64Array,
  K?: Float64Array
) {
  const rule = surfaceQuadrature[field.order];
  const factor = 0.25 * scale * e.lengthX * e.lengthY;
  for (const [xi, a] of rule)
    for (const [eta, b] of rule) {
      const u = (xi + 1) * 0.5,
        v = (eta + 1) * 0.5;
      const weights = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
      const { N, dx, dy, dz } = interpolation(e, u, v, field.z);
      const x = blend(q, dx),
        y = blend(q, dy),
        z = blend(q, dz);
      const areaVector = cross(x, y),
        area = Math.hypot(...areaVector);
      const geometric = unit(areaVector, area),
        length = Math.hypot(...z);
      const normal = field.director ? unit(z, length) : geometric;
      const dA = field.reference
        ? Math.hypot(...cross(blend(e.initial, dx), blend(e.initial, dy)))
        : area;
      const w = factor * a * b;
      const pressure = weights.reduce((sum, t, i) => sum + t * field.pressure[i]!, 0);
      const traction = blend(field.traction, weights).map((t, k) => t + pressure * normal[k]!);
      const det = inner(z, areaVector);
      if (!(det > 0)) throw new InvalidDeformation('Inverted ANCF load station');
      // For a spatial couple m, virtual work is m dot curl(delta x)/2.
      // Its conjugate force on vector i is m cross grad_x(N_i)/2.
      let gradients: V[] | undefined, couples: V[] | undefined;
      if (field.couple) {
        const moment = blend(field.couple, weights).map((t) => 0.5 * t);
        const adj = [cross(y, z), cross(z, x), areaVector];
        gradients = N.map((_, i) => blend(adj, [dx[i]! / det, dy[i]! / det, dz[i]! / det]));
        couples = gradients.map((g) => cross(moment, g));
      }
      const density = N.map((value, i) =>
        traction.map((t, k) => value * t + (couples?.[i]![k] ?? 0))
      );
      for (const [r, row] of rows.entries())
        out[row]! += w * dA * density[Math.floor(r / 3)]![r % 3]!;
      if (!K || (field.reference && !pressure && !couples)) continue;
      for (let j = 0; j < N.length; j++) {
        // Variation of x cross y due to column (j,l) is e_l cross (dx_j y − dy_j x).
        const arm = xyz.map((k) => dx[j]! * y[k]! - dy[j]! * x[k]!);
        for (const l of xyz) {
          const da = cross(directions[l]!, arm);
          const stretch = inner(geometric, da);
          const dw = field.reference ? 0 : w * stretch;
          const dp = xyz.map(
            (k) =>
              w *
              dA *
              pressure *
              (field.director
                ? (dz[j]! * ((k === l ? 1 : 0) - normal[k]! * normal[l]!)) / length
                : (da[k]! - geometric[k]! * stretch) / area)
          );
          // d grad_x(N_i) / d q_jl = -grad_x(N_i)[l] grad_x(N_j).
          for (let i = 0; i < rows.length / 3; i++)
            for (const k of xyz) {
              K[e.dofs.length * (3 * i + k) + 3 * j + l]! +=
                dw * density[i]![k]! +
                N[i]! * dp[k]! -
                (couples ? w * dA * gradients![i]![l]! * couples[j]![k]! : 0);
            }
        }
      }
    }
}
function integrate(s: Model, u: Float64Array, values: V, add?: SpatialAdd, validate = false) {
  const force = new Float64Array(s.rest.length);
  for (const [id, field] of s.surfaces.entries()) {
    const scale = values[id]!;
    if (!scale) continue;
    const e = s.elements[field.element]!,
      rows = s.surfaceRows[field.element]!;
    const du = shellCoordinates(u, e.dofs);
    const q = e.initial.map((r, i) => r.map((v, k) => v + du[i]![k]!));
    if (validate) shellJacobian(e, q, e.depth, e.determinant);
    const K = add ? new Float64Array(rows.length * e.dofs.length) : undefined;
    quadrature(field, e, q, scale, rows, force, K);
    if (add && K)
      for (const [i, row] of rows.entries())
        for (const [j, col] of e.dofs.entries()) {
          const value = K[i * e.dofs.length + j]!;
          if (value !== 0) add(row, col, value);
        }
  }
  return finite(force);
}
export function shellLoadResponse(s: Model, u: Float64Array, add: SpatialAdd) {
  checkShellSurfaces(s);
  return integrate(s, u, scales(s, 1), add, true);
}
export function shellSurfaceAssembly(s: Model, dynamic: boolean) {
  checkShellSurfaces(s);
  if (
    !s.followerPressure.some(Boolean) &&
    !s.surfaceScale.some(Boolean) &&
    (dynamic ||
      (!s.previousFollowerPressure.some(Boolean) && !s.previousSurfaceScale.some(Boolean)))
  )
    return;
  return (u: Float64Array, internal: Float64Array, add: SpatialAdd, fraction: number) => {
    const values = scales(s, fraction);
    const force = integrate(s, u, values, (i, j, v) => add(i, j, -v));
    for (let i = 0; i < force.length; i++) internal[i]! -= force[i]!;
    finite(internal);
    if (dynamic) return;
    // Local line-search work. A Simpson segment is exact for geometric
    // current-area pressure. The other laws generally have no potential.
    return (to: Float64Array) => {
      const mid = integrate(
        s,
        u.map((x, i) => 0.5 * (x + to[i]!)),
        values
      );
      const end = integrate(s, to, values);
      let work = 0;
      for (const i of s.free) work += ((to[i]! - u[i]!) * (force[i]! + 4 * mid[i]! + end[i]!)) / 6;
      return work;
    };
  };
}
