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
import { checkedRotation, type Multibody, type MultibodyClosure } from './model';
import { advanceOrientation, projectOrientation, sphericalError, swingTwist } from './spherical';
import { cross, dot, unit } from '../collision/vector';
import { tangents } from '../dynamics/solver';
import { activeClutch } from '../joints/shafts';
import { gearboxLoad, recordGearbox } from '../joints/shaft-gearbox';
import { engineLoad, recordEngine } from '../joints/shaft-engine';
import { converterLoad } from '../joints/torque-converter';
import { clutchSlip, exchangeHeat } from '../joints/clutch-thermal';
import { clutchBounds } from '../joints/clutch';
import { planetaryMeshRows, planetaryBearingRows } from '../joints/planetary';
import {
  loopProjection,
  planetaryGeometry,
  mimicGeometry,
  pseudoSolve,
  type ProjectionRow,
} from './loops';

// An impact slice applies impulses before sustained forces can change the
// incident speed. Positional stabilization resumes on the next smooth slice.
/** Stage of the multibody motion solve. */
export type MotionPhase = 'linear' | 'smooth' | 'impact';

interface Row {
  dof: number;
  /** Optional gradient beginning at dof. */
  direction?: number[];
  /** Scalar stops can be released during acceleration-aware crossing forecasts. */
  scalarStop?: boolean;
  /** Sampled load. Its solver impulse is the correction to this value. */
  preload?: number;
  /** This part of a preload is a prescribed drive, independent of slip. */
  prescribed?: number;
  /** Couplings store reactions separately from local joints. */
  record?: (amount: number, velocity: Float64Array) => void;
  target: number;
  compliance: number;
  lower: number;
  upper: number;
}

/** Constraint rows supplied by the scene. */
export interface SceneRows {
  bilateral: ProjectionRow[];
  controls: Required<Omit<Row, 'dof' | 'scalarStop' | 'preload' | 'prescribed'>>[];
}

/** A stop supplies only a compressive impulse. A motor supplies a bounded
 * signed impulse using a backward Euler linearization of its PD law. */
function constraints(m: Multibody, h: number, accelerated: boolean) {
  const rows: Row[] = [];
  const cones: { first: number; radius: number }[] = [];
  function stop(
    dof: number,
    lo: number,
    hi: number,
    direction?: number[],
    record?: (amount: number) => void
  ) {
    const common = {
      dof,
      compliance: 0,
      ...(direction && { direction }),
      ...(record && { record }),
      scalarStop: !direction || !!record,
    };
    if (lo === hi) rows.push({ ...common, target: lo, lower: -Infinity, upper: Infinity });
    else {
      rows.push({ ...common, target: lo, lower: 0, upper: Infinity });
      rows.push({ ...common, target: hi, lower: -Infinity, upper: 0 });
    }
  }
  function motor(
    dof: number,
    error: number,
    speed: number,
    drive: { stiffness: number; damping: number; maxEffort: number }
  ) {
    // Evaluate the drive at the same position the step will commit.
    const duration = accelerated ? h / 2 : h;
    const offset = accelerated ? duration * m.velocity[dof]! : 0;
    const gain = drive.damping + duration * drive.stiffness;
    const target = (drive.stiffness * (error - offset) + drive.damping * speed) / gain;
    const bound = h * drive.maxEffort;
    if (bound) rows.push({ dof, target, compliance: 1 / (h * gain), lower: -bound, upper: bound });
  }
  for (const { dof, qIndex, drive, limits, spherical, axis } of m.links) {
    if (dof < 0) continue;
    if (spherical) {
      const q = checkedRotation(m.position.subarray(qIndex, qIndex + 4));
      const servo = spherical.drive;
      if (servo && servo.maxEffort > 0) {
        const error = sphericalError(Array.from(servo.target), q);
        error.forEach((x, i) => motor(dof + i, x, servo.speed?.[i] ?? 0, servo));
      }
      const { coneAngle, twistLimits } = spherical;
      if (coneAngle === undefined && !twistLimits) continue;
      const { swing, direction, angle, gradient } = swingTwist(q, axis);
      if (coneAngle === 0) {
        for (const tangent of tangents(axis)) stop(dof, 0, 0, tangent);
      } else if (coneAngle !== undefined && coneAngle < Math.PI) {
        // Bound the complete swing velocity in a tangent disk. Its radial
        // derivative is exact. Choose the second tangent perpendicular to
        // both the swing normal and the twist gradient. At zero swing the
        // circular bound is independent of the chosen basis.
        const [u, v] = direction ? [direction, unit(cross(gradient, direction))!] : tangents(axis);
        cones.push({ first: rows.length, radius: coneAngle / h });
        stop(dof, -swing / h, -swing / h, u);
        stop(dof, 0, 0, v);
      }
      if (twistLimits)
        stop(dof, (twistLimits[0]! - angle) / h, (twistLimits[1]! - angle) / h, gradient);
      continue;
    }
    const q = m.position[qIndex]!;
    if (drive && drive.maxEffort > 0) motor(dof, drive.target - q, drive.speed ?? 0, drive);
    if (limits) {
      // Trapezoidal position updates bound the mean of the two rates.
      const target = (x: number) =>
        accelerated ? 2 * ((x - q) / h) - m.velocity[dof]! : (x - q) / h;
      stop(dof, target(limits[0]!), target(limits[1]!));
    }
  }
  for (const coupling of m.mimics ?? []) {
    const gap = coupling.backlash;
    if (!gap) continue;
    // Both flanks use the same coupled inverse mass and record the signed
    // follower impulse. The source receives -multiplier times that impulse.
    const { jac, speed, error } = mimicGeometry(m, coupling);
    const target = (x: number) => (accelerated ? 2 * ((x - error) / h) - speed : (x - error) / h);
    stop(0, target(-gap), target(gap), jac, (amount) => {
      coupling.impulse[0]! += amount;
    });
  }
  for (const p of m.planetaries ?? []) {
    for (const { wheel, compliance } of planetaryBearingRows(p, h, accelerated)) {
      const direction = new Array<number>(m.velocity.length).fill(0);
      for (const i of [0, wheel]) {
        const port = p.ports[i]!;
        if (port !== false) direction[m.links[port]!.dof] = i === 0 ? -1 : 1;
      }
      const target = accelerated ? -direction.reduce((s, x, i) => s + x * m.velocity[i]!, 0) : 0;
      rows.push({
        dof: 0,
        direction,
        target,
        compliance,
        lower: -Infinity,
        upper: Infinity,
        record(amount) {
          const t = p.bearings!.impulse;
          t[0]! -= amount;
          t[wheel]! += amount;
        },
      });
    }
    if (!p.mesh) continue;
    const { jac, error } = planetaryGeometry(m, p);
    const initial = accelerated ? jac.reduce((a, x, i) => a + x * m.velocity[i]!, 0) : undefined;
    for (const law of planetaryMeshRows(p, error, h, 1, initial)) {
      rows.push({
        dof: 0,
        direction: jac,
        ...law,
        scalarStop: !p.mesh.stiffness,
        record(impulse) {
          p.coefficients.forEach((x, i) => {
            p.impulse[i]! += x * impulse;
          });
        },
      });
    }
  }
  for (const e of m.shaftEngines ?? []) {
    const load = engineLoad(e, (port) => m.velocity[m.links[port]!.dof]!, h);
    const direction = new Array<number>(m.velocity.length).fill(0);
    for (const [i, port] of e.ports.entries())
      if (port !== false) direction[m.links[port]!.dof] = i === 0 ? 1 : -1;
    // Prescribed crank torque precedes projection. Only passive drag
    // participates in the bounded solve alongside a clutch or stop.
    rows.push({
      dof: 0,
      direction,
      compliance: 0,
      target: 0,
      preload: load.active + load.drag,
      prescribed: load.active,
      lower: Math.min(0, -load.drag),
      upper: Math.max(0, -load.drag),
      record(amount) {
        recordEngine(e, load, amount);
      },
    });
  }
  for (const c of m.torqueConverters ?? []) {
    const { coefficients, nominal, initial } = converterLoad(
      c,
      (port) => m.velocity[m.links[port]!.dof]!,
      h
    );
    if (!nominal && !c.thermal) continue;
    const direction = new Array<number>(m.velocity.length).fill(0);
    for (const [i, port] of c.ports.entries()) {
      if (port !== false) direction[m.links[port]!.dof] = coefficients[i]!;
    }
    // Start at the sampled load. A parallel lockup clutch then carries
    // the residual. Release only enough fluid impulse to prevent reversal.
    rows.push({
      dof: 0,
      direction,
      compliance: 0,
      target: 0,
      preload: nominal,
      lower: Math.min(0, -nominal),
      upper: Math.max(0, -nominal),
      record(impulse, velocity) {
        if (c.thermal) {
          const end = direction.reduce((sum, k, i) => sum + k * velocity[i]!, 0);
          exchangeHeat(c.thermal, h, impulse, initial, end);
        }
        for (const [i, factor] of coefficients.entries()) c.impulse[i]! += factor * impulse;
      },
    });
  }
  for (const b of m.shaftGearboxes ?? []) {
    const load = gearboxLoad(b, (port) => m.velocity[m.links[port]!.dof]!, h);
    const direction = new Array<number>(m.velocity.length).fill(0);
    for (const [i, port] of b.ports.entries())
      if (port !== false) direction[m.links[port]!.dof] = load.coefficients[i]!;
    rows.push({
      dof: 0,
      direction,
      compliance: 0,
      target: 0,
      lower: -load.bound,
      upper: load.bound,
      record(amount, velocity) {
        const final = direction.reduce((s, x, i) => s + x * velocity[i]!, 0);
        recordGearbox(b, load, amount, final);
      },
    });
  }
  // The two shafts share one bounded impulse. No phase target is retained
  // through slipping, disengagement or subsequent re-engagement.
  for (const c of m.clutches ?? []) {
    if (!activeClutch(c)) continue;
    const direction = new Array<number>(m.velocity.length).fill(0);
    for (const [index, port] of c.ports.entries()) {
      if (port !== false) direction[m.links[port]!.dof] = index === 0 ? 1 : -1;
    }
    rows.push({
      dof: 0,
      direction,
      target: 0,
      compliance: 0,
      ...clutchBounds(c, h),
      record(amount, velocity) {
        if (c.thermal) {
          const slip = (v: Float64Array) => clutchSlip(c, (port) => v[m.links[port]!.dof]!);
          exchangeHeat(c.thermal, h, amount, slip(m.velocity), slip(velocity));
        }
        c.impulse[0]! += amount;
        c.impulse[1]! -= amount;
      },
    });
  }
  if (rows.some((r) => !Number.isFinite(r.target) || !Number.isFinite(r.compliance)))
    throw new RangeError('invalid joint constraint');
  return { rows, cones };
}

/**
 * Minimize 1/2 x^T A x - b^T x over bounds containing zero. Start feasible, advance
 * the free variables to the first blocking bound, then release one bound
 * with the wrong reaction sign.
 */
export function solveBox(
  rows: Pick<Row, 'lower' | 'upper'>[],
  matrix: number[][],
  rhs: number[],
  allowRedundant = false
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
      // Closing the tree can make two independently assembled stops
      // linearly dependent. A tiny positive Cholesky pivot cannot reliably
      // distinguish duplicate stops from independent ones.
      const y = allowRedundant ? pseudoSolve(a)(b) : choSolve(choFactor(a), b);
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
      if (allowRedundant && blocker < 0) {
        // Different stops may bound the same motion after projecting the
        // bilateral constraints. With incompatible free targets the SVD
        // residual lies in the null space. Moving along it lowers the dual
        // objective without changing velocity until a looser stop releases.
        const tolerance = 1e-10 * Math.max(1, ...b.map(Math.abs));
        const residual = a.map((row, k) => row.reduce((s, v, j) => s - v * y[j]!, b[k]!));
        let distance = Infinity;
        for (const [k, i] of free.entries()) {
          const change = residual[k]!;
          if (Math.abs(change) <= tolerance) continue;
          const bound = change > 0 ? rows[i]!.upper : rows[i]!.lower;
          const step = (bound - x[i]!) / change;
          if (step < distance) {
            blocker = i;
            limit = bound;
            distance = step;
          }
        }
        if (blocker >= 0)
          for (const [k, i] of free.entries())
            if (Math.abs(residual[k]!) > tolerance) x[i]! += distance * residual[k]!;
      }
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

/** Contribution of a multibody to the motion solve. */
export interface MotionPart {
  readonly model: Multibody;
  readonly frames: MultibodyFrame[];
  readonly effort: number[];
  /** Optional reduced inertia after eliminating a coupled external support. */
  readonly mass?: number[][];
}

/** Prepare motion from step duration and joint effort. */
export function prepareMotion(m: Multibody, h: number, effort: number[], frames: MultibodyFrame[]) {
  return prepareGroupMotion(m, h, frames, [{ model: m, frames, effort }]);
}

/**
 * Keep each tree's gravity, bias and Cholesky factor local. Only the closure
 * and drive solves couple blocks. The velocity and joint indices in m span
 * the concatenated trees, including separate floating roots.
 */
export function prepareGroupMotion(
  m: Multibody,
  h: number,
  frames: MultibodyFrame[],
  parts: MotionPart[],
  extra?: SceneRows,
  phase: MotionPhase = 'linear'
) {
  const accelerated = phase === 'smooth';
  const correctionTime = phase === 'impact' ? Infinity : h;
  const free = m.velocity.slice();
  let offset = 0;
  const blocks = parts.map(({ model, frames, effort, mass }) => {
    const bias = subtreeEfforts(model, frames);
    const factor = effort.length ? choFactor(mass ?? assembleMass(model, frames)) : undefined;
    const solve = (impulse: number[]) => (factor ? choSolve(factor, impulse) : []);
    const acceleration = solve(effort.map((f, i) => f - bias[i]!));
    const start = offset;
    for (const a of acceleration) free[offset++]! += h * a;
    return { solve, start, end: offset };
  });
  const response =
    blocks.length === 1
      ? blocks[0]!.solve
      : (impulse: number[]) =>
          blocks.flatMap(({ solve, start, end }) => solve(impulse.slice(start, end)));
  const closure = loopProjection(m, frames, response, extra?.bilateral);
  const mobility = (raw: number[]) => closure?.mobility(raw) ?? raw;
  const { rows, cones } = constraints(m, h, accelerated);
  for (const control of extra?.controls ?? []) rows.push({ ...control, dof: 0 });
  const measure = ({ dof, direction }: Row, values: ArrayLike<number>) =>
    direction ? direction.reduce((s, x, i) => s + x * values[dof + i]!, 0) : values[dof]!;
  const accumulate = ({ dof, direction }: Row, values: Float64Array | number[], amount: number) => {
    if (direction)
      direction.forEach((x, i) => {
        values[dof + i]! += x * amount;
      });
    else values[dof]! += amount;
  };
  // The two bounds of a stop share the same response column.
  const columns = new Map<number | number[], number[]>();
  const rawResponses = rows.map((row) => {
    const key = row.direction ?? row.dof;
    let column = columns.get(key);
    if (!column) {
      const impulse = new Array<number>(free.length).fill(0);
      accumulate(row, impulse, 1);
      column = response(impulse);
      columns.set(key, column);
    }
    return column;
  });
  // Load the open tree before projection so loop reactions, contacts and
  // stops see each shaft load even when it needs no impulse correction.
  if (m.torqueConverters?.length || m.shaftEngines?.length)
    for (const [i, r] of rows.entries()) {
      if (!r.preload) continue;
      const column = rawResponses[i]!;
      // Very stiff maps could generate a huge provisional speed followed
      // by near-total cancellation. If the map alone crosses synchronism,
      // solve directly for the total impulse instead of its correction.
      const prescribed = r.prescribed ?? 0,
        passive = r.preload - prescribed;
      const response = measure(r, column);
      if (
        passive &&
        Math.abs(response * passive) >= Math.abs(measure(r, free) + response * prescribed)
      ) {
        r.lower = Math.min(0, passive);
        r.upper = Math.max(0, passive);
        r.preload = prescribed;
        if (!prescribed) continue;
      }
      for (let k = 0; k < free.length; k++) free[k]! += column[k]! * r.preload;
    }
  const responses = closure ? rawResponses.map(mobility) : rawResponses;
  const matrix = rows.map((r, i) =>
    responses.map((column, j) => measure(r, column) + (i === j ? r.compliance : 0))
  );
  // Support function of the admissible velocity region. Bound gradients
  // for a given joint are mutually orthogonal (swing, twist or a scalar).
  const maxSpeed = (jac: number[]) => {
    const remaining = jac.slice();
    let bound = 0;
    // A disk adds its support radius to the contribution of its centre.
    for (const { first, radius } of cones)
      bound += radius * Math.hypot(measure(rows[first]!, jac), measure(rows[first + 1]!, jac));
    for (const r of rows) {
      // Scene gradients can overlap local coordinates. Omitting them
      // here yields a conservative bound. project() still enforces them.
      if (r.compliance || r.record) continue;
      const coefficient = measure(r, remaining) / (r.direction ? dot(r.direction, r.direction) : 1);
      if (
        (coefficient > 0 && r.upper > 0 && r.lower === 0) ||
        (coefficient < 0 && r.lower < 0 && r.upper === 0)
      )
        continue;
      bound += coefficient * r.target;
      accumulate(r, remaining, -coefficient);
    }
    const tolerance = 1e-12 * Math.max(1, ...jac.map(Math.abs));
    return remaining.some((x) => Math.abs(x) > tolerance) ? Infinity : bound;
  };
  const project = (input: Float64Array, releaseScalarStops = false) => {
    const velocity = closure?.velocity(input, correctionTime).value ?? input;
    if (!rows.length) return { velocity, impulse: [] };
    const rhs = rows.map((r) => r.target - measure(r, velocity));
    const bounds =
      cones.length || releaseScalarStops
        ? rows.map(({ lower, upper, scalarStop }) =>
            releaseScalarStops && scalarStop ? { lower: 0, upper: 0 } : { lower, upper }
          )
        : rows;
    const system = cones.length ? matrix.map((row) => row.slice()) : matrix;
    const solve = () => {
      const impulse = solveBox(
        bounds,
        system,
        rhs,
        !!closure ||
          !!extra?.controls.length ||
          !!m.clutches?.some(activeClutch) ||
          !!m.torqueConverters?.length ||
          !!m.shaftEngines?.length ||
          !!m.shaftGearboxes?.length ||
          !!m.planetaries?.length ||
          !!m.mimics?.length
      );
      const constrained = velocity.slice();
      for (const [i, column] of responses.entries()) {
        for (let k = 0; k < velocity.length; k++) constrained[k]! += column[k]! * impulse[i]!;
      }
      return { velocity: constrained, impulse };
    };
    if (!cones.length) return solve();

    // For a disk |u| <= radius the stop impulse is -lambda u, lambda >= 0.
    // A fixed multiplier is just a pair of free rows with compliance 1/lambda.
    // Each trial includes all other drives and active stops in the mass solve.
    const setMultiplier = (first: number, lambda: number) => {
      for (const i of [first, first + 1]) {
        bounds[i] = lambda ? { lower: -Infinity, upper: Infinity } : { lower: 0, upper: 0 };
        system[i]![i] = matrix[i]![i]! + (lambda ? 1 / lambda : 0);
      }
    };
    for (const cone of cones) setMultiplier(cone.first, 0);
    let state = solve();
    for (let sweep = 0; sweep < 64; sweep++) {
      let changed = false;
      for (const { first, radius } of cones) {
        const speed = () =>
          Math.hypot(
            measure(rows[first]!, state.velocity) - rows[first]!.target,
            measure(rows[first + 1]!, state.velocity) - rows[first + 1]!.target
          );
        const tol = 1e-11 * Math.max(1, radius);
        const active = bounds[first]!.upper !== 0;
        const gap = speed() - radius;
        if (gap <= tol && (!active || gap >= -tol)) continue;
        changed = true;
        if (active) {
          setMultiplier(first, 0);
          state = solve();
        }
        const excess = speed() - radius;
        if (excess <= tol) continue;
        // A hard lock gives an upper bound on the required impulse. For
        // isotropic mobility the first interpolated multiplier is exact.
        setMultiplier(first, Infinity);
        state = solve();
        let hi = Math.hypot(state.impulse[first]!, state.impulse[first + 1]!) / radius,
          lo = 0;
        let lambda = hi * (excess / (excess + radius));
        let previous = 0,
          previousGap = excess;
        for (let iteration = 0; iteration < 60; iteration++) {
          setMultiplier(first, lambda);
          state = solve();
          const residual = speed() - radius;
          if (Math.abs(residual) <= tol) break;
          if (residual > 0) lo = lambda;
          else hi = lambda;
          // A secant step usually avoids dozens of dense solves. Keep
          // bisection as a safeguard across changes of the active set.
          const next = lambda - (residual * (lambda - previous)) / (residual - previousGap);
          previous = lambda;
          previousGap = residual;
          lambda = iteration < 12 && next > lo && next < hi ? next : 0.5 * (lo + hi);
        }
      }
      if (!changed) return state;
    }
    throw new RangeError('spherical stop solve did not converge');
  };
  // Closure can transmit a hard stop to another coordinate. If increasing
  // the contact load leaves all velocities unchanged while every unilateral
  // stop reaction grows in its allowed direction, the same solution extends
  // to every larger load. Decreasing a stop's load can release it instead.
  const stopped = (a: ReturnType<typeof project>, b: ReturnType<typeof project>) => {
    if (!a.velocity.every((v, i) => Math.abs(v - b.velocity[i]!) <= 1e-11)) return false;
    return (
      rows.every((r, i) => {
        const change = b.impulse[i]! - a.impulse[i]!;
        // A sticking clutch can still slip once its finite capacity is reached.
        if (r.compliance || (Number.isFinite(r.lower) && Number.isFinite(r.upper)))
          return Math.abs(change) < 1e-10;
        if (r.lower === 0) return change >= -1e-10;
        if (r.upper === 0) return change <= 1e-10;
        return true;
      }) &&
      cones.every(({ first }) =>
        [first, first + 1].every((i) => Math.abs(b.impulse[i]!) >= Math.abs(a.impulse[i]!) - 1e-10)
      )
    );
  };
  const commit = ({ velocity, impulse }: ReturnType<typeof project>) => {
    for (const c of m.clutches ?? []) if (c.thermal && !activeClutch(c)) exchangeHeat(c.thermal, h);
    for (const [i, row] of rows.entries()) {
      if (row.record) row.record(impulse[i]! + (row.preload ?? 0), velocity);
      else accumulate(row, row.compliance > 0 ? m.motorEffort : m.limitImpulse, impulse[i]!);
    }
    if (closure) {
      // Include actuator and world-contact contributions in the recorded
      // reaction. The mobility projection in the solve did not retain them.
      const raw = free.slice();
      for (const [i, c] of rawResponses.entries())
        for (let k = 0; k < c.length; k++) raw[k]! += c[k]! * impulse[i]!;
      closure.record(closure.velocity(raw, correctionTime).impulse);
    }
    const mean = accelerated ? m.velocity.map((v, i) => 0.5 * (v + velocity[i]!)) : velocity;
    m.velocity.set(finite(velocity));
    moveCoordinates(m, frames, mean, h);
  };
  return {
    free,
    response,
    mobility,
    project,
    commit,
    maxSpeed,
    stopped,
    constrained: rows.length > 0,
  };
}

/** Advance a configuration along a tangent vector, exponentiating angular increments. */
export function moveCoordinates(
  m: Multibody,
  frames: MultibodyFrame[],
  v: NumericInput,
  h: number
) {
  for (const [index, link] of m.links.entries()) {
    const { dof, qIndex, floating, limits } = link;
    if (dof < 0) continue;
    if (floating) {
      for (let i = 0; i < 3; i++) m.position[qIndex + i]! += h * v[dof + i]!;
      const delta = quaternionExp([
        0,
        (h * v[dof + 3]!) / 2,
        (h * v[dof + 4]!) / 2,
        (h * v[dof + 5]!) / 2,
      ]);
      m.position.set(
        quaternionNormalize(quaternionMultiply(delta, frames[index]!.rotation)),
        qIndex + 3
      );
    } else if (link.spherical) {
      const q = checkedRotation(m.position.subarray(qIndex, qIndex + 4));
      const advanced = advanceOrientation(q, [v[dof]!, v[dof + 1]!, v[dof + 2]!], h);
      m.position.set(projectOrientation(link, advanced), qIndex);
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

function trialReaction<T extends { impulse: Float64Array; force: Float64Array }>(item: T): T {
  return {
    ...item,
    impulse: new Float64Array(item.impulse.length),
    force: new Float64Array(item.force.length),
  };
}

function trialLoop(item: MultibodyClosure): MultibodyClosure {
  return {
    ...trialReaction(item),
    angularImpulse: new Float64Array(item.angularImpulse.length),
    torque: new Float64Array(item.torque.length),
  };
}

type Devices = Pick<
  Multibody,
  | 'planetaries'
  | 'clutches'
  | 'torqueConverters'
  | 'shaftEngines'
  | 'shaftGearboxes'
  | 'mimics'
  | 'loops'
>;
export function reactions(m: Devices) {
  return [
    ...(m.loops ?? []).flatMap((l) => [l, { impulse: l.angularImpulse, force: l.torque }]),
    ...(m.mimics ?? []),
    ...(m.planetaries ?? []).flatMap((p) => (p.bearings ? [p, p.bearings] : [p])),
    ...(m.clutches ?? []),
    ...(m.torqueConverters ?? []),
    ...(m.shaftGearboxes ?? []),
    ...(m.shaftEngines ?? []).flatMap((e) => [e, e.loads]),
  ];
}

export function trialDevices(m: Devices) {
  return {
    ...(m.planetaries && {
      planetaries: m.planetaries.map((p) => ({
        ...trialReaction(p),
        ...(p.bearings && { bearings: trialReaction(p.bearings) }),
      })),
    }),
    ...(m.clutches && {
      clutches: m.clutches.map((c) => ({
        ...trialReaction(c),
        ...(c.thermal && { thermal: { ...c.thermal, state: c.thermal.state.slice() } }),
      })),
    }),
    ...(m.shaftGearboxes && {
      shaftGearboxes: m.shaftGearboxes.map((b) => ({
        ...trialReaction(b),
        state: b.state.slice(),
      })),
    }),
    ...(m.shaftEngines && {
      shaftEngines: m.shaftEngines.map((e) => ({
        ...trialReaction(e),
        loads: trialReaction(e.loads),
        state: e.state.slice(),
      })),
    }),
    ...(m.torqueConverters && {
      torqueConverters: m.torqueConverters.map((c) => ({
        ...trialReaction(c),
        ...(c.thermal && { thermal: { ...c.thermal, state: c.thermal.state.slice() } }),
      })),
    }),
  };
}
/** Create a trial state before committing a step. */
export function trialState(m: Multibody): Multibody {
  return {
    ...m,
    ...trialDevices(m),
    ...(m.mimics && { mimics: m.mimics.map(trialReaction) }),
    ...(m.loops && { loops: m.loops.map(trialLoop) }),
    position: m.position.slice(),
    velocity: m.velocity.slice(),
    motorEffort: new Float64Array(m.velocity.length),
    limitImpulse: new Float64Array(m.velocity.length),
  };
}

/** Apply the accepted trial state to the multibody. */
export function commitStep(m: Multibody, trial: Multibody, dt: number) {
  prepareCommit(m, trial, dt)();
}

/** Validate all derived values before publishing any mechanism in a shared scene. */
export function prepareCommit(m: Multibody, trial: Multibody, dt: number) {
  const time = scalar('time', m.time + dt, 'finite');
  const motor = finite(trial.motorEffort.map((x) => x / dt));
  finite(trial.limitImpulse);
  const commit = prepareReactions(m, trial, dt);
  return () => {
    commit();
    m.motorEffort.set(motor);
    m.limitImpulse.set(trial.limitImpulse);
    m.position.set(trial.position);
    m.velocity.set(trial.velocity);
    m.time = time;
  };
}

export function prepareReactions(m: Devices, trial: Devices, dt: number) {
  const accepted = reactions(trial);
  for (const loop of accepted) loop.force.set(finite(loop.impulse.map((x) => x / dt)));
  return () => {
    for (const [i, loop] of reactions(m).entries()) {
      loop.impulse.set(accepted[i]!.impulse);
      loop.force.set(accepted[i]!.force);
    }
    m.shaftGearboxes?.forEach((b, i) => b.state.set(trial.shaftGearboxes![i]!.state));
    m.shaftEngines?.forEach((e, i) => e.state.set(trial.shaftEngines![i]!.state));
    m.torqueConverters?.forEach((c, i) => {
      if (c.thermal) c.thermal.state.set(trial.torqueConverters![i]!.thermal!.state);
    });
    m.clutches?.forEach((c, i) => {
      if (c.thermal) c.thermal.state.set(trial.clutches![i]!.thermal!.state);
    });
  };
}
