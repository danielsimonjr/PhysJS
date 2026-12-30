/** Nodal inertia tensors and an optional body-coordinate Euler update. */
import { quaternionConjugate, quaternionRotate } from '@danielsimonjr/mathts-functions';
import { add, cross, sub, scale } from '../collision/vector';
import { vector } from './common';
import { principal } from './cosserat-matrix';
import { rotationJacobian, type SpatialState, type SpatialLaw } from './spatial-system';
import type { SpatialBeamNode } from './spatial-beam';
const xyz = [0, 1, 2];

/** Verify positive principal moments and the triangle inequalities, including
 * off-diagonal terms. The second moment trace(I)/2 Id − I must be PSD. */
function tensor(input: unknown) {
  if (!Array.isArray(input) || input.length !== 3)
    throw new RangeError('Expected 3 by 3 inertiaTensor');
  const J = Array.from(input, (r) => vector('nodal inertia row', r));
  for (const i of xyz) {
    if (!(J[i]![i]! > 0)) throw new RangeError('Expected positive nodal inertia');
    for (let j = 0; j < i; j++) {
      const a = J[i]![j]!,
        b = J[j]![i]!;
      if (Math.abs(a - b) > 64 * Number.EPSILON * Math.sqrt(J[i]![i]!) * Math.sqrt(J[j]![j]!))
        throw new RangeError('Expected symmetric nodal inertia');
      J[i]![j] = J[j]![i] = a + 0.5 * (b - a);
    }
  }
  principal(J, xyz, 'nodal inertia');
  // Scale before forming the trace to handle large or tiny SI units.
  const m = Math.max(...xyz.map((i) => J[i]![i]!));
  const t = xyz.reduce((s, i) => s + J[i]![i]! / m, 0) / 2;
  const d = xyz.map((i) => t - J[i]![i]! / m),
    e = xyz.map((i) => -J[i]![(i + 1) % 3]! / m);
  const det =
    d[0]! * d[1]! * d[2]! +
    2 * e[0]! * e[1]! * e[2]! -
    e.reduce((s, x, i) => s + x * x * d[(i + 2) % 3]!, 0);
  const eps = 128 * Number.EPSILON;
  if (det < -eps || xyz.some((i) => d[i]! < -eps || d[i]! * d[(i + 1) % 3]! - e[i]! ** 2 < -eps))
    throw new RangeError('Nodal inertia violates triangle inequality');
  return J;
}

/** Extract explicit nodal tensors before spatialState reads scalar masses.
 * Install the entries before any distributed inertia is split off. */
export function beamRotorNodes(input: readonly SpatialBeamNode[]) {
  const tensors = new Map<number, number[][]>();
  const nodes = input.map((node, i) => {
    if (!('inertiaTensor' in node)) return node;
    const { inertiaTensor, ...rest } = node;
    if (inertiaTensor === undefined) return rest;
    if (node.inertia !== undefined)
      throw new RangeError('Specify inertia or inertiaTensor, not both');
    tensors.set(i, tensor(inertiaTensor));
    return rest;
  });
  function install(mass: Float64Array) {
    if (!tensors.size) return;
    const products = new Float64Array(nodes.length * 3);
    for (const [node, J] of tensors)
      for (const i of xyz) {
        mass[6 * node + 3 + i] = J[i]![i]!;
        products[3 * node + i] = J[i]![(i + 1) % 3]!;
      }
    return products;
  }
  return { nodes, install };
}

function inertia(s: SpatialState, node: number, w: number[]) {
  const offset = 3 * node;
  return xyz.map((i) => {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return (
      s.mass[6 * node + 3 + i]! * w[i]! +
      (s.rotaryProducts?.[offset + i] ?? 0) * w[j]! +
      (s.rotaryProducts?.[offset + k] ?? 0) * w[k]!
    );
  });
}

const orientation = (q: Float64Array, a: number) => Array.from(q.subarray(4 * a, 4 * a + 4));
const triple = (v: Float64Array, i: number) => Array.from(v.subarray(i, i + 3));
const local = (q: number[], v: number[]) => quaternionRotate(quaternionConjugate(q), v);

/** Backward Euler in the axes of each mass node. This replaces the ordinary
 * world-momentum increment only for centered, lumped beam dynamics. */
export function bodyInertiaLaw(s: SpatialState): NonNullable<SpatialLaw<unknown>['inertia']> {
  return (base, velocity, h) => {
    if (!h) return () => {};
    const rate = 1 / h + s.damping;
    const previous: number[][] = [];
    for (let i = 0; i < s.mass.length; i += 6)
      previous.push(local(orientation(base, i / 6), triple(velocity, i + 3)));
    return (q, motion, internal, insert) => {
      for (let i = 0; i < s.mass.length; i += 6) {
        const node = i / 6,
          R = orientation(q, node),
          r = triple(motion, i + 3);
        const w = local(R, scale(r, 1 / h));
        const Jw = inertia(s, node, w);
        const accel = w.map((x, k) => (x - previous[node]![k]!) / h + s.damping * x);
        const torque = quaternionRotate(R, add(inertia(s, node, accel), cross(w, Jw)));
        const jac = rotationJacobian(r);
        for (const k of xyz) {
          const v = motion[i + k]! / h;
          const mass = s.mass[i + k]!;
          internal[i + k]! += mass * ((v - velocity[i + k]!) / h + s.damping * v);
          insert(i + k, i + k, (mass * rate) / h);
          internal[i + 3 + k]! += torque[k]!;
          // Under a world left increment delta, the spin in the moving
          // frame varies by R^T (Dlog(r) delta - delta × r) / h.
          const axis = xyz.map((i) => +(i === k));
          const dw = local(
            R,
            scale(
              sub(
                jac.map((row) => row[k]!),
                cross(axis, r)
              ),
              1 / h
            )
          );
          const Jdw = inertia(s, node, dw);
          const derivative = add(scale(Jdw, rate), add(cross(dw, Jw), cross(w, Jdw)));
          const column = add(cross(axis, torque), quaternionRotate(R, derivative));
          for (const j of xyz) insert(i + 3 + j, i + 3 + k, column[j]!);
        }
      }
    };
  };
}

/** Extrapolate body spin between the two SDIRK stages then express it at
 * the second stage base orientation. */
export function stageBodySpin(
  old: number[],
  initial: number[],
  stage: number[],
  q: number[],
  next: number[],
  ratio: number
) {
  const first = local(initial, old),
    second = local(q, stage);
  return quaternionRotate(
    next,
    first.map((x, k) => x + ratio * (second[k]! - x))
  );
}
