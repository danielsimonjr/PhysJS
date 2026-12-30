import { isSoftBodyEnabled } from './soft-body';
/** Resultants on the mobile part of a soft selection. */
import { BODY_FIELDS, type NumericInput } from '@danielsimonjr/physjs-core';
import { add, sub, cross, dot, scale, type Vec } from '../collision/vector';
import { invertResponse } from '../dynamics/response';
import { wakeSlot } from '../dynamics/sleep';
import { getBodyType, getMass } from '../world/bodies';
import { requireSlot } from '../world/handles';
import { readWorldValue, readWorldVector } from '../world/planar';
import { isSoftClusterLive, type SoftCluster } from './soft-cluster';

const zero = () => [0, 0, 0];
const product = (A: number[][], u: Vec) => A.map((row) => dot(row, u));

// The angular velocity minimizing sum m |v - V - omega x r|² is
// I^+ sum r x (m v). Its transpose spreads instantaneous forces and
// torques over the very same particles, excluding the pinned subset.
export function mobileCluster(cluster: SoftCluster) {
  if (!isSoftClusterLive(cluster)) throw new RangeError('expected live soft cluster');
  const { world, particles } = cluster.body;
  const { fields } = world.bodies;
  if (world.bodies.disabled) isSoftBodyEnabled(cluster.body);
  const members = cluster.particles.flatMap((i) => {
    const h = particles[i]!;
    const slot = requireSlot(world.bodies, h);
    const type = getBodyType(world, h);
    if (type === 'kinematic-position') return [];
    if (type !== 'dynamic' || world.locks?.get(h)?.translation.some(Boolean))
      throw new RangeError('expected unconstrained soft particle');
    const m = getMass(world, h);
    if (!(m > 0)) throw new RangeError('expected positive particle mass');
    const x = Array.from(fields.position.subarray(slot * 3, slot * 3 + 3));
    return [{ h, slot, m, x, r: zero() }];
  });
  const mass = members.reduce((s, a) => s + a.m, 0);
  const ref = members[0]?.x ?? zero();
  const center = add(
    ref,
    members.reduce((s, a) => add(s, scale(sub(a.x, ref), a.m / mass)), zero())
  );
  const inertia = [zero(), zero(), zero()];
  let velocity = zero(),
    L = zero();
  for (const a of members) {
    const r = (a.r = sub(a.x, center));
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        // Sum orthogonal components directly for a thin or nearly axial group.
        const q = (i + 1) % 3,
          t = (i + 2) % 3;
        inertia[i]![j]! += a.m * (i === j ? r[q]! ** 2 + r[t]! ** 2 : -r[i]! * r[j]!);
      }
    const v = Array.from(fields.linearVelocity.subarray(3 * a.slot, 3 * a.slot + 3));
    velocity = add(velocity, scale(v, a.m / mass));
    L = add(L, cross(r, scale(v, a.m)));
  }
  if (![mass, ...center, ...velocity, ...L, ...inertia.flat()].every(Number.isFinite))
    throw new RangeError('cluster motion overflow');
  const inverse = invertResponse(inertia.flat(), 3).mass;
  const spin = product(inverse, L);
  if (![...inverse.flat(), ...spin].every(Number.isFinite))
    throw new RangeError('cluster inertia overflow');
  return { members, mass, center, inertia, inverse, velocity, spin };
}

/** Instantaneous motion and world inertia of unpinned particles. Returns null for a fully pinned group. */
export function softClusterMotion(cluster: SoftCluster) {
  const { mass, center, inertia, inverse, velocity, spin } = mobileCluster(cluster);
  if (!mass) return null;
  const n = cluster.body.world.dims;
  const k = n === 2 ? 2 : 0;
  const trim = (m: number[][]) => m.slice(k).map((row) => row.slice(k));
  return {
    mass,
    position: center.slice(0, n),
    velocity: velocity.slice(0, n),
    angularVelocity: spin.slice(k),
    worldInertia: trim(inertia),
    worldInverseInertia: trim(inverse),
  };
}

function distribute(
  cluster: SoftCluster,
  instant: boolean,
  linear: NumericInput | undefined,
  angular: NumericInput | undefined,
  point?: NumericInput
) {
  const { world } = cluster.body;
  const { members, mass, center, inverse } = mobileCluster(cluster);
  const force = linear === undefined ? zero() : readWorldVector(world, 'linear load', linear);
  const moment =
    angular === undefined
      ? zero()
      : readWorldValue(world, 'angular load', angular, BODY_FIELDS.torque, 'axial');
  const torque =
    point === undefined
      ? moment
      : add(moment, cross(sub(readWorldVector(world, 'point', point), center), force));
  if (!mass) return;
  const dw = product(inverse, torque);
  const dv = scale(force, 1 / mass);
  const column = instant ? world.bodies.fields.linearVelocity : world.bodies.fields.force;
  const next = members.map(({ slot, m, r }) => {
    const step = add(dv, cross(dw, r));
    const values = step.map((x, i) => column[3 * slot + i]! + (instant ? x : x * m));
    if (!values.every(Number.isFinite)) throw new RangeError('cluster load overflow');
    return { slot, values };
  });
  for (const { slot, values } of next) {
    column.set(values, 3 * slot);
    wakeSlot(world, slot);
  }
}

/** Apply a world impulse in N s at a world point, defaulting to the mobile center. */
export function applySoftClusterImpulse(
  cluster: SoftCluster,
  impulse: NumericInput,
  point?: NumericInput
) {
  distribute(cluster, true, impulse, undefined, point);
}
/** Change orbital angular momentum in N m s without changing linear momentum. */
export function applySoftClusterAngularImpulse(cluster: SoftCluster, impulse: NumericInput) {
  distribute(cluster, true, undefined, impulse);
}
/** Queue a world force in N for the next step, optionally at a world point. */
export function applySoftClusterForce(
  cluster: SoftCluster,
  force: NumericInput,
  point?: NumericInput
) {
  distribute(cluster, false, force, undefined, point);
}
/** Queue a world torque in N m for the next step. */
export function applySoftClusterTorque(cluster: SoftCluster, torque: NumericInput) {
  distribute(cluster, false, undefined, torque);
}
