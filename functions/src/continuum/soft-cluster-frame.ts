/** Mass-weighted rigid fit and its exact velocity Jacobian. */
import {
  quaternionFromAxisAngle,
  quaternionFromRotationMatrix,
  quaternionRotate,
  svd,
} from '@danielsimonjr/mathts-functions';
import { add, cross, dot, scale, sub, type Vec } from '../collision/vector';
import { getPosition, getLinearVelocity } from '../world/bodies';
import { simplex } from './soft-volume';
import { isSoftClusterLive, type SoftCluster } from './soft-cluster';

const zero = () => [0, 0, 0];
const triple = (v: ArrayLike<number>) => [v[0]!, v[1]!, v[2] ?? 0];

// Maximize sum m_i x_i . R r_i subject to a proper rotation. Here x and
// r are measured from their respective mass centers, and H=sum m_i x_i r_i^T.
export function fit(H: number[][], planar: boolean) {
  if (planar) {
    const a = H[0]![0]! + H[1]![1]!,
      b = H[1]![0]! - H[0]![1]!;
    const size = Math.hypot(a, b);
    if (!(size > 0)) return;
    return {
      rotation: quaternionFromAxisAngle([0, 0, 1], Math.atan2(b, a)),
      inverse: (t: Vec) => [0, 0, t[2]! / size],
    };
  }
  const m = Math.max(...H.flat().map(Math.abs));
  if (!m) return;
  const { U, S, V } = svd(H.map((row) => row.map((x) => x / m))) as {
    U: number[][];
    S: number[];
    V: number[][];
  };
  if (!(S[1]! > S[0]! * 1e-10)) return;
  // Construct the third column by cross product even on planar selections,
  // where the thin SVD need not return a unique null vector.
  const axes = (matrix: number[][]) => {
    const a = matrix.map((row) => row[0]!),
      b = matrix.map((row) => row[1]!);
    return [a, b, cross(a, b)];
  };
  const u = axes(U),
    v = axes(V);
  const rotation = quaternionFromRotationMatrix(
    H.map((row, i) => row.map((_, j) => u.reduce((sum, e, k) => sum + e[i]! * v[k]![j]!, 0)))
  );
  const third = dot(
    u[2]!,
    H.map((row) => dot(row, v[2]!))
  );
  const values = [m * S[0]!, m * S[1]!, third];
  const eigen = values.map((_, i) => values[(i + 1) % 3]! + values[(i + 2) % 3]!);
  if (!(eigen[0]! > values[0]! * 1e-10)) return;
  return {
    rotation,
    inverse: (t: Vec) => u.reduce((sum, e, k) => add(sum, scale(e, dot(t, e) / eigen[k]!)), zero()),
  };
}

/** Compute the current frame of a live particle cluster. */
export function clusterFrame(cluster: SoftCluster) {
  if (!isSoftClusterLive(cluster)) throw new RangeError('expected live soft cluster');
  return selectionFrame(cluster);
}

// Also used to evaluate a prospective fragment before transferring ownership.
export function selectionFrame(cluster: SoftCluster) {
  const { body, particles, mass } = cluster;
  const world = body.world;
  const members = particles.map((i) => ({
    h: body.particles[i]!,
    m: body.masses[i]!,
    x: triple(getPosition(world, body.particles[i]!)),
    rest: sub(triple(body.rest[i]!), triple(cluster.origin)),
  }));
  // For a simplex F = sum x_i grad(N_i)^T. Using grad(N_i)/m_i as
  // the reference arm turns the covariance into F. The angular velocity
  // and force transpose below then differentiate the same polar rotation.
  if (
    cluster.frame === 'cell' &&
    particles.length === world.dims + 1 &&
    body.cells.some((c) => c.active && c.nodes.every((i) => particles.includes(i)))
  ) {
    const { gradient, value } = simplex(particles.map((i) => body.rest[i]!));
    for (const [i, a] of members.entries()) a.rest = scale(triple(gradient[i]!), 1 / (a.m * value));
  }
  // Remove any residual from subtracting a large world-space rest center.
  // The angular Jacobian must sum to zero even for a translated selection.
  const centroid = members.reduce((sum, a) => add(sum, scale(a.rest, a.m / mass)), zero());
  for (const a of members) a.rest = sub(a.rest, centroid);
  const ref = members[0]!.x;
  const position = add(
    ref,
    members.reduce((sum, a) => add(sum, scale(sub(a.x, ref), a.m / mass)), zero())
  );
  const H = [zero(), zero(), zero()];
  for (const a of members) {
    const x = sub(a.x, position);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) H[i]![j]! += a.m * x[i]! * a.rest[j]!;
  }
  const axes = fit(H, world.dims === 2);
  const s = axes && members.map((a) => quaternionRotate(axes.rotation, a.rest));
  // Differentiating sum m_i s_i x x_i = 0 for s_i = R r_i gives
  // D omega = sum m_i s_i x v_i, D=trace(H R^T) I - H R^T.
  // Its transpose distributes a world force and couple to particles.
  function distribute(linear: Vec, angular: Vec) {
    const spin = axes?.inverse(angular);
    const velocity = scale(linear, 1 / mass);
    return members.map(({ m }, k) =>
      scale(spin ? add(velocity, cross(spin, s![k]!)) : velocity, m)
    );
  }
  return { members, position, rotation: axes?.rotation, distribute, axes, s };
}

/** Pose and instantaneous velocity of the best-fitting cluster frame.
 * A collapsed or underdetermined rotation yields null angular quantities. */
export function softClusterFrame(cluster: SoftCluster) {
  const { members, position, rotation, axes, s } = clusterFrame(cluster);
  const world = cluster.body.world;
  let velocity = zero(),
    moment = zero();
  for (const [i, a] of members.entries()) {
    const p = scale(triple(getLinearVelocity(world, a.h)), a.m);
    velocity = add(velocity, scale(p, 1 / cluster.mass));
    if (s) moment = add(moment, cross(s[i]!, p));
  }
  return {
    position: position.slice(0, world.dims),
    velocity: velocity.slice(0, world.dims),
    rotation: rotation
      ? world.dims === 2
        ? [2 * Math.atan2(rotation[3]!, rotation[0]!)]
        : rotation
      : null,
    angularVelocity: axes ? axes.inverse(moment).slice(world.dims === 2 ? 2 : 0) : null,
  };
}
