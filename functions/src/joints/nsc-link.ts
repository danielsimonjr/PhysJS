/** Scalar non-smooth constraints for hard three-dimensional links. */
import type { JointRecord } from '@danielsimonjr/physjs-core';
import { AXES, add, scale, dot, sub, cross, unit } from '../collision/vector';
import type { NscContactOptions, NscJointOptions } from '../dynamics/nsc';
import { pointRow, makeRow, type SolverBody, type Row } from '../dynamics/solver';
import { rotate, rotationError } from './coordinates';
import { alignment } from './pin-bushing';

function marker(joint: JointRecord, a: SolverBody, option: NscJointOptions) {
  if (option.frameA) {
    const q = option.frameA;
    return AXES.map((axis) => rotate(a.rotation, rotate(q, axis)));
  }
  if (joint.type === 'spherical') return AXES.map((axis) => rotate(a.rotation, axis));
  const z = joint.localAxisA;
  const ref = Math.abs(z[0]) < 0.9 ? AXES[0]! : AXES[1]!;
  const y = unit(cross(z, ref))!;
  return [cross(y, z), y, z].map((axis) => rotate(a.rotation, axis));
}

/** A is the base marker. B carries the moving anchor. Recovery acts on
 * the three scalar offsets and the dimensionless angular equations. */
export function nscJointRows(
  joint: JointRecord,
  a: SolverBody,
  b: SolverBody,
  dt: number,
  option: NscJointOptions,
  settings: NscContactOptions,
  deferCorrection: boolean
) {
  const limit = deferCorrection ? 0 : (settings.maxRecoverySpeed ?? 0.6);
  const target = (c: number) => Math.max(-limit, Math.min(limit, -c / dt));
  // Scalar PSOR scales the correction only. The unscaled impulse is
  // accumulated, reported and applied through the true body inertias.
  const relax = (r: Row): Row =>
    settings.omega === undefined || settings.omega === 1
      ? r
      : { ...r, mass: r.mass * settings.omega };
  const angular = (axis: number[], velocity: number) =>
    relax(makeRow(a, b, [0, 0, 0], axis, axis, () => velocity));
  const ra = rotate(a.rotation, joint.localAnchorA),
    rb = rotate(b.rotation, joint.localAnchorB);
  const p = add(b.position, rb);
  const error = sub(p, add(a.position, ra));
  const lock = option.model === 'lock';
  const axes = joint.type === 'universal' ? [] : marker(joint, a, option);
  // Differentiating dot(axisA, pB-pA) gives both lever arms at pB.
  // Cartesian equations instead have separate attaching points.
  const linear = lock
    ? axes.map((n) => relax(pointRow(a, b, n, p, () => target(dot(n, error)))))
    : AXES.map((n, k) =>
        relax(makeRow(a, b, [...n], cross(ra, n), cross(rb, n), () => target(error[k]!)))
      );
  const rows: Row[] = [];
  if (joint.type === 'hinge') {
    const z = rotate(a.rotation, joint.localAxisA),
      v = rotate(b.rotation, joint.localAxisB);
    const q = rotationError(joint, a, b);
    const vector = q.slice(1);
    // A direction cosine loses rank at right angles. A swing near a half
    // turn makes quaternion tilt rows singular too. Use a shortest-arc
    // correction outside the well-conditioned hemisphere of either model.
    const fallback = dot(z, v) <= 0.5 ? alignment(z, v) : undefined;
    for (const t of axes.slice(0, 2)) {
      if (fallback) rows.push(angular(t, target(dot(fallback, t))));
      else if (lock) {
        // C = tA · vector(qB qRef^-1 qA^-1). Differentiate in A's axes.
        // Both the Jacobian and C reverse under q -> -q.
        const axis = scale(add(scale(t, q[0]!), cross(vector, t)), 0.5);
        rows.push(angular(axis, target(dot(vector, t))));
      } else {
        const moving = rotate(q, t);
        rows.push(angular(cross(moving, z), target(dot(moving, z))));
      }
    }
  } else if (joint.type === 'universal') {
    const u = rotate(a.rotation, joint.localAxisA),
      v = rotate(b.rotation, joint.localAxisB);
    const c = dot(u, v);
    // The usual angle row stays regular at nearly coincident cross axes.
    if (Math.abs(c) < Math.sqrt(0.75)) rows.push(angular(cross(v, u), target(c)));
    else {
      const y = unit(cross(v, u)) ?? marker(joint, a, option)[0]!;
      rows.push(angular(y, target(Math.asin(Math.max(-1, Math.min(1, c))))));
    }
  }
  return { linear, angular: rows };
}
