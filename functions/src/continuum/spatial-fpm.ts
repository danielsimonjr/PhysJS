// Material-section kinematics for a corotating Timoshenko member. A fixed
// material station can move in all directions when either end rotates.
import { cross } from './ancf-beam-kinematics';
import { corotatedFields, transportedFrame, type SpatialMember } from './spatial-element';
import { sectionRotations } from './spline-rotation';
import { massRule, matrixShapes } from './tapered-beam';
import type { Vector } from './beam-differential';
import { scalar } from './common';

type M = number[][];
const xyz = [0, 1, 2];
const zeros = () => [0, 0, 0];

interface Station {
  t: number;
  weight: number;
  shape: M;
  strain: M;
  mass: number;
  offset: number[];
  tensor: M;
  damping?: M;
}

// Keep compiled quadrature out of the checkpoint identity. A reconstructed
// beam retains the reference profile, mass rule and damping factors.
const cache = new WeakMap<SpatialMember, Station[]>();
export function fpmStations(member: SpatialMember) {
  const cached = cache.get(member);
  if (cached) return cached;
  const profile = member.profile!,
    factors = member.dynamics!.factors;
  const points: Station[] = [];
  massRule(profile, (t, w) => {
    const {
      shape,
      strain,
      massMatrix: m,
      rigidityMatrix: C,
    } = matrixShapes(profile, member.length, t);
    const mu = m[0]![0]!,
      y = -m[0]![5]! / mu,
      z = m[0]![4]! / mu;
    // The consistent reference operator acts at the line. Evolve world
    // linear momentum at the centroid and spin about that centroid.
    const yy = m[4]![4]! - mu * z * z,
      zz = m[5]![5]! - mu * y * y,
      h = m[4]![5]! + mu * y * z;
    const b = factors?.[0].map((v, i) => (1 - t) * v + t * factors[1][i]!);
    const damping =
      b && C.map((r, i) => r.map((v, j) => scalar('FPM damping', b[i]! * v * b[j]!, 'finite')));
    points.push({
      t,
      weight: w * member.length,
      shape,
      strain,
      mass: mu,
      offset: [0, y, z],
      tensor: [
        [yy + zz, 0, 0],
        [0, yy, h],
        [0, h, zz],
      ],
      ...(damping && { damping }),
    });
  });
  cache.set(member, points);
  return points;
}

const slots = Array.from({ length: 12 }, (_, i) => i);
export interface MatrixPoint {
  mass: number;
  dofs: number[];
  B: M;
  J: M;
  tensor: M;
  offset: number[];
  tensorSpin?: M;
  variation: (i: number, j: number) => { dB: number[]; dJ: number[] };
}

/** Differentiate centroid position and finite section orientation. All
 * derivatives refer to left (world) increments, including the Lie bracket
 * at a control where both differentiations act on the same rotation. */
export function visitMatrixInertia(
  member: SpatialMember,
  u: Float64Array,
  q: Float64Array,
  differentiate: boolean,
  visit: (p: MatrixPoint) => void
) {
  if (member.dynamics!.transported) {
    const axes = transport(member, u, q);
    for (const p of fpmStations(member)) visit(transportedPoint(member, p, axes));
    return;
  }
  const { D, frame, interpolate } = corotatedFields(member, u, q);
  const { rotate, exp } = sectionRotations(D);
  const dofs = slots.map((i) => 6 * member.nodes[i < 6 ? 0 : 1]! + (i % 6));
  const localAxes = xyz.map((i) => xyz.map((j) => D.variable(Number(i === j))));
  const world = (v: Vector) =>
    xyz.map((i) => frame.reduce((s, d, j) => D.linear(s, D.product(d[i]!, v[j]!)), D.variable(0)));
  for (const p of fpmStations(member)) {
    const field = interpolate(p.shape);
    const rot = exp(field.slice(3));
    const axes = localAxes.map((e) => world(rotate(rot, e)));
    const r = field.slice(0, 3);
    r[0] = D.linear(r[0]!, D.variable(member.length * p.t));
    const center = world(r).map((x, i) => D.linear(x, D.variable(0, i)));
    const c = axes.reduce(
      (sum, a, j) => D.combine(sum, a, p.offset[j]!),
      xyz.map(() => D.variable(0))
    );
    const centroid = D.combine(center, c);
    const R = axes.map(D.values);
    // World tensor is R Jc R^T, where R is stored by columns.
    const tensor = worldTensor(p, R);
    const gradient = (v: Vector) => slots.map((i) => v.map((x) => x[i + 1]!));
    const B = gradient(centroid),
      dR = axes.map(gradient);
    const second = (v: Vector) => v.map((x) => D.actionsFromEnergy(x, 1).tangent);
    const d2R = differentiate ? axes.map(second) : [];
    const d2x = differentiate ? second(centroid) : [];
    // ω_i = 1/2 sum_a R_a × ∂_i R_a.
    const J = slots.map((i) => {
      const w = zeros();
      for (const k of xyz) {
        const a = cross(R[k]!, dR[k]![i]!);
        for (const l of xyz) w[l]! += 0.5 * a[l]!;
      }
      return w;
    });
    function variation(i: number, j: number) {
      const dB = d2x.map((H) => H[i]![j]!);
      const dJ = zeros();
      for (const k of xyz) {
        const a = cross(dR[k]![j]!, dR[k]![i]!);
        const b = cross(
          R[k]!,
          d2R[k]!.map((H) => H[i]![j]!)
        );
        for (const l of xyz) dJ[l]! += 0.5 * (a[l]! + b[l]!);
      }
      return { dB, dJ };
    }
    visit({ mass: p.mass * p.weight, dofs, tensor, offset: D.values(c), B, J, variation });
  }
}

function worldTensor(p: Station, R: M) {
  return xyz.map((i) =>
    xyz.map(
      (j) =>
        p.weight *
        p.tensor.reduce(
          (sum, row, a) => sum + R[a]![i]! * row.reduce((y, x, b) => y + x * R[b]![j]!, 0),
          0
        )
    )
  );
}

// In the transported convention both ends use the same current basis.
// Store the spatial spin of that basis for each of the twelve increments.
function transport(member: SpatialMember, u: Float64Array, q: Float64Array) {
  const axes = transportedFrame(member, u, q);
  const R = axes.map((a) => a.map((x) => x[0]!));
  const spin = slots.map((i) => {
    const w = zeros();
    for (const k of xyz) {
      const d = cross(
        R[k]!,
        axes[k]!.map((v) => v[i + 1]!)
      );
      for (const l of xyz) w[l]! += 0.5 * d[l]!;
    }
    return w;
  });
  const world = (v: number[]) => xyz.map((i) => xyz.reduce((s, a) => s + R[a]![i]! * v[a]!, 0));
  const local = (row: number[], i: number) =>
    xyz.reduce((s, k) => s + row[i - (i % 3) + k]! * R[k]![i % 3]!, 0);
  return { R, spin, world, local };
}

function transportedPoint(
  member: SpatialMember,
  p: Station,
  axes: ReturnType<typeof transport>
): MatrixPoint {
  const { R, spin, world, local } = axes;
  const offset = world(p.offset);
  const J = slots.map((i) => world(p.shape.slice(3).map((row) => local(row, i))));
  const B = slots.map((i) => {
    const d = cross(J[i]!, offset);
    return world(p.shape.slice(0, 3).map((row) => local(row, i))).map((x, k) => x + d[k]!);
  });
  // A world velocity map A = R A0 R^T has variation [w]× A - A [w]×.
  function derivative(A: M, i: number, j: number) {
    const w = spin[j]!,
      start = i - (i % 3);
    const d = cross(w, A[i]!);
    const basis = zeros();
    basis[i % 3] = 1;
    const e = cross(w, basis);
    for (const k of xyz) for (const l of xyz) d[k]! -= e[l]! * A[start + l]![k]!;
    return d;
  }
  return {
    dofs: slots.map((i) => 6 * member.nodes[i < 6 ? 0 : 1]! + (i % 6)),
    mass: p.mass * p.weight,
    tensor: worldTensor(p, R),
    offset,
    B,
    J,
    tensorSpin: spin,
    variation: (i, j) => ({ dB: derivative(B, i, j), dJ: derivative(J, i, j) }),
  };
}

export function matrixRateRows(member: SpatialMember, u: Float64Array, q: Float64Array) {
  if (!member.dynamics!.transported) {
    const { D, interpolate } = corotatedFields(member, u, q);
    return (A: M) => interpolate(A).map((e) => D.actionsFromEnergy(e, 1));
  }
  const { spin, local } = transport(member, u, q);
  return (A: M) =>
    A.map((row) => {
      const endActions = slots.map((i) => local(row, i));
      const tangent = slots.map((i) =>
        spin.map((w) => cross(w, endActions.slice(i - (i % 3), i - (i % 3) + 3))[i % 3]!)
      );
      return { endActions, tangent };
    });
}
