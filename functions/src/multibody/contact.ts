/** Contact impulses in the tangent space of an articulation and its rigid surroundings. */
import {
  COLLISION_DEFAULTS,
  COMBINE_RULES,
  MATERIAL_FIELDS,
  SOLVER_DEFAULTS,
  type BodyHandle,
  type ColliderRecord,
  type ContactManifold,
  type MaterialFieldName,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, colliderPose, directionToWorld } from '../collision/pose';
import { add, cross, dot, neg, scale, sub, type Vec } from '../collision/vector';
import { scalar } from '../continuum/common';
import { worldInverseInertia } from '../dynamics/sample';
import { COMBINERS, tangents, type SolvedContact } from '../dynamics/solver';
import { requireSlot } from '../world/handles';
import { columns, type MultibodyFrame } from './dynamics';
import type { Multibody } from './model';
import type { prepareMotion } from './step';

type Motion = ReturnType<typeof prepareMotion>;

/** A positive normal impulse acts on B along contact.normal. The other side receives its opposite. */
export interface MultibodyContact extends Omit<SolvedContact, 'persisted'> {
  /** A missing link ID denotes an ordinary world body. */
  readonly linkA: string | undefined;
  readonly linkB: string | undefined;
  /** Free angular impulse on B from rolling and twisting resistance. */
  readonly angularImpulse: number[];
}

const zero = [0, 0, 0];

function coefficient(a: ColliderRecord, b: ColliderRecord, key: MaterialFieldName) {
  const rank = (c: ColliderRecord) =>
    c.combine?.[key] ? COMBINE_RULES.indexOf(c.combine[key]) : -1;
  const rule = COMBINE_RULES[Math.max(rank(a), rank(b))] ?? MATERIAL_FIELDS[key].combine;
  const initial = MATERIAL_FIELDS[key].initial;
  return COMBINERS[rule](a[key] ?? initial, b[key] ?? initial);
}

/** One row of a rigid body's point or couple Jacobian, with the signed inverse response. */
function rigidPart(
  world: World,
  handle: BodyHandle,
  point: Vec,
  direction: number[],
  couple: boolean
) {
  const pose = bodyPose(world, handle);
  const slot = requireSlot(world.bodies, handle);
  const lock = world.locks?.get(handle);
  const state = world.bodies.fields;
  const at = slot * 3;
  const linear = couple ? zero : direction;
  const angular = couple ? direction : cross(sub(point, pose.position), direction);
  const v = state.linearVelocity.subarray(at, at + 3),
    w = state.angularVelocity.subarray(at, at + 3);
  const inv = state.inverseMass[slot]!;
  const dv = linear.map((x, i) => (lock?.translation[i] ? 0 : inv * x));
  const dw =
    inv && !lock?.rotation
      ? worldInverseInertia(
          pose.rotation,
          Array.from(state.inverseInertia.subarray(at, at + 3)),
          angular
        )
      : zero;
  return {
    inverse: dot(linear, dv) + dot(angular, dw),
    speed() {
      let sum = 0;
      for (let i = 0; i < 3; i++) sum += linear[i]! * v[i]! + angular[i]! * w[i]!;
      return sum;
    },
    apply(amount: number) {
      if (!inv) return;
      for (let i = 0; i < 3; i++) {
        v[i] = scalar('linear velocity', v[i]! + amount * dv[i]!, 'finite');
        w[i] = scalar('angular velocity', w[i]! + amount * dw[i]!, 'finite');
      }
    },
  };
}

/**
 * For self contact J = J_B - J_A. The shared ancestors cancel exactly.
 * H⁻¹ Jᵀ changes the free speeds. Reprojecting drives and stops gives the
 * velocity associated with the current total contact impulse.
 */
function row(
  world: World,
  m: Multibody,
  frames: MultibodyFrame[],
  motion: Motion,
  indices: ReadonlyMap<BodyHandle, number>,
  contact: ContactManifold,
  point: Vec,
  direction: number[],
  couple = false
) {
  const J = new Array<number>(m.velocity.length).fill(0);
  let rigid: ReturnType<typeof rigidPart> | undefined;
  for (const body of [contact.bodyA, contact.bodyB]) {
    const index = indices.get(body);
    const axis = body === contact.bodyA ? neg(direction) : direction;
    if (index === undefined) rigid = rigidPart(world, body, point, axis, couple);
    else
      for (const c of columns(m, frames, index, Array.from(point)))
        J[c.dof]! += dot(axis, couple ? c.angular : c.linear);
  }
  const response = motion.response(J);
  const jointSpeed = (v: ArrayLike<number>) => J.reduce((s, j, k) => s + j * v[k]!, 0);
  const rigidInverse = rigid?.inverse ?? 0;
  const inverse = scalar('contact inverse mass', jointSpeed(response) + rigidInverse, 'finite');
  return {
    direction,
    inverse,
    rigidInverse,
    // Find the greatest feasible separation velocity along this row. In
    // particular, a rebound against a static wall can run into a joint stop.
    maxSpeed(dt: number) {
      if (rigidInverse > 0) return Infinity;
      let bound = rigid?.speed() ?? 0;
      for (const { dof, qIndex, floating, limits } of m.links) {
        if (floating && J.slice(0, 6).some(Boolean)) return Infinity;
        const j = J[dof];
        if (!j) continue;
        if (!limits) return Infinity;
        bound += j * ((limits[j > 0 ? 1 : 0]! - m.position[qIndex]!) / dt);
      }
      return bound;
    },
    impulse: 0,
    speed: (v: Float64Array) => jointSpeed(v) + (rigid?.speed() ?? 0),
    shifted: (amount: number) => motion.free.map((v, i) => v + amount * response[i]!),
    apply(amount: number) {
      this.impulse += amount;
      for (let k = 0; k < J.length; k++) motion.free[k]! += amount * response[k]!;
      rigid?.apply(amount);
    },
  };
}
type Row = ReturnType<typeof row>;

/** Solve one unilateral normal against the exact stop/servo response.
 * With no joint bounds this reduces to the usual effective-mass division.
 * Within each active set the residual is affine and monotone. A secant step
 * handles locked and partially constrained motion without counting a locked
 * axis as available mass. */
function normalChange(
  r: Row,
  velocity: Float64Array,
  motion: Motion,
  target: number,
  compliance: number,
  capped: boolean
) {
  if (r.inverse <= 1e-15) return 0;
  const current = r.speed(velocity) + compliance * r.impulse - target;
  if ((!r.impulse && current >= 0) || Math.abs(current) < 1e-12) return 0;
  const lower = -r.impulse;
  let change = Math.max(lower, -current / (r.inverse + compliance));
  if (!motion.constrained) return change;
  let a = 0,
    fa = current;
  let lo = current < 0 ? 0 : lower,
    // The ordinary body's response and the normal compliance always
    // contribute to the slope, even if every joint is stopped.
    hi = current < 0 ? -current / (r.rigidInverse + compliance) : 0;
  for (let i = 0; i < 64; i++) {
    const projected = motion.project(r.shifted(change));
    const value =
      r.speed(projected.velocity) +
      change * r.rigidInverse +
      compliance * (r.impulse + change) -
      target;
    if (value >= 0 && change === lower) return change;
    // At a hard limit there can be an interval of valid impulses. Seek its
    // first point, avoiding opposing and arbitrarily large stop reactions.
    if (!capped && Math.abs(value) < 1e-11) return change;
    if (value < (capped ? -1e-12 : 0)) lo = change;
    else hi = change;
    if (hi - lo <= 1e-13 * Math.max(1, Math.abs(change))) return hi;
    const slope = (value - fa) / (change - a);
    a = change;
    fa = value;
    const next = change - value / slope;
    if (slope > 0 && next > lo && next < hi && (Number.isFinite(hi) || next < 8 * change))
      change = next;
    else if (Number.isFinite(hi)) change = 0.5 * (lo + hi);
    // The current stop may release only after a finite impulse. Continue
    // bracketing even through a region with zero projected mobility.
    else change *= 2;
  }
  throw new RangeError('multibody contact response did not converge');
}

export function solveLinkContacts(
  world: World,
  m: Multibody,
  indices: ReadonlyMap<BodyHandle, number>,
  frames: MultibodyFrame[],
  motion: Motion,
  manifolds: ContactManifold[],
  dt: number,
  iterations: number
): MultibodyContact[] {
  const options = world.solver.options;
  const { slop, baumgarte, restitutionThreshold } = options ?? SOLVER_DEFAULTS;
  let state = motion.project(motion.free);
  const points = manifolds.flatMap((contact) => {
    const a = world.colliders.byHandle.get(contact.colliderA)!;
    const b = world.colliders.byHandle.get(contact.colliderB)!;
    const friction = coefficient(a, b, 'friction');
    const restitution = coefficient(a, b, 'restitution');
    const rolling = coefficient(a, b, 'rollingFriction'),
      spinning = coefficient(a, b, 'spinningFriction');
    const surface = (c: ColliderRecord) =>
      c.surfaceVelocity ? directionToWorld(colliderPose(world, c), c.surfaceVelocity) : zero;
    const belt = sub(surface(a), surface(b));
    const n = Array.from(contact.normal);
    const tangentAxes = world.dims === 2 ? [[-n[1]!, n[0]!, 0]] : tangents(n);
    return contact.points.map(({ position, depth }) => {
      const axis = (d: number[], angular = false) =>
        row(world, m, frames, motion, indices, contact, position, d, angular);
      const normal = axis(n);
      const speed = normal.speed(state.velocity);
      const stiffness = options?.contactStiffness;
      const gain =
        stiffness !== undefined && depth >= 0 ? dt * stiffness + (options?.contactDamping ?? 0) : 0;
      const compliance = gain ? 1 / (dt * gain) : 0;
      const rebound = speed < -restitutionThreshold ? -restitution * speed : 0;
      const target = gain
        ? (stiffness! * depth) / gain
        : depth < -COLLISION_DEFAULTS.tolerance
          ? depth / dt
          : Math.max(rebound, (baumgarte * Math.max(0, depth - slop)) / dt);
      const cap = compliance || !motion.constrained ? Infinity : normal.maxSpeed(dt);
      const frictionRows = friction ? tangentAxes.map((d) => axis(d)) : [];
      const resistance: { row: Row; scale: number }[] = [];
      if (rolling)
        for (const d of tangents(n)) resistance.push({ row: axis(d, true), scale: rolling });
      if (spinning) resistance.push({ row: axis(n, true), scale: spinning });
      return {
        contact,
        position,
        normal,
        target: Math.min(target, cap),
        capped: target >= cap,
        compliance,
        friction,
        frictionRows,
        resistance,
        belt,
      };
    });
  });

  const apply = (r: Row, amount: number) => {
    if (amount === 0) return;
    r.apply(scalar('contact impulse', amount, 'finite'));
    state = motion.project(motion.free);
  };
  for (let i = 0; i < iterations; i++)
    for (const p of points) {
      const normal = p.normal;
      apply(normal, normalChange(normal, state.velocity, motion, p.target, p.compliance, p.capped));
      const bound = p.friction * normal.impulse;
      // One projected gradient update in the tangent plane. The trace bounds
      // its spectral radius even for a rank-deficient joint Jacobian.
      const trace = p.frictionRows.reduce((sum, r) => sum + r.inverse, 0);
      if (trace > 1e-15) {
        const desired = p.frictionRows.map(
          (r) => r.impulse + (dot(r.direction, p.belt) - r.speed(state.velocity)) / trace
        );
        const norm = Math.hypot(...desired);
        const factor = norm > bound ? bound / norm : 1;
        p.frictionRows.forEach((r, j) => apply(r, factor * desired[j]! - r.impulse));
      }
      for (const { row: r, scale: coefficient } of p.resistance) {
        if (r.inverse <= 1e-15) continue;
        const max = normal.impulse * coefficient;
        apply(
          r,
          Math.max(-max, Math.min(max, r.impulse - r.speed(state.velocity) / r.inverse)) - r.impulse
        );
      }
    }
  motion.commit(state);
  const total = (rows: Row[]) =>
    rows.reduce((sum, r) => add(sum, scale(r.direction, r.impulse)), [0, 0, 0]);
  const id = (body: BodyHandle) => m.links[indices.get(body) ?? -1]?.id;
  return points.map((p) => ({
    contact: p.contact,
    linkA: id(p.contact.bodyA),
    linkB: id(p.contact.bodyB),
    position: p.position,
    normalImpulse: p.normal.impulse,
    normalForce: p.normal.impulse / dt,
    impulse: total([p.normal, ...p.frictionRows]),
    angularImpulse: total(p.resistance.map((r) => r.row)),
  }));
}
