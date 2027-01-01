/**
 * Joint rows, built from the `JOINT_TYPES` modes: one builder per linear mode
 * and one per angular mode, so a joint type is the pair of its modes. Locked
 * modes add velocity rows whose target removes the drift (Baumgarte with
 * `solver.jointBaumgarte`); the spring mode adds a load before the
 * velocity phase instead.
 */

import { alignment, pinRates } from './pin-bushing';
import { nscJointRows } from './nsc-link';
import type { NscContactOptions } from '../dynamics/nsc';
import { orderedJoint, type OrderedResponse, type BoxDriveData } from '../dynamics/box-planar';
import { bodyPose, directionToWorld, pointToWorld } from '../collision/pose';
import { WeldPass, weldPass, type WeldResponse } from './weld-pass';
import { takesImpulse } from '../dynamics/partition';
import {
  activeClutch,
  shaftJoints,
  shaftDevices,
  shaftChannels,
  type ShaftContributions,
  type ShaftKind,
} from './shafts';
import { planetaryMeshRows, planetaryBearingRows } from './planetary';
import { gearboxLoad, recordGearbox } from './shaft-gearbox';
import { engineLoad, recordEngine } from './shaft-engine';
import { converterLoad } from './torque-converter';
import { clutchSlip, exchangeHeat, heatedByRows } from './clutch-thermal';
import { clutchBounds } from './clutch';
import { transmissionGeometry } from './transmission';
import { angularAxes, axisGeometry, linearAxes } from './axes';
import {
  rotate,
  rotationError,
  hingeAngle,
  sphereCoordinates,
  wheelCoordinates,
} from './coordinates';
import {
  BODY_FIELDS,
  JOINT_TYPES,
  JointAxesMask,
  type BodyHandle,
  type JointAxisMotor,
  SOLVER_DEFAULTS,
  type AngularMode,
  type JointRecord,
  type JointHandle,
  type JointTypeRecord,
  type LinearMode,
  type World,
} from '@danielsimonjr/physjs-core';
import {
  add,
  cross,
  dot,
  length,
  neg,
  scale,
  sub,
  unit,
  AXES,
  type Vec,
} from '../collision/vector';
import { requireSlot } from '../world/handles';
import type { JointThresholdSample } from '../world/events';
import { getJointCoordinate, removeJoint } from './joints';
import { wakeSlot } from '../dynamics/sleep';
import {
  makeRow,
  applyImpulse,
  coupleAnchorRows,
  couplePlanarGuide,
  planarInverse,
  coupledRow,
  pointRow,
  rowSpeed,
  responds,
  tangents,
  type JointRowBuilder,
  type Row as SolverRow,
  type SolverBody,
} from '../dynamics/solver';

type Component = 'motor' | 'spring' | 'steering' | 'mimic' | ShaftKind;
type Row = SolverRow & {
  readonly component?: Component;
  readonly bearingAxis?: true;
  readonly coneStop?: true;
  readonly retainedChannel?: 0 | 1 | 2 | 3;
};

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
  correction: number,
  orderedSpatial?: boolean,
  prepared?: BoxDriveData
) => Row[];

/** Signed distance to a stop, converted to the speed needed to reach it in one step.
 * Use Baumgarte for recovery when the stop is already violated. */
const stopSpeed = (gap: number, dt: number, correction: number) =>
  (gap * (gap < 0 ? correction : 1)) / dt;

/** Project the total motor impulse so the effort cap is independent of sweep count. */
function motorRows(joint: JointRecord, dt: number, row: Row, coordinate = 0): Row[] {
  if (joint.servo) {
    const cap = joint.servo.maxEffort * dt;
    if (joint.servo.sampled) return []; // Supplied separately from the entering velocity.
    const spring = { ...joint.servo, restLength: joint.servo.target };
    return suspension(spring, coordinate, dt, row).map((r) => ({
      ...r,
      lower: -cap,
      upper: cap,
      component: 'motor',
    }));
  }
  if (!joint.motor) return [];
  const cap = joint.motor.maxEffort * dt;
  return [{ ...row, target: joint.motor.speed, lower: -cap, upper: cap, component: 'motor' }];
}

function stopRows(
  limits: JointRecord['limits'],
  coordinate: number,
  dt: number,
  correction: number,
  row: Row
): Row[] {
  if (!limits) return [];
  const [lo, hi] = limits;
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
  return [{ ...row, mass, softness, target, component: 'spring' }];
}

/** Backward Euler coefficients in terms of omega*dt. The ratio form avoids
 * squaring the frequency when computing the bias velocity. */
function gains(spring: { readonly hertz: number; readonly dampingRatio: number }, dt: number) {
  const theta = 2 * Math.PI * (dt * spring.hertz);
  const gain = theta * (theta + 2 * spring.dampingRatio);
  const bias = theta === 0 ? 0 : 1 / (1 + 2 * (spring.dampingRatio / theta));
  return { gain, bias };
}

function frequencyRows(
  spring: { readonly hertz: number; readonly dampingRatio: number },
  error: number,
  dt: number,
  row: Row
): Row[] {
  if (!spring.hertz || !row.mass) return [];
  const { gain, bias } = gains(spring, dt);
  const softness = 1 / (row.mass * gain);
  if (!Number.isFinite(softness)) return [];
  const mass = 1 / (1 / row.mass + softness);
  return [{ ...row, mass, softness, target: (-bias * error) / dt, component: 'spring' }];
}

/** Along the line between anchors. Unlike an equality row a rope cannot push. */
function radial(
  joint: JointRecord,
  a: SolverBody,
  b: SolverBody,
  dt: number,
  correction: number,
  rope: boolean,
  retained?: BoxDriveData['retainedDistance']
): Row[] {
  const driven = joint.motor || joint.servo || joint.axisSpring || joint.limits;
  const elastic = rope && joint.stiffness > 0;
  if (!driven && !elastic && joint.restLength === 0)
    return frameRows(joint, a, b, dt, correction, false, true);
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
  if (retained) {
    // Box2D 3.2.0 warms the entire saved distance impulse. Changing to
    // a rigid link or disabling its limits bypasses the projection of
    // dormant channels without clearing them. Equal bounds transfer each
    // saved impulse once and keep both its sign and its separate gauge.
    const result: Row[] = driven
      ? coordinateRows(joint, length(offset), dt, correction, row)
      : [row];
    const hold = (retainedChannel: 0 | 1 | 2 | 3, impulse: number, component?: Component) => {
      if (impulse && row.mass)
        result.push({
          ...row,
          retainedChannel,
          lower: impulse,
          upper: impulse,
          impulse,
          ...(component && { component }),
        });
    };
    if (driven && !joint.axisSpring?.hertz) hold(0, retained.spring, 'spring');
    if (!driven) hold(1, retained.motor, 'motor');
    if (!joint.limits) {
      hold(2, retained.lower);
      hold(3, -retained.upper);
    }
    return result;
  }
  if (driven) return coordinateRows(joint, length(offset), dt, correction, row);
  if (elastic) {
    // Extension is max(0, length - maxLength). In a slack interval the
    // damper starts at zero extension and engages only after taking up
    // the slack. Project the total impulse to prevent compression.
    return suspension(joint, length(offset), dt, row).map((spring) => ({
      ...spring,
      target: gap > 0 ? gap / dt : spring.target,
      upper: 0,
    }));
  }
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

/** A line segment of a monotone force table contributes a clipped
 * spring at its starting depth. At convergence the sum is exactly the
 * tabulated force at the predicted endpoint, including knot crossings. */
function travelRows(
  stops: NonNullable<JointRecord['travelStops']>,
  coordinate: number,
  dt: number,
  row: Row
): Row[] {
  const result: Row[] = [];
  for (const end of ['bump', 'rebound'] as const) {
    const stop = stops[end];
    if (!stop) continue;
    const sign = end === 'bump' ? 1 : -1;
    const points = stop.curve;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!,
        b = points[i]!;
      const delta = b[1]! - a[1]!;
      if (!delta) continue;
      const stiffness = delta / (b[0]! - a[0]!);
      const restLength = stop.length - sign * a[0]!;
      const cap = dt * delta;
      for (const r of suspension({ stiffness, damping: 0, restLength }, coordinate, dt, row)) {
        result.push({ ...r, lower: sign === 1 ? 0 : -cap, upper: sign === 1 ? cap : 0 });
      }
    }
  }
  return result;
}

/** Elastic-perfectly plastic return mapping. The dashpot is parallel
 * to the capped spring, so the yield surface limits elastic stress only. */
function bushingRows(
  b: NonNullable<JointRecord['bushing']>,
  i: number,
  coordinate: number,
  dt: number,
  row: Row
): Row[] {
  const result: Row[] = [];
  const limit = dt * b.yieldForce[i]!;
  for (const r of suspension(
    { stiffness: b.stiffness[i]!, damping: 0, restLength: b.offset[i]! },
    coordinate,
    dt,
    row
  ))
    result.push({ ...r, lower: -limit, upper: limit });
  if (b.damping[i])
    result.push(
      ...suspension({ stiffness: 0, damping: b.damping[i]!, restLength: 0 }, coordinate, dt, row)
    );
  return result;
}

/** Independent spring, drive and stops acting on a single degree of freedom. */
function coordinateRows(
  joint: JointRecord,
  coordinate: number,
  dt: number,
  correction: number,
  row: Row,
  angular = false
) {
  const spring = joint.axisSpring;
  const rows: Row[] = joint.travelStops ? travelRows(joint.travelStops, coordinate, dt, row) : [];
  if (spring) {
    let error = coordinate - (joint.type === 'distance' ? joint.restLength : spring.target);
    if (
      (angular || MODES.get(joint.type)!.drive === 'angular') &&
      !joint.limits &&
      joint.unwrappedAngle === undefined
    )
      error = Math.atan2(Math.sin(error), Math.cos(error));
    for (const soft of frequencyRows(spring, error, dt, row)) {
      rows.push({
        ...soft,
        ...(spring.lower === undefined ? {} : { lower: dt * spring.lower }),
        ...(spring.upper === undefined ? {} : { upper: dt * spring.upper }),
      });
    }
  }
  rows.push(
    ...motorRows(joint, dt, row, coordinate),
    ...stopRows(joint.limits, coordinate, dt, correction, row)
  );
  return rows;
}

/** Weld and motor springs share the same frame errors. Only a weld locks an unpowered axis. */
function frameRows(
  joint: JointRecord,
  a: SolverBody,
  b: SolverBody,
  dt: number,
  correction: number,
  angular: boolean,
  locked: boolean,
  spatial = false
) {
  // The ordered spherical spring uses the same three-axis impulse block
  // as the vector motor, with an independent reference orientation.
  const orientation = spatial && angular ? joint.rotationSpring : undefined;
  const spring: JointRecord['angularSpring'] = angular
    ? (joint.angularSpring ?? orientation)
    : joint.linearSpring;
  const drive = angular ? joint.angularDrive : joint.linearDrive;
  if (!locked && !spring && !drive) return [];
  const ra = angular ? [] : rotate(a.rotation, joint.localAnchorA);
  const rb = angular ? [] : rotate(b.rotation, joint.localAnchorB);
  const error =
    !spring && !locked
      ? []
      : angular
        ? rotationVector(rotationError(joint, a, b, orientation?.target))
        : sub(add(b.position, rb), add(a.position, ra));
  const make = (axis: readonly number[], target: number) =>
    angular
      ? angularRow(a, b, [...axis], target)
      : makeRow(a, b, [...axis], cross(ra, axis), cross(rb, axis), () => target);
  const rows: Row[] = [];
  if (!angular && joint.pinBushing) {
    // Both reactions act at B's anchor. The speed is therefore relative
    // to A's rotating frame even when the pin has a finite deflection.
    const point = add(b.position, rb);
    const rates = { ...joint.pinBushing, restLength: 0 };
    return AXES.flatMap((axis, k) =>
      suspension(
        rates,
        error[k]!,
        dt,
        pointRow(a, b, [...axis], point, () => 0)
      )
    );
  }
  if (spatial) {
    function block(component: 'spring' | 'motor', target: Vec, limit: number, gain?: number) {
      const axes = AXES.map((axis, k): Row => ({ ...make(axis, target[k]!), component }));
      coupleAnchorRows(axes);
      const [x, y, z] = axes;
      x!.block ??= [x!.mass, 0, 0, y!.mass, 0, z!.mass];
      x!.blockDrive = { limit, ...(gain !== undefined && { gain }) };
      rows.push(...axes);
    }
    if (spring?.hertz) {
      const { bias, gain } = gains(spring, dt);
      block('spring', scale(error, -bias / dt), dt * (spring.cap ?? Infinity), gain);
    }
    if (drive) block('motor', drive.velocity, dt * drive.cap);
    return rows;
  }
  if (spring?.hertz) {
    const soft = AXES.flatMap((axis, k) => frequencyRows(spring, error[k]!, dt, make(axis, 0)));
    rows.push(...(spring.cap === undefined ? soft : budget(soft, dt * spring.cap)));
  } else if (locked) {
    const beta = correction / dt;
    rows.push(...AXES.map((axis, k) => make(axis, -beta * error[k]!)));
    if (!angular) coupleAnchorRows(rows);
  }
  if (drive)
    rows.push(
      ...budget(
        AXES.map((axis, k) => ({ ...make(axis, drive.velocity[k]!), component: 'motor' })),
        dt * drive.cap
      )
    );
  return rows;
}

/** Implicit per-axis drive with a moving position target. With gain
 * g = d + h*k the desired row speed is speed + k/g*(target-position).
 * Acceleration gains multiply the effective row mass before clipping. */
function axisMotor(
  motor: JointAxisMotor,
  row: Row,
  position: number,
  dt: number,
  angular: boolean,
  wrap: boolean
): Row[] {
  if (!row.mass || !motor.maxEffort) return [];
  const k = motor.stiffness ?? 0;
  const gain = (motor.damping ?? 0) + dt * k;
  let error = (motor.target ?? 0) - position;
  if (wrap) error = Math.atan2(Math.sin(error), Math.cos(error));
  const target = (motor.speed ?? 0) + (gain ? (k / gain) * error : 0);
  const scaleMass = motor.model === 'acceleration' ? row.mass : 1;
  const softness = gain ? 1 / (dt * gain * scaleMass) : 0;
  if (!Number.isFinite(softness)) return [];
  const mass = softness ? 1 / (1 / row.mass + softness) : row.mass;
  // Log, tilt and twist gradients can all have non-unit length.
  const cap = (dt * motor.maxEffort) / (angular ? length(row.angularB) : 1);
  return [{ ...row, mass, softness, target, lower: -cap, upper: cap, component: 'motor' }];
}

function axes(angular: boolean): RowsFn {
  return (joint, a, b, dt, correction) => {
    const mask = joint.lockedAxes ?? 0;
    if (!angular && (mask & 7) === 7) return frameRows(joint, a, b, dt, correction, false, true);
    const rows: Row[] = [];
    for (const name of angular ? angularAxes : linearAxes) {
      const locked = mask & JointAxesMask[name];
      const control = joint.axisControls?.[name];
      const stops = name === 'LinX' && joint.travelStops;
      const bushing = !angular && joint.bushing;
      if (!locked && !control && !stops && !bushing) continue;
      const { direction, position, point } = axisGeometry(joint, a, b, name);
      const continuous = name === joint.continuousAxis;
      if (continuous && !length(direction)) continue;
      // A newly locked shaft or an edited stop can be many turns away.
      // Keep the recovery displacement below the winding ambiguity.
      let recovery = correction;
      if (continuous && (locked || control?.limits)) {
        const bounds = control?.limits;
        const error = bounds
          ? Math.max(0, bounds[0]! - position, position - bounds[1]!)
          : Math.abs(position);
        if (error > 0) recovery = Math.min(correction, Math.PI / (2 * error));
      }
      const target = locked ? (-recovery * position) / dt : 0;
      const row = point
        ? pointRow(a, b, direction, point, () => target)
        : angularRow(a, b, direction, target);
      if (stops) rows.push(...travelRows(stops, position, dt, row));
      if (bushing)
        rows.push(...bushingRows(bushing, Math.log2(JointAxesMask[name]), position, dt, row));
      if (locked) rows.push(row);
      else if (control) {
        const { motor, limits } = control;
        const wrap = angular && !limits && !continuous;
        if (motor) rows.push(...axisMotor(motor, row, position, dt, angular, wrap));
        if (limits) rows.push(...stopRows([limits[0]!, limits[1]!], position, dt, recovery, row));
      }
    }
    return rows;
  };
}

/** Ordered motors apply the spring and velocity targets independently
 * at moving anchor points. In the plane each linear channel uses one
 * coupled inverse mass and one radial bound on the accumulated impulse. */
function planarMotor(
  joint: JointRecord,
  a: SolverBody,
  b: SolverBody,
  dt: number,
  prepared: BoxDriveData
) {
  const angular: Row[] = [],
    linear: Row[] = [];
  const { angularDrive, linearDrive, angularSpring, linearSpring } = joint;
  if (angularSpring?.hertz && angularSpring.cap) {
    const q = rotationError(joint, a, b);
    const sign = q[0]! < 0 ? -1 : 1;
    const angle = 2 * Math.atan2(sign * q[3]!, sign * q[0]!);
    const bound = dt * angularSpring.cap;
    const spin = angularRow(a, b, [0, 0, 1], 0);
    for (const row of frequencyRows(angularSpring, angle, dt, spin))
      angular.push({ ...row, lower: -bound, upper: bound });
  }
  if (angularDrive?.cap) {
    const bound = dt * angularDrive.cap;
    angular.push({
      ...angularRow(a, b, [0, 0, 1], angularDrive.velocity[2]!),
      component: 'motor',
      lower: -bound,
      upper: bound,
    });
  }
  if (!linearDrive?.cap && !(linearSpring?.hertz && linearSpring.cap)) return { angular, linear };
  const ra = rotate(a.rotation, joint.localAnchorA),
    rb = rotate(b.rotation, joint.localAnchorB);
  const rows = AXES.slice(0, 2).map((axis) =>
    makeRow(a, b, [...axis], cross(ra, axis), cross(rb, axis), () => 0)
  );
  // The velocity-only drive uses the start-of-frame mass. An active
  // spring refreshes that matrix for both channels at the current pose.
  if (!prepared.motorMass || (linearSpring?.hertz && linearSpring.cap))
    prepared.motorMass = planarInverse(rows[0]!, rows[1]!);
  const mass = prepared.motorMass;
  function addPair(
    component: 'motor' | 'spring',
    target: readonly number[],
    cap: number,
    gain?: number
  ) {
    const x: Row = {
      ...rows[0]!,
      component,
      target: target[0]!,
      planarBlock: mass,
      planarDrive: { limit: cap * dt, ...(gain !== undefined && { gain }) },
    };
    linear.push(x, { ...rows[1]!, component, target: target[1]! });
  }
  if (linearSpring?.hertz && linearSpring.cap) {
    const { gain, bias } = gains(linearSpring, dt);
    const gap = sub(add(b.position, rb), add(a.position, ra));
    addPair('spring', scale(gap, -bias / dt), linearSpring.cap, gain);
  }
  if (linearDrive?.cap) addPair('motor', linearDrive.velocity, linearDrive.cap);
  return { angular, linear };
}

function pogoRows(
  joint: JointRecord,
  a: SolverBody,
  b: SolverBody,
  dt: number,
  prepared?: BoxDriveData,
  relax = false
): Row[] {
  const spring = joint.pogo!;
  if (spring.hertz === 0) return [];
  const [pA, pB] = anchors(joint, a, b);
  // Integrate the internal damped spring velocity, independent of body velocity.
  // Length follows the character's up axis. Force follows the contact normal.
  const axis = prepared?.pogoAxis ?? rotate(b.rotation, joint.localAxisB);
  if (prepared) prepared.pogoAxis = axis;
  const error = dot(axis, sub(pB, pA)) - joint.restLength;
  const { gain, bias } = gains(spring, dt);
  const velocity = spring.velocity / (1 + gain) - (error * bias) / dt / (1 + 1 / gain);
  const n = [...spring.normal];
  const row = makeRow(a, b, n, cross(sub(pA, a.position), n), cross(sub(pB, b.position), n), () =>
    relax ? 0 : velocity
  );
  const lower = -dt * spring.maxTensionForce;
  const upper = dt * spring.maxCompressionForce;
  const impulse = row.mass ? Math.min(upper, Math.max(lower, spring.impulse)) : 0;
  // Only the biased pass advances spring speed. The relaxation pass
  // aims at zero relative speed while keeping the same effective mass.
  const mass = prepared ? (prepared.pogoMass ??= row.mass) : row.mass;
  return [{ ...row, mass, lower, upper, impulse, component: 'spring' }];
}

/** Rows of each linear mode. */
const LINEAR_ROWS: Readonly<Record<LinearMode, RowsFn>> = {
  generic: axes(false),
  mover: (joint, a, b, dt) => {
    const { velocity, cap } = joint.mover!;
    return velocity.map((target, k) => {
      // A mover drives centre velocities even with offset anchors.
      const row = makeRow(a, b, [...AXES[k]!], [0, 0, 0], [0, 0, 0], () => target);
      const bound = dt * cap[k]!;
      return { ...row, lower: -bound, upper: bound, component: 'motor' as const };
    });
  },
  pogo: (joint, a, b, dt) => pogoRows(joint, a, b, dt),
  motor: (joint, a, b, dt, correction) => frameRows(joint, a, b, dt, correction, false, false),
  locked: (joint, a, b, dt, correction) => frameRows(joint, a, b, dt, correction, false, true),
  transmission: (joint, a, b, dt, correction) => {
    const geometry = transmissionGeometry(joint, a, b);
    if (!geometry) return [];
    const { centerA, centerB, pointA, pointB, direction } = geometry;
    let targetSpeed = 0;
    if (joint.transmission?.kind === 'rackPinion') {
      const axis = rotate(a.rotation, joint.localAxisA);
      const s = dot(direction, sub(centerB, centerA)) - joint.restLength;
      const angle = hingeAngle(joint, a, b, axis);
      targetSpeed = (-correction * (s + joint.transmission.pitchRadius * angle)) / dt;
    }
    return [
      makeRow(
        a,
        b,
        direction,
        cross(sub(pointA, a.position), direction),
        cross(sub(pointB, b.position), direction),
        () => targetSpeed
      ),
    ];
  },
  distance: (joint, a, b, dt, correction, _spatial, prepared) =>
    radial(joint, a, b, dt, correction, false, prepared?.retainedDistance),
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
    if (MODES.get(joint.type)!.drive === 'wheel') {
      rows.push(
        ...(joint.suspension
          ? frequencyRows(joint.suspension, coordinate - joint.restLength, dt, along)
          : suspension(joint, coordinate, dt, along)),
        ...stopRows(joint.limits, coordinate, dt, correction, along)
      );
    } else rows.push(...coordinateRows(joint, coordinate, dt, correction, along));
    return rows;
  },
  plane: (joint, a, b, dt, correction) => {
    const [pA, pB] = anchors(joint, a, b);
    const normal = rotate(a.rotation, joint.localAxisA);
    const delta = sub(pB, pA);
    return [pointRow(a, b, normal, pB, () => (-correction * dot(normal, delta)) / dt)];
  },
  screw: (joint, a, b, dt, correction) => {
    const [pA, pB] = anchors(joint, a, b);
    const axis = rotate(a.rotation, joint.localAxisA);
    const delta = sub(pB, pA);
    const rows = tangents(axis).map((t) =>
      pointRow(a, b, t, pB, () => (-correction * dot(delta, t)) / dt)
    );
    const tau = joint.pitch! / (2 * Math.PI);
    const theta = hingeAngle(joint, a, b, axis);
    const s = dot(axis, delta) - joint.restLength;
    const couple = scale(axis, tau);
    rows.push(
      makeRow(
        a,
        b,
        axis,
        sub(cross(sub(pB, a.position), axis), couple),
        sub(cross(sub(pB, b.position), axis), couple),
        () => (-correction * (s - tau * theta)) / dt
      )
    );
    return rows;
  },
  spring: (joint, a, b, dt) => {
    if (!joint.springModel) return [];
    const [pA, pB] = anchors(joint, a, b);
    const delta = sub(pB, pA);
    const n = unit(delta);
    if (!n) return [];
    const along = makeRow(
      a,
      b,
      n,
      cross(sub(pA, a.position), n),
      cross(sub(pB, b.position), n),
      () => 0
    );
    if (!along.mass) return [];
    const scaleMass = joint.springModel === 'acceleration' ? along.mass : 1;
    return suspension(
      {
        stiffness: joint.stiffness * scaleMass,
        damping: joint.damping * scaleMass,
        restLength: joint.restLength,
      },
      length(delta),
      dt,
      along
    );
  },
  free: () => [],
};

/** Small-angle rotation vector of the unit quaternion `q` (shortest way). */
function rotationVector(q: readonly number[]): number[] {
  const sign = q[0]! < 0 ? -2 : 2;
  return [q[1]! * sign, q[2]! * sign, q[3]! * sign];
}

const angularRow = (a: SolverBody, b: SolverBody, d: number[], target: number) =>
  makeRow(a, b, [0, 0, 0], d, d, () => target);

// The perpendicular components of the relative quaternion measure
// misalignment while leaving spin free. Their exact angular derivatives
// remain coupled when the two bodies have different principal axes.
function orderedAlignment(
  joint: JointRecord,
  a: SolverBody,
  b: SolverBody,
  dt: number,
  bias: number,
  desired: number[],
  actual: number[]
) {
  const q = rotationError(joint, a, b);
  const s = Math.abs(q[0]!);
  const v = scale(q.slice(1), q[0]! < 0 ? -1 : 1);
  const spring =
    joint.type === 'parallel' && joint.axisSpring ? gains(joint.axisSpring, dt) : undefined;
  // At opposite axes the swing derivative loses a direction. Keep the
  // same half-angle units but choose a deterministic great-circle tangent
  // until the axes move clear of the singularity.
  const opposite = dot(desired, actual) < -1 + 1e-8;
  const error = opposite ? scale(alignment(desired, actual), 0.5) : v;
  const rows = tangents(joint.axle?.a ?? joint.localAxisA).map((local): Row => {
    const t = rotate(a.rotation, local);
    const axis = scale(opposite ? t : add(scale(t, s), cross(v, t)), 0.5);
    return {
      ...angularRow(a, b, axis, (-(spring?.bias ?? bias) * dot(error, t)) / dt),
      bearingAxis: true,
      ...(spring && { component: 'spring' }),
    };
  });
  const [x, y] = rows;
  x!.planarBlock = planarInverse(x!, y!);
  if (spring || joint.maxTorque !== undefined)
    x!.planarDrive = {
      limit: dt * (joint.maxTorque ?? Infinity),
      ...(spring && { gain: spring.gain }),
    };
  return rows;
}

// With no steering controls the wheel is a free-spinning bearing. A zero
// steering torque or a zero-frequency spring explicitly frees the steering.
function forwardOnly(joint: JointRecord) {
  const a = joint.axle!;
  return (
    !a.steeringSpring && !a.steeringLimits && !a.steeringAngle && a.maxSteeringTorque === undefined
  );
}

/** Rows of each angular mode. */
const ANGULAR_ROWS: Readonly<Record<AngularMode, RowsFn>> = {
  generic: axes(true),
  universal: (joint, a, b, dt, correction) => {
    // d(angle(u,v))/dt = unit(u × v) · (ωB − ωA). At collinearity
    // the separating direction is ambiguous. Choose a tangent to undo
    // the degeneracy without dividing by a vanishing cross product.
    const u = rotate(a.rotation, joint.localAxisA);
    const v = rotate(b.rotation, joint.localAxisB);
    const d = cross(u, v);
    const error = Math.atan2(dot(u, v), length(d));
    return [angularRow(a, b, unit(d, 1e-10) ?? tangents(u)[0], (correction * error) / dt)];
  },
  motor: (joint, a, b, dt, correction) => frameRows(joint, a, b, dt, correction, true, false),
  spherical: (joint, a, b, dt, correction, spatial, prepared) => {
    const rows: Row[] = [];
    if (!spatial && joint.rotationSpring?.hertz) {
      const spring = joint.rotationSpring;
      const error = rotationError(joint, a, b, spring.target);
      // Use a shortest-arc log so a large target rotation has the right magnitude.
      const vector = rotationVector(error);
      const size = length(vector);
      const factor = size > 1e-12 ? (2 * Math.atan2(size / 2, Math.abs(error[0]!))) / size : 1;
      for (const [k, axis] of AXES.entries()) {
        const row = angularRow(a, b, [...axis], 0);
        rows.push(...frequencyRows(spring, vector[k]! * factor, dt, row));
      }
    }
    rows.push(...frameRows(joint, a, b, dt, correction, true, false, spatial));
    if (joint.axisControls) rows.push(...ANGULAR_ROWS.generic(joint, a, b, dt, correction));
    if (!joint.twistLimits && joint.coneAngle === undefined) return rows;
    const { axisA, axisB, swing, cosine, coneAngle, twistAngle } = sphereCoordinates(joint, a, b);
    if (joint.twistLimits && cosine > -1 + 1e-10) {
      // The swing-twist derivative is the axis bisector divided by cos(swing/2).
      // Ordered Box3D steps refresh the angles on every sweep but hold
      // both stop Jacobians fixed for the duration of the outer frame.
      const jacobian = prepared?.twistAxis ?? scale(add(axisA, axisB), 1 / (1 + cosine));
      if (prepared) prepared.twistAxis = jacobian;
      const row = angularRow(a, b, jacobian, 0);
      rows.push(...stopRows(joint.twistLimits, twistAngle, dt, correction, row));
    }
    if (joint.coneAngle === 0) {
      const error = alignment(axisA, axisB);
      for (const t of tangents(axisA)) {
        rows.push(angularRow(a, b, t, (-correction * dot(error, t)) / dt));
      }
    } else if (joint.coneAngle !== undefined && joint.coneAngle < Math.PI) {
      // At the cone centre choose the direction of impending swing.
      const speed = joint.angularDrive?.velocity ?? sub(b.w, a.w);
      const direction =
        prepared?.swingAxis ??
        unit(swing, 1e-10) ??
        unit(sub(speed, scale(axisA, dot(speed, axisA))), 1e-10) ??
        tangents(axisA)[0];
      if (prepared) prepared.swingAxis = direction;
      const row = angularRow(
        a,
        b,
        direction,
        stopSpeed(joint.coneAngle - coneAngle, dt, correction)
      );
      rows.push({ ...row, upper: 0, coneStop: true });
    }
    return rows;
  },
  axle: (joint, a, b, dt, correction, spatial) => {
    if (!joint.axle) return motorRows(joint, dt, angularRow(a, b, [0, 0, 1], 0));
    const { axis, forward, axle, steeringAngle } = wheelCoordinates(joint, a, b);
    if (spatial && forwardOnly(joint))
      return [
        ...orderedAlignment(joint, a, b, dt, correction, forward, axle),
        ...motorRows(joint, dt, angularRow(a, b, axle, 0)),
      ];
    // The derivative of azimuth about u for a spin axis v is
    // (u - (u.v)v)/(1-(u.v)^2). It is perpendicular to v, so steering
    // cannot accidentally power the spin motor while correcting camber.
    const tilt = Math.min(1, Math.max(-1, dot(axis, axle)));
    const projected = 1 - tilt * tilt;
    const jacobian = spatial && projected > 1e-6;
    const steeringAxis = jacobian
      ? scale(sub(axis, scale(axle, tilt)), 1 / projected)
      : spatial
        ? (unit(sub(axis, scale(axle, tilt)), 1e-10) ?? forward)
        : axis;
    // Azimuth is undefined at a pole. Recover camber about a deterministic
    // tangent before re-engaging the projected steering derivative.
    const tangent = cross(axis, axle);
    const regular = spatial && projected > 0.25;
    const camberAxis = regular ? tangent : (unit(tangent, 1e-10) ?? cross(axis, forward));
    const camber = regular ? tilt : Math.asin(tilt);
    const rows: Row[] = [angularRow(a, b, camberAxis, (correction * camber) / dt)];
    const { steeringSpring, steeringLimits, maxSteeringTorque } = joint.axle;
    const delta = steeringAngle - joint.axle.steeringAngle;
    const error = Math.atan2(Math.sin(delta), Math.cos(delta));
    const steering = angularRow(a, b, steeringAxis, 0);
    const drive = steeringSpring
      ? frequencyRows(steeringSpring, error, dt, steering)
      : [{ ...steering, target: (-correction * error) / dt }];
    for (const row of drive) {
      if (maxSteeringTorque === undefined) rows.push({ ...row, component: 'steering' });
      else {
        // The generalized impulse is multiplied by the steering Jacobian.
        // Cap the actual torque on the wheel, even at nonzero camber.
        const cap = (maxSteeringTorque * dt) / (jacobian ? length(steeringAxis) : 1);
        rows.push({ ...row, lower: -cap, upper: cap, component: 'steering' });
      }
    }
    rows.push(...stopRows(steeringLimits, steeringAngle, dt, correction, steering));
    rows.push(...motorRows(joint, dt, angularRow(a, b, axle, 0)));
    return rows;
  },
  locked: (joint, a, b, dt, correction) => frameRows(joint, a, b, dt, correction, true, true),
  hinge: (joint, a, b, dt, correction, spatial) => {
    const axisA = rotate(a.rotation, joint.localAxisA);
    const axisB = rotate(b.rotation, joint.localAxisB);
    const oriented = spatial && !joint.pinBushing && !joint.stiffness && !joint.damping;
    let rows: Row[];
    if (oriented) rows = orderedAlignment(joint, a, b, dt, correction, axisA, axisB);
    else {
      const error = alignment(axisA, axisB);
      const beta = correction / dt;
      rows = tangents(axisA).flatMap((t) => {
        const drift = dot(error, t);
        const row = angularRow(a, b, t, -beta * drift);
        if (joint.type === 'parallel' && joint.axisSpring?.hertz)
          return frequencyRows(joint.axisSpring, drift, dt, row);
        if (joint.pinBushing) {
          const { tiltStiffness: stiffness, tiltDamping: damping } = joint.pinBushing;
          return suspension({ stiffness, damping, restLength: 0 }, drift, dt, row);
        }
        return joint.stiffness || joint.damping
          ? suspension({ ...joint, restLength: 0 }, drift, dt, row)
          : [row];
      });
    }
    if (joint.maxTorque !== undefined) return oriented ? rows : budget(rows, dt * joint.maxTorque);
    if (
      MODES.get(joint.type)!.drive === 'angular' &&
      (joint.motor || joint.limits || joint.servo || joint.axisSpring)
    ) {
      const angle =
        joint.limits || joint.servo || joint.axisSpring ? hingeAngle(joint, a, b, axisA) : 0;
      const axisRow = angularRow(a, b, axisA, 0);
      rows.push(...coordinateRows(joint, angle, dt, correction, axisRow, true));
    } else if (MODES.get(joint.type)!.drive === 'cylindrical' && joint.rotary) {
      const r = joint.rotary;
      const angle = r.limits || r.servo || r.spring ? hingeAngle(joint, a, b, axisA) : 0;
      const axisRow = angularRow(a, b, axisA, 0);
      const { motor: _m, servo: _s, limits: _l, axisSpring: _a, ...base } = joint;
      const view: JointRecord = {
        ...base,
        ...(r.motor ? { motor: r.motor } : {}),
        ...(r.servo ? { servo: r.servo } : {}),
        ...(r.limits ? { limits: r.limits } : {}),
        ...(r.spring ? { axisSpring: r.spring } : {}),
      };
      rows.push(...coordinateRows(view, angle, dt, correction, axisRow, true));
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
  torque: number[],
  components: Partial<Record<Component, { force: number[]; torque: number[] }>> & {
    idlerStopForce?: number;
  } = {},
  broken?: JointHandle[]
) {
  if (
    (joint.breakForce !== undefined && length(force) > joint.breakForce) ||
    (joint.breakTorque !== undefined && length(torque) > joint.breakTorque)
  ) {
    if (broken) broken.push(handle);
    else removeJoint(world, handle);
    return;
  }
  if (joint.type === 'spring') components.spring = { force, torque };
  if (joint.mimic && !world.joints.byHandle.has(joint.mimic.joint)) {
    const { mimic: _, ...uncoupled } = joint;
    joint = uncoupled;
  }
  world.joints.byHandle.set(handle, { ...joint, reaction: { force, torque, ...components } });
}

function coordinateAxis(joint: JointRecord, bodyOf: (h: BodyHandle) => SolverBody, factor: number) {
  const a = bodyOf(joint.bodyA),
    b = bodyOf(joint.bodyB);
  const axis = rotate(a.rotation, joint.localAxisA);
  const direction = scale(axis, factor);
  if (joint.type === 'prismatic') {
    const [pA, pB] = anchors(joint, a, b);
    return { position: dot(axis, sub(pB, pA)), row: pointRow(a, b, direction, pB, () => 0) };
  }
  return {
    position: hingeAngle(joint, a, b, axis),
    row: makeRow(a, b, [0, 0, 0], direction, direction, () => 0),
  };
}

function activeSource(world: World, joint: JointRecord) {
  const source = joint.mimic && world.joints.byHandle.get(joint.mimic.joint);
  return source &&
    source.enabled !== false &&
    !world.bodies.disabled?.has(source.bodyA) &&
    !world.bodies.disabled?.has(source.bodyB)
    ? source
    : undefined;
}

interface PinSample {
  impulse?: number;
  rates?: ReturnType<typeof pinRates>;
}

/** Linearized Euler retains the entering viscous load as well as the
 * damping Jacobian already included by the implicit row. */
function enteringDamping(
  rows: Row[],
  speed: number[],
  k: number,
  c: number,
  dt: number,
  angular = false
) {
  if (!c) return;
  const weight = c / (c + dt * k);
  for (const [i, row] of rows.entries()) {
    if (row.component !== 'spring') continue;
    const entering = dot(speed, angular ? row.angularB : row.linear);
    rows[i] = { ...row, target: row.target - weight * entering };
  }
}

/** Sample velocity-dependent maps at the start of a step, before external
 * torques, cached contacts or another device perturb the shaft speeds. */
export function prepareJointRows(
  world: World,
  dt: number,
  nsc?: NscContactOptions,
  skipJoints?: ReadonlySet<JointHandle>
): JointRowBuilder {
  let sampled: Map<JointHandle, PinSample> | undefined;
  for (const [handle, joint] of world.joints.byHandle) {
    const linearized = joint.pinBushing?.integration === 'linearized';
    if (
      joint.enabled === false ||
      skipJoints?.has(handle) ||
      (!joint.servo?.sampled && !linearized) ||
      world.bodies.disabled?.has(joint.bodyA) ||
      world.bodies.disabled?.has(joint.bodyB)
    )
      continue;
    const sample: PinSample = {};
    if (joint.servo?.sampled) {
      const { position, speed } = getJointCoordinate(world, handle);
      const { target, stiffness, damping, maxEffort } = joint.servo;
      const torque = stiffness * (target - position) - damping * speed;
      const impulse = dt * Math.max(-maxEffort, Math.min(maxEffort, torque));
      if (!Number.isFinite(impulse)) throw new RangeError('non-finite sampled pin impulse');
      sample.impulse = impulse;
    }
    if (linearized) {
      sample.rates = pinRates(
        world,
        joint.bodyA,
        joint.bodyB,
        pointToWorld(bodyPose(world, joint.bodyB), joint.localAnchorB),
        directionToWorld(bodyPose(world, joint.bodyA), joint.localAxisA)
      );
    }
    (sampled ??= new Map()).set(handle, sample);
  }
  let slips: Map<string, number> | undefined;
  for (const c of world.joints.clutches?.values() ?? []) {
    if ((c.thermal || c.sampledBrake) && heatedByRows(world, c))
      (slips ??= new Map()).set(
        c.id,
        clutchSlip(c, (h) => getJointCoordinate(world, h).speed)
      );
  }
  if (
    !skipJoints?.size &&
    !nsc?.joints?.size &&
    !world.joints.torqueConverters?.size &&
    !slips &&
    !sampled &&
    !world.joints.shaftEngines?.size &&
    !world.joints.shaftGearboxes?.size
  )
    return jointRows;
  const gearboxes = new Map<string, ReturnType<typeof gearboxLoad>>();
  for (const b of world.joints.shaftGearboxes?.values() ?? []) {
    if (!shaftJoints(world, b).length) continue;
    gearboxes.set(
      b.id,
      gearboxLoad(b, (h) => getJointCoordinate(world, h).speed, dt)
    );
  }
  const engines = new Map<string, ReturnType<typeof engineLoad>>();
  for (const e of world.joints.shaftEngines?.values() ?? []) {
    const ports = shaftJoints(world, e);
    if (!ports.length) continue;
    const load = engineLoad(e, (h) => getJointCoordinate(world, h).speed, dt);
    engines.set(e.id, load);
    if (load.active)
      for (const { joint } of ports)
        for (const b of [joint.bodyA, joint.bodyB]) wakeSlot(world, requireSlot(world.bodies, b));
  }
  const loads = new Map<string, ReturnType<typeof converterLoad>>();
  for (const c of world.joints.torqueConverters?.values() ?? []) {
    if (!shaftJoints(world, c).length) continue;
    loads.set(
      c.id,
      converterLoad(c, (h) => getJointCoordinate(world, h).speed, dt)
    );
  }
  return (world, bodyOf, dt, response, deferCorrection) =>
    jointRows(
      world,
      bodyOf,
      dt,
      response,
      deferCorrection,
      loads,
      slips,
      engines,
      gearboxes,
      sampled,
      nsc,
      skipJoints
    );
}

/** Share rows between the solver and the reaction readback. Linear rows
 * already act at B's anchor so only pure angular rows contribute a couple. */
function jointRows(
  world: World,
  bodyOf: (handle: BodyHandle) => SolverBody,
  dt: number,
  response?: Parameters<JointRowBuilder>[3],
  deferCorrection?: boolean,
  loads?: ReadonlyMap<string, ReturnType<typeof converterLoad>>,
  slips?: ReadonlyMap<string, number>,
  engines?: ReadonlyMap<string, ReturnType<typeof engineLoad>>,
  gearboxes?: ReadonlyMap<string, ReturnType<typeof gearboxLoad>>,
  sampled?: ReadonlyMap<JointHandle, PinSample>,
  nsc?: NscContactOptions,
  skipJoints?: ReadonlySet<JointHandle>
) {
  let welds: WeldPass | undefined;
  const relaxed: { row: Row; mass: number }[] = [];
  const rows: Row[] = [];
  const finish: (() => void)[] = [];
  const broken: JointHandle[] = [];
  const thresholdSamples: JointThresholdSample[] = [];
  const correction = deferCorrection
    ? 0
    : (world.solver.options?.jointBaumgarte ?? SOLVER_DEFAULTS.jointBaumgarte);
  const reactions = new Map<
    JointHandle,
    {
      coupling: Row;
      part: Row;
      kind: 'mimic' | ShaftKind;
      device?: string;
    }[]
  >();
  const couplings: Row[] = [];
  const recordPart = (
    handle: JointHandle,
    coupling: Row,
    part: Row,
    kind: 'mimic' | ShaftKind = 'mimic',
    device?: string
  ) => {
    const list = reactions.get(handle) ?? [];
    list.push({ coupling, part, kind, ...(device !== undefined && { device }) });
    reactions.set(handle, list);
  };
  for (const [handle, joint] of world.joints.byHandle) {
    if (
      joint.enabled === false ||
      skipJoints?.has(handle) ||
      !joint.mimic ||
      world.bodies.disabled?.has(joint.bodyA) ||
      world.bodies.disabled?.has(joint.bodyB)
    )
      continue;
    const { multiplier, offset, backlash = 0 } = joint.mimic;
    const f = coordinateAxis(joint, bodyOf, 1);
    // A constant target has no source velocity term. Its stops remain
    // active even when the two branches use different island substeps.
    const source = multiplier === 0 ? undefined : activeSource(world, joint);
    if (!source && multiplier !== 0) continue;
    const s = source && coordinateAxis(source, bodyOf, -multiplier);
    const error = f.position - multiplier * (s?.position ?? 0) - offset;
    const row = s ? coupledRow(f.row, s.row, 0) : f.row;
    if (!row.mass) continue;
    const constraints = backlash
      ? stopRows([-backlash, backlash], error, dt, correction, row)
      : [{ ...row, target: (-correction * error) / dt }];
    for (const coupling of constraints) {
      couplings.push(coupling);
      recordPart(handle, coupling, f.row);
      if (s) recordPart(joint.mimic.joint, coupling, s.row);
    }
  }
  for (const p of world.joints.planetaries?.values() ?? []) {
    const ports = shaftJoints(world, p);
    if (!ports.length) continue;
    const parts = ports.map(({ joint, index }) =>
      coordinateAxis(joint, bodyOf, p.coefficients[index]!)
    );
    const error =
      parts.reduce((sum, part, i) => sum + p.coefficients[ports[i]!.index]! * part.position, 0) -
      p.phase;
    const row = coupledRow(
      parts[0]!.row,
      parts[1]!.row,
      (-correction * p.stabilization * error) / dt,
      parts[2]?.row
    );
    const teeth = p.mesh
      ? planetaryMeshRows(p, error, dt, correction).map(({ compliance, ...law }) => ({
          ...row,
          ...law,
          softness: compliance,
          mass: compliance ? 1 / (1 / row.mass + compliance) : row.mass,
        }))
      : [row];
    for (const tooth of teeth)
      if (tooth.mass) {
        couplings.push(tooth);
        ports.forEach(({ handle }, i) =>
          recordPart(handle, tooth, parts[i]!.row, 'planetary', p.id)
        );
      }
    const drag = planetaryBearingRows(p, dt).map(({ wheel, compliance }) => {
      const pair = ports.filter(({ index }) => index === 0 || index === wheel);
      const axes = pair.map(
        ({ joint, index }) => coordinateAxis(joint, bodyOf, index === 0 ? -1 : 1).row
      );
      const base = axes[1] ? coupledRow(axes[0]!, axes[1], 0) : axes[0]!;
      const bearing = { ...base, softness: compliance, mass: 1 / (1 / base.mass + compliance) };
      if (bearing.mass) {
        couplings.push(bearing);
        pair.forEach(({ handle }, i) => recordPart(handle, bearing, axes[i]!, 'planetary', p.id));
      }
      return { wheel, bearing };
    });
    finish.push(() => {
      if (p.bearings) {
        const { impulse, force } = p.bearings;
        impulse.fill(0);
        for (const { wheel, bearing } of drag) {
          impulse[0]! -= bearing.impulse;
          impulse[wheel] = bearing.impulse;
        }
        for (let i = 0; i < 3; i++) force[i] = impulse[i]! / dt;
      }
      const impulse = teeth.reduce((sum, r) => sum + r.impulse, 0);
      for (const [i, r] of p.coefficients.entries()) {
        p.impulse[i] = r * impulse;
        p.force[i] = p.impulse[i]! / dt;
      }
    });
  }
  for (const c of world.joints.shaftEngines?.values() ?? []) {
    const load = engines?.get(c.id);
    if (!load) continue;
    const ports = shaftJoints(world, c);
    if (!ports.length) continue;
    const parts = ports.map(
      ({ joint, index }) => coordinateAxis(joint, bodyOf, index === 0 ? 1 : -1).row
    );
    const base = parts[1] ? coupledRow(parts[0]!, parts[1], 0) : parts[0]!;
    // The engine supplies a prescribed impulse. Only the parasitic
    // loss may be released to avoid accelerating through zero speed.
    const row = {
      ...base,
      lower: load.active + Math.min(0, load.drag),
      upper: load.active + Math.max(0, load.drag),
    };
    if (load.active || load.drag) {
      // If both axes are locked their supports absorb the applied couple.
      if (row.mass) couplings.push(row);
      else row.impulse = load.active + load.drag;
      ports.forEach(({ handle }, i) => recordPart(handle, row, parts[i]!, 'shaftEngine', c.id));
    }
    finish.push(() => recordEngine(c, load, row.impulse, dt));
  }
  for (const c of world.joints.torqueConverters?.values() ?? []) {
    const load = loads?.get(c.id);
    if (!load) continue;
    const { coefficients, nominal } = load;
    const ports = shaftJoints(world, c);
    if (!ports.length) continue;
    const parts = ports.map(
      ({ joint, index }) => coordinateAxis(joint, bodyOf, coefficients[index]!).row
    );
    const row = {
      ...coupledRow(parts[0]!, parts[1]!, 0, parts[2]),
      lower: Math.min(0, nominal),
      upper: Math.max(0, nominal),
    };
    if (row.mass && nominal) {
      couplings.push(row);
      ports.forEach(({ handle }, i) => recordPart(handle, row, parts[i]!, 'torqueConverter', c.id));
    }
    finish.push(() => {
      if (c.thermal) exchangeHeat(c.thermal, dt, row.impulse, load.initial, rowSpeed(row));
      for (const [i, k] of coefficients.entries()) {
        c.impulse[i] = k * row.impulse;
        c.force[i] = c.impulse[i]! / dt;
      }
    });
  }
  for (const b of world.joints.shaftGearboxes?.values() ?? []) {
    const load = gearboxes?.get(b.id);
    if (!load) continue;
    const ports = shaftJoints(world, b);
    if (!ports.length) continue;
    if (!load.bound) {
      finish.push(() => recordGearbox(b, load, 0, 0, dt));
      continue;
    }
    const parts = ports.map(
      ({ joint, index }) => coordinateAxis(joint, bodyOf, load.coefficients[index]!).row
    );
    const row = {
      ...coupledRow(parts[0]!, parts[1]!, 0, parts[2]),
      lower: -load.bound,
      upper: load.bound,
    };
    if (row.mass) {
      couplings.push(row);
      ports.forEach(({ handle }, i) => recordPart(handle, row, parts[i]!, 'shaftGearbox', b.id));
    }
    finish.push(() => recordGearbox(b, load, row.impulse, rowSpeed(row), dt));
  }
  for (const c of world.joints.clutches?.values() ?? []) {
    if (!activeClutch(c)) continue;
    const ports = shaftJoints(world, c);
    if (!ports.length) continue;
    const parts = ports.map(
      ({ joint, index }) => coordinateAxis(joint, bodyOf, index === 0 ? 1 : -1).row
    );
    const base = parts[1] ? coupledRow(parts[0]!, parts[1], 0) : parts[0]!;
    const row = { ...base, ...clutchBounds(c, dt) };
    // Sample once before external loads. A prescribed dry brake can reverse
    // the shaft during this step. Use the ordinary bounded row for holding.
    if (c.sampledBrake) {
      const speed = slips?.get(c.id) ?? 0;
      row.lower = row.upper = speed > 0 ? row.lower : speed < 0 ? row.upper : 0;
    }
    if (row.mass) {
      couplings.push(row);
      ports.forEach(({ handle }, i) => recordPart(handle, row, parts[i]!, 'clutch', c.id));
    }
    finish.push(() => {
      const initial = slips?.get(c.id);
      if (c.thermal && initial !== undefined)
        exchangeHeat(c.thermal, dt, row.impulse, initial, rowSpeed(row));
      c.impulse[0] = row.impulse;
      c.impulse[1] = -row.impulse;
      c.force[0] = row.impulse / dt;
      c.force[1] = -row.impulse / dt;
    });
  }
  for (const [handle, joint] of world.joints.byHandle) {
    if (
      joint.enabled === false ||
      skipJoints?.has(handle) ||
      world.bodies.disabled?.has(joint.bodyA) ||
      world.bodies.disabled?.has(joint.bodyB)
    )
      continue;
    const modes = MODES.get(joint.type)!;
    if (modes.linear === 'spring' && !joint.springModel) continue;
    const tuning: (WeldResponse & OrderedResponse) | undefined =
      response?.get(handle) ??
      (joint.constraintHertz !== undefined
        ? { hertz: joint.constraintHertz, dampingRatio: joint.constraintDampingRatio ?? 2 }
        : undefined);
    const ordered = tuning?.[orderedJoint];
    const a = bodyOf(joint.bodyA);
    const b = bodyOf(joint.bodyB);
    if (!takesImpulse(a) && !takesImpulse(b) && !reactions.has(handle)) {
      if (joint.reaction) reaction(world, handle, joint, [0, 0, 0], [0, 0, 0]);
      continue;
    }
    if (joint.type === 'filter') {
      if (ordered) ordered.addPassive(handle, a, b);
      else if (joint.forceThreshold !== undefined || joint.torqueThreshold !== undefined) {
        finish.push(() => {
          thresholdSamples.push({
            joint: handle,
            bodyA: joint.bodyA,
            bodyB: joint.bodyB,
            ...(joint.forceThreshold !== undefined && { forceThreshold: joint.forceThreshold }),
            ...(joint.torqueThreshold !== undefined && { torqueThreshold: joint.torqueThreshold }),
            force: 0,
            torque: 0,
          });
        });
      }
      continue;
    }
    const weld = tuning?.[weldPass];
    const spring =
      tuning &&
      gains({ hertz: Math.min(tuning.hertz, 0.25 / dt), dampingRatio: tuning.dampingRatio }, dt);
    const beta = spring?.bias ?? correction;
    // A prescribed rod samples the end of this step. Advance its clock
    // only with the accepted reaction, including on solver substeps.
    const ramp = joint.idlerRamp;
    let scheduled = joint;
    if (ramp && ramp.elapsed < ramp.duration) {
      const elapsed = Math.min(ramp.duration, ramp.elapsed + dt);
      const restLength =
        elapsed === ramp.duration
          ? ramp.distance
          : ramp.initial + (ramp.distance - ramp.initial) * (elapsed / ramp.duration);
      scheduled = { ...joint, restLength, idlerRamp: { ...ramp, elapsed } };
    }
    const drive =
      joint.type === 'distance'
        ? ordered?.distanceData(handle)
        : ordered &&
            ((world.dims === 2 && (joint.pogo || joint.type === 'motor')) ||
              joint.type === 'spherical')
          ? ordered.driveData(handle)
          : undefined;
    const spatial = !!ordered && world.dims === 3;
    function driveRows(u: SolverBody, v: SolverBody) {
      if (joint.type !== 'motor') return;
      if (drive) return planarMotor(joint, u, v, dt, drive);
      if (spatial)
        return {
          linear: frameRows(joint, u, v, dt, 0, false, false, true),
          angular: frameRows(joint, u, v, dt, 0, true, false, true),
        };
      return;
    }
    const motor = driveRows(a, b);
    const projection = nsc?.joints?.get(handle);
    const marker =
      projection && nsc
        ? nscJointRows(joint, a, b, dt, projection, nsc, !!deferCorrection)
        : undefined;
    const linear: Row[] =
      marker?.linear ??
      motor?.linear ??
      (drive && joint.pogo
        ? pogoRows(joint, a, b, dt, drive)
        : LINEAR_ROWS[modes.linear](scheduled, a, b, dt, ramp ? 1 : beta, spatial, drive));
    const angular =
      motor?.angular ?? ANGULAR_ROWS[modes.angular](joint, a, b, dt, beta, spatial, drive);
    if (marker) angular.splice(0, marker.angular.length, ...marker.angular);
    const pogoVelocity =
      ordered && joint.pogo ? (linear[0]?.target ?? joint.pogo.velocity) : undefined;
    const sample = sampled?.get(handle);
    if (sample?.rates && joint.pinBushing) {
      const { stiffness, damping, tiltStiffness, tiltDamping } = joint.pinBushing;
      enteringDamping(linear, sample.rates.velocity, stiffness, damping, dt);
      enteringDamping(angular, sample.rates.tiltRate, tiltStiffness, tiltDamping, dt, true);
      // Web pitch is part of the same six-axis bushing. Independent hinge
      // springs in single- and double-pin tracks retain their own timing.
      if (joint.pinBushing.band && joint.servo?.damping) {
        const { stiffness: k, damping: c } = joint.servo;
        const i = angular.findIndex((r) => r.component === 'motor');
        if (i >= 0)
          angular[i] = {
            ...angular[i]!,
            target: angular[i]!.target - (sample.rates.pitch * c) / (c + dt * k),
          };
      }
    }
    const impulse = sample?.impulse;
    if (impulse !== undefined) {
      // Both bounds are equal, so further sweeps cannot accumulate more
      // bending torque. The usual reaction and breakage paths still apply.
      const row = angularRow(a, b, rotate(a.rotation, joint.localAxisA), 0);
      angular.push({ ...row, lower: impulse, upper: impulse, component: 'motor' });
    }
    if (spring && !weld && !ordered) {
      // Only the bilateral locking rows take this compliance. Discard the
      // hard-anchor inverse block because the diagonal has changed.
      for (const group of [linear, angular])
        for (const [index, row] of group.entries()) {
          if (
            !row.mass ||
            row.component ||
            row.softness !== undefined ||
            row.lower !== undefined ||
            row.upper !== undefined
          )
            continue;
          const softness = 1 / (row.mass * spring.gain);
          const tuned = Number.isFinite(softness)
            ? { ...row, softness, mass: 1 / (1 / row.mass + softness) }
            : { ...row, mass: 0, target: 0 };
          delete tuned.block;
          group[index] = tuned;
          relaxed.push({ row: tuned, mass: row.mass });
        }
    }
    if (ordered && spring) {
      const arrange = (spin: Row[], translation: Row[]) => {
        if (world.dims === 3) {
          // Project drives and stops first. The remaining bilateral
          // constraints share 2x2 guide or 3x3 angular response blocks.
          const pair = (r: Row[]) => {
            if (
              r.length >= 2 &&
              !r[0]!.component &&
              !r[1]!.component &&
              r[0]!.lower === undefined &&
              r[1]!.lower === undefined
            )
              couplePlanarGuide(r[0]!, r[1]!);
          };
          if (
            (joint.type === 'fixed' || joint.type === 'prismatic') &&
            spin.length === 3 &&
            !spin[0]!.component
          )
            coupleAnchorRows(spin);
          // The spatial distance solver projects its stops before the
          // motor. This matters when a drive re-engages at a loaded stop.
          if (joint.type === 'distance' && joint.limits && joint.motor) {
            const drive = translation.findIndex((r) => r.component === 'motor');
            if (drive >= 0)
              return [
                ...translation.slice(0, drive),
                ...translation.slice(drive + 1),
                translation[drive]!,
              ];
          }
          if (joint.type === 'prismatic' || joint.type === 'wheel') {
            pair(translation);
            if (joint.type === 'wheel') {
              // One spin drive, then the suspension and steering channels,
              // followed by bearing alignment and the transverse guide.
              const drive = spin.length - (spin.at(-1)?.component === 'motor' ? 1 : 0);
              const bearing = forwardOnly(joint) ? 2 : 1;
              const stops = translation.length - (joint.limits ? 2 : 0);
              return [
                ...spin.slice(drive),
                ...translation.slice(2, stops),
                ...spin.slice(bearing, drive),
                ...translation.slice(stops),
                ...spin.slice(0, bearing),
                ...translation.slice(0, 2),
              ];
            }
            return [...translation.slice(2), ...spin, ...translation.slice(0, 2)];
          }
          if (joint.type === 'hinge' || joint.type === 'parallel') {
            pair(spin);
            return [...spin.slice(2), ...spin.slice(0, 2), ...translation];
          }
          return [...spin, ...translation];
        }
        if (joint.type !== 'prismatic' && joint.type !== 'wheel') return [...spin, ...translation];
        // Of the two transverse rows only one lies in the XY plane.
        const transverse = translation.slice(0, 2).find((r) => Math.abs(r.linear[2]!) < 0.5)!;
        const travel = translation.slice(2);
        if (joint.type === 'wheel') return [...spin, ...travel, transverse];
        const rotation = spin[2]!;
        couplePlanarGuide(transverse, rotation);
        return [...travel, transverse, rotation];
      };
      const block = arrange(angular, linear);
      if (!block.length) ordered.addPassive(handle, a, b);
      ordered.addJoint(handle, joint, block, spring.gain, (nextA, nextB) => {
        // Read the final wrench in the moved frame. In particular, a tether
        // force acts along the new separation of its two local anchors.
        const movedMotor = driveRows(nextA, nextB);
        const nextLinear =
          movedMotor?.linear ??
          (drive && joint.pogo
            ? pogoRows(joint, nextA, nextB, dt, drive, true)
            : LINEAR_ROWS[modes.linear](joint, nextA, nextB, dt, 0, spatial, drive));
        const nextAngular =
          movedMotor?.angular ??
          ANGULAR_ROWS[modes.angular](joint, nextA, nextB, dt, 0, spatial, drive);
        linear.splice(0, linear.length, ...nextLinear);
        angular.splice(0, angular.length, ...nextAngular);
        return arrange(nextAngular, nextLinear);
      });
      rows.push(...block);
    } else if (weld && spring) {
      const moved = (body: SolverBody, id: BodyHandle) => {
        const pose = bodyPose(world, id);
        return { ...body, position: [...pose.position], rotation: [...pose.rotation] };
      };
      const rebuild = () => {
        const nextA = moved(a, joint.bodyA),
          nextB = moved(b, joint.bodyB);
        return [
          ...frameRows(joint, nextA, nextB, dt, 0, true, true),
          ...frameRows(joint, nextA, nextB, dt, 0, false, true),
        ];
      };
      (welds ??= new WeldPass()).add(
        [...angular, ...linear],
        weld,
        spring.gain,
        joint.angularSpring || joint.linearSpring ? rebuild : undefined
      );
    } else {
      if (!marker && joint.trackPin && linear.length === 3 && angular.length === 2) {
        const n = rotate(a.rotation, joint.localAxisA).map(Math.abs);
        linear[0]!.trackPinAxis = n.indexOf(Math.max(...n));
      }
      if (!marker && joint.trackIdler !== undefined) {
        const idler =
          joint.trackIdler === true
            ? joint.type === 'hinge'
              ? joint.bodyA
              : joint.bodyB
            : joint.trackIdler;
        for (const row of linear) row.idler = idler;
        for (const row of angular) row.idler = idler;
      }
      if (
        joint.pinBushing?.band &&
        linear.length === 3 &&
        angular.length === 3 &&
        linear.every((r) => r.softness) &&
        angular.every((r) => r.softness)
      ) {
        const { stiffness, damping } = joint.pinBushing;
        const gain = damping + dt * stiffness;
        linear[0]!.web = {
          ...(sample?.rates && { entering: sample.rates.entering }),
          dt,
          stiffness: stiffness / gain,
          damping: damping / gain,
          armA: rotate(a.rotation, joint.localAnchorA),
          armB: rotate(b.rotation, joint.localAnchorB),
        };
      }
      rows.push(...linear, ...angular);
    }
    finish.push(() => {
      const parts: Partial<
        Record<
          Component,
          {
            force: number[];
            torque: number[];
          } & ShaftContributions<Map<string, number[]>>
        >
      > = {};
      const sum = (group: Row[], key: 'force' | 'torque') =>
        group.reduce(
          (total, row) => {
            const contribution = scale(
              key === 'force' ? row.linear : row.angularB,
              row.impulse / dt
            );
            if (row.component) {
              const part = (parts[row.component] ??= { force: [0, 0, 0], torque: [0, 0, 0] });
              part[key] = add(part[key], contribution);
            }
            if (
              ordered &&
              row.component === 'spring' &&
              world.dims === 2 &&
              (joint.type === 'prismatic' || joint.type === 'revolute')
            )
              return total;
            return add(total, contribution);
          },
          [0, 0, 0]
        );
      const state = joint.pogo
        ? {
            ...joint,
            pogo: {
              ...joint.pogo,
              impulse: linear[0]?.impulse ?? 0,
              velocity: pogoVelocity ?? linear[0]?.target ?? 0,
            },
          }
        : scheduled;
      const force = sum(linear, 'force');
      // The pitch point or helical row can contribute a pure couple at anchor B.
      const helical =
        joint.type === 'screw' && linear.length >= 3
          ? sub(
              scale(linear[2]!.angularB, linear[2]!.impulse / dt),
              cross(
                rotate(b.rotation, joint.localAnchorB),
                scale(linear[2]!.linear, linear[2]!.impulse / dt)
              )
            )
          : undefined;
      const torque =
        joint.transmission && linear.length
          ? sub(
              scale(linear[0]!.angularB, linear[0]!.impulse / dt),
              cross(rotate(b.rotation, joint.localAnchorB), force)
            )
          : helical
            ? add(sum(angular, 'torque'), helical)
            : sum(angular, 'torque');
      // A planetary and one or more followers may share this bearing.
      // Keep their reaction channels separate while summing the total wrench.
      let totalForce = force,
        totalTorque = torque;
      for (const { coupling, part: axis, kind, device } of reactions.get(handle) ?? []) {
        const key = joint.type === 'prismatic' ? 'force' : 'torque';
        const part = (parts[kind] ??= { force: [0, 0, 0], torque: [0, 0, 0] });
        const contribution = scale(
          key === 'force' ? axis.linear : axis.angularB,
          coupling.impulse / dt
        );
        part[key] = add(part[key], contribution);
        if (device !== undefined && kind !== 'mimic') {
          const key = shaftChannels[kind];
          // Two unilateral rows can contribute to the same gear.
          const map = (part[key] ??= new Map());
          const previous = map.get(device);
          map.set(device, previous ? add(previous, contribution) : contribution);
        }
        if (key === 'force') totalForce = add(totalForce, contribution);
        else totalTorque = add(totalTorque, contribution);
      }
      // Extract just the two unilateral impulses. Projecting the whole
      // reaction on a moving guide after integration mixes in lateral loads.
      const components =
        joint.trackIdler && joint.type === 'prismatic'
          ? {
              ...parts,
              idlerStopForce:
                linear.reduce(
                  (sum, r) =>
                    (r.lower === undefined) !== (r.upper === undefined) ? sum + r.impulse : sum,
                  0
                ) / dt,
            }
          : parts;
      if (joint.forceThreshold !== undefined || joint.torqueThreshold !== undefined) {
        thresholdSamples.push({
          joint: handle,
          bodyA: joint.bodyA,
          bodyB: joint.bodyB,
          ...(joint.forceThreshold !== undefined && { forceThreshold: joint.forceThreshold }),
          ...(joint.torqueThreshold !== undefined && { torqueThreshold: joint.torqueThreshold }),
          force: length(totalForce),
          torque: length(totalTorque),
        });
      }
      reaction(world, handle, state, totalForce, totalTorque, components, broken);
    });
  }
  welds?.compress();
  rows.push(...couplings);
  return {
    rows,
    thresholdSamples,
    // Preserve the positional solve impulse for reaction reports. The
    // second projection removes its bias from the outgoing velocities.
    ...((relaxed.length || welds) && {
      relax() {
        welds?.relax();
        for (const { row, mass } of relaxed) applyImpulse(row, -mass * rowSpeed(row));
      },
    }),
    finish: () => {
      // Compute every break threshold from the same solved loads. Only then
      // detach devices so a later bearing cannot restore a released torque.
      for (const record of finish) record();
      for (const handle of broken) removeJoint(world, handle);
    },
  };
}

/**
 * Adds the spring loads of every `spring`-mode joint to the bodies' force and
 * torque accumulators: `F = (k (l - rest) + c dl/dt)` along the anchor line,
 * pulling the anchors together when stretched.
 */
export function applySpringLoads(
  world: World,
  skipJoints?: ReadonlySet<JointHandle>
): JointThresholdSample[] {
  const { fields } = world.bodies;
  const LINEAR = BODY_FIELDS.force.components;
  const thresholdSamples: JointThresholdSample[] = [];
  for (const [handle, joint] of world.joints.byHandle) {
    if (
      joint.enabled === false ||
      skipJoints?.has(handle) ||
      world.bodies.disabled?.has(joint.bodyA) ||
      world.bodies.disabled?.has(joint.bodyB)
    )
      continue;
    // A deliberately slow motor can move below the sleep speed.
    if (
      (joint.motor && joint.motor.speed !== 0 && joint.motor.maxEffort > 0) ||
      (joint.rotary?.motor && joint.rotary.motor.speed !== 0 && joint.rotary.motor.maxEffort > 0) ||
      joint.rotary?.servo ||
      joint.rotary?.spring?.hertz ||
      (joint.axisControls && Object.values(joint.axisControls).some((c) => c.motor?.maxEffort)) ||
      joint.mover ||
      (joint.idlerRamp && joint.idlerRamp.elapsed < joint.idlerRamp.duration) ||
      joint.rotationSpring?.hertz ||
      joint.servo ||
      joint.linearDrive ||
      joint.angularDrive
    ) {
      wakeSlot(world, requireSlot(world.bodies, joint.bodyA));
      wakeSlot(world, requireSlot(world.bodies, joint.bodyB));
    }
    if (MODES.get(joint.type)!.linear !== 'spring' || joint.springModel) continue;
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
    const active = responds(world, slotA) || responds(world, slotB);
    if (n === undefined || !active) {
      if (active && (joint.forceThreshold !== undefined || joint.torqueThreshold !== undefined)) {
        thresholdSamples.push({
          joint: handle,
          bodyA: joint.bodyA,
          bodyB: joint.bodyB,
          ...(joint.forceThreshold !== undefined && { forceThreshold: joint.forceThreshold }),
          ...(joint.torqueThreshold !== undefined && { torqueThreshold: joint.torqueThreshold }),
          force: 0,
          torque: 0,
        });
      }
      reaction(world, handle, joint, [0, 0, 0], [0, 0, 0]);
      continue;
    }
    const rA = sub(pA, a.position);
    const rB = sub(pB, b.position);
    const speed = dot(n, sub(add(b.v, cross(b.w, rB)), add(a.v, cross(a.w, rA))));
    const magnitude =
      joint.stiffness * (length(sub(pB, pA)) - joint.restLength) + joint.damping * speed;
    const force = scale(n, magnitude);
    if (joint.forceThreshold !== undefined || joint.torqueThreshold !== undefined) {
      thresholdSamples.push({
        joint: handle,
        bodyA: joint.bodyA,
        bodyB: joint.bodyB,
        ...(joint.forceThreshold !== undefined && { forceThreshold: joint.forceThreshold }),
        ...(joint.torqueThreshold !== undefined && { torqueThreshold: joint.torqueThreshold }),
        force: Math.abs(magnitude),
        torque: 0,
      });
    }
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
  return thresholdSamples;
}

/** Joint links as body pairs, for waking: a moving body wakes the bodies jointed to it. */
export const jointLinks = (world: World) => {
  const links = [...world.joints.byHandle.values()]
    .filter(
      (j) =>
        j.enabled !== false &&
        j.type !== 'filter' &&
        !world.bodies.disabled?.has(j.bodyA) &&
        !world.bodies.disabled?.has(j.bodyB)
    )
    .flatMap((joint) => {
      const { bodyA, bodyB } = joint;
      const pairs = [{ bodyA, bodyB }];
      const source = activeSource(world, joint);
      if (source && joint.mimic!.multiplier !== 0)
        for (const a of [bodyA, bodyB])
          for (const b of [source.bodyA, source.bodyB])
            if (a !== b) pairs.push({ bodyA: a, bodyB: b });
      return pairs;
    });
  for (const p of shaftDevices(world)) {
    const bodies = [
      ...new Set(shaftJoints(world, p).flatMap(({ joint }) => [joint.bodyA, joint.bodyB])),
    ];
    for (const [i, bodyA] of bodies.entries())
      for (const bodyB of bodies.slice(i + 1)) links.push({ bodyA, bodyB });
  }
  return links;
};
