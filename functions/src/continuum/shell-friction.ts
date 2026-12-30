/** Rate-dependent normal response and corotated shear on moving shell contact pairs. */
import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import type { ShellSelfContact, ShellContactPoint } from './shell-contact';
import { inner } from './shell-distance';
import { weighted } from './shell-reference';
import type { SpatialAdd } from './spatial-linear';

/** Frictional contribution at one two-sided contact station. */
export interface ShellContactShear {
  /** Elastic memory sticks below the Coulomb cap. One-step shear retains no elastic memory. */
  state: 'stick' | 'slip' | 'one-step';
  /** Tangential force in N on the source, included in the point's force. */
  force: number[];
  /** Couples in N m about the two midsurface stations. Distribute with the corresponding nodal weights. */
  sourceMoment: number[];
  targetMoment: number[];
  /** Tangential spring extension in world metres after return to the Coulomb cone. */
  elasticSlip: number[];
  /** Stored energy and frictional loss during this increment in J. */
  elastic: number;
  loss: number;
}

type V = number[];
const xyz = [0, 1, 2];
const scale = (a: V, t: number) => a.map((x) => x * t);
const plus = (a: V, b: V, t = 1) => xyz.map((k) => a[k]! + t * b[k]!);
function cross(a: V, b: V) {
  return xyz.map((k) => {
    const i = (k + 1) % 3,
      j = (k + 2) % 3;
    return a[i]! * b[j]! - a[j]! * b[i]!;
  });
}
const tangential = (a: V, n: V) => plus(a, n, -inner(a, n));
const orientation = (q: Float64Array, i: number) => Array.from(q.subarray(4 * i, 4 * i + 4));

/** Compression-only spring and dashpot. Differentiate with respect to
 * indentation. Time integration uses the change in positive indentation
 * to avoid a discontinuous impulse at the first instant of contact. */
export function normalResponse(
  opt: ShellSelfContact,
  depth: number,
  previousGap: number,
  dt: number,
  area: number
) {
  const hertz = opt.law === 'hertz';
  const factor = hertz ? Math.sqrt(depth) : 1;
  const increment = depth - Math.max(0, -previousGap);
  const damping = dt ? (opt.normalDamping ?? 0) / dt : 0;
  const k = opt.normalStiffness;
  const elasticPressure = k * factor * depth;
  const pressure = Math.max(0, elasticPressure + factor * damping * increment);
  const slope = pressure > 0 ? factor * (k + damping) + (hertz ? (0.5 * pressure) / depth : 0) : 0;
  return {
    pressure,
    slope,
    factor,
    elastic: (area * elasticPressure * depth) / (hertz ? 2.5 : 2),
    loss: area * (pressure - elasticPressure) * increment,
  };
}

interface Face {
  panel: { nodes: number[] };
  radius: number;
  previous: V[];
}
interface Projection {
  motion?: ReturnType<typeof import('./shell-capsule').capsuleMotion> | undefined;
  nu: V;
  nv: V;
  /** Derivatives of free projection parameters, ordered by node then translation axis. */
  du: V;
  dv: V;
  a: V;
  b: V;
}

/** Scatter the friction forces, couples and nonsymmetric tangent. The
 * two material velocities meet at the same point interpolated in the
 * ratio of the radii. A common finite rotation produces zero relative slip. */
export function shearResponse(
  opt: ShellSelfContact,
  point: ShellContactPoint,
  prior: Pick<ShellContactPoint, 'shear'> | undefined,
  previousGap: number,
  normal: ReturnType<typeof normalResponse>,
  dt: number,
  source: Face,
  target: Face,
  projection: Projection,
  oldQ: Float64Array,
  q: Float64Array,
  internal: Float64Array,
  add: SpatialAdd
): ShellContactShear {
  const { sourceWeights: ns, targetWeights: nt, normal: n, area, gap } = point;
  const { nu, nv, a, b, du, dv, motion } = projection;
  const h = source.radius + target.radius,
    d = h + gap,
    r = scale(n, d);
  const r0 = plus(
    ns.length === 1 ? source.previous[0]! : weighted(ns, source.previous),
    weighted(nt, target.previous),
    -1
  );
  const elastic = opt.memory === 'elastic';
  const old = elastic && prior?.shear ? prior.shear.elasticSlip : [0, 0, 0];
  const fraction = elastic && previousGap > 0 ? gap / (gap - previousGap) : 1;
  const relative = plus(old, r0, -fraction);
  const rows = [...source.panel.nodes, ...target.panel.nodes].map((node, i) => {
    const onSource = i < ns.length,
      j = onSource ? i : i - ns.length;
    const w = onSource ? -ns[j]! : nt[j]!;
    const factor = (onSource ? source : target).radius / h;
    const delta = quaternionMultiply(
      orientation(q, node),
      quaternionConjugate(orientation(oldQ, node))
    );
    return {
      j,
      w,
      node,
      onSource,
      factor,
      alpha: factor * Math.abs(w),
      delta,
      trial: quaternionRotate(delta, relative),
    };
  });
  // Weighted increments of the nodal frames map previous material
  // separation and shear into the current configuration.
  const transport = (v: V) =>
    rows.reduce((x, i) => plus(x, quaternionRotate(i.delta, v), i.alpha), [0, 0, 0]);
  const carried = rows.reduce((x, i) => plus(x, i.trial, i.alpha), [0, 0, 0]);
  // The current material separation d*n is purely normal.
  const z = tangential(carried, n);
  const length = Math.hypot(...z);
  const kt = opt.shearStiffness ?? 0;
  const modulus = elastic ? kt : normal.factor * (kt + (dt ? (opt.shearDamping ?? 0) / dt : 0));
  const cap = opt.friction! * point.pressure;
  const sliding = length * modulus > cap;
  const k = sliding ? cap / length : modulus;
  const force = scale(z, -area * k);
  const moment = cross(r, force);
  const leverage = motion && cross(motion.arm, force);
  const extension = elastic ? scale(z, k / kt) : [0, 0, 0];
  const carriedOld = tangential(transport(old), n);
  const transportLoss = 0.5 * kt * Math.max(0, inner(old, old) - inner(carriedOld, carriedOld));
  // A dashpot can unload the normal traction to zero before the
  // midsurfaces separate. Clear any remaining spring energy just as
  // at geometric separation.
  const loss =
    elastic && cap === 0
      ? (prior?.shear?.elastic ?? 0)
      : area * (transportLoss + k * length * length * (elastic ? 1 - k / kt : 1));
  const pressureDerivative = normal.slope;
  const oldU = weighted(nu, target.previous),
    oldV = weighted(nv, target.previous);
  for (const row of rows)
    for (const axis of xyz) {
      const i = 6 * row.node + axis;
      internal[i]! += row.w * force[axis]!;
      internal[i + 3]! += row.alpha * moment[axis]!;
      if (leverage && row.onSource) internal[i + 3]! -= leverage[axis]!;
    }

  // Directional derivative of the transported relative material vector.
  // The target weights, the blended frame and both torque arms move.
  for (const [j, col] of rows.entries())
    for (const axis of xyz)
      for (const spin of [false, true]) {
        const at = 3 * j + axis;
        const slide = motion?.cols[6 * j + axis + (spin ? 3 : 0)];
        const U = slide ? slide.U : spin ? 0 : du[at]!,
          V = slide ? slide.V : spin ? 0 : dv[at]!;
        const dN = nu.map((x, i) => x * U + nv[i]! * V);
        const e = xyz.map((i) => (i === axis ? 1 : 0));
        const dr = slide ? slide.dr : spin ? [0, 0, 0] : plus(plus(scale(e, -col.w), a, -U), b, -V);
        const depth = -inner(n, dr);
        const dn = scale(plus(dr, n, depth), 1 / d);
        let change: V;
        if (spin && !slide) change = scale(cross(e, col.trial), col.alpha);
        else {
          const df =
            elastic && previousGap > 0 ? (previousGap * depth) / (gap - previousGap) ** 2 : 0;
          let drel = plus(scale(plus(scale(oldU, U), oldV, V), fraction), r0, -df);
          // When the barrel witness slides, the old material point also
          // changes. Its coordinate is fixed in the previous frame.
          if (slide) drel = plus(drel, slide.dOldArm, -fraction);
          change = transport(drel);
          if (spin) change = plus(change, cross(e, col.trial), col.alpha);
          for (const i of rows)
            if (!i.onSource) change = plus(change, i.trial, i.factor * dN[i.j]!);
        }
        const dz = plus(
          plus(tangential(change, n), dn, -inner(n, carried)),
          n,
          -inner(dn, carried)
        );
        const dk = sliding
          ? (opt.friction! * pressureDerivative * depth - (k * inner(z, dz)) / length) / length
          : !elastic && opt.law === 'hertz'
            ? (-0.5 * modulus * depth) / gap
            : 0;
        const dforce = scale(plus(scale(dz, k), z, dk), -area);
        const dm = plus(cross(dr, force), cross(r, dforce));
        const column = 6 * col.node + axis + (spin ? 3 : 0);
        if (motion && slide) {
          const dmArm = plus(cross(slide.dArm, force), cross(motion.arm, dforce));
          const base = 6 * rows[0]!.node + 3;
          for (const k of xyz) if (dmArm[k] !== 0) add(base + k, column, -dmArm[k]!);
        }
        for (const row of rows) {
          const dw = row.onSource ? 0 : dN[row.j]!;
          for (const k of xyz) {
            const index = 6 * row.node + k;
            const f = row.w * dforce[k]! + dw * force[k]!;
            const m = row.alpha * dm[k]! + row.factor * dw * moment[k]!;
            if (f !== 0) add(index, column, f);
            if (m !== 0) add(index + 3, column, m);
          }
        }
      }
  return {
    state: sliding ? 'slip' : elastic ? 'stick' : 'one-step',
    force,
    elasticSlip: extension,
    loss,
    elastic: 0.5 * kt * area * inner(extension, extension),
    sourceMoment: scale(moment, -source.radius / h),
    targetMoment: scale(moment, -target.radius / h),
  };
}
