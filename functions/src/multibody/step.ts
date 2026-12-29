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

/**
 * Factor H once per substep. Contacts can change the unconstrained velocity
 * several times before committing the final stop and drive reactions.
 */
export function prepareMotion(m: Multibody, h: number, effort: number[], frames: MultibodyFrame[]) {
  const bias = subtreeEfforts(m, frames);
  const factor = effort.length ? choFactor(assembleMass(m, frames)) : undefined;
  const response = (impulse: number[]) => (factor ? choSolve(factor, impulse) : []);
  const acceleration = response(effort.map((f, i) => f - bias[i]!));
  const free = m.velocity.map((u, i) => u + h * acceleration[i]!);
  const rows = constraints(m, h);
  const columns = new Map<number, number[]>();
  for (const { dof } of rows)
    if (!columns.has(dof)) columns.set(dof, response(effort.map((_, j) => (j === dof ? 1 : 0))));
  const matrix = rows.map((r, i) =>
    rows.map((s, j) => columns.get(s.dof)![r.dof]! + (i === j ? r.compliance : 0))
  );
  const project = (velocity: Float64Array) => {
    if (!rows.length) return { velocity, impulse: [] };
    const impulse = solveBox(
      rows,
      matrix,
      rows.map((r) => r.target - velocity[r.dof]!)
    );
    const constrained = velocity.slice();
    for (const [i, row] of rows.entries()) {
      const column = columns.get(row.dof)!;
      for (let k = 0; k < velocity.length; k++) constrained[k]! += column[k]! * impulse[i]!;
    }
    return { velocity: constrained, impulse };
  };
  const commit = ({ velocity, impulse }: ReturnType<typeof project>) => {
    for (const [i, row] of rows.entries()) {
      if (row.compliance > 0) m.motorEffort[row.dof]! += impulse[i]!;
      else m.limitImpulse[row.dof]! += impulse[i]!;
    }
    m.velocity.set(finite(velocity));
    moveCoordinates(m, frames, velocity, h);
  };
  return { free, response, project, commit, constrained: rows.length > 0 };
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
  const trial = trialState(m);
  for (let i = 0; i < substeps; i++) {
    const motion = prepareMotion(trial, h, effort, forwardKinematics(trial));
    motion.commit(motion.project(motion.free));
  }
  commitStep(m, trial, dt);
}

export function trialState(m: Multibody): Multibody {
  return {
    ...m,
    position: m.position.slice(),
    velocity: m.velocity.slice(),
    motorEffort: new Float64Array(m.velocity.length),
    limitImpulse: new Float64Array(m.velocity.length),
  };
}

export function commitStep(m: Multibody, trial: Multibody, dt: number) {
  const time = scalar('time', m.time + dt, 'finite');
  const motor = finite(trial.motorEffort.map((x) => x / dt));
  finite(trial.limitImpulse);
  m.motorEffort.set(motor);
  m.limitImpulse.set(trial.limitImpulse);
  m.position.set(trial.position);
  m.velocity.set(trial.velocity);
  m.time = time;
}
