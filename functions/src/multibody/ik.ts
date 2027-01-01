import {
  quaternionMultiply,
  quaternionConjugate,
  quaternionLog,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { add, cross, dot, length, neg, scale, sub, type Vec } from '../collision/vector';
import { fields, scalar, vector } from '../continuum/common';
import { checkedRotation, type Multibody } from './model';
import { forwardKinematics, columns } from './dynamics';
import { moveCoordinates, solveBox } from './step';
import { projectOrientation } from './spherical';
import { mimicGeometry, loopGeometry, planetaryGeometry } from './loops';

/** Target for the inverse kinematics solve. */
export interface MultibodyTarget {
  readonly id: string;
  /** Desired world position of a material point, by default the COM. */
  readonly position?: NumericInput;
  /** Point measured from the COM in link principal axes. */
  readonly offset?: NumericInput;
  /** Desired world orientation of the principal axes. */
  readonly rotation?: NumericInput;
  readonly positionWeight?: number;
  readonly rotationWeight?: number;
}

/** Controls for the inverse kinematics iteration. */
export interface InverseKinematicsOptions {
  readonly damping?: number;
  readonly maxIterations?: number;
  /** Bound on a single change of any coordinate, in metres or radians. */
  readonly maxStep?: number;
  /** Maximum per-target error in metres or radians. */
  readonly tolerance?: number;
  readonly lockBase?: boolean;
}

/** Solution and status from inverse kinematics. */
export interface InverseKinematicsResult {
  readonly position: Float64Array;
  readonly converged: boolean;
  readonly iterations: number;
  readonly positionError: number;
  readonly rotationError: number;
}

function target(m: Multibody, t: MultibodyTarget) {
  fields('target', t, ['id', 'position', 'offset', 'rotation', 'positionWeight', 'rotationWeight']);
  const index = m.links.findIndex((link) => link.id === t.id);
  if (index < 0) throw new RangeError('unknown link ' + t.id);
  if (t.position === undefined && (t.rotation === undefined || t.offset !== undefined))
    throw new TypeError('expected a target position');
  return {
    index,
    position: t.position === undefined ? undefined : vector('position', t.position),
    rotation: t.rotation === undefined ? undefined : checkedRotation(t.rotation),
    offset: t.offset === undefined ? [0, 0, 0] : vector('offset', t.offset),
    positionWeight: t.positionWeight === undefined ? 1 : scalar('positionWeight', t.positionWeight),
    rotationWeight: t.rotationWeight === undefined ? 1 : scalar('rotationWeight', t.rotationWeight),
  };
}

// Right Jacobian inverse of the SO(3) logarithm. The local change of
// log(Rtarget Rcurrent^-1) is -Jr^-1 times the spatial angular increment.
function rotationResidual(goal: number[], current: number[]) {
  const relative = quaternionMultiply(goal, quaternionConjugate(current));
  const q = relative[0]! < 0 ? neg(relative) : relative;
  const error = scale(quaternionLog(q).slice(1), 2);
  const angle = length(error);
  const c =
    angle < 1e-5 ? 1 / 12 : (1 - (0.5 * angle * q[0]!) / length(q.slice(1))) / (angle * angle);
  const tangent = (w: Vec) => {
    const first = cross(error, w);
    return add(w, add(scale(first, 0.5), scale(cross(error, first), c)));
  };
  return { error, tangent };
}

/** Damped Gauss–Newton fit with simultaneous pose tasks and bound-constrained joint changes. */
export function inverseKinematics(
  m: Multibody,
  targets: readonly MultibodyTarget[],
  options: InverseKinematicsOptions = {}
): InverseKinematicsResult {
  if (!Array.isArray(targets) || !targets.length) throw new TypeError('expected nonempty targets');
  const goals = Array.from(targets as readonly MultibodyTarget[], (t) => target(m, t));
  fields('options', options, ['damping', 'maxIterations', 'maxStep', 'tolerance', 'lockBase']);
  const {
    damping = 1e-3,
    maxIterations = 64,
    maxStep = 0.35,
    tolerance = 1e-6,
    lockBase = false,
  } = options;
  scalar('damping', damping);
  scalar('maxStep', maxStep);
  scalar('tolerance', tolerance);
  if (!Number.isSafeInteger(maxIterations) || maxIterations < 1)
    throw new RangeError('expected positive integer maxIterations');
  if (typeof lockBase !== 'boolean') throw new TypeError('lockBase must be boolean');
  const n = m.velocity.length;
  let work = { ...m, position: m.position.slice(), velocity: new Float64Array(n) };
  for (const link of work.links) {
    const { limits, qIndex } = link;
    if (limits)
      work.position[qIndex] = Math.max(limits[0]!, Math.min(limits[1]!, work.position[qIndex]!));
    if (link.spherical)
      work.position.set(
        projectOrientation(link, checkedRotation(work.position.subarray(qIndex, qIndex + 4))),
        qIndex
      );
  }

  function evaluate(state: Multibody, linearize: boolean) {
    const frames = forwardKinematics(state);
    const matrix = Array.from({ length: linearize ? n : 0 }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? damping * damping : 0))
    );
    const rhs = new Array<number>(linearize ? n : 0).fill(0);
    let cost = 0,
      positionError = 0,
      rotationError = 0;
    function accumulate(error: number[], weight: number, jac: { dof: number; direction: Vec }[]) {
      cost += weight * dot(error, error);
      for (const a of jac) {
        rhs[a.dof]! += weight * dot(a.direction, error);
        for (const b of jac) matrix[a.dof]![b.dof]! += weight * dot(a.direction, b.direction);
      }
    }
    for (const goal of goals) {
      const frame = frames[goal.index]!;
      const point = add(frame.position, quaternionRotate(frame.rotation, goal.offset));
      const jac = linearize ? columns(state, frames, goal.index, point) : [];
      if (goal.position) {
        const error = sub(goal.position, point);
        positionError = Math.max(positionError, length(error));
        accumulate(
          error,
          goal.positionWeight,
          jac.map((c) => ({ dof: c.dof, direction: c.linear }))
        );
      }
      if (goal.rotation) {
        const { error, tangent } = rotationResidual(goal.rotation, frame.rotation);
        rotationError = Math.max(rotationError, length(error));
        accumulate(
          error,
          goal.rotationWeight,
          jac.map((c) => ({ dof: c.dof, direction: tangent(c.angular) }))
        );
      }
    }
    function constrain({ error, jac }: { error: number; jac: number[] }) {
      cost += error * error;
      if (!linearize) return;
      for (const [i, a] of jac.entries()) {
        rhs[i]! -= a * error;
        for (const [j, b] of jac.entries()) matrix[i]![j]! += a * b;
      }
    }
    for (const loop of state.loops ?? []) {
      const { rows } = loopGeometry(state, frames, loop);
      const linearErrors: number[] = [];
      const angularErrors: number[] = [];
      for (const row of rows) {
        if (row.angular) angularErrors.push(row.error);
        else linearErrors.push(row.error);
        constrain(row);
      }
      if (linearErrors.length) positionError = Math.max(positionError, Math.hypot(...linearErrors));
      if (angularErrors.length)
        rotationError = Math.max(rotationError, Math.hypot(...angularErrors));
    }
    for (const p of state.planetaries ?? []) {
      if (!p.stabilization || p.mesh?.stiffness) continue;
      const row = planetaryGeometry(state, p);
      if (p.mesh) {
        const gap = Math.abs(p.coefficients[2]!) * p.mesh.backlash;
        if (Math.abs(row.error) <= gap) continue;
        row.error -= Math.sign(row.error) * gap;
      }
      rotationError = Math.max(rotationError, Math.abs(row.error));
      constrain(row);
    }
    for (const loop of state.mimics ?? []) {
      const row = mimicGeometry(state, loop);
      if (loop.backlash) {
        if (Math.abs(row.error) <= loop.backlash) continue;
        row.error -= Math.sign(row.error) * loop.backlash;
      }
      const residual = Math.abs(row.error);
      if (state.links[loop.b]!.rotary) rotationError = Math.max(rotationError, residual);
      else positionError = Math.max(positionError, residual);
      constrain(row);
    }
    return {
      frames,
      matrix,
      rhs,
      cost: scalar('cost', cost, 'finite'),
      positionError,
      rotationError,
    };
  }

  for (let iterations = 0; ; iterations++) {
    const { frames, matrix, rhs, cost, positionError, rotationError } = evaluate(work, true);
    const converged = Math.max(positionError, rotationError) <= tolerance;
    const result = { position: work.position, converged, iterations, positionError, rotationError };
    if (converged || iterations === maxIterations || !n) return result;
    const bounds = Array.from({ length: n }, () => ({ lower: -maxStep, upper: maxStep }));
    for (const { floating, dof, qIndex, limits } of work.links) {
      if (floating && lockBase) bounds.fill({ lower: 0, upper: 0 }, 0, 6);
      if (limits) {
        const q = work.position[qIndex]!;
        bounds[dof] = {
          lower: Math.max(-maxStep, limits[0]! - q),
          upper: Math.min(maxStep, limits[1]! - q),
        };
      }
    }
    const improve = (delta: number[]) => {
      if (!delta.some((v) => v !== 0)) return false;
      for (let fraction = 1; fraction >= 1 / 1024; fraction /= 2) {
        const trial = { ...work, position: work.position.slice() };
        moveCoordinates(trial, frames, delta, fraction);
        if (evaluate(trial, false).cost < cost) {
          work = trial;
          return true;
        }
      }
      return false;
    };
    if (improve(solveBox(bounds, matrix, rhs))) continue;
    // At a straight elbow the first derivative of reach vanishes. Probe weak
    // directions of the damped system, retaining only cost-decreasing steps.
    let escaped = false;
    probes: for (const { rotary, dof, spherical } of work.links) {
      if (!rotary) continue;
      for (let index = dof; index < dof + (spherical ? 3 : 1); index++)
        for (const sign of [1, -1]) {
          const probe = new Array<number>(n).fill(0);
          probe[index] = sign * maxStep * damping * damping;
          if (improve(solveBox(bounds, matrix, probe))) {
            escaped = true;
            break probes;
          }
        }
    }
    if (!escaped) return result;
  }
}
