import {
  choFactor,
  choSolve,
  quaternionExp,
  quaternionMultiply,
  quaternionNormalize,
} from '@danielsimonjr/mathts-functions';
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { finite, scalar } from '../continuum/common';
import {
  assembleMass,
  forwardKinematics,
  jointValues,
  subtreeEfforts,
  type MultibodyFrame,
} from './dynamics';
import type { Multibody } from './model';

interface Row {
  dof: number;
  target: number;
  compliance: number;
  lower: number;
  upper: number;
}

/**
 * In joint space each constraint acts on a single component. A stop supplies
 * only a compressive impulse. A motor supplies a bounded signed impulse with
 * compliance chosen for a backward Euler PD drive at the end of the step.
 */
function constraints(m: Multibody, h: number): Row[] {
  const rows: Row[] = [];
  for (const { dof, qIndex, drive, limits } of m.links) {
    if (dof < 0) continue;
    const q = m.position[qIndex]!;
    if (drive && drive.maxEffort > 0) {
      const gain = drive.damping + h * drive.stiffness;
      const target =
        (drive.stiffness * (drive.target - q) + drive.damping * (drive.speed ?? 0)) / gain;
      const bound = h * drive.maxEffort;
      rows.push({ dof, target, compliance: 1 / (h * gain), lower: -bound, upper: bound });
    }
    if (limits) {
      const lo = (limits[0]! - q) / h,
        hi = (limits[1]! - q) / h;
      if (lo === hi)
        rows.push({ dof, target: lo, compliance: 0, lower: -Infinity, upper: Infinity });
      else {
        rows.push({ dof, target: lo, compliance: 0, lower: 0, upper: Infinity });
        rows.push({ dof, target: hi, compliance: 0, lower: -Infinity, upper: 0 });
      }
    }
  }
  if (rows.some((r) => !Number.isFinite(r.target) || !Number.isFinite(r.compliance)))
    throw new RangeError('invalid joint constraint');
  return rows;
}

/**
 * Minimize 1/2 x^T A x - b^T x over bounds containing zero. Start feasible, advance
 * the free variables to the first blocking bound, then release one bound
 * with the wrong reaction sign.
 */
export function solveBox(
  rows: Pick<Row, 'lower' | 'upper'>[],
  matrix: number[][],
  rhs: number[]
): number[] {
  const x = rows.map(() => 0);
  const active = rows.map((r) => r.lower === 0 || r.upper === 0);
  for (let iter = 0; iter < 8 * (rows.length + 1) ** 2; iter++) {
    const free = rows.flatMap((_, i) => (active[i] ? [] : [i]));
    if (free.length) {
      const a = free.map((i) => free.map((j) => matrix[i]![j]!));
      const b = free.map((i) =>
        matrix[i]!.reduce((r, m, j) => (active[j] ? r - m * x[j]! : r), rhs[i]!)
      );
      const y = choSolve(choFactor(a), b);
      let fraction = 1;
      let blocker = -1;
      let limit = 0;
      for (const [k, i] of free.entries()) {
        const { lower, upper } = rows[i]!;
        const value = y[k]!;
        if (value >= lower && value <= upper) continue;
        const bound = value < lower ? lower : upper;
        const step = (bound - x[i]!) / (value - x[i]!);
        if (step <= fraction) {
          blocker = i;
          fraction = step;
          limit = bound;
        }
      }
      for (const [k, i] of free.entries())
        x[i] = blocker < 0 ? y[k]! : x[i]! + fraction * (y[k]! - x[i]!);
      if (blocker >= 0) {
        x[blocker] = limit;
        active[blocker] = true;
        continue;
      }
    }
    let release = -1,
      worst = 1e-12;
    for (const [i, r] of rows.entries()) {
      if (!active[i] || r.lower === r.upper) continue;
      const residual = matrix[i]!.reduce((s, a, j) => s - a * x[j]!, rhs[i]!);
      const violation = (x[i] === r.lower ? residual : -residual) / Math.max(1, Math.abs(rhs[i]!));
      if (violation > worst) {
        release = i;
        worst = violation;
      }
    }
    if (release < 0) return x;
    active[release] = false;
  }
  throw new RangeError('multibody constraint solve did not converge');
}

/** Semi-implicit free motion, then simultaneous coupled impulses for drives and joint stops. */
function advance(m: Multibody, h: number, effort: number[]): void {
  const frames = forwardKinematics(m);
  if (!m.velocity.length) return;
  const bias = subtreeEfforts(m, frames);
  const factor = choFactor(assembleMass(m, frames));
  const acceleration = choSolve(
    factor,
    effort.map((f, i) => f - bias[i]!)
  );
  const v = m.velocity.map((u, i) => u + h * acceleration[i]!);
  const rows = constraints(m, h);
  if (rows.length) {
    // Only solve columns of H^-1 that correspond to controlled coordinates.
    const columns = new Map<number, number[]>();
    for (const { dof } of rows)
      if (!columns.has(dof))
        columns.set(
          dof,
          choSolve(
            factor,
            effort.map((_, j) => (j === dof ? 1 : 0))
          )
        );
    const matrix = rows.map((r, i) =>
      rows.map((s, j) => columns.get(s.dof)![r.dof]! + (i === j ? r.compliance : 0))
    );
    const impulse = solveBox(
      rows,
      matrix,
      rows.map((r) => r.target - v[r.dof]!)
    );
    for (const [i, row] of rows.entries()) {
      const column = columns.get(row.dof)!;
      for (let k = 0; k < v.length; k++) v[k]! += column[k]! * impulse[i]!;
      if (row.compliance > 0) m.motorEffort[row.dof]! += impulse[i]!;
      else m.limitImpulse[row.dof]! += impulse[i]!;
    }
  }
  m.velocity.set(finite(v));
  moveCoordinates(m, frames, v, h);
}

/** Advance a configuration along a tangent vector, exponentiating the base rotation. */
export function moveCoordinates(
  m: Multibody,
  frames: MultibodyFrame[],
  v: NumericInput,
  h: number
) {
  for (const { dof, qIndex, floating, limits } of m.links) {
    if (dof < 0) continue;
    if (floating) {
      for (let i = 0; i < 3; i++) m.position[i]! += h * v[i]!;
      const delta = quaternionExp([0, (h * v[3]!) / 2, (h * v[4]!) / 2, (h * v[5]!) / 2]);
      m.position.set(quaternionNormalize(quaternionMultiply(delta, frames[0]!.rotation)), 3);
    } else {
      const value = scalar('coordinate', m.position[qIndex]! + h * v[dof]!, 'finite');
      m.position[qIndex] = limits ? Math.max(limits[0]!, Math.min(limits[1]!, value)) : value;
    }
  }
  finite(m.position);
}

/**
 * Advance by dt seconds with constant external generalized efforts. Updates
 * state, mean motor efforts and total stop impulses only on a successful step.
 */
export function stepMultibody(
  m: Multibody,
  dt: number,
  efforts?: NumericInput,
  substeps = 1
): void {
  scalar('dt', dt);
  if (!Number.isSafeInteger(substeps) || substeps < 1)
    throw new RangeError('substeps must be a positive integer');
  const h = scalar('substep duration', dt / substeps);
  const effort =
    efforts === undefined
      ? new Array<number>(m.velocity.length).fill(0)
      : jointValues(m, 'efforts', efforts);
  const trial = {
    ...m,
    position: m.position.slice(),
    velocity: m.velocity.slice(),
    motorEffort: new Float64Array(effort.length),
    limitImpulse: new Float64Array(effort.length),
  };
  for (let i = 0; i < substeps; i++) advance(trial, h, effort);
  const time = scalar('time', m.time + dt, 'finite');
  const motor = finite(trial.motorEffort.map((x) => x / dt));
  finite(trial.limitImpulse);
  m.motorEffort.set(motor);
  m.limitImpulse.set(trial.limitImpulse);
  m.position.set(trial.position);
  m.velocity.set(trial.velocity);
  m.time = time;
}
