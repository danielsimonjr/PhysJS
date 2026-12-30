import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import type { SpatialAdd } from './spatial-linear';
import { fields, scalar } from './common';
import { InvalidDeformation } from './nonlinear';
import type { Facet } from './shell';
import {
  readSliding,
  slidingPoint,
  type ShellSliding,
  type ShellSlidingPoint,
  type SlidingBase,
} from './shell-sliding';

/** Pair the upper face of one panel with the lower face of another. */
export interface CohesiveInterface {
  /** Zero-based panel indices. The four corner pairs must coincide at the interface. */
  readonly lower: number;
  readonly upper: number;
  /** Initial traction per metre of opening and of tangential slip (Pa/m). */
  readonly normalStiffness: number;
  readonly shearStiffness: number;
  /** Peak tensile traction in Pa. */
  readonly strength: number;
  /** Work per reference area for complete separation in J/m². */
  readonly fractureEnergy: number;
  /** Fraction of tensile and shear stiffness already lost, in [0, 1]. */
  readonly initialDamage?: number;
  /** Switch to finite sliding and dry friction at complete local failure. */
  readonly sliding?: ShellSliding;
}

/** Resolved tensile envelope. Derived openings are in metres. */
export interface CohesiveLaw extends CohesiveInterface {
  readonly onset: number;
  readonly failure: number;
}

/** State at a point on a cohesive interface. */
export interface CohesivePoint {
  /** Weight in reference m². */
  area: number;
  /** World upper minus lower face displacement in m and current mean unit normal. */
  gap: number[];
  normal: number[];
  /** Signed normal separation in m, positive in tension. */
  opening: number;
  /** Tangential separation in world metres. After release, tangential
   * traction divided by shear stiffness, retained only for elastic memory. */
  slip: number[];
  /** Internal traction on the upper side per reference area in world Pa. */
  traction: number[];
  /** Largest effective separation to date in m, including this trial. */
  peak: number;
  damage: number;
  /** Stored and dissipated energy densities in J/m². */
  elastic: number;
  dissipated: number;
  /** Present after full damage when finite sliding is enabled. */
  sliding?: ShellSlidingPoint;
}

/** Computed response of a cohesive interface. */
export interface CohesiveResponse {
  /** True after complete release to automatic shell contact. */
  detached?: boolean;
  lower: number;
  upper: number;
  /** Integrated energies in J. */
  elastic: number;
  dissipated: number;
  /** Two-by-two Gauss points, in element corner order. */
  points: CohesivePoint[];
}

export interface Panel {
  section: Facet;
  nodes: number[];
  reference?: { d: number[][] };
  gauss: { n: number[]; jacobian: number; reference?: { upperArea: number } }[];
}

function restDirector(e: Panel, i: number) {
  return e.reference?.d[i] ?? e.section.z;
}

function halfThickness(e: Panel) {
  return -e.section.layers[0]!.bottom;
}

/** Validate interface definitions against the model. */
export function cohesiveInterfaces(
  input: readonly CohesiveInterface[] = [],
  panels: Panel[],
  rest: Float64Array
) {
  if (!Array.isArray(input)) throw new TypeError('Expected cohesive interfaces');
  const bottom = new Set<number>(),
    top = new Set<number>();
  const history = new Float64Array(input.length * 4);
  const interfaces = Array.from(input, (c: CohesiveInterface, i): CohesiveLaw => {
    fields('cohesive interface', c, [
      'lower',
      'upper',
      'normalStiffness',
      'shearStiffness',
      'strength',
      'fractureEnergy',
      'initialDamage',
      'sliding',
    ]);
    const { lower, upper, initialDamage = 0 } = c;
    if (
      ![lower, upper].every((id) => Number.isInteger(id) && id >= 0 && id < panels.length) ||
      lower === upper
    )
      throw new RangeError('Expected two distinct shell elements');
    if (top.has(lower) || bottom.has(upper))
      throw new RangeError('Shell face already assigned to a cohesive interface');
    top.add(lower);
    bottom.add(upper);
    const lo = panels[lower]!,
      hi = panels[upper]!;
    const h0 = halfThickness(lo),
      h1 = halfThickness(hi);
    for (let a = 0; a < 4; a++) {
      const l = restDirector(lo, a),
        u = restDirector(hi, a);
      if (dot(l, u) < 1 - 1e-12)
        throw new RangeError('Cohesive panels require matching orientations');
      for (let k = 0; k < 3; k++) {
        const offset = rest[3 * hi.nodes[a]! + k]! - rest[3 * lo.nodes[a]! + k]!;
        if (Math.abs(offset - h0 * l[k]! - h1 * u[k]!) > 1e-9 * (h0 + h1))
          throw new RangeError('Cohesive faces must coincide in matching corner order');
      }
    }
    for (const key of ['normalStiffness', 'shearStiffness', 'strength', 'fractureEnergy'] as const)
      scalar(key, c[key]);
    const onset = scalar('damage onset', c.strength / c.normalStiffness);
    const failure = scalar('failure opening', (2 * c.fractureEnergy) / c.strength);
    if (onset >= failure) throw new RangeError('Failure opening must exceed damage onset');
    if (scalar('initialDamage', initialDamage, 'nonNegative') > 1)
      throw new RangeError('Expected initialDamage at most one');
    if (initialDamage > 0) {
      const peak =
        initialDamage === 1 ? failure : onset / (1 - initialDamage * (1 - onset / failure));
      history.fill(peak, 4 * i, 4 * i + 4);
    }
    return {
      ...c,
      onset,
      failure,
      ...(c.sliding !== undefined && { sliding: readSliding(c.sliding, lower, upper, panels) }),
    };
  });
  return {
    interfaces,
    separationHistory: history,
    slidingHistory: new Float64Array(interfaces.some((c) => c.sliding) ? history.length * 4 : 0),
  };
}

function dot(a: number[], b: number[]) {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

/** Compute the remaining cohesive fraction from the peak opening. */
export function cohesiveRemaining({ onset, failure }: CohesiveLaw, peak: number) {
  return peak <= onset
    ? 1
    : peak >= failure
      ? 0
      : (onset / peak) * ((failure - peak) / (failure - onset));
}

function kinematics(
  faces: Panel[],
  axes: number[][],
  u: Float64Array,
  n: number[],
  b?: Float64Array
) {
  const gap = [0, 0, 0],
    mean = [0, 0, 0];
  // Subtract paired displacements before interpolation. At rest the two
  // face offsets cancel the midsurface separation exactly.
  for (let a = 0; a < 4; a++)
    for (let k = 0; k < 3; k++)
      gap[k]! += n[a]! * (u[3 * faces[1]!.nodes[a]! + k]! - u[3 * faces[0]!.nodes[a]! + k]!);
  // Columns of the gap and mean-director Jacobian, in element DOF order.
  for (const [i, d] of axes.entries()) {
    const f = faces[i < 4 ? 0 : 1]!;
    const a = i % 4,
      w = n[a]!,
      signed = i < 4 ? -w : w;
    const arm = -halfThickness(f) * w;
    for (let k = 0; k < 3; k++) {
      gap[k]! += arm * (d[k]! - restDirector(f, a)[k]!);
      mean[k]! += 0.5 * w * d[k]!;
      if (!b) continue;
      b[(6 * i + k) * 6 + k] = signed;
      const j = (k + 1) % 3,
        l = (k + 2) % 3;
      // delta d = delta theta cross d
      const r = (6 * i + 3 + k) * 6;
      b[r + j] = -arm * d[l]!;
      b[r + l] = arm * d[j]!;
      b[r + 3 + j] = -0.5 * w * d[l]!;
      b[r + 3 + l] = 0.5 * w * d[j]!;
    }
  }
  return { gap, mean };
}

function separation(law: CohesiveLaw, gap: number[], mean: number[]) {
  const { normalStiffness: kn, shearStiffness: ks } = law;
  const length = Math.hypot(...mean);
  if (!(length > 1e-8)) throw new InvalidDeformation('Opposed cohesive face directors');
  const normal = mean.map((v) => v / length);
  const opening = dot(gap, normal);
  const slip = gap.map((v, i) => v - opening * normal[i]!);
  const effective = Math.hypot(
    Math.max(0, opening),
    (Math.sqrt(ks) / Math.sqrt(kn)) * Math.hypot(...slip)
  );
  return { length, normal, opening, slip, effective };
}

// Instantaneous openings for peak localization. These must remain available
// during unloading, when the stored history already exceeds the current gap.
/** Evaluate separation at the sample points of each cohesive interface. */
export function cohesiveOpenings(s: {
  interfaces: readonly CohesiveLaw[];
  elements: readonly Panel[];
  rotation: Float64Array;
  displacement: Float64Array;
  separationHistory: Float64Array;
}) {
  const values = new Float64Array(4 * s.interfaces.length);
  for (const [i, law] of s.interfaces.entries()) {
    const faces = [s.elements[law.lower]!, s.elements[law.upper]!];
    const axes = faces.flatMap((f) =>
      f.nodes.map((node, k) =>
        quaternionRotate(
          Array.from(s.rotation.subarray(4 * node, 4 * node + 4)),
          restDirector(f, k)
        )
      )
    );
    for (const [j, { n }] of faces[0]!.gauss.entries()) {
      if (
        (law.sliding || ('selfContact' in s && s.selfContact)) &&
        s.separationHistory[4 * i + j]! >= law.failure
      ) {
        values[4 * i + j] = law.failure;
        continue;
      }
      const { gap, mean } = kinematics(faces, axes, s.displacement, n);
      values[4 * i + j] = separation(law, gap, mean).effective;
    }
  }
  return values;
}

// Differentiate the incremental potential in the six variables (gap, mean
// director). Damage evolves only on the increasing effective-opening envelope.
// Psi + D is continuous and has the physical traction as its gap derivative.
function constitutive(law: CohesiveLaw, gap: number[], mean: number[], old: number, area: number) {
  const { normalStiffness: kn, shearStiffness: ks, onset, failure } = law;
  const { length, normal, opening, slip, effective } = separation(law, gap, mean);
  const peak = Math.max(old, effective);
  const fraction = Math.min(1, Math.max(0, (peak - onset) / (failure - onset)));
  const remaining = cohesiveRemaining(law, peak);
  const dissipated = law.fractureEnergy * fraction;
  const elastic = 0.5 * kn * (remaining * effective ** 2 + Math.min(0, opening) ** 2);
  // The compression penalty is undamaged even after complete separation.
  const shear = remaining * ks;
  const contrast = (opening >= 0 ? remaining * kn : kn) - shear;
  const dn = slip.map((v) => v / length);
  const dg = [...normal, ...dn];
  const gradient = dg.map((v, i) => contrast * opening * v + (i < 3 ? shear * gap[i]! : 0));
  const traction = gradient.slice(0, 3);
  const point = {
    area,
    gap,
    normal,
    opening,
    slip,
    traction,
    peak,
    damage: 1 - remaining,
    elastic,
    dissipated,
  };

  // d²(g · n) for n = a / |a|. Include changes in the direction of the
  // interface, so that off-axis slip and compression conserve angular momentum.
  const hessian = new Float64Array(36);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const p = (i === j ? 1 : 0) - normal[i]! * normal[j]!;
      hessian[6 * i + j + 3] = hessian[6 * (j + 3) + i] = p / length;
      hessian[6 * (i + 3) + j + 3] =
        -(opening * p + slip[i]! * normal[j]! + slip[j]! * normal[i]!) / (length * length);
    }
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++)
      hessian[6 * i + j] =
        (i === j && i < 3 ? shear : 0) +
        contrast * (dg[i]! * dg[j]! + opening * hessian[6 * i + j]!);
  if (effective > old && peak > onset && peak < failure) {
    const c = (opening >= 0 ? kn : 0) - ks;
    const driver = dg.map((v, i) => c * opening * v + (i < 3 ? ks * gap[i]! : 0));
    // The evolving scalar damage subtracts a rank-one softening term.
    const slope = ((failure / (failure - onset)) * (onset / peak)) / (kn * peak ** 2);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) hessian[6 * i + j]! -= slope * driver[i]! * driver[j]!;
  }
  return { point, gradient, hessian };
}

/** Assemble the contributions of a cohesive law. */
export function assembleCohesive(
  law: CohesiveLaw,
  panels: readonly Panel[],
  directors: number[][][],
  u: Float64Array,
  history: Float64Array,
  base: SlidingBase,
  index: number,
  internal: Float64Array,
  add: SpatialAdd,
  automatic = false
): CohesiveResponse {
  const { lower, upper } = law;
  const faces = [panels[lower]!, panels[upper]!];
  const dofs = faces.flatMap((f) => f.section.dofs);
  const axes = [...directors[lower]!, ...directors[upper]!];
  const points: CohesivePoint[] = [];
  let elastic = 0,
    dissipated = 0;
  // A partly bonded panel retains the matching compression law. Hand over
  // the entire panel pair to two-sided proximity only at complete release.
  const detached =
    automatic &&
    faces[0]!.gauss.every(({ n }, j) => {
      if (history[4 * index + j]! >= law.failure) return true;
      const { gap, mean } = kinematics(faces, axes, u, n);
      return separation(law, gap, mean).effective >= law.failure;
    });
  for (const [p, { n, jacobian, reference }] of faces[0]!.gauss.entries()) {
    const area = reference?.upperArea ?? jacobian;
    if (detached) {
      // Opposed directors are legal after detachment. The mean normal
      // is diagnostic only and vanishes when the directors cancel.
      const { gap, mean } = kinematics(faces, axes, u, n);
      const size = Math.hypot(...mean);
      const normal = mean.map((x) => (size > 1e-8 ? x / size : 0)),
        opening = dot(gap, normal);
      points.push({
        area,
        gap,
        normal,
        opening,
        slip: gap.map((x, k) => x - opening * normal[k]!),
        traction: [0, 0, 0],
        peak: Math.max(history[4 * index + p]!, law.failure),
        damage: 1,
        elastic: 0,
        dissipated: law.fractureEnergy,
      });
      dissipated += area * law.fractureEnergy;
      continue;
    }
    if (law.sliding) {
      const id = 4 * index + p,
        old = history[id]!;
      let failed = old >= law.failure;
      if (!failed) {
        const { gap, mean } = kinematics(faces, axes, u, n);
        failed = separation(law, gap, mean).effective >= law.failure;
      }
      if (failed) {
        const point = slidingPoint(
          law,
          panels,
          directors,
          base,
          u,
          id,
          n,
          area,
          Math.max(old, law.failure),
          old < law.failure,
          internal,
          add
        );
        points.push(point);
        elastic += area * point.elastic;
        dissipated += area * point.dissipated;
        continue;
      }
    }
    const b = new Float64Array(48 * 6);
    const { gap, mean } = kinematics(faces, axes, u, n, b);
    const { point, gradient, hessian } = constitutive(
      law,
      gap,
      mean,
      history[4 * index + p]!,
      area
    );
    points.push(point);
    elastic += area * point.elastic;
    dissipated += area * point.dissipated;
    const row = new Float64Array(6);
    for (const [a, i] of dofs.entries()) {
      row.fill(0);
      for (let k = 0; k < 6; k++) {
        const x = area * b[6 * a + k]!;
        if (!x) continue;
        internal[i]! += x * gradient[k]!;
        for (let j = 0; j < 6; j++) row[j]! += x * hessian[6 * k + j]!;
      }
      for (const [c, j] of dofs.entries()) {
        let value = 0;
        for (let k = 0; k < 6; k++) value += row[k]! * b[6 * c + k]!;
        add(i, j, value);
      }
    }
    // Derivative of each spatial moment d × f with respect to d itself,
    // in addition to Bᵀ H B. (delta theta × d) × f = (d fᵀ − (d · f)I) delta theta.
    for (const [a, d] of axes.entries()) {
      const h = halfThickness(faces[a < 4 ? 0 : 1]!);
      const force = point.traction.map(
        (t, k) => area * n[a % 4]! * (0.5 * gradient[3 + k]! - h * t)
      );
      const projection = dot(d, force),
        r = dofs[6 * a + 3]!;
      for (let k = 0; k < 3; k++)
        for (let j = 0; j < 3; j++)
          add(r + k, r + j, d[k]! * force[j]! - (k === j ? projection : 0));
    }
  }
  return { lower, upper, points, elastic, dissipated, ...(detached && { detached: true }) };
}
