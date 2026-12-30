/** Ordered warm starts for Box joints with vector drives, bearings and wheels.
 * Packed channels keep native units and signs through control edits. */
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import type { JointRecord, World } from '@danielsimonjr/physjs-core';
import { bearingBasis, bearingTorque, type AxisPass } from './box-axis-impulse';
import { bodyPose } from './collision/pose';
import { add, cross, dot, scale, sub, unit } from './collision/vector';
import { applyImpulse, makeRow, type JointResponse, type Row } from './dynamics/solver';
import { rotate, sphereCoordinates, wheelCoordinates } from './joints/coordinates';

export const drivePass = Symbol('Box drive impulses');
export type DrivePass = AxisPass<readonly number[]> & {
  /** Evaluate suspension stops at the initial frame boundary. */
  readonly nativeWheel?: true;
  /** Present only for the unsteered wheel in explicit Box3D 0.1.0 replay. */
  readonly extraSpin?: (substep: number, impulse: readonly number[]) => void;
};
export interface DriveResponse extends JointResponse {
  readonly [drivePass]?: DrivePass;
}

/** Box3D 0.1.0 reports the positive cone magnitude and projects twist
 * along B's axis. Neither vector is the physical stop Jacobian. */
export function reportAxes(joint: JointRecord, a: readonly number[], b: readonly number[]) {
  const cone = rotate(a, joint.localAxisA),
    twist = rotate(b, joint.localAxisB);
  return { twist, swing: unit(cross(cone, twist), Math.sqrt(1000 * 2 ** -126)) ?? [0, 0, 0] };
}

export function reportedTorque(
  axes: ReturnType<typeof reportAxes>,
  drive: readonly number[],
  twist: number,
  swing: number
) {
  return add(add(drive, scale(axes.twist, twist)), scale(axes.swing, swing));
}

export function driveSize(joint: JointRecord) {
  switch (joint.type) {
    case 'motor':
    case 'spherical':
      return 12;
    case 'mover':
    case 'parallel':
      return 2;
    case 'wheel':
      return 11;
    default:
      return 0;
  }
}
export function checkedDrive(dims: number, joint: JointRecord, x: readonly number[]) {
  const size = driveSize(joint);
  const stops =
    joint.type === 'spherical' ? [9, 10, 11] : joint.type === 'wheel' ? [6, 7, 9, 10] : [];
  const unused =
    dims === 3
      ? []
      : joint.type === 'motor'
        ? [2, 3, 4, 8, 9, 10]
        : joint.type === 'wheel'
          ? [1, 2, 3, 8, 9, 10]
          : [];
  if (
    !size ||
    !Array.isArray(x) ||
    x.length !== size ||
    !Array.from(x).every((v) => Number.isFinite(v) && Number.isFinite(Math.fround(v))) ||
    stops.some((i) => x[i]! < 0) ||
    unused.some((i) => x[i] !== 0)
  )
    throw new RangeError('invalid Box drive impulse');
  return [...x];
}

/** A switch clears the matching impulse without disturbing the others.
 * Changing steering mode also changes the dimensionality of the bearing. */
export function editDrive(
  joint: JointRecord,
  cache: readonly number[],
  old: readonly boolean[],
  next: readonly boolean[],
  edit: number,
  preserveSteering = false
) {
  if (joint.type !== 'spherical' && joint.type !== 'wheel') return cache;
  const changed = (i: number) => old[i] !== next[i];
  const x = [...cache];
  if (joint.type === 'spherical') {
    if (changed(0)) x.fill(0, 3, 6);
    if (changed(1)) x[11] = 0;
    if (changed(2)) x.fill(0, 9, 11);
    if (changed(3)) x.fill(0, 6, 9);
  } else {
    if (changed(0)) x[5] = 0;
    if (changed(1) || (joint.axle && edit === 4)) x.fill(0, 6, 8);
    if (changed(2)) x[4] = 0;
    if (changed(3)) {
      x.fill(0, 2, 4);
      if (!preserveSteering) x.fill(0, 8);
    }
    if (changed(4)) x.fill(0, 9);
  }
  return x;
}

/** Reconstruct signed loads on B in world axes, including the separately
 * accessible motor, spring and steering channels. */
export function driveReaction(
  world: World,
  joint: JointRecord,
  frameA: readonly number[],
  cache: readonly number[],
  inverseDt: number
) {
  const x = cache.map((v) => v * inverseDt);
  if (!x.every(Number.isFinite)) throw new RangeError('invalid Box drive reaction');
  const zero = [0, 0, 0];
  const load = (force = zero, torque = zero) => ({ force, torque });
  if (joint.type === 'mover') {
    const motor = load([...x, 0]);
    return { ...motor, motor };
  }
  if (joint.type === 'motor') {
    const motor = load(x.slice(0, 3), x.slice(3, 6));
    const spring = load(x.slice(6, 9), x.slice(9));
    return {
      ...load(add(motor.force, spring.force), add(motor.torque, spring.torque)),
      ...((joint.linearDrive || joint.angularDrive) && { motor }),
      ...((joint.linearSpring || joint.angularSpring) && { spring }),
    };
  }
  const a = bodyPose(world, joint.bodyA),
    b = bodyPose(world, joint.bodyB);
  const q = quaternionMultiply([...a.rotation], [...frameA]);
  if (joint.type === 'parallel') {
    const bearing = load(zero, bearingTorque(joint, a, b, q, x[0]!, x[1]!));
    return { ...bearing, ...(joint.axisSpring && { spring: bearing }) };
  }
  if (joint.type === 'spherical') {
    const spring = load(zero, x.slice(3, 6)),
      motor = load(zero, x.slice(6, 9));
    const { axisA, axisB, cosine, swing } = sphereCoordinates(joint, a, b);
    let torque = add(spring.torque, motor.torque);
    if (cosine > -1 + 1e-10)
      torque = add(torque, scale(add(axisA, axisB), (x[9]! - x[10]!) / (1 + cosine)));
    torque = sub(torque, scale(unit(swing, 1e-10) ?? zero, x[11]!));
    return {
      ...load(x.slice(0, 3), torque),
      ...(joint.rotationSpring && { spring }),
      ...(joint.angularDrive && { motor }),
    };
  }
  const force = rotate(q, [x[5]! + x[6]! - x[7]!, x[0]!, x[1]!]);
  const spring = load(rotate(q, [x[5]!, 0, 0]));
  let steering;
  const motor = load(
    zero,
    joint.axle ? scale(rotate(b.rotation, joint.axle.b), x[4]!) : [0, 0, x[4]!]
  );
  let torque = motor.torque;
  if (joint.axle) {
    const u = joint.axle;
    if (
      u.steeringSpring ||
      u.steeringLimits ||
      u.steeringAngle ||
      u.maxSteeringTorque !== undefined
    ) {
      const { axis, axle } = wheelCoordinates(joint, a, b);
      const tilt = dot(axis, axle),
        denom = 1 - tilt * tilt;
      const jacobian = denom > 1e-6 ? scale(sub(axis, scale(axle, tilt)), 1 / denom) : axis;
      steering = load(zero, scale(jacobian, x[8]!));
      torque = add(
        torque,
        add(scale(cross(axle, axis), x[2]!), scale(jacobian, x[8]! + x[9]! - x[10]!))
      );
    } else torque = add(torque, bearingTorque(joint, a, b, q, x[2]!, x[3]!));
  }
  return {
    ...load(force, torque),
    ...(joint.suspension && { spring }),
    ...(joint.motor && { motor }),
    ...(steering && { steering }),
  };
}

type DriveRow = Row & {
  readonly component?: string;
  readonly bearingAxis?: true;
  readonly coneStop?: true;
};
/** The 0.1.0 unsteered warm start adds the saved motor impulse about
 * frame A's Z as well as the usual frame B spin. Apply it to velocities
 * only. It is absent from the projected motor impulse and event threshold. */
export function replayExtraSpin(pass: DrivePass, rows: DriveRow[], substep: number) {
  const spin = rows.find((r) => r.component === 'motor');
  if (!spin?.impulse || !pass.extraSpin) return;
  const { a, b, impulse } = spin;
  const axis = rotate(a.rotation, rotate(pass.frameA, [0, 0, 1]));
  const extra = makeRow(a, b, [0, 0, 0], axis, axis, () => 0);
  if (!extra.mass) return;
  applyImpulse(extra, impulse);
  pass.extraSpin(substep, scale(axis, impulse));
}

/** Each row uses one scalar, or an orthonormal combination of two
 * transverse channels. Upper stops have the opposite native sign. */
function project(
  pass: DrivePass,
  joint: JointRecord,
  rows: DriveRow[],
  visit: (row: number, channel: number, weight: number) => void
) {
  const { a, b } = rows[0]!;
  const wheel = joint.type === 'wheel';
  const q = wheel ? quaternionMultiply([...a.rotation], [...pass.frameA]) : undefined;
  const y = q && rotate(q, [0, 1, 0]),
    z = q && rotate(q, [0, 0, 1]);
  const basis = rows.some((r) => r.bearingAxis)
    ? bearingBasis(joint, a, b, pass.frameA)
    : undefined;
  let swing = 0;
  for (const [i, r] of rows.entries()) {
    const linear = r.linear.some(Boolean);
    if (r.bearingAxis && basis) {
      const [u, v] = basis[swing++]!;
      visit(i, wheel ? 2 : 0, u);
      visit(i, wheel ? 3 : 1, v);
    } else if (wheel) {
      if (r.component === 'motor') visit(i, 4, 1);
      else if (r.component === 'spring') visit(i, 5, 1);
      else if (r.component === 'steering') visit(i, 8, 1);
      else if (r.lower === 0) visit(i, linear ? 6 : 9, 1);
      else if (r.upper === 0) visit(i, linear ? 7 : 10, -1);
      else if (linear) {
        visit(i, 0, dot(r.linear, y!));
        if (joint.axle) visit(i, 1, dot(r.linear, z!));
      } else visit(i, 2, -1); // native camber axis is axle cross suspension
    } else if (joint.type === 'spherical') {
      if (linear) visit(i, r.linear.indexOf(1), 1);
      else if (r.component === 'motor' || r.component === 'spring')
        visit(i, (r.component === 'spring' ? 3 : 6) + r.angularB.indexOf(1), 1);
      else if (r.coneStop) visit(i, 11, -1);
      else if (r.lower === 0) visit(i, 9, 1);
      else if (r.upper === 0) visit(i, 10, -1);
    } else {
      const k = linear ? r.linear.indexOf(1) : 3 + r.angularB.indexOf(1);
      if (k >= 0 && k < driveSize(joint)) visit(i, k + (r.component === 'spring' ? 6 : 0), 1);
    }
  }
}

export function seedDrive(pass: DrivePass, joint: JointRecord, rows: DriveRow[]) {
  const cache = pass.previous();
  if (!cache || !rows.length) return;
  // Leave bilateral rows for a locked cone to the ordinary row cache.
  const values: number[] = [];
  project(pass, joint, rows, (i, k, w) => {
    values[i] = (values[i] ?? 0) + cache[k]! * w;
  });
  return values;
}

export function rememberDrive(pass: DrivePass, joint: JointRecord, rows: DriveRow[]) {
  if (!pass.remember || !rows.length) return;
  const x = new Array<number>(driveSize(joint)).fill(0);
  project(pass, joint, rows, (i, k, w) => {
    x[k] = x[k]! + rows[i]!.impulse * w;
  });
  pass.remember(x);
}
