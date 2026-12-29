/**
 * Joint rows, built from the `JOINT_TYPES` modes: one builder per linear mode
 * and one per angular mode, so a joint type is the pair of its modes. Locked
 * modes add velocity rows whose target removes the drift (Baumgarte with
 * `solver.jointBaumgarte`); the spring mode adds a load before the
 * velocity phase instead.
 */

import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate,
  quaternionFromAxisAngle,
} from '@danielsimonjr/mathts-functions';
import {
  BODY_FIELDS,
  JOINT_TYPES,
  SOLVER_DEFAULTS,
  type AngularMode,
  type JointRecord,
  type JointHandle,
  type JointTypeRecord,
  type LinearMode,
  type World,
} from '@danielsimonjr/physjs-core';
import { add, cross, dot, length, neg, scale, sub, unit, AXES } from '../collision/vector';
import { requireSlot } from '../world/handles';
import { removeJoint } from './joints';
import { wakeSlot } from '../dynamics/sleep';
import {
  makeRow,
  pointRow,
  rowSpeed,
  responds,
  tangents,
  type JointRowBuilder,
  type Row,
  type SolverBody,
} from '../dynamics/solver';

const rotate = (q: readonly number[], v: readonly number[]): number[] =>
  quaternionRotate(q as number[], v as number[]);

const MODES = new Map<string, JointTypeRecord>(JOINT_TYPES.map((row) => [row.name, row]));

/** World anchor points of a joint for the given body poses. */
function anchors(joint: JointRecord, a: SolverBody, b: SolverBody): [number[], number[]] {
  return [
    add(a.position, rotate(a.rotation, joint.localAnchorA)),
    add(b.position, rotate(b.rotation, joint.localAnchorB)),
  ];
}

type RowsFn = (
  joint: JointRecord,
  a: SolverBody,
  b: SolverBody,
  dt: number,
  correction: number
) => Row[];

/** Signed distance to a stop, converted to the speed needed to reach it in one step.
 * Use Baumgarte for recovery when the stop is already violated. */
const stopSpeed = (gap: number, dt: number, correction: number) =>
  (gap * (gap < 0 ? correction : 1)) / dt;

/** Project the total motor impulse so the effort cap is independent of sweep count. */
function motorRows(joint: JointRecord, dt: number, row: Row, coordinate = 0): Row[] {
  if (joint.servo) {
    const cap = joint.servo.maxEffort * dt;
    const spring = { ...joint.servo, restLength: joint.servo.target };
    return suspension(spring, coordinate, dt, row).map((r) => ({ ...r, lower: -cap, upper: cap }));
  }
  if (!joint.motor) return [];
  const cap = joint.motor.maxEffort * dt;
  return [{ ...row, target: joint.motor.speed, lower: -cap, upper: cap }];
}

function stopRows(
  joint: JointRecord,
  coordinate: number,
  dt: number,
  correction: number,
  row: Row
): Row[] {
  if (!joint.limits) return [];
  const [lo, hi] = joint.limits;
  return [
    { ...row, target: -stopSpeed(coordinate - lo, dt, correction), lower: 0 },
    { ...row, target: stopSpeed(hi - coordinate, dt, correction), upper: 0 },
  ];
}

/** Backward Euler for F = -k x - c v. Use v at the end of the
 * step and x + dt v for position, solving the spring with the contacts. */
function suspension(
  joint: Pick<JointRecord, 'stiffness' | 'damping' | 'restLength'>,
  coordinate: number,
  dt: number,
  row: Row
): Row[] {
  const gain = joint.damping + dt * joint.stiffness;
  if (gain === 0 || row.mass === 0) return [];
  const softness = 1 / (dt * gain);
  if (!Number.isFinite(softness)) return [];
  const mass = 1 / (1 / row.mass + softness);
  const target = (joint.stiffness / gain) * (joint.restLength - coordinate);
  return [{ ...row, mass, softness, target }];
}

/** Along the line between anchors. Unlike an equality row a rope cannot push. */
function radial(
  joint: JointRecord,
  a: SolverBody,
  b: SolverBody,
  dt: number,
  correction: number,
  rope: boolean
): Row[] {
  if (joint.restLength === 0) return LINEAR_ROWS.locked(joint, a, b, dt, correction);
  const [pA, pB] = anchors(joint, a, b);
  const offset = sub(pB, pA);
  const rA = sub(pA, a.position),
    rB = sub(pB, b.position);
  const normal = unit(offset) ??
    unit(sub(add(b.v, cross(b.w, rB)), add(a.v, cross(a.w, rA)))) ?? [1, 0, 0];
  const gap = joint.restLength - length(offset);
  const row = makeRow(a, b, normal, cross(rA, normal), cross(rB, normal), () =>
    rope ? stopSpeed(gap, dt, correction) : (correction * gap) / dt
  );
  return [rope ? { ...row, upper: 0 } : row];
}

/** Distribute a vector impulse budget along the orthogonal axes in proportion
 * to their unconstrained requests. The resultant norm cannot exceed the cap. */
function budget(rows: Row[], cap: number): Row[] {
  const requests = rows.map((r) => Math.abs(r.mass * (r.target - rowSpeed(r))));
  const total = Math.hypot(...requests);
  return rows.map((r, i) => {
    const bound = cap * (total > 0 ? requests[i]! / total : 1 / Math.sqrt(rows.length));
    return { ...r, lower: -bound, upper: bound };
  });
}

/** Rows of each linear mode. */
const LINEAR_ROWS: Readonly<Record<LinearMode, RowsFn>> = {
  motor: (joint, a, b, dt) => {
    const drive = joint.linearDrive;
    if (!drive) return [];
    const [pA, pB] = anchors(joint, a, b);
    return budget(
      AXES.map((axis, k) =>
        makeRow(
          a,
          b,
          [...axis],
          cross(sub(pA, a.position), axis),
          cross(sub(pB, b.position), axis),
          () => drive.velocity[k]!
        )
      ),
      dt * drive.cap
    );
  },
  locked: (joint, a, b, dt, correction) => {
    const [pA, pB] = anchors(joint, a, b);
    const error = sub(pB, pA);
    const beta = correction / dt;
    return AXES.map((axis, k) =>
      makeRow(
        a,
        b,
        [...axis],
        cross(sub(pA, a.position), axis),
        cross(sub(pB, b.position), axis),
        () => -beta * error[k]!
      )
    );
  },
  distance: (joint, a, b, dt, correction) => radial(joint, a, b, dt, correction, false),
  rope: (joint, a, b, dt, correction) => radial(joint, a, b, dt, correction, true),
  slider: (joint, a, b, dt, correction) => {
    const [pA, pB] = anchors(joint, a, b);
    const axis = rotate(a.rotation, joint.localAxisA);
    const delta = sub(pB, pA);
    // Both arms reach B's anchor because the rail turns with A.
    const rows = tangents(axis).map((t) =>
      pointRow(a, b, t, pB, () => (-correction * dot(delta, t)) / dt)
    );
    const coordinate = dot(axis, delta);
    const along = pointRow(a, b, axis, pB, () => 0);
    rows.push(
      ...(MODES.get(joint.type)!.drive === 'wheel'
        ? suspension(joint, coordinate, dt, along)
        : motorRows(joint, dt, along, coordinate))
    );
    rows.push(...stopRows(joint, coordinate, dt, correction, along));
    return rows;
  },
  spring: () => [],
  free: () => [],
};

function rotationError(joint: JointRecord, a: SolverBody, b: SolverBody): number[] {
  const target = quaternionMultiply(a.rotation, [...joint.reference]);
  return quaternionMultiply(b.rotation, quaternionConjugate(target));
}

/** Signed twist in (-pi, pi], invariant under changes of quaternion sign. */
function twist(q: number[], axis: number[]): number {
  const theta = 2 * Math.atan2(dot(q.slice(1), axis), q[0]!);
  return theta > Math.PI ? theta - 2 * Math.PI : theta <= -Math.PI ? theta + 2 * Math.PI : theta;
}

/** Small-angle rotation vector of the unit quaternion `q` (shortest way). */
function rotationVector(q: readonly number[]): number[] {
  const sign = q[0]! < 0 ? -2 : 2;
  return [q[1]! * sign, q[2]! * sign, q[3]! * sign];
}

const angularRow = (a: SolverBody, b: SolverBody, d: number[], target: number) =>
  makeRow(a, b, [0, 0, 0], d, d, () => target);

/** Shortest alignment vector, with a deterministic axis for opposite directions. */
function alignment(desired: number[], actual: number[]): number[] {
  const axis = cross(desired, actual);
  const sine = length(axis);
  const cosine = dot(desired, actual);
  if (sine < 1e-12) return cosine < 0 ? scale(tangents(desired)[0], Math.PI) : axis;
  return scale(axis, Math.atan2(sine, cosine) / sine);
}

/** Rows of each angular mode. */
const ANGULAR_ROWS: Readonly<Record<AngularMode, RowsFn>> = {
  motor: (joint, a, b, dt) => {
    const drive = joint.angularDrive;
    if (!drive) return [];
    return budget(
      AXES.map((axis, k) => angularRow(a, b, [...axis], drive.velocity[k]!)),
      dt * drive.cap
    );
  },
  axle: (joint, a, b, dt, correction) => {
    if (!joint.axle) return motorRows(joint, dt, angularRow(a, b, [0, 0, 1], 0));
    const { axle } = joint;
    const steering = quaternionFromAxisAngle(joint.localAxisA, axle.steeringAngle);
    const desired = rotate(a.rotation, rotate(steering, axle.a));
    const actual = rotate(b.rotation, axle.b);
    const error = alignment(desired, actual);
    const rows = tangents(desired).map((t) =>
      angularRow(a, b, t, (-correction * dot(error, t)) / dt)
    );
    return [...rows, ...motorRows(joint, dt, angularRow(a, b, desired, 0))];
  },
  locked: (joint, a, b, dt, correction) => {
    // Error: the rotation from B's target orientation qA * reference to qB, world frame.
    const error = rotationVector(rotationError(joint, a, b));
    const beta = correction / dt;
    return AXES.map((axis, k) => angularRow(a, b, [...axis], -beta * error[k]!));
  },
  hinge: (joint, a, b, dt, correction) => {
    const axisA = rotate(a.rotation, joint.localAxisA);
    const axisB = rotate(b.rotation, joint.localAxisB);
    const error = alignment(axisA, axisB);
    const beta = correction / dt;
    const rows = tangents(axisA).flatMap((t) => {
      const drift = dot(error, t);
      const row = angularRow(a, b, t, -beta * drift);
      return joint.stiffness || joint.damping
        ? suspension({ ...joint, restLength: 0 }, drift, dt, row)
        : [row];
    });
    if (joint.maxTorque !== undefined) return budget(rows, dt * joint.maxTorque);
    if (
      MODES.get(joint.type)!.drive === 'angular' &&
      (joint.motor || joint.limits || joint.servo)
    ) {
      const angle = joint.limits || joint.servo ? twist(rotationError(joint, a, b), axisA) : 0;
      const axisRow = angularRow(a, b, axisA, 0);
      rows.push(
        ...motorRows(joint, dt, axisRow, angle),
        ...stopRows(joint, angle, dt, correction, axisRow)
      );
    }
    return rows;
  },
  free: () => [],
};

function reaction(
  world: World,
  handle: JointHandle,
  joint: JointRecord,
  force: number[],
  torque: number[]
) {
  if (
    (joint.breakForce !== undefined && length(force) > joint.breakForce) ||
    (joint.breakTorque !== undefined && length(torque) > joint.breakTorque)
  ) {
    removeJoint(world, handle);
    return;
  }
  world.joints.byHandle.set(handle, { ...joint, reaction: { force, torque } });
}

/** Share rows between the solver and the reaction readback. Linear rows
 * already act at B's anchor so only pure angular rows contribute a couple. */
export const jointRows: JointRowBuilder = (world, bodyOf, dt) => {
  const rows: Row[] = [];
  const finish: (() => void)[] = [];
  const correction = world.solver.options?.jointBaumgarte ?? SOLVER_DEFAULTS.jointBaumgarte;
  for (const [handle, joint] of world.joints.byHandle) {
    const modes = MODES.get(joint.type)!;
    if (modes.linear === 'spring') continue;
    const a = bodyOf(joint.bodyA);
    const b = bodyOf(joint.bodyB);
    if (a.inverseMass === 0 && b.inverseMass === 0) {
      if (joint.reaction) reaction(world, handle, joint, [0, 0, 0], [0, 0, 0]);
      continue;
    }
    const linear = LINEAR_ROWS[modes.linear](joint, a, b, dt, correction);
    const angular = ANGULAR_ROWS[modes.angular](joint, a, b, dt, correction);
    rows.push(...linear, ...angular);
    finish.push(() => {
      const sum = (group: Row[], key: 'linear' | 'angularB') =>
        group.reduce((total, row) => add(total, scale(row[key], row.impulse / dt)), [0, 0, 0]);
      reaction(world, handle, joint, sum(linear, 'linear'), sum(angular, 'angularB'));
    });
  }
  return {
    rows,
    finish: () => {
      for (const record of finish) record();
    },
  };
};

/**
 * Adds the spring loads of every `spring`-mode joint to the bodies' force and
 * torque accumulators: `F = (k (l - rest) + c dl/dt)` along the anchor line,
 * pulling the anchors together when stretched.
 */
export function applySpringLoads(world: World): void {
  const { fields } = world.bodies;
  const LINEAR = BODY_FIELDS.force.components;
  for (const [handle, joint] of world.joints.byHandle) {
    // A deliberately slow motor can move below the sleep speed.
    if (
      (joint.motor && joint.motor.speed !== 0 && joint.motor.maxEffort > 0) ||
      joint.servo ||
      joint.linearDrive ||
      joint.angularDrive
    ) {
      wakeSlot(world, requireSlot(world.bodies, joint.bodyA));
      wakeSlot(world, requireSlot(world.bodies, joint.bodyB));
    }
    if (MODES.get(joint.type)!.linear !== 'spring') continue;
    const slotA = requireSlot(world.bodies, joint.bodyA);
    const slotB = requireSlot(world.bodies, joint.bodyB);
    const body = (slot: number): SolverBody => {
      const read = (name: 'linearVelocity' | 'angularVelocity' | 'position' | 'rotation') =>
        Array.from(
          fields[name].subarray(
            slot * BODY_FIELDS[name].components,
            (slot + 1) * BODY_FIELDS[name].components
          )
        );
      return {
        slot,
        v: read('linearVelocity'),
        w: read('angularVelocity'),
        position: read('position'),
        rotation: read('rotation'),
        inverseMass: 0,
        inverseInertia: [0, 0, 0],
      };
    };
    const a = body(slotA);
    const b = body(slotB);
    const [pA, pB] = anchors(joint, a, b);
    const n = unit(sub(pB, pA));
    if (n === undefined || (!responds(world, slotA) && !responds(world, slotB))) {
      reaction(world, handle, joint, [0, 0, 0], [0, 0, 0]);
      continue;
    }
    const rA = sub(pA, a.position);
    const rB = sub(pB, b.position);
    const speed = dot(n, sub(add(b.v, cross(b.w, rB)), add(a.v, cross(a.w, rA))));
    const magnitude =
      joint.stiffness * (length(sub(pB, pA)) - joint.restLength) + joint.damping * speed;
    const force = scale(n, magnitude);
    reaction(world, handle, joint, neg(force), [0, 0, 0]);
    for (const [slot, f, r] of [
      [slotA, force, rA],
      [slotB, neg(force), rB],
    ] as const) {
      if (!responds(world, slot)) continue;
      const torque = cross(r, f);
      for (let k = 0; k < LINEAR; k++) {
        fields.force[slot * LINEAR + k] = fields.force[slot * LINEAR + k]! + f[k]!;
        fields.torque[slot * LINEAR + k] = fields.torque[slot * LINEAR + k]! + torque[k]!;
      }
    }
  }
}

/** Joint links as body pairs, for waking: a moving body wakes the bodies jointed to it. */
export const jointLinks = (world: World) =>
  [...world.joints.byHandle.values()].map(({ bodyA, bodyB }) => ({ bodyA, bodyB }));
