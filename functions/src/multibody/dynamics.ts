import {
  choFactor,
  choSolve,
  quaternionConjugate,
  quaternionFromAxisAngle,
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { AXES, add, cross, dot, scale, sub } from '../collision/vector';
import { finite, vector, scalar } from '../continuum/common';
import { readValue } from '../world/validate';
import { loopProjection, planetaryGeometry } from './loops';
import { toothDeflection } from '../joints/planetary';
import { checkedRotation, type Multibody, type MultibodyNode } from './model';

/** World-space motion of the principal frame at a link's centre of mass. */
export interface MultibodyFrame {
  readonly id: string;
  readonly origin: number[];
  readonly axis: number[];
  readonly position: number[];
  readonly rotation: number[];
  readonly linearVelocity: number[];
  readonly angularVelocity: number[];
  readonly linearAcceleration: number[];
  readonly angularAcceleration: number[];
}

const zero = [0, 0, 0];
const base = {
  position: zero,
  rotation: [1, 0, 0, 0],
  linearVelocity: zero,
  angularVelocity: zero,
  linearAcceleration: zero,
  angularAcceleration: zero,
};

/** Read a vector of joint values for the model. */
export function jointValues(m: Multibody, label: string, values: NumericInput): number[] {
  return readValue(label, values, { components: m.velocity.length, rule: 'finite' });
}

/** Recursive spatial kinematics. Omitted joint accelerations default to zero. */
export function forwardKinematics(m: Multibody, accelerations?: NumericInput): MultibodyFrame[] {
  const qdd =
    accelerations === undefined ? undefined : jointValues(m, 'accelerations', accelerations);
  const frames: MultibodyFrame[] = [];
  finite(m.position);
  finite(m.velocity);
  for (const link of m.links) {
    const { id, parent, dof, qIndex, rotary } = link;
    if (link.floating) {
      const position = Array.from(m.position.subarray(0, 3));
      const rotation = checkedRotation(m.position.subarray(3, 7));
      frames.push({
        id,
        position,
        rotation,
        origin: position.slice(),
        axis: zero.slice(),
        linearVelocity: Array.from(m.velocity.subarray(0, 3)),
        angularVelocity: Array.from(m.velocity.subarray(3, 6)),
        linearAcceleration: qdd?.slice(0, 3) ?? zero.slice(),
        angularAcceleration: qdd?.slice(3, 6) ?? zero.slice(),
      });
      continue;
    }
    const p = parent < 0 ? base : frames[parent]!;
    const q = m.position[qIndex] ?? 0,
      rate = m.velocity[dof] ?? 0,
      acc = qdd?.[dof] ?? 0;
    const axis = rotate(p.rotation, link.axis);
    const arm = add(rotate(p.rotation, link.origin), scale(axis, rotary ? 0 : q));
    const origin = add(p.position, arm);
    const rest = quaternionMultiply(p.rotation, link.rotation);
    const rotation = quaternionNormalize(
      link.spherical
        ? quaternionMultiply(
            p.rotation,
            quaternionMultiply(
              checkedRotation(m.position.subarray(qIndex, qIndex + 4)),
              link.rotation
            )
          )
        : rotary
          ? quaternionMultiply(quaternionFromAxisAngle(axis, q), rest)
          : rest
    );
    const offset = rotate(rotation, link.center);
    const w = p.angularVelocity,
      alpha = p.angularAcceleration;
    const axisRate = cross(w, axis);
    // A spherical joint has a spatial angular rate expressed in the parent
    // frame. Differentiating its rotating basis contributes w_parent × rate.
    const relative = link.spherical
      ? rotate(p.rotation, Array.from(m.velocity.subarray(dof, dof + 3)))
      : scale(axis, rate);
    const relativeAcceleration = link.spherical
      ? add(rotate(p.rotation, qdd?.slice(dof, dof + 3) ?? zero), cross(w, relative))
      : add(scale(axis, acc), scale(axisRate, rate));
    const angularVelocity = rotary ? add(w, relative) : w.slice();
    const angularAcceleration = rotary ? add(alpha, relativeAcceleration) : alpha.slice();
    const swing = cross(w, arm);
    const pivotVelocity = add(add(p.linearVelocity, swing), scale(axis, rotary ? 0 : rate));
    let pivotAcceleration = add(p.linearAcceleration, add(cross(alpha, arm), cross(w, swing)));
    if (!rotary && dof >= 0)
      pivotAcceleration = add(pivotAcceleration, add(scale(axis, acc), scale(axisRate, 2 * rate)));
    const spin = cross(angularVelocity, offset);
    const position = add(origin, offset);
    const linearVelocity = add(pivotVelocity, spin);
    const linearAcceleration = add(
      pivotAcceleration,
      add(cross(angularAcceleration, offset), cross(angularVelocity, spin))
    );
    if (
      ![
        position,
        rotation,
        linearVelocity,
        angularVelocity,
        linearAcceleration,
        angularAcceleration,
      ].every((v) => v.every(Number.isFinite))
    )
      throw new RangeError('non-finite multibody kinematics');
    frames.push({
      id,
      origin,
      axis,
      position,
      rotation,
      linearVelocity,
      angularVelocity,
      linearAcceleration,
      angularAcceleration,
    });
  }
  return frames;
}

/** Apply R I R^T without materializing the spatial inertia. */
function inertia(link: MultibodyNode, frame: MultibodyFrame, x: readonly number[]): number[] {
  const local = rotate(quaternionConjugate(frame.rotation), x.slice());
  return rotate(
    frame.rotation,
    local.map((value, i) => value * link.inertia[i]!)
  );
}

/** Accumulate the Newton–Euler wrench of each subtree about its parent's COM. */
export function subtreeEfforts(m: Multibody, frames: MultibodyFrame[]): Float64Array {
  const force = frames.map((f, i) => scale(sub(f.linearAcceleration, m.gravity), m.links[i]!.mass));
  const torque = frames.map((f, i) =>
    add(
      inertia(m.links[i]!, f, f.angularAcceleration),
      cross(f.angularVelocity, inertia(m.links[i]!, f, f.angularVelocity))
    )
  );
  const effort = new Float64Array(m.velocity.length);
  for (let i = frames.length - 1; i >= 0; i--) {
    const { parent, dof, rotary, floating } = m.links[i]!;
    if (floating) {
      effort.set(force[i]!, 0);
      effort.set(torque[i]!, 3);
      continue;
    }
    const { position, axis, origin } = frames[i]!;
    const moment = (point: number[]) => add(torque[i]!, cross(sub(position, point), force[i]!));
    if (m.links[i]!.spherical) {
      const worldTorque = moment(origin);
      effort.set(
        parent < 0
          ? worldTorque
          : rotate(quaternionConjugate(frames[parent]!.rotation), worldTorque),
        dof
      );
    } else if (dof >= 0) effort[dof] = dot(axis, rotary ? moment(origin) : force[i]!);
    if (parent >= 0) {
      force[parent] = add(force[parent]!, force[i]!);
      torque[parent] = add(torque[parent]!, moment(frames[parent]!.position));
    }
  }
  return finite(effort);
}

/** Generalized forces and torques required for the specified joint accelerations. */
export function inverseDynamics(m: Multibody, accelerations: NumericInput): Float64Array {
  return subtreeEfforts(m, forwardKinematics(m, accelerations));
}

/** Nonzero ancestry of the world-space geometric Jacobian at a material point. */
export function columns(m: Multibody, frames: MultibodyFrame[], index: number, point: number[]) {
  const result = [];
  for (let k = index; k >= 0; k = m.links[k]!.parent) {
    const { dof, rotary, floating, spherical, parent } = m.links[k]!;
    if (dof < 0) continue;
    const { axis, origin } = frames[k]!;
    if (floating) {
      const arm = sub(point, origin);
      for (const [i, direction] of AXES.entries()) {
        result.push({ dof: dof + i, linear: direction, angular: zero });
        result.push({ dof: dof + i + 3, linear: cross(direction, arm), angular: direction });
      }
      continue;
    }
    if (spherical) {
      const arm = sub(point, origin);
      for (const [i, local] of AXES.entries()) {
        const direction = parent < 0 ? local : rotate(frames[parent]!.rotation, Array.from(local));
        result.push({ dof: dof + i, linear: cross(direction, arm), angular: direction });
      }
      continue;
    }
    result.push({
      dof,
      linear: rotary ? cross(axis, sub(point, origin)) : axis,
      angular: rotary ? axis : zero,
    });
  }
  return result;
}

/** J^T I J assembled link by link, including payloads on fixed joints. */
export function assembleMass(m: Multibody, frames: MultibodyFrame[]): number[][] {
  const n = m.velocity.length;
  const matrix = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const [i, frame] of frames.entries()) {
    const link = m.links[i]!;
    const jac = columns(m, frames, i, frame.position);
    for (const a of jac) {
      const angular = inertia(link, frame, a.angular);
      for (const b of jac) {
        if (b.dof > a.dof) continue;
        const term = link.mass * dot(a.linear, b.linear) + dot(angular, b.angular);
        if (!Number.isFinite(term)) throw new RangeError('non-finite multibody inertia');
        matrix[a.dof]![b.dof]! += term;
        matrix[b.dof]![a.dof] = matrix[a.dof]![b.dof]!;
      }
    }
  }
  return matrix;
}

/** Symmetric joint-space mass matrix H(q). */
export function multibodyMassMatrix(m: Multibody): number[][] {
  return assembleMass(m, forwardKinematics(m));
}

function atPoint(
  m: Multibody,
  frames: MultibodyFrame[],
  id: string,
  point: NumericInput | undefined
) {
  const index = frames.findIndex((f) => f.id === id);
  if (index < 0) throw new RangeError('unknown link ' + id);
  return columns(
    m,
    frames,
    index,
    point === undefined ? frames[index]!.position : vector('point', point)
  );
}

/** Six by DOF matrix, world linear rows followed by angular rows, default point at COM. */
export function multibodyJacobian(m: Multibody, id: string, point?: NumericInput): number[][] {
  const jac = Array.from({ length: 6 }, () => new Array<number>(m.velocity.length).fill(0));
  for (const c of atPoint(m, forwardKinematics(m), id, point))
    [...c.linear, ...c.angular].forEach((v, i) => {
      jac[i]![c.dof] = v;
    });
  return jac;
}

/** Transfer a world force at a point and an optional free couple to joint space. */
export function multibodyGeneralizedForce(
  m: Multibody,
  id: string,
  force: NumericInput,
  point?: NumericInput,
  torque: NumericInput = zero
): Float64Array {
  const f = vector('force', force),
    t = vector('torque', torque);
  const result = new Float64Array(m.velocity.length);
  for (const c of atPoint(m, forwardKinematics(m), id, point))
    result[c.dof] = dot(c.linear, f) + dot(c.angular, t);
  return finite(result);
}

/** Acceleration with loop reactions and optional extra bilateral rows, returning the reactions. */
export function forwardDynamicsWithRows(
  m: Multibody,
  efforts: NumericInput,
  extra: readonly import('./loops').ProjectionRow[] = []
): { readonly acceleration: Float64Array; readonly reactions: readonly number[] } {
  const rhs = jointValues(m, 'efforts', efforts);
  const frames = forwardKinematics(m);
  const bias = subtreeEfforts(m, frames);
  if (!rhs.length) return { acceleration: bias, reactions: [] };
  const factor = choFactor(assembleMass(m, frames));
  const inverse = (j: number[]) => choSolve(factor, j);
  const raw = inverse(rhs.map((t, i) => t - bias[i]!));
  const proj = loopProjection(m, frames, inverse, extra);
  if (!proj) return { acceleration: finite(Float64Array.from(raw)), reactions: [] };
  const { value, impulse } = proj.accelerationWithReactions(raw);
  return { acceleration: value, reactions: impulse };
}

/** Joint-space inverse mass operator projected onto loop constraints (for discrete impulse solves). */
export function jointSpaceMobility(m: Multibody): (rhs: number[]) => number[] {
  const frames = forwardKinematics(m);
  const factor = choFactor(assembleMass(m, frames));
  const inverse = (j: number[]) => choSolve(factor, j);
  const proj = loopProjection(m, frames, inverse);
  return (rhs: number[]) => {
    const raw = inverse(rhs);
    return proj ? proj.mobility(raw) : raw;
  };
}

/** Acceleration with loop reactions, excluding servo efforts and stop impulses. */
export function forwardDynamics(m: Multibody, efforts: NumericInput): Float64Array {
  const rhs = jointValues(m, 'efforts', efforts);
  const frames = forwardKinematics(m);
  const bias = subtreeEfforts(m, frames);
  if (!rhs.length) return bias;
  const factor = choFactor(assembleMass(m, frames));
  const inverse = (j: number[]) => choSolve(factor, j);
  const raw = inverse(rhs.map((t, i) => t - bias[i]!));
  return loopProjection(m, frames, inverse)?.acceleration(raw) ?? finite(Float64Array.from(raw));
}

/** Apply a world-space impulse at a point and an optional angular impulse. */
export function applyMultibodyImpulse(
  m: Multibody,
  id: string,
  impulse: NumericInput,
  point?: NumericInput,
  angularImpulse?: NumericInput
): void {
  const rhs = multibodyGeneralizedForce(m, id, impulse, point, angularImpulse);
  if (!rhs.length) return;
  const frames = forwardKinematics(m);
  const factor = choFactor(assembleMass(m, frames));
  const inverse = (j: number[]) => choSolve(factor, j);
  const raw = inverse(Array.from(rhs));
  const delta = loopProjection(m, frames, inverse)?.mobility(raw) ?? raw;
  m.velocity.set(finite(m.velocity.map((v, i) => v + delta[i]!)));
}

/** Kinetic, gravitational and optional planetary tooth energies in joules. Gravity uses the world origin. */
export function multibodyEnergy(m: Multibody) {
  let kinetic = 0,
    potential = 0;
  for (const [i, f] of forwardKinematics(m).entries()) {
    const link = m.links[i]!;
    kinetic +=
      0.5 *
      (link.mass * dot(f.linearVelocity, f.linearVelocity) +
        dot(f.angularVelocity, inertia(link, f, f.angularVelocity)));
    potential -= link.mass * dot(m.gravity, f.position);
  }
  let elastic: number | undefined;
  for (const p of m.planetaries ?? []) {
    if (!p.mesh?.stiffness) continue;
    const x = planetaryGeometry(m, p).error / p.coefficients[2]!;
    const strain = toothDeflection(x, p.mesh.backlash);
    elastic = (elastic ?? 0) + 0.5 * p.mesh.stiffness * strain ** 2;
  }
  return {
    kinetic,
    potential,
    ...(elastic !== undefined && { elastic }),
    total: scalar('energy', kinetic + potential + (elastic ?? 0), 'finite'),
  };
}
