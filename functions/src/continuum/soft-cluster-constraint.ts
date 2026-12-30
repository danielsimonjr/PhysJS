/** Coupled block solve for body and particle cluster endpoints. */
import {
  quaternionConjugate,
  quaternionLog,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import type { BodyHandle } from '@danielsimonjr/physjs-core';
import {
  AXES,
  add,
  cross,
  dot,
  length,
  neg,
  scale,
  sub,
  unit,
  type Vec,
} from '../collision/vector';
import { worldInverseInertia } from '../dynamics/sample';
import { tangents, type SolverBody } from '../dynamics/solver';
import { axisDrive, freeCoordinate, type SoftClusterAxisReaction } from './soft-cluster-drive';
import { pseudoSolve } from '../multibody/loops';
import {
  commitClusterJoint,
  type PreparedClusterJoint,
  type SoftClusterJointOptions,
} from './soft-cluster-joint';

/** Geometry and response at one end of a cluster joint. */
export interface SoftClusterJointSide {
  readonly center: readonly number[];
  readonly anchor: readonly number[];
  /** Net linear impulse and angular impulse about this side's center. */
  readonly impulse: readonly number[];
  readonly angularImpulse: readonly number[];
  /** On a cluster, one signed impulse per member in selection order, including pins. */
  readonly particleImpulses?: readonly (readonly number[])[];
}

/** Reactions at the two ends of a soft cluster joint. */
export interface SoftClusterJointReaction {
  readonly type: SoftClusterJointOptions['type'];
  readonly a: SoftClusterJointSide;
  readonly b: SoftClusterJointSide;
  /** Distance between anchors before integration. */
  readonly distance: number;
  /** Magnitude of constrained angular mismatch in radians. */
  readonly angleError: number;
  /** For joints requesting warm starts, whether a nonzero seed was applied. */
  readonly warmStarted?: boolean;
  /** Slider or hinge coordinate, absent when its orientation is singular. */
  readonly axis?: SoftClusterAxisReaction;
}

const zero = [0, 0, 0];
type Frame = PreparedClusterJoint['a'];
type Options = PreparedClusterJoint['settings'];
type BodyOf = (h: BodyHandle) => SolverBody;

function directions(
  dims: number,
  o: Options,
  a: Frame,
  b: Frame | SolverBody,
  dt: number,
  bodyOf: BodyOf
) {
  const qa = a.rotation ?? [1, 0, 0, 0],
    qb = b.rotation ?? [1, 0, 0, 0];
  const anchorA = add(a.position, quaternionRotate(qa, o.anchorA));
  const anchorB = add(b.position, quaternionRotate(qb, o.anchorB));
  const delta = sub(anchorB, anchorA);
  const distance = length(delta);
  // Equal, opposite wrenches at a common point do not inject a couple
  // when correcting positional drift. For a slider, the axis travels with A.
  const point =
    o.type === 'prismatic'
      ? anchorB
      : !a.rotation
        ? anchorA
        : !b.rotation
          ? anchorB
          : add(anchorA, scale(delta, 0.5));
  const axes = AXES.slice(0, dims);
  const rows: { linear: Vec; angular: Vec; target: number; softness: number }[] = [];
  let angleError = 0;
  const push = (linear: Vec, angular: Vec, error: number) => {
    const spring = o.type === 'spring';
    const c = o.damping + dt * o.stiffness;
    const correction = o.type === 'rope' && error < 0 ? 1 : o.correction;
    const target = spring ? (-o.stiffness * error) / c : (-correction * error) / dt;
    rows.push({ linear, angular, target, softness: spring ? 1 / (dt * c) : 0 });
  };
  const radial = o.type === 'spring' || o.type === 'distance' || o.type === 'rope';
  if (radial && o.length > 0) {
    const roundoff = 32 * Number.EPSILON * Math.max(1, o.length, length(anchorA), length(anchorB));
    let direction = unit(delta, roundoff);
    if (!direction) {
      // A slack rope with coincident anchors can reach full extension
      // before the next step. Use the free relative point velocity.
      const speed = (side: Frame | SolverBody, anchor: number[]) => {
        const arm = sub(anchor, side.position);
        if (!('members' in side)) return add(side.v, cross(side.w, arm));
        return AXES.map((axis) =>
          side
            .distribute(axis, cross(arm, axis))
            .reduce((sum, g, i) => sum + dot(g, bodyOf(side.members[i]!.h).v), 0)
        );
      };
      direction = unit(sub(speed(b, anchorB), speed(a, anchorA)));
    }
    push(direction ?? AXES[0]!, zero, distance - o.length);
  } else {
    let linear = axes;
    if (o.type === 'prismatic') {
      const d = quaternionRotate(qa, o.axis);
      linear = dims === 2 ? [[-d[1]!, d[0]!, 0]] : tangents(d);
    }
    for (const axis of linear) push(axis, zero, dot(delta, axis));
    if (o.type === 'hinge') {
      const p = quaternionRotate(quaternionMultiply(qa, o.frameA), o.axis),
        q = quaternionRotate(quaternionMultiply(qb, o.frameB), o.axisB);
      const normal = cross(p, q),
        basis = tangents(p);
      angleError = Math.atan2(length(normal), dot(p, q));
      const error = scale(unit(normal, 1e-12) ?? basis[0], angleError);
      for (const axis of basis) push(zero, axis, dot(error, axis));
    } else if (o.type === 'fixed' || o.type === 'prismatic') {
      const left = quaternionMultiply(qa, o.frameA),
        right = quaternionMultiply(qb, o.frameB);
      const relative = quaternionMultiply(right, quaternionConjugate(left));
      const error = scale(quaternionLog(relative[0]! < 0 ? neg(relative) : relative).slice(1), 2);
      angleError = length(error);
      for (const axis of AXES.slice(dims === 2 ? 2 : 0)) push(zero, axis, dot(error, axis));
    }
  }
  const coordinate = a.rotation && b.rotation ? freeCoordinate(o, qa, qb, delta) : undefined;
  return { anchorA, anchorB, point, rows, distance, angleError, coordinate };
}

function parts(
  side: Frame | SolverBody,
  point: number[],
  axis: Vec,
  spin: Vec,
  sign: number,
  bodyOf: BodyOf
) {
  const linear = scale(axis, sign);
  const angular = add(cross(sub(point, side.position), linear), scale(spin, sign));
  if ('members' in side) {
    const gradients = side.distribute(linear, angular);
    return gradients.map((g, i) => ({
      body: bodyOf(side.members[i]!.h),
      linear: g,
      angular: zero,
    }));
  }
  return [{ body: side, linear, angular }];
}
type Parts = ReturnType<typeof parts>;

// Shared particles on the two sides have one velocity and one mass.
// Combine their Jacobians before forming J M^-1 J^T.
function responses(a: Parts, b: Parts) {
  const merged = new Map<SolverBody, { linear: number[]; angular: number[] }>();
  for (const { body, linear, angular } of [...a, ...b]) {
    const old = merged.get(body);
    if (old) old.linear = add(old.linear, linear);
    else merged.set(body, { linear, angular });
  }
  return Array.from(merged, ([body, { linear, angular }]) => {
    const dv = linear.map((x, i) => (body.locked?.[i] ? 0 : x * body.inverseMass));
    const dw =
      body.inverseMass && angular !== zero
        ? worldInverseInertia(body.rotation, body.inverseInertia, angular, body.angularLocked)
        : zero;
    return { body, linear, angular, dv, dw };
  });
}

/** Build solver constraints for a prepared cluster joint. */
export function clusterConstraint(prepared: PreparedClusterJoint, dt: number, bodyOf: BodyOf) {
  const { a, settings: o, joint } = prepared;
  const b = typeof prepared.b === 'number' ? bodyOf(prepared.b) : prepared.b;
  const world = joint.cluster.body.world;
  const d = world.dims;
  const reuse = o.warmStart && world.solver.options?.warmStart !== false;
  let warmStarted = false;
  const { anchorA, anchorB, point, rows, distance, angleError, coordinate } = directions(
    d,
    o,
    a,
    b,
    dt,
    bodyOf
  );
  function makeRow({ linear, angular, target, softness }: (typeof rows)[number]) {
    const left = parts(a, point, linear, angular, -1, bodyOf);
    const right = parts(b, point, linear, angular, 1, bodyOf);
    return { left, right, entries: responses(left, right), target, softness, impulse: 0 };
  }
  type Row = ReturnType<typeof makeRow>;
  const block = rows.map(makeRow);
  function product(row: Row, col: Row) {
    return row.entries.reduce(
      (sum, g, k) => {
        const h = col.entries[k]!;
        return sum + dot(g.linear, h.dv) + dot(g.angular, h.dw);
      },
      row === col ? row.softness : 0
    );
  }
  function speed(row: Row) {
    return row.entries.reduce(
      (sum, g) => sum + dot(g.linear, g.body.v) + dot(g.angular, g.body.w),
      0
    );
  }
  function apply(row: Row, amount: number) {
    if (!amount) return;
    row.impulse += amount;
    for (const { body, dv, dw } of row.entries) {
      for (let k = 0; k < 3; k++) {
        body.v[k]! += dv[k]! * amount;
        body.w[k]! += dw[k]! * amount;
      }
    }
  }
  const matrix = block.map((row) => block.map((col) => product(row, col)));
  const k = matrix[0]![0]!;
  const solve =
    matrix.length === 1 ? (rhs: number[]) => [k > 0 ? rhs[0]! / k : 0] : pseudoSolve(matrix);
  // Project a unit motor or stop impulse onto motions admitted by the
  // bilateral rows. This includes anchor offsets and shared particles.
  function poweredAxis(axis: NonNullable<typeof coordinate>) {
    const row = makeRow({ ...axis, target: 0, softness: 0 });
    const coupling = block.map((other) => product(row, other));
    const response = solve(coupling);
    const raw = product(row, row);
    const inverse = raw - dot(coupling, response);
    const mobility = inverse > raw * 1e-12 ? inverse : 0;
    const drive = axisDrive(o, axis, dt, mobility);
    const initialSpeed = speed(row);
    function sweepAxis() {
      const free = speed(row) - mobility * row.impulse;
      const amount = drive.solve(free) - row.impulse;
      if (!amount) return;
      apply(row, amount);
      for (const [i, other] of block.entries()) apply(other, -response[i]! * amount);
    }
    return {
      row,
      sweepAxis,
      seed: drive.seed,
      factor: axis.factor,
      report: () => drive.reaction(initialSpeed, speed(row)),
    };
  }
  const axis = coordinate && poweredAxis(coordinate);
  const all = axis ? [...block, axis.row] : block;
  // Reproject the locked wrench into today's constraint basis. A hinge or
  // rail may have changed direction, or the tangent basis may have flipped.
  function warm() {
    const c = o.state.cache;
    if (!reuse || !c || c.step !== world.steps) return;
    const ratio = dt / c.dt;
    if (!Number.isFinite(ratio)) return;
    const linear = d === 2 ? [...c.linear, 0] : c.linear;
    const angular = d === 2 ? [0, 0, c.angular[0]!] : c.angular;
    const guess = rows.map((r) => ratio * (dot(r.linear, linear) + dot(r.angular, angular)));
    // Remove null-space reactions if locks, pins or shared particles have
    // changed the effective rank of the loaded block.
    const projected = solve(matrix.map((r) => dot(r, guess)));
    const free = axis?.seed(c.axis * ratio) ?? 0;
    if (!Number.isFinite(free) || !projected.every(Number.isFinite)) return;
    for (const [i, row] of block.entries()) {
      const value = projected[i]!;
      if (o.type === 'rope' && (distance < o.length || value >= 0)) continue;
      apply(row, value);
    }
    if (axis) apply(axis.row, free);
    warmStarted = all.some((r) => r.impulse !== 0);
  }

  function commit() {
    if (!reuse) {
      commitClusterJoint(prepared, coordinate?.position, undefined);
      return;
    }
    let linear = zero,
      angular = zero;
    for (const [i, r] of rows.entries()) {
      const { impulse } = block[i]!;
      linear = add(linear, scale(r.linear, impulse));
      angular = add(angular, scale(r.angular, impulse));
    }
    commitClusterJoint(prepared, coordinate?.position, {
      step: world.steps,
      dt,
      linear: linear.slice(0, d),
      angular: angular.slice(d === 2 ? 2 : 0),
      axis: axis ? axis.row.impulse * axis.factor : 0,
    });
  }
  function sweep() {
    const rhs = block.map((r) =>
      r.entries.reduce(
        (sum, g) => sum - dot(g.linear, g.body.v) - dot(g.angular, g.body.w),
        r.target - r.softness * r.impulse
      )
    );
    const delta = solve(rhs);
    for (const [i, row] of block.entries()) {
      const next = row.impulse + delta[i]!;
      apply(row, (o.type === 'rope' ? Math.min(0, next) : next) - row.impulse);
    }
    axis?.sweepAxis();
  }
  function result(
    endpoint: Frame | SolverBody,
    anchor: number[],
    key: 'left' | 'right'
  ): SoftClusterJointSide {
    const list = block[0]![key];
    let linear = zero,
      angular = zero;
    const impulses = list.map(({ body }, i) => {
      let impulse = zero;
      for (const row of all) {
        const g = row[key][i]!;
        impulse = add(impulse, scale(g.linear, row.impulse));
        angular = add(angular, scale(g.angular, row.impulse));
      }
      linear = add(linear, impulse);
      angular = add(angular, cross(sub(body.position, endpoint.position), impulse));
      return impulse.slice(0, d);
    });
    return {
      anchor: anchor.slice(0, d),
      center: endpoint.position.slice(0, d),
      impulse: linear.slice(0, d),
      angularImpulse: angular.slice(d === 2 ? 2 : 0),
      ...('members' in endpoint && { particleImpulses: impulses }),
    };
  }
  function report(): SoftClusterJointReaction {
    return {
      type: o.type,
      a: result(a, anchorA, 'left'),
      b: result(b, anchorB, 'right'),
      distance,
      angleError,
      ...(o.warmStart && { warmStarted }),
      ...(axis && { axis: axis.report() }),
    };
  }
  return { warm, sweep, report, commit };
}
