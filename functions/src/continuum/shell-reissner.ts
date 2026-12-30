import {
  quaternionConjugate,
  quaternionFromRotationMatrix,
  quaternionFromAxisAngle,
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import { dot, cross, scale } from '../collision/vector';
import { InvalidDeformation } from './nonlinear';
import { corners, shape, type Facet, type ShellResponse } from './shell';
import { weighted, type PanelReference } from './shell-reference';
import type { SplineWorkspace } from './spline-rotation';
import { logarithmicShell, actualOffset, mixedOffset } from './shell-log';

/** Six-field resultants and strains resolved in the interpolated material triad.
 * U and V are the reference X and Y derivatives. Vector components follow
 * the rotated local X, Y and normal directions, respectively. */
export interface ReissnerResponse {
  strainU: number[];
  strainV: number[];
  curvatureU: number[];
  curvatureV: number[];
  forceU: number[];
  forceV: number[];
  momentU: number[];
  momentV: number[];
}

// Chrono 10 ChElasticityReissnerOrthotropic uses twice the transverse
// coefficients and the opposite transverse rotation from the symmetric
// laminate convention. Keep this conversion local to explicitly selected plies.
export function chronoOrthotropic(section: Facet): Facet {
  const reverse = (m: number[][], factor: number) =>
    m.map((row, i) => row.map((x, j) => (i === j ? factor : -factor) * x));
  return {
    ...section,
    transverse: reverse(section.transverse, 2),
    shear: 2 * section.shear,
    layers: section.layers.map((layer) => ({
      ...layer,
      shearTransform: reverse(layer.shearTransform, 1),
      transverse: reverse(layer.transverse, 2),
    })),
  };
}

// The first eight section components are the symmetric membrane, bending
// and transverse shear modes already integrated by the laminate section.
// The remaining four are skew shear, its z derivative and two drill curvatures.
export function reissnerStiffness(section: Facet, c: number[][], factor: number, chrono: boolean) {
  let a = 0,
    b = 0,
    d = 0;
  for (const layer of section.layers) {
    const t = layer.top - layer.bottom,
      middle = (layer.top + layer.bottom) / 2;
    const g = t * layer.planeStress[2]![2]!;
    a += g;
    b += middle * g;
    const arm = middle * middle + (t * t) / 12;
    d += g * arm;
    if (chrono)
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++)
          for (let k = 0; k < 2; k++) {
            const transform = layer.shearTransform[k]!;
            // Undo the transverse shear factor. The drill couple uses beta.
            c[10 + i]![10 + j]! +=
              factor * t * arm * (6 / 5) * layer.transverse[k]![k]! * transform[i]! * transform[j]!;
          }
  }
  c[8]![8] = a;
  c[8]![9] = c[9]![8] = b;
  c[9]![9] = d;
  if (!chrono) c[10]![10] = c[11]![11] = factor * d;
}

export function reissnerResponse(
  section: ShellResponse,
  v: number[],
  c: number[][],
  chrono = false
): ReissnerResponse {
  const sign = chrono ? 1 : -1;
  const [x, y, xy] = section.membrane,
    [mx, my, mxy] = section.moment;
  const skew = dot(c[8]!, v),
    couple = dot(c[9]!, v);
  return {
    strainU: [v[0]!, 0.5 * (v[2]! + v[8]!), v[6]!],
    strainV: [0.5 * (v[2]! - v[8]!), v[1]!, v[7]!],
    curvatureU: [sign * 0.5 * (v[5]! + v[9]!), v[3]!, v[10]!],
    curvatureV: [sign * v[4]!, 0.5 * (v[5]! - v[9]!), v[11]!],
    forceU: [x!, xy! + skew, section.shear[0]!],
    forceV: [xy! - skew, y!, section.shear[1]!],
    momentU: [sign * (mxy! + couple), mx!, dot(c[10]!, v)],
    momentV: [sign * my!, mxy! - couple, dot(c[11]!, v)],
  };
}

// Rotation-only jets store value, 12 spatial derivatives and 78 lower
// Hessian entries. The translational dependence is exactly linear.
type Jet = Float64Array;
type Vector = Jet[];
const offset = 13,
  size = 91;
function zero() {
  return new Float64Array(size);
}
function accumulate(out: Jet, a: Jet, scale = 1) {
  if (scale !== 0) for (let i = 0; i < out.length; i++) out[i]! += scale * a[i]!;
  return out;
}
function multiply(out: Jet, a: Jet, b: Jet, scale = 1) {
  const x = a[0]!,
    y = b[0]!;
  out[0]! += scale * x * y;
  let k = offset;
  for (let i = 1; i < offset; i++) {
    out[i]! += scale * (a[i]! * y + x * b[i]!);
    for (let j = 1; j <= i; j++, k++)
      out[k]! += scale * (a[k]! * y + x * b[k]! + a[i]! * b[j]! + b[i]! * a[j]!);
  }
  return out;
}
function reciprocal(v: Jet) {
  const x = 1 / v[0]!,
    first = -x * x,
    second = 2 * x * x * x;
  const out = zero();
  out[0] = x;
  let k = offset;
  for (let i = 1; i < offset; i++) {
    out[i] = first * v[i]!;
    for (let j = 1; j <= i; j++, k++) out[k] = first * v[k]! + second * v[i]! * v[j]!;
  }
  return out;
}
function project(v: Vector, direction: number[]) {
  const z = new Float64Array(v[0]!.length);
  for (let k = 0; k < 3; k++) accumulate(z, v[k]!, direction[k]!);
  return z;
}
function blend(nodes: Vector[], weights: number[]) {
  const q = [zero(), zero(), zero(), zero()];
  for (let a = 0; a < 4; a++)
    for (let k = 0; k < 4; k++) accumulate(q[k]!, nodes[a]![k]!, weights[a]!);
  return q;
}

// exp(dtheta/2) times q at zero spatial increment. The nodal signs must
// define one continuous short-arc lift, independent of the quaternion encoding.
function rotations(q: number[][]) {
  const aligned = q.map((v) => (dot(v, q[0]!) < 0 ? v.map((x) => -x) : v));
  return aligned.map((v, a) => {
    for (let i = 0; i < a; i++)
      if (dot(v, aligned[i]!) <= 1e-7)
        throw new InvalidDeformation('Ambiguous Reissner orientation. Refine the panel.');
    const jets = v.map((x) => {
      const z = zero();
      z[0] = x;
      for (let k = 3 * a; k < 3 * a + 3; k++) z[offset + (k * (k + 1)) / 2 + k] = -0.25 * x;
      return z;
    });
    for (let k = 0; k < 3; k++) {
      const i = 1 + ((k + 1) % 3),
        j = 1 + ((k + 2) % 3),
        p = 1 + 3 * a + k;
      jets[0]![p] = -0.5 * v[k + 1]!;
      jets[k + 1]![p] = 0.5 * v[0]!;
      jets[i]![p] = -0.5 * v[j]!;
      jets[j]![p] = 0.5 * v[i]!;
    }
    return jets;
  });
}

// With variable material directions, interpolate the complete nodal
// frame Q_i R_i. Remove the corresponding undeformed interpolant R_0.
// This makes a constant Q_i an exact rigid motion even on a trapezoid.
function frame(nodes: Vector[], weights: number[], reference?: number[][]) {
  const sum = (w: number[]) =>
    [0, 1, 2, 3].map((k) => w.reduce((v, x, i) => v + x * reference![i]![k]!, 0));
  const q0 = reference ? sum(weights) : undefined;
  const inverse = q0 ? quaternionConjugate(quaternionNormalize(q0)) : undefined;
  const local = (axis: number[]) => (inverse ? quaternionRotate(inverse, axis) : axis);
  const q = blend(nodes, weights),
    norm = zero();
  for (const a of q) multiply(norm, a, a);
  const inv = reciprocal(norm);
  // R(q/|q|) applied to a fixed reference direction.
  function rotated(direction: number[]) {
    const axis = local(direction);
    const s = q[0]!,
      v = q.slice(1),
      along = project(v, axis);
    const factor = multiply(zero(), s, s, 2);
    accumulate(factor, norm, -1);
    return v.map((x, k) => {
      const i = (k + 1) % 3,
        j = (k + 2) % 3;
      const z = accumulate(zero(), factor, axis[k]!);
      multiply(z, x, along, 2);
      multiply(z, s, v[i]!, 2 * axis[j]!);
      multiply(z, s, v[j]!, -2 * axis[i]!);
      return multiply(zero(), z, inv);
    });
  }
  // Body-frame axial vector of Rᵀ dR. The normalization derivative is real
  // and drops out of 2 Im(conjugate(q) dq) / |q|².
  function gradient(derivative: number[]) {
    const dq = blend(nodes, derivative);
    const curvature = [1, 2, 3].map((k) => {
      const i = (k % 3) + 1,
        j = (i % 3) + 1;
      const z = multiply(zero(), q[0]!, dq[k]!);
      multiply(z, q[k]!, dq[0]!, -1);
      multiply(z, q[i]!, dq[j]!, -1);
      multiply(z, q[j]!, dq[i]!);
      return multiply(zero(), z, inv, 2);
    });
    // For R = R(q) R_0^T the body curvature is R_0(k(q)-k_0).
    if (!inverse || !q0) return curvature;
    const rest = quaternionMultiply(inverse, sum(derivative));
    const magnitude = Math.hypot(...q0);
    for (const [k, v] of curvature.entries()) v[0]! -= (2 * rest[k + 1]!) / magnitude;
    return [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ].map((e) => project(curvature, local(e)));
  }
  return { rotated, gradient };
}

/** A shell strain component, its virtual gradient and its derivative with
 * respect to the actual pose. The actual gradient defaults to the virtual one. */
export interface ShellField {
  value: number;
  g: Float64Array;
  actual?: Float64Array;
  h: Float64Array;
}
export function shellField(): ShellField {
  return { value: 0, g: new Float64Array(24), h: new Float64Array(24 * 24) };
}
const index = Array.from({ length: 12 }, (_, i) => 6 * Math.floor(i / 3) + 3 + (i % 3));

function rotationPart(out: ShellField, z: Jet, scale: number) {
  out.value += z[0]! * scale;
  if (z.length !== size) {
    const actual = (out.actual ??= new Float64Array(24));
    for (const [a, i] of index.entries()) {
      out.g[i]! += z[1 + a]! * scale;
      actual[i]! += z[actualOffset + a]! * scale;
      for (const [b, j] of index.entries())
        out.h[24 * i + j]! += z[mixedOffset + 12 * a + b]! * scale;
    }
    return;
  }
  let k = offset;
  for (const [a, i] of index.entries()) {
    out.g[i]! += z[a + 1]! * scale;
    for (let b = 0; b <= a; b++, k++) {
      const j = index[b]!,
        v = z[k]! * scale;
      out.h[24 * i + j]! += v;
      if (i !== j) out.h[24 * j + i]! += v;
    }
  }
}
// axis · x_,i with its exact mixed translation-rotation Hessian.
function translation(out: ShellField, axis: Vector, dx: number[], fx: number[], scale = 1) {
  rotationPart(out, project(axis, fx), scale);
  for (let a = 0; a < 4; a++)
    for (let k = 0; k < 3; k++) {
      const i = 6 * a + k,
        w = scale * dx[a]!,
        z = axis[k]!;
      out.g[i]! += w * z[0]!;
      if (out.actual) out.actual[i]! += w * z[0]!;
      for (const [b, j] of index.entries()) {
        const v = w * z[b + 1]!;
        out.h[24 * i + j]! += out.actual ? w * z[actualOffset + b]! : v;
        out.h[24 * j + i]! += v;
      }
    }
}

// The derivative along r varies along s on a general bilinear panel.
// Resolve natural tangents into an orthonormal frame aligned with that
// derivative. The Jacobian and normal are unchanged by this rotation.
export function localSection(e: Facet, r: number, s: number, ref?: PanelReference) {
  const basis = shape(e, r, s);
  if (ref) {
    // Use both actual three-dimensional tangents of the bilinear patch.
    // The projected facet has already passed the orientation check.
    const u = weighted(basis.dr, ref.offsets),
      v = weighted(basis.ds, ref.offsets);
    const normal = cross(u, v),
      area = Math.hypot(...normal),
      length = Math.hypot(...u);
    const x = scale(u, 1 / length),
      z = scale(normal, 1 / area),
      y = cross(z, x);
    return {
      ...basis,
      axes: { x, y, z },
      xr: length,
      yr: 0,
      xs: dot(x, v),
      ys: area / length,
      jacobian: area,
    };
  }
  const { xr, yr, xs, ys, jacobian } = basis;
  const h = Math.hypot(xr, yr);
  const c = xr / h,
    b = yr / h;
  const x = e.x.map((v, i) => c * v + b * e.y[i]!);
  const y = e.y.map((v, i) => c * v - b * e.x[i]!);
  return { ...basis, axes: { x, y, z: e.z }, xr: h, yr: 0, xs: c * xs + b * ys, ys: jacobian / h };
}

/** Nodal material rotations relative to the facet frame. */
export function tangentRotations(e: Facet, ref?: PanelReference) {
  if (ref) {
    const basis = (a: { x: number[]; y: number[]; z: number[] }) =>
      quaternionFromRotationMatrix([0, 1, 2].map((i) => [a.x[i]!, a.y[i]!, a.z[i]!]));
    const inverse = quaternionConjugate(basis(e));
    const frames = corners.map(([r, t]) =>
      quaternionMultiply(basis(localSection(e, r, t, ref).axes), inverse)
    );
    // A signed reference lift must be the same in the current and
    // undeformed interpolation, even on a tilted or reordered panel.
    for (const [i, q] of frames.entries()) {
      if (dot(q, frames[0]!) < 0) for (let j = 0; j < 4; j++) q[j] = -q[j]!;
      for (let j = 0; j < i; j++)
        if (!(dot(q, frames[j]!) > 1e-7))
          throw new RangeError('Ambiguous Reissner reference orientation. Refine the panel.');
    }
    return frames;
  }
  return [-1, -1, 1, 1].map((s) => {
    const { xr, yr } = shape(e, 0, s);
    return quaternionFromAxisAngle(e.z, Math.atan2(yr, xr));
  });
}

type Tie = { gradient: number[]; values: number[]; normal?: number[] };
type Point = {
  axes?: { x: number[]; y: number[]; z: number[] };
  n: number[];
  dx: number[];
  dy: number[];
  shearWeights: number[][];
};

/** Build the selected material orientation field and tie the transverse
 * shear at edge midpoints before evaluating the in-plane stations. */
export function reissnerGeometry(
  section: Facet,
  ties: Tie[],
  positions: number[][],
  quaternions: number[][],
  chrono = false,
  reference?: number[][],
  interpolation: 'normalized' | 'logarithmic' | 'chrono-10' = 'normalized',
  work: SplineWorkspace = new Map()
) {
  const sign = chrono ? 1 : -1;
  function normalized() {
    const nodes = rotations(
      reference ? quaternions.map((q, i) => quaternionMultiply(q, reference[i]!)) : quaternions
    );
    return (n: number[]) => frame(nodes, n, reference);
  }
  const interpolate =
    interpolation === 'normalized'
      ? normalized()
      : logarithmicShell(section, quaternions, reference, interpolation === 'chrono-10', work);
  const transverse = ties.map(({ gradient, values, normal }) => {
    const d = interpolate(values).rotated(normal ?? section.z);
    const out = shellField();
    translation(out, d, gradient, weighted(gradient, positions));
    return out;
  });
  return ({ n, dx, dy, shearWeights, axes = section }: Point) => {
    const state = interpolate(n);
    const a = state.rotated(axes.x),
      b = state.rotated(axes.y);
    const fx = weighted(dx, positions),
      fy = weighted(dy, positions);
    const data = Array.from({ length: 12 }, shellField);
    translation(data[0]!, a, dx, fx);
    translation(data[1]!, b, dy, fy);
    data[0]!.value -= 1;
    data[1]!.value -= 1;
    translation(data[2]!, b, dx, fx);
    translation(data[2]!, a, dy, fy);
    translation(data[8]!, b, dx, fx);
    translation(data[8]!, a, dy, fy, -1);
    const u = state.gradient(dx),
      v = state.gradient(dy);
    const ux = project(u, axes.x),
      vy = project(v, axes.y);
    rotationPart(data[3]!, project(u, axes.y), 1);
    rotationPart(data[4]!, project(v, axes.x), sign);
    rotationPart(data[5]!, vy, 1);
    rotationPart(data[5]!, ux, sign);
    rotationPart(data[9]!, vy, -1);
    rotationPart(data[9]!, ux, sign);
    rotationPart(data[10]!, project(u, axes.z), 1);
    rotationPart(data[11]!, project(v, axes.z), 1);
    for (let k = 0; k < 2; k++)
      for (const [i, tie] of transverse.entries()) {
        const w = shearWeights[k]![i]!,
          out = data[6 + k]!;
        out.value += w * tie.value;
        if (tie.actual) {
          const actual = (out.actual ??= new Float64Array(24));
          for (let j = 0; j < 24; j++) actual[j]! += w * tie.actual[j]!;
        }
        for (let j = 0; j < 24; j++) out.g[j]! += w * tie.g[j]!;
        for (let j = 0; j < 24 * 24; j++) out.h[j]! += w * tie.h[j]!;
      }
    return data;
  };
}
