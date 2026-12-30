import { dot } from '../collision/vector';
import { InvalidDeformation } from './nonlinear';
import type { Facet, ShellResponse } from './shell';
import { weighted } from './shell-reference';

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
  if (scale !== 0) for (let i = 0; i < size; i++) out[i]! += scale * a[i]!;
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
  const z = zero();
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

function frame(nodes: Vector[], weights: number[]) {
  const q = blend(nodes, weights),
    norm = zero();
  for (const a of q) multiply(norm, a, a);
  const inv = reciprocal(norm);
  // R(q/|q|) applied to a fixed reference direction.
  function rotated(axis: number[]) {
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
    return [1, 2, 3].map((k) => {
      const i = (k % 3) + 1,
        j = (i % 3) + 1;
      const z = multiply(zero(), q[0]!, dq[k]!);
      multiply(z, q[k]!, dq[0]!, -1);
      multiply(z, q[i]!, dq[j]!, -1);
      multiply(z, q[j]!, dq[i]!);
      return multiply(zero(), z, inv, 2);
    });
  }
  return { rotated, gradient };
}

function field() {
  return { value: 0, g: new Float64Array(24), h: new Float64Array(24 * 24) };
}
type Field = ReturnType<typeof field>;
const index = Array.from({ length: 12 }, (_, i) => 6 * Math.floor(i / 3) + 3 + (i % 3));

function rotationPart(out: Field, z: Jet, scale: number) {
  out.value += z[0]! * scale;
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
function translation(out: Field, axis: Vector, dx: number[], fx: number[], scale = 1) {
  rotationPart(out, project(axis, fx), scale);
  for (let a = 0; a < 4; a++)
    for (let k = 0; k < 3; k++) {
      const i = 6 * a + k,
        w = scale * dx[a]!,
        z = axis[k]!;
      out.g[i]! += w * z[0]!;
      for (const [b, j] of index.entries()) {
        const v = w * z[b + 1]!;
        out.h[24 * i + j]! += v;
        out.h[24 * j + i]! += v;
      }
    }
}

type Tie = { gradient: number[]; values: number[] };
type Point = { n: number[]; dx: number[]; dy: number[]; shearWeights: number[][] };

/** Build a normalized bilinear orientation field and tie the transverse
 * shear at edge midpoints before evaluating the in-plane stations. */
export function reissnerGeometry(
  section: Facet,
  ties: Tie[],
  positions: number[][],
  quaternions: number[][],
  chrono = false
) {
  const sign = chrono ? 1 : -1;
  const nodes = rotations(quaternions);
  const transverse = ties.map(({ gradient, values }) => {
    const d = frame(nodes, values).rotated(section.z);
    const out = field();
    translation(out, d, gradient, weighted(gradient, positions));
    return out;
  });
  return ({ n, dx, dy, shearWeights }: Point) => {
    const state = frame(nodes, n);
    const a = state.rotated(section.x),
      b = state.rotated(section.y);
    const fx = weighted(dx, positions),
      fy = weighted(dy, positions);
    const data = Array.from({ length: 12 }, field);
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
    const ux = project(u, section.x),
      vy = project(v, section.y);
    rotationPart(data[3]!, project(u, section.y), 1);
    rotationPart(data[4]!, project(v, section.x), sign);
    rotationPart(data[5]!, vy, 1);
    rotationPart(data[5]!, ux, sign);
    rotationPart(data[9]!, vy, -1);
    rotationPart(data[9]!, ux, sign);
    rotationPart(data[10]!, project(u, section.z), 1);
    rotationPart(data[11]!, project(v, section.z), 1);
    for (let k = 0; k < 2; k++)
      for (const [i, tie] of transverse.entries()) {
        const w = shearWeights[k]![i]!,
          out = data[6 + k]!;
        out.value += w * tie.value;
        for (let j = 0; j < 24; j++) out.g[j]! += w * tie.g[j]!;
        for (let j = 0; j < 24 * 24; j++) out.h[j]! += w * tie.h[j]!;
      }
    return data;
  };
}
