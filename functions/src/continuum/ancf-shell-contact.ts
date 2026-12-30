/** Smooth-branch residual and contact derivative for spherical probes on ANCF shells. */
import { readValue } from '../world/validate';
import { fields, finite, scalar, vector } from './common';
import { blend, cross } from './ancf-beam-kinematics';
import { cableLaw, subset, type AncfCableContact } from './ancf-contact';
import { bilinear } from './ancf-shell-bilinear';
import { brickInterpolation } from './ancf-brick-shape';
import { serendipity } from './ancf-shell-3833';
import {
  interpolation,
  shellCoordinates,
  shellJacobian,
  type AncfShellPanel,
} from './ancf-shell-element';
import {
  shellNet,
  projectShell,
  projectionShape,
  type AncfShellGeometry,
  type Projection,
} from './ancf-shell-projection';
import { inner, checkPanelSweep, type SweepArc } from './shell-distance';
import {
  panelSelection,
  partitionShell,
  type AncfShellPatches,
  type ShellPatch,
} from './ancf-shell-patches';
export type { AncfShellPatches } from './ancf-shell-patches';
import { InvalidDeformation, type TrialRate } from './nonlinear';
import type { SpatialAdd } from './spatial-linear';
import type { AbsoluteSphere } from './ancf-system';
import type { AncfShell, SparseAncfShell } from './ancf-shell';
export type { AncfShellGeometry } from './ancf-shell-projection';

type Model = AncfShell | SparseAncfShell;
type V = number[];
const xyz = [0, 1, 2],
  zero = [0, 0, 0];
const plus = (a: V, b: V, k = 1) => xyz.map((i) => a[i]! + k * b[i]!);
const times = (a: V, k: number) => a.map((x) => x * k);
const triple = (x: Float64Array, k: number) => Array.from(x.subarray(k, k + 3));

export interface AncfShellSphere {
  readonly center: readonly number[];
  readonly radius: number;
  /** A missing mass gives a prescribed probe. A massive sphere has I=2 m R²/5. */
  readonly mass?: number;
  readonly velocity?: readonly number[];
  readonly angularVelocity?: readonly number[];
  /** Six entries, XYZ translation followed by three spatial spin coordinates. */
  readonly fixed?: readonly boolean[];
  readonly prescribed?: readonly number[];
  readonly load?: readonly number[];
  /** Candidate element indices. Defaults to all elements. */
  readonly elements?: readonly number[];
  /** One contact per edge-connected component, triangle, or explicit
   * group of element indices. Defaults to a single nearest contact. */
  readonly patches?: AncfShellPatches;
}
type Law = Omit<AncfCableContact, 'spheres' | 'cableRadius'>;
export interface AncfShellSphereContact extends Law {
  readonly spheres: readonly AncfShellSphere[];
  /** Continuous element surface by default or its two corner triangles. */
  readonly surface?: AncfShellGeometry;
  /** Swept radius about the chosen surface in metres. Defaults to half the thickness. */
  readonly surfaceRadius?: number;
  /** Depth in the physical stack. Defaults to zero. Triangles use the four nodal positions. */
  readonly zeta?: number;
}
interface Probe extends AbsoluteSphere {
  readonly radius: number;
  readonly elements: number[];
  readonly patches: readonly ShellPatch[];
  readonly partitioned: boolean;
  /** Only on a trial carried by a World body. Prescribed contact velocities
   * use the endpoint rigid twist, including eccentric center velocity. */
  readonly twist?: Float64Array;
  readonly arc?: SweepArc;
  /** First of six appended degrees of freedom in the model buffers. */
  readonly dof: number;
}
export interface ShellSphereState extends Law {
  readonly spheres: readonly Probe[];
  readonly surface: AncfShellGeometry;
  readonly zeta: number;
  readonly surfaceRadius?: number;
}
export interface AncfShellContactPoint {
  sphere: number;
  /** Zero-based patch index on this sphere when patch selection is enabled. */
  patch?: number;
  /** Triangle index for independent triangles (0 = ABD, 1 = CDB). */
  triangle?: 0 | 1;
  element: number;
  xi: number;
  eta: number;
  depth: number;
  center: V;
  position: V;
  /** Common force application point on the sphere. */
  point: V;
  shellMoment: V;
  normal: V;
  /** Force on the sphere and its moment about the sphere center. */
  force: V;
  torque: V;
  normalForce: number;
  slipSpeed: number;
  sliding: boolean;
}
function block(name: string, x: unknown) {
  return x === undefined
    ? Array<number>(6).fill(0)
    : readValue(name, x, { components: 6, rule: 'finite' });
}
function surfaceFor(family: AncfShell['family']) {
  return family === '3423' ? 'bilinear' : family === '3833' ? 'serendipity' : 'hermite';
}
export function prepareShellContact(
  c: AncfShellSphereContact,
  size: number,
  count: number,
  family: AncfShell['family']
) {
  fields('ANCF shell contact', c, [
    'spheres',
    'surface',
    'surfaceRadius',
    'zeta',
    'normalStiffness',
    'normalDamping',
    'law',
    'friction',
    'shearDamping',
    'shearStiffness',
    'maxPenetrationFraction',
  ]);
  const exact = surfaceFor(family);
  const { surface = exact, zeta = 0 } = c;
  if (surface !== exact && surface !== 'triangles')
    throw new RangeError('Unknown ANCF shell contact surface');
  if (Math.abs(scalar('zeta', zeta, 'finite')) > 1 || (surface === 'triangles' && zeta !== 0))
    throw new RangeError('Invalid ANCF contact zeta');
  if (c.surfaceRadius !== undefined) scalar('surfaceRadius', c.surfaceRadius, 'nonNegative');
  if (!Array.isArray(c.spheres) || !c.spheres.length)
    throw new RangeError('Expected one or more ANCF shell spheres');
  if (c.law !== undefined && c.law !== 'hooke' && c.law !== 'hertz')
    throw new TypeError('Invalid shell contact law');
  scalar('normalStiffness', c.normalStiffness);
  for (const k of ['normalDamping', 'shearDamping', 'shearStiffness', 'friction'] as const)
    if (c[k] !== undefined) scalar(k, c[k], 'nonNegative');
  if (!!c.friction !== !!(c.shearDamping || c.shearStiffness))
    throw new RangeError('Shell friction requires a shear coefficient and friction');
  if (
    scalar(
      'maxPenetrationFraction',
      c.maxPenetrationFraction === undefined ? 0.9 : c.maxPenetrationFraction
    ) >= 1
  )
    throw new RangeError('Expected maxPenetrationFraction below one');
  const spheres = Array.from(c.spheres, (p: AncfShellSphere, i) => {
    fields('ANCF shell sphere', p, [
      'center',
      'radius',
      'mass',
      'velocity',
      'angularVelocity',
      'fixed',
      'load',
      'prescribed',
      'elements',
      'patches',
    ]);
    if (p.patches === 'triangles' && surface !== 'triangles')
      throw new RangeError('Independent shell triangles require triangle geometry');
    const radius = scalar('radius', p.radius),
      mass = p.mass === undefined ? 0 : scalar('mass', p.mass);
    const inertia = mass ? scalar('sphere inertia', 0.4 * mass * radius ** 2) : 0;
    const fixed = p.fixed === undefined ? Array<boolean>(6).fill(!mass) : p.fixed;
    if (
      !Array.isArray(fixed) ||
      fixed.length !== 6 ||
      !Array.from(fixed).every((v) => typeof v === 'boolean' && (mass || v))
    )
      throw new RangeError('Expected six sphere restraints and a mass for free motion');
    return {
      center: vector('center', p.center),
      radius,
      mass,
      inertia,
      fixed: Array.from(fixed),
      velocity: [
        ...vector('velocity', p.velocity === undefined ? zero : p.velocity),
        ...vector('angularVelocity', p.angularVelocity === undefined ? zero : p.angularVelocity),
      ],
      load: block('load', p.load),
      prescribed: block('prescribed', p.prescribed),
      ...panelSelection(p.elements, p.patches, count),
      dof: size + 6 * i,
    };
  });
  return { ...c, spheres, zeta, surface };
}

export function attachShellPatches(
  contact: ReturnType<typeof prepareShellContact>,
  panels: readonly AncfShellPanel[]
): ShellSphereState {
  return {
    ...contact,
    spheres: contact.spheres.map((p) => ({
      ...p,
      patches: partitionShell(p.elements, p.patches, panels),
      partitioned: p.patches !== undefined,
    })),
  };
}

function coordinates(m: Model, e: AncfShellPanel, u: Float64Array, c: V) {
  return Array.from({ length: e.initial.length }, (_, i) =>
    xyz.map((k) => {
      const d = e.dofs[3 * i + k]!;
      return m.rest[d]! - ((3 * i) % m.dofsPerNode === 0 ? c[k]! : 0) + u[d]!;
    })
  );
}
function depth(e: AncfShellPanel, zeta: number) {
  return e.midsurfaceOffset + 0.5 * zeta * e.thickness;
}
function center(m: Model, u: Float64Array, p: Probe) {
  return plus(triple(m.rest, p.dof), triple(u, p.dof));
}
function validate(e: AncfShellPanel, u: Float64Array) {
  const du = shellCoordinates(u, e.dofs);
  shellJacobian(
    e,
    e.initial.map((a, i) => plus(a, du[i]!)),
    e.depth,
    e.determinant
  );
}
/** Closest position on the configured contact surface without its swept radius.
 * With no contact configuration, use the physical element midsurface. */
export function closestAncfShell(m: Model, point: readonly number[], elements?: readonly number[]) {
  const c = vector('point', point),
    surface = m.sphereContact?.surface ?? surfaceFor(m.family),
    zeta = m.sphereContact?.zeta ?? 0;
  let best: { element: number; xi: number; eta: number; position: V; distance: number } | undefined;
  for (const element of subset(elements, m.elements.length, 'shell')) {
    const e = m.elements[element]!;
    validate(e, m.displacement);
    const r = projectShell(
      shellNet(e, coordinates(m, e, m.displacement, c), surface, depth(e, zeta))
    );
    if (!best || r.distance < best.distance)
      best = {
        element,
        xi: 2 * r.u - 1,
        eta: 2 * r.v - 1,
        position: plus(c, r.delta),
        distance: r.distance,
      };
  }
  return best!;
}
interface Contact {
  element: number;
  z: number;
  foot: Projection;
  depth: number;
  q: V[];
}
function active(
  m: Model,
  u: Float64Array,
  prior: Float64Array | undefined,
  c: V,
  p: Probe,
  region: ShellPatch,
  config: ShellSphereState
) {
  const limit = config.maxPenetrationFraction ?? 0.9;
  let best: Contact | undefined;
  for (const element of region.elements) {
    const e = m.elements[element]!,
      z = depth(e, config.zeta);
    const radius = scalar('combined radius', p.radius + (config.surfaceRadius ?? e.thickness / 2));
    const q = coordinates(m, e, u, c);
    const end = shellNet(e, q, config.surface, z);
    const start = prior
      ? shellNet(e, coordinates(m, e, prior, center(m, prior, p)), config.surface, z)
      : end;
    // The convex hull of the endpoint control points bounds the linear
    // sweep. A rotating rigid offset adds a bounded deviation from the chord.
    const bound = radius + (prior && p.arc ? p.arc.acceleration / 8 : 0);
    if (
      xyz.some((k) =>
        [1, -1].some(
          (sign) =>
            start.every((a) => sign * a[k]! > bound) && end.every((a) => sign * a[k]! > bound)
        )
      )
    )
      continue;
    if (prior)
      checkPanelSweep(
        start,
        end,
        radius,
        limit,
        (net) => projectShell(net, region.triangle),
        'shell',
        p.arc
      );
    else validate(e, u);
    const foot = projectShell(end, region.triangle),
      gap = radius - foot.distance;
    if (gap > limit * radius || !(foot.distance > 0))
      throw new InvalidDeformation('Excessive ANCF sphere penetration');
    if (gap > 0 && (!best || gap > best.depth)) best = { element, z, foot, depth: gap, q };
  }
  return best;
}

// Patch indices are stable through separation, re-entry and changes of
// active element. All patches share one set of six sphere coordinates.
function* contacts(
  m: Model,
  u: Float64Array,
  prior: Float64Array | undefined,
  config: ShellSphereState
) {
  for (const [sphere, p] of config.spheres.entries()) {
    const c = center(m, u, p);
    for (const [patch, region] of p.patches.entries()) {
      const hit = active(m, u, prior, c, p, region, config);
      if (hit) yield { sphere, p, c, hit, patch, triangle: region.triangle };
    }
  }
}

// The contact force is applied on the sphere radius. Transfer the offset from
// the shell witness to that common point with half the curl of its local
// velocity field, conjugate to the couple formulation of surface loading.
function shellSpin(e: AncfShellPanel, foot: Projection, z: number, q: V[], v: V[]) {
  const { u, v: t, distance, delta } = foot;
  const { dx, dy, dz } = interpolation(e, u, t, z);
  const { xx, xy, yy } = projectionShape(e, { u, v: t, distance, delta }, z);
  const second = e.boundary
    ? brickInterpolation(e, u, t, z, true)
    : e.family === '3423'
      ? bilinear(e, u, t, z, true)
      : e.family === '3833'
        ? serendipity(e, u, t, z, true)
        : undefined;
  const xz =
    second?.xz ??
    dx.map((_, i) =>
      i % 4 === 3 ? ((i === 7 || i === 11 ? 1 : -1) * (i >= 8 ? t : 1 - t)) / e.lengthX : 0
    );
  const yz =
    second?.yz ??
    dy.map((_, i) =>
      i % 4 === 3 ? ((i >= 8 ? 1 : -1) * (i === 7 || i === 11 ? u : 1 - u)) / e.lengthY : 0
    );
  const jacobian = [dx, dy, dz].map((row) => blend(q, row));
  const adj = xyz.map((i) => cross(jacobian[(i + 1) % 3]!, jacobian[(i + 2) % 3]!));
  const det = inner(jacobian[0]!, adj[0]!);
  if (!(det > 0)) throw new InvalidDeformation('Singular contact frame');
  const grad = (x: number, y: number, z: number) => blend(adj, [x / det, y / det, z / det]);
  const g = dx.map((x, i) => grad(x, dy[i]!, dz[i]!));
  const curl = (basis: V[]) =>
    basis.reduce((total, b, i) => plus(total, cross(b, v[i]!), 0.5), zero);
  const omega = curl(g);
  const jx = [xx, xy, xz].map((row) => blend(q, row)),
    jy = [xy, yy, yz].map((row) => blend(q, row));
  // d(J^-T dN) = J^-T (d(dN) - dJ^T grad(N)).
  const spatial = (x: V, y: V, z: V, J: V[]) =>
    g.map((a, i) =>
      grad(x[i]! - inner(J[0]!, a), y[i]! - inner(J[1]!, a), z[i]! - inner(J[2]!, a))
    );
  const gx = spatial(xx, xy, xz, jx),
    gy = spatial(xy, yy, yz, jy);
  const change = (i: number, k: number, direction: V, du: number, dv: number, inverse: number) => {
    let x = du,
      y = dv;
    if (foot.linear) {
      const { du: a, dv: b } = foot.linear;
      const shift = (j: number) => du * a[j]! + dv * b[j]!;
      x = e.lengthX * (shift(1) + shift(2));
      y = e.lengthY * (shift(2) + shift(3));
    }
    const dg = g.map((a, r) => blend([gx[r]!, gy[r]!, g[i] ?? zero], [x, y, -a[k]!]));
    const domega = plus(curl(dg), cross(g[i] ?? zero, direction), inverse / 2);
    return { dg, domega };
  };
  return { omega, g, change };
}

/** Contact forces including probe coordinates, with their generally
 * nonsymmetric derivative on the active nearest-point branch. */
export function shellContact(
  m: Model,
  u: Float64Array,
  rate: TrialRate | undefined,
  add: SpatialAdd | undefined,
  prior?: Float64Array
) {
  const config = m.sphereContact;
  const points: AncfShellContactPoint[] = [],
    load = new Float64Array(u.length);
  let pressureEnergy = 0,
    dampingPower = 0,
    frictionPower = 0;
  if (config)
    for (const { sphere, p, c, hit, patch, triangle } of contacts(m, u, prior, config)) {
      const { foot, q, z, element, depth } = hit,
        { delta, distance } = foot,
        e = m.elements[element]!;
      const { N, x, y, xx, xy, yy, activeX, activeY } = projectionShape(e, foot, z);
      const a = blend(q, x),
        b = blend(q, y);
      const aa = activeX ? inner(a, a) + inner(delta, blend(q, xx)) : 1;
      const bb = activeY ? inner(b, b) + inner(delta, blend(q, yy)) : 1;
      const ab = activeX && activeY ? inner(a, b) + inner(delta, blend(q, xy)) : 0;
      const det = aa * bb - ab * ab;
      if (!(aa > 0 && bb > 0 && det > 1e-12 * aa * bb))
        throw new InvalidDeformation('Singular shell contact projection');
      const normal = times(delta, -1 / distance);
      const v = N.map((_, i) => (rate ? xyz.map((k) => rate.velocity[e.dofs[3 * i + k]!]!) : zero));
      const spin = rate ? (p.twist ? triple(p.twist, 3) : triple(rate.velocity, p.dof + 3)) : zero;
      const rigid = rate ? (p.twist ? triple(p.twist, 0) : triple(rate.velocity, p.dof)) : zero;
      const offset = times(normal, -p.radius),
        arm = plus(offset, delta, -1);
      const rotation = rate && config.friction ? shellSpin(e, foot, z, q, v) : undefined;
      const relative = plus(
        plus(rigid, cross(spin, offset)),
        plus(blend(v, N), cross(rotation?.omega ?? zero, arm)),
        -1
      );
      const inverse = rate?.inverseStep ?? 0,
        dt = rate ? 1 / inverse : 0;
      const response = cableLaw(config, normal, depth, relative, dt, inverse);
      const { force, normalForce, slipSpeed, sliding, energy, loss, slipLoss } = response;
      const torque = rotation ? cross(offset, force) : zero;
      const shellMoment = rotation ? cross(force, arm) : zero;
      const couple = rotation?.g.map((a) => times(cross(shellMoment, a), 0.5));
      pressureEnergy += energy;
      dampingPower += loss;
      frictionPower += slipLoss;
      points.push({
        sphere,
        ...(p.partitioned ? { patch } : {}),
        ...(triangle !== undefined && { triangle }),
        element,
        xi: 2 * foot.u - 1,
        eta: 2 * foot.v - 1,
        center: c,
        position: plus(c, delta),
        point: plus(c, offset),
        shellMoment,
        normal,
        depth,
        normalForce,
        slipSpeed,
        sliding,
        force,
        torque,
      });
      for (const k of xyz) {
        load[p.dof + k]! += force[k]!;
        load[p.dof + 3 + k]! += torque[k]!;
        for (const [i, n] of N.entries())
          load[e.dofs[3 * i + k]!]! += (couple?.[i]![k] ?? 0) - n * force[k]!;
      }
      if (!add) continue;
      const vx = blend(v, x),
        vy = blend(v, y);
      // Differentiate the stationarity conditions delta·a = delta·b = 0.
      // Restrict the Hessian to the free coordinates of an edge or corner.
      for (let j = 0; j < e.dofs.length + 6; j++) {
        const i = Math.floor(j / 3),
          k = j % 3,
          col = j < e.dofs.length ? e.dofs[j]! : p.dof + j - e.dofs.length;
        const direction = xyz.map((d) => Number(d === k));
        const w = i === N.length ? -1 : i === N.length + 1 ? 0 : N[i]!;
        const ax = activeX ? w * a[k]! + (x[i] ?? 0) * delta[k]! : 0;
        const by = activeY ? w * b[k]! + (y[i] ?? 0) * delta[k]! : 0;
        const du = (ab * by - bb * ax) / det,
          dv = (ab * ax - aa * by) / det;
        const dr = blend([direction, a, b], [w, du, dv]);
        const dDepth = inner(normal, dr);
        const dn = times(plus(times(normal, dDepth), dr, -1), 1 / distance);
        // A bound probe has a prescribed endpoint twist during the inner solve.
        const dvdu = p.twist && i >= N.length ? 0 : inverse;
        const dspin = i === N.length + 1 ? times(direction, dvdu) : zero;
        const change = rotation?.change(i, k, direction, du, dv, inverse);
        const doffset = times(dn, -p.radius),
          darm = plus(doffset, dr, -1);
        const drel = plus(
          plus(cross(spin, doffset), cross(dspin, offset)),
          plus(
            blend([direction, vx, vy], [w * dvdu, du, dv]),
            plus(cross(change?.domega ?? zero, arm), cross(rotation?.omega ?? zero, darm))
          ),
          -1
        );
        const df = response.derivative(dn, dDepth, drel);
        const dtorque = rotation ? plus(cross(doffset, force), cross(offset, df)) : zero;
        const dm = rotation ? plus(cross(df, arm), cross(force, darm)) : zero;
        const dcouple = rotation?.g.map((g, r) =>
          times(plus(cross(dm, g), cross(shellMoment, change!.dg[r]!)), 0.5)
        );
        for (const h of xyz) {
          add(p.dof + h, col, df[h]!);
          add(p.dof + 3 + h, col, dtorque[h]!);
          for (const [r, n] of N.entries())
            add(
              e.dofs[3 * r + h]!,
              col,
              (dcouple?.[r]![h] ?? 0) - n * df[h]! - (x[r]! * du + y[r]! * dv) * force[h]!
            );
        }
      }
    }
  return {
    points,
    load: finite(load),
    pressureEnergy: scalar('contact energy', pressureEnergy, 'nonNegative'),
    dampingPower: scalar('damping loss', dampingPower, 'nonNegative'),
    frictionPower: scalar('sliding loss', frictionPower, 'nonNegative'),
  };
}
export function shellContactAssembly(s: Model) {
  if (!s.sphereContact) return;
  return (
    u: Float64Array,
    prior: Float64Array,
    internal: Float64Array,
    add: SpatialAdd,
    rate?: TrialRate
  ) => {
    // Reactions still need the full load, but a prescribed model has
    // no free columns in the Newton system.
    const result = shellContact(
      s,
      u,
      rate,
      s.free.length ? (i, j, v) => add(i, j, -v) : undefined,
      prior
    );
    for (const [i, f] of result.load.entries()) internal[i]! -= f;
    finite(internal);
    return result.pressureEnergy;
  };
}
