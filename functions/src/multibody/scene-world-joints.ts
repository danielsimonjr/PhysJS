/**
 * Bridge ordinary `world.joints` attached to mapped multibody link proxies into
 * the tangent-space multibody contact/constraint solver (`solveLinkContacts`).
 */
import {
  BODY_TYPES,
  JOINT_TYPES,
  JointAxesMask,
  SOLVER_DEFAULTS,
  type BodyHandle,
  type JointAxisMotor,
  type JointHandle,
  type JointRecord,
  type JointTypeRecord,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose } from '../collision/pose';
import { add, AXES, cross, dot, length, scale, sub, unit } from '../collision/vector';
import { wakeSlot } from '../dynamics/sleep';
import { tangents, type SolverBody } from '../dynamics/solver';
import { angularAxes, axisGeometry, linearAxes } from '../joints/axes';
import { hingeAngle, rotate, rotationError, sphereCoordinates } from '../joints/coordinates';
import { removeJoint } from '../joints/joints';
import { alignment } from '../joints/pin-bushing';
import { requireSlot } from '../world/handles';
import { wrenchRow, type ContactLink, type LinkRow } from './contact';
import type { MotionPhase } from './step';

const MODES = new Map<string, JointTypeRecord>(JOINT_TYPES.map((row) => [row.name, row]));

const SUPPORTED_BRIDGE_TYPES = new Set(['fixed', 'hinge', 'spherical', 'distance', 'rope']);
const RIGID_ONLY_BRIDGE_OPTIONS = [
  'forceThreshold',
  'torqueThreshold',
  'constraintDampingRatio',
  'constraintHertz',
] as const;

type Component = 'motor' | 'spring';

/** A mapped-link joint constraint with a target, compliance, and impulse bounds. */
export interface BridgeJointRow {
  readonly row: LinkRow;
  readonly target: number;
  readonly compliance: number;
  readonly lower: number;
  readonly upper: number;
  readonly isAngular: boolean;
  readonly component?: Component;
}

/** Collect and validate enabled world joints touching any mapped multibody link. */
export function collectBridgeJoints(
  world: World,
  links: ReadonlyMap<BodyHandle, ContactLink>
): Map<JointHandle, JointRecord> {
  const bridge = new Map<JointHandle, JointRecord>();
  for (const [handle, joint] of world.joints.byHandle) {
    if (!links.has(joint.bodyA) && !links.has(joint.bodyB)) continue;
    if (joint.enabled === false) continue;
    if (world.bodies.disabled?.has(joint.bodyA) || world.bodies.disabled?.has(joint.bodyB))
      continue;
    if (
      !SUPPORTED_BRIDGE_TYPES.has(joint.type) ||
      joint.mimic ||
      joint.pinBushing ||
      joint.bushing ||
      joint.travelStops ||
      joint.trackPin ||
      joint.trackIdler !== undefined ||
      joint.idlerRamp
    ) {
      throw new RangeError(
        `world joint type '${joint.type}' with rigid-only features cannot attach to a mapped link`
      );
    }
    for (const option of RIGID_ONLY_BRIDGE_OPTIONS) {
      if (joint[option] !== undefined) {
        throw new RangeError(`world joint option '${option}' is unsupported on a mapped link`);
      }
    }
    bridge.set(handle, joint);
  }
  if (bridge.size) {
    const checkPorts = (
      devices?: ReadonlyMap<string, { readonly ports: readonly (JointHandle | false)[] }>
    ) => {
      if (!devices) return;
      for (const dev of devices.values()) {
        for (const port of dev.ports) {
          if (port !== false && bridge.has(port))
            throw new RangeError('cannot attach a rigid shaft coupling to a mapped link joint');
        }
      }
    };
    checkPorts(world.joints.clutches);
    checkPorts(world.joints.planetaries);
    checkPorts(world.joints.torqueConverters);
    checkPorts(world.joints.shaftEngines);
    checkPorts(world.joints.shaftGearboxes);
    for (const other of world.joints.byHandle.values()) {
      if (other.enabled !== false && other.mimic && bridge.has(other.mimic.joint)) {
        throw new RangeError('cannot attach a mimic source joint to a mapped link');
      }
    }
  }
  return bridge;
}

/** Wake sleeping dynamic rigid bodies attached to mapped links via bridge joints
 * and keep sleep timers reset on actively driven bodies. */
export function wakeLinkJoints(
  world: World,
  links: ReadonlyMap<BodyHandle, ContactLink>,
  bridgeJoints: ReadonlyMap<JointHandle, JointRecord>
): void {
  const { fields, typeIndex } = world.bodies;
  for (const joint of bridgeJoints.values()) {
    const linkA = links.get(joint.bodyA);
    const linkB = links.get(joint.bodyB);
    for (const [handle, otherLink] of [
      [joint.bodyA, linkB],
      [joint.bodyB, linkA],
    ] as const) {
      if (links.has(handle)) continue;
      const slot = requireSlot(world.bodies, handle);
      if (!BODY_TYPES[typeIndex[slot]!]!.dynamic) continue;
      const linkMoving = otherLink?.mechanism.state.velocity.some((v) => Math.abs(v) > 1e-12);
      const driven =
        !!(joint.motor && joint.motor.maxEffort > 0) ||
        !!joint.servo ||
        !!joint.axisSpring?.hertz ||
        !!joint.linearSpring?.hertz ||
        !!joint.angularSpring?.hertz ||
        !!joint.rotationSpring?.hertz ||
        !!joint.linearDrive ||
        !!joint.angularDrive ||
        !!(joint.axisControls && Object.values(joint.axisControls).some((c) => c.motor?.maxEffort));
      if (driven || (fields.asleep[slot] && linkMoving)) wakeSlot(world, slot);
    }
  }
}

function poseOf(
  world: World,
  links: ReadonlyMap<BodyHandle, ContactLink>,
  handle: BodyHandle
): { readonly position: number[]; readonly rotation: number[] } {
  const link = links.get(handle);
  if (link) {
    const frame = link.mechanism.frames[link.index]!;
    return { position: [...frame.position], rotation: [...frame.rotation] };
  }
  const pose = bodyPose(world, handle);
  return { position: [...pose.position], rotation: [...pose.rotation] };
}

function rotationVector(q: readonly number[]): number[] {
  const sign = q[0]! < 0 ? -2 : 2;
  return [q[1]! * sign, q[2]! * sign, q[3]! * sign];
}

const stopSpeed = (gap: number, dt: number, correction: number) =>
  (gap * (gap < 0 ? correction : 1)) / dt;

function frequencyGains(
  spring: { readonly hertz: number; readonly dampingRatio: number },
  dt: number
) {
  const theta = 2 * Math.PI * (dt * spring.hertz);
  const gain = theta * (theta + 2 * spring.dampingRatio);
  const bias = theta === 0 ? 0 : 1 / (1 + 2 * (spring.dampingRatio / theta));
  return { gain, bias };
}

/** Compile all bridge joints into tangent-space rows and a post-solve reaction/breakage committer. */
export function compileBridgeJoints(
  world: World,
  links: ReadonlyMap<BodyHandle, ContactLink>,
  bridgeJoints: ReadonlyMap<JointHandle, JointRecord>,
  dt: number,
  bodies?: ReadonlyMap<number, SolverBody>,
  phase: MotionPhase = 'linear'
): { readonly rows: BridgeJointRow[]; readonly commit: () => void } {
  const correction =
    phase === 'impact'
      ? 0
      : (world.solver.options?.jointBaumgarte ?? SOLVER_DEFAULTS.jointBaumgarte);
  const allRows: BridgeJointRow[] = [];
  const entries: {
    readonly handle: JointHandle;
    readonly joint: JointRecord;
    readonly rows: BridgeJointRow[];
    readonly poseB: { readonly position: number[]; readonly rotation: number[] };
  }[] = [];

  for (const [handle, joint] of bridgeJoints) {
    const modes = MODES.get(joint.type)!;
    const poseA = poseOf(world, links, joint.bodyA);
    const poseB = poseOf(world, links, joint.bodyB);
    const rA = rotate(poseA.rotation, joint.localAnchorA);
    const rB = rotate(poseB.rotation, joint.localAnchorB);
    const pA = add(poseA.position, rA);
    const pB = add(poseB.position, rB);
    const jointRows: BridgeJointRow[] = [];

    const makeLinear = (dir: readonly number[], armA = rA, armB = rB) =>
      wrenchRow(
        world,
        links,
        joint.bodyA,
        joint.bodyB,
        dir,
        cross(armA, dir),
        cross(armB, dir),
        bodies
      );

    const makePoint = (dir: readonly number[], point: readonly number[]) =>
      makeLinear(dir, sub(point, poseA.position), sub(point, poseB.position));

    const makeAngular = (axis: readonly number[]) =>
      wrenchRow(world, links, joint.bodyA, joint.bodyB, [0, 0, 0], axis, axis, bodies);

    const push = (
      row: LinkRow,
      target: number,
      compliance = 0,
      lower = -Infinity,
      upper = Infinity,
      isAngular = false,
      component?: Component
    ) => {
      if (row.inverse + compliance <= 1e-15) return;
      const item: BridgeJointRow = {
        row,
        target,
        compliance,
        lower,
        upper,
        isAngular,
        ...(component !== undefined ? { component } : {}),
      };
      jointRows.push(item);
      allRows.push(item);
    };

    const pushFrequency = (
      spring: { readonly hertz: number; readonly dampingRatio: number },
      error: number,
      row: LinkRow,
      isAngular: boolean,
      lower = -Infinity,
      upper = Infinity
    ) => {
      if (!spring.hertz || row.inverse <= 1e-15) return;
      const { gain, bias } = frequencyGains(spring, dt);
      const compliance = row.inverse / gain;
      if (!Number.isFinite(compliance)) return;
      push(row, (-bias * error) / dt, compliance, lower, upper, isAngular, 'spring');
    };

    const pushSuspension = (
      stiffness: number,
      damping: number,
      restLength: number,
      coordinate: number,
      row: LinkRow,
      isAngular: boolean,
      lower = -Infinity,
      upper = Infinity,
      component: Component = 'spring'
    ) => {
      const gain = damping + dt * stiffness;
      if (gain <= 0 || row.inverse <= 1e-15) return;
      const compliance = 1 / (dt * gain);
      if (!Number.isFinite(compliance)) return;
      const target = (stiffness / gain) * (restLength - coordinate);
      push(row, target, compliance, lower, upper, isAngular, component);
    };

    const pushCoordinate = (coordinate: number, make: () => LinkRow, isAngular: boolean) => {
      const spring = joint.axisSpring;
      if (spring) {
        let error = coordinate - (joint.type === 'distance' ? joint.restLength : spring.target);
        if (modes.drive === 'angular' && !joint.limits && joint.unwrappedAngle === undefined)
          error = Math.atan2(Math.sin(error), Math.cos(error));
        pushFrequency(
          spring,
          error,
          make(),
          isAngular,
          spring.lower === undefined ? -Infinity : dt * spring.lower,
          spring.upper === undefined ? Infinity : dt * spring.upper
        );
      }
      if (joint.servo) {
        const cap = dt * joint.servo.maxEffort;
        pushSuspension(
          joint.servo.stiffness,
          joint.servo.damping,
          joint.servo.target,
          coordinate,
          make(),
          isAngular,
          -cap,
          cap,
          'motor'
        );
      } else if (joint.motor) {
        const cap = dt * joint.motor.maxEffort;
        push(make(), joint.motor.speed, 0, -cap, cap, isAngular, 'motor');
      }
      if (joint.limits) {
        const [lo, hi] = joint.limits;
        push(make(), -stopSpeed(coordinate - lo, dt, correction), 0, 0, Infinity, isAngular);
        push(make(), stopSpeed(hi - coordinate, dt, correction), 0, -Infinity, 0, isAngular);
      }
    };

    const pushBudgeted = (
      items: {
        readonly row: LinkRow;
        readonly target: number;
        readonly compliance: number;
      }[],
      cap: number,
      isAngular: boolean,
      component: Component
    ) => {
      if (!items.length) return;
      if (!Number.isFinite(cap)) {
        for (const item of items) {
          push(item.row, item.target, item.compliance, -Infinity, Infinity, isAngular, component);
        }
        return;
      }
      const requests = items.map((item) => {
        const denom = item.row.inverse + item.compliance;
        return denom > 1e-15 ? Math.abs((item.target - item.row.speed()) / denom) : 0;
      });
      const total = Math.hypot(...requests);
      items.forEach((item, i) => {
        const bound = cap * (total > 0 ? requests[i]! / total : 1 / Math.sqrt(items.length));
        push(item.row, item.target, item.compliance, -bound, bound, isAngular, component);
      });
    };

    const pushFrame = (angular: boolean, locked: boolean) => {
      const spring = angular ? (joint.angularSpring ?? joint.rotationSpring) : joint.linearSpring;
      const drive = angular ? joint.angularDrive : joint.linearDrive;
      if (!locked && !spring && !drive) return;
      let error: number[];
      if (!spring && !locked) {
        error = [0, 0, 0];
      } else if (angular) {
        const qErr = rotationError(joint, poseA, poseB, joint.rotationSpring?.target);
        const vec = rotationVector(qErr);
        if (spring === joint.rotationSpring && spring?.hertz) {
          const size = length(vec);
          const factor = size > 1e-12 ? (2 * Math.atan2(size / 2, Math.abs(qErr[0]!))) / size : 1;
          error = scale(vec, factor);
        } else {
          error = vec;
        }
      } else {
        error = sub(pB, pA);
      }
      const axisIndices = world.dims === 2 ? (angular ? [2] : [0, 1]) : [0, 1, 2];
      const springItems: {
        readonly row: LinkRow;
        readonly target: number;
        readonly compliance: number;
      }[] = [];
      const driveItems: {
        readonly row: LinkRow;
        readonly target: number;
        readonly compliance: number;
      }[] = [];
      for (const k of axisIndices) {
        const axis = AXES[k]!;
        if (spring?.hertz) {
          const row = angular ? makeAngular(axis) : makeLinear(axis);
          if (row.inverse > 1e-15) {
            const { gain, bias } = frequencyGains(spring, dt);
            const compliance = row.inverse / gain;
            if (Number.isFinite(compliance)) {
              springItems.push({ row, target: (-bias * error[k]!) / dt, compliance });
            }
          }
        } else if (locked) {
          const target = (-correction * error[k]!) / dt;
          push(
            angular ? makeAngular(axis) : makeLinear(axis),
            target,
            0,
            -Infinity,
            Infinity,
            angular
          );
        }
        if (drive) {
          const row = angular ? makeAngular(axis) : makeLinear(axis);
          if (row.inverse > 1e-15) {
            driveItems.push({ row, target: drive.velocity[k]!, compliance: 0 });
          }
        }
      }
      if (springItems.length && spring) {
        const cap = 'cap' in spring && spring.cap !== undefined ? dt * spring.cap : Infinity;
        pushBudgeted(springItems, cap, angular, 'spring');
      }
      if (driveItems.length && drive) {
        pushBudgeted(driveItems, dt * drive.cap, angular, 'motor');
      }
    };

    const pushAxisMotor = (
      motor: JointAxisMotor,
      row: LinkRow,
      position: number,
      angular: boolean,
      wrap: boolean
    ) => {
      if (row.inverse <= 1e-15 || !motor.maxEffort) return;
      const k = motor.stiffness ?? 0;
      const gain = (motor.damping ?? 0) + dt * k;
      let error = (motor.target ?? 0) - position;
      if (wrap) error = Math.atan2(Math.sin(error), Math.cos(error));
      const target = (motor.speed ?? 0) + (gain ? (k / gain) * error : 0);
      const effMass = 1 / row.inverse;
      const scaleMass = motor.model === 'acceleration' ? effMass : 1;
      const compliance = gain ? 1 / (dt * gain * scaleMass) : 0;
      if (!Number.isFinite(compliance)) return;
      const angLen = angular ? length(row.angularB) : 1;
      const cap = (dt * motor.maxEffort) / (angLen > 0 ? angLen : 1);
      push(row, target, compliance, -cap, cap, angular, 'motor');
    };

    const pushGenericAxes = (angular: boolean) => {
      const mask = joint.lockedAxes ?? 0;
      if (!angular && (mask & 7) === 7) {
        pushFrame(false, true);
        return;
      }
      for (const name of angular ? angularAxes : linearAxes) {
        const locked = (mask & JointAxesMask[name]) !== 0;
        const control = joint.axisControls?.[name];
        if (!locked && !control) continue;
        const { direction, position, point } = axisGeometry(joint, poseA, poseB, name);
        const continuous = name === joint.continuousAxis;
        if (continuous && !length(direction)) continue;
        let recovery = correction;
        if (continuous && (locked || control?.limits)) {
          const bounds = control?.limits;
          const err = bounds
            ? Math.max(0, bounds[0]! - position, position - bounds[1]!)
            : Math.abs(position);
          if (err > 0) recovery = Math.min(correction, Math.PI / (2 * err));
        }
        const makeRow = () => (point ? makePoint(direction, point) : makeAngular(direction));
        if (locked) {
          push(makeRow(), (-recovery * position) / dt, 0, -Infinity, Infinity, angular);
        } else if (control) {
          const wrap = angular && !control.limits && !continuous;
          if (control.motor) pushAxisMotor(control.motor, makeRow(), position, angular, wrap);
          if (control.limits) {
            const lo = Number(control.limits[0]!);
            const hi = Number(control.limits[1]!);
            push(makeRow(), -stopSpeed(position - lo, dt, recovery), 0, 0, Infinity, angular);
            push(makeRow(), stopSpeed(hi - position, dt, recovery), 0, -Infinity, 0, angular);
          }
        }
      }
    };

    // Linear rows (fixed/hinge/spherical locked, distance, rope)
    if (modes.linear === 'locked') {
      pushFrame(false, true);
    } else if (modes.linear === 'distance' || modes.linear === 'rope') {
      const offset = sub(pB, pA);
      const dist = length(offset);
      const driven = joint.motor || joint.servo || joint.axisSpring || joint.limits;
      const elastic = modes.linear === 'rope' && joint.stiffness > 0;
      if (!driven && !elastic && joint.restLength === 0) {
        pushFrame(false, true);
      } else {
        const normal = unit(offset) ?? [1, 0, 0];
        const makeRadial = () => makeLinear(normal);
        if (modes.linear === 'rope') {
          const gap = joint.restLength - dist;
          if (elastic) {
            const row = makeRadial();
            const gain = joint.damping + dt * joint.stiffness;
            if (gain > 0 && row.inverse > 1e-15) {
              const compliance = 1 / (dt * gain);
              const target =
                gap > 0 ? gap / dt : (joint.stiffness / gain) * (joint.restLength - dist);
              push(row, target, compliance, -Infinity, 0, false, 'spring');
            }
          } else {
            push(makeRadial(), stopSpeed(gap, dt, correction), 0, -Infinity, 0, false);
          }
        } else if (driven) {
          pushCoordinate(dist, makeRadial, false);
        } else {
          const gap = joint.restLength - dist;
          push(makeRadial(), (correction * gap) / dt, 0, -Infinity, Infinity, false);
        }
      }
    }

    // Angular rows (fixed, hinge, spherical)
    if (modes.angular === 'locked') {
      pushFrame(true, true);
    } else if (modes.angular === 'hinge') {
      const axisA = rotate(poseA.rotation, joint.localAxisA);
      const axisB = rotate(poseB.rotation, joint.localAxisB);
      if (world.dims === 3) {
        const err = alignment(axisA, axisB);
        for (const t of tangents(axisA)) {
          push(makeAngular(t), (-correction * dot(err, t)) / dt, 0, -Infinity, Infinity, true);
        }
      }
      if (
        modes.drive === 'angular' &&
        (joint.motor || joint.limits || joint.servo || joint.axisSpring)
      ) {
        const angle =
          joint.limits || joint.servo || joint.axisSpring
            ? hingeAngle(joint, poseA, poseB, axisA)
            : 0;
        pushCoordinate(angle, () => makeAngular(axisA), true);
      }
    } else if (modes.angular === 'spherical') {
      pushFrame(true, false);
      if (joint.axisControls) pushGenericAxes(true);
      if (world.dims === 3 && (joint.twistLimits || joint.coneAngle !== undefined)) {
        const { axisA, axisB, swing, cosine, coneAngle, twistAngle } = sphereCoordinates(
          joint,
          poseA,
          poseB
        );
        if (joint.twistLimits && cosine > -1 + 1e-10) {
          const jac = scale(add(axisA, axisB), 1 / (1 + cosine));
          const [lo, hi] = joint.twistLimits;
          push(makeAngular(jac), -stopSpeed(twistAngle - lo, dt, correction), 0, 0, Infinity, true);
          push(makeAngular(jac), stopSpeed(hi - twistAngle, dt, correction), 0, -Infinity, 0, true);
        }
        if (joint.coneAngle === 0) {
          const err = alignment(axisA, axisB);
          for (const t of tangents(axisA))
            push(makeAngular(t), (-correction * dot(err, t)) / dt, 0, -Infinity, Infinity, true);
        } else if (joint.coneAngle !== undefined && joint.coneAngle < Math.PI) {
          const dir = unit(swing, 1e-10) ?? tangents(axisA)[0]!;
          push(
            makeAngular(dir),
            stopSpeed(joint.coneAngle - coneAngle, dt, correction),
            0,
            -Infinity,
            0,
            true
          );
        }
      }
    }

    entries.push({ handle, joint, rows: jointRows, poseB });
  }

  const commit = () => {
    const broken: JointHandle[] = [];
    for (const { handle, joint, rows, poseB } of entries) {
      let force = [0, 0, 0];
      let torque = [0, 0, 0];
      const parts: Partial<Record<Component, { force: number[]; torque: number[] }>> = {};
      for (const jr of rows) {
        const imp = jr.row.impulse / dt;
        const contrib = scale(jr.isAngular ? jr.row.angularB : jr.row.direction, imp);
        if (jr.isAngular) torque = add(torque, contrib);
        else force = add(force, contrib);
        if (jr.component) {
          const part = (parts[jr.component] ??= { force: [0, 0, 0], torque: [0, 0, 0] });
          if (jr.isAngular) part.torque = add(part.torque, contrib);
          else part.force = add(part.force, contrib);
        }
      }
      if (joint.transmission && rows.length) {
        torque = sub(
          scale(rows[0]!.row.angularB, rows[0]!.row.impulse / dt),
          cross(rotate(poseB.rotation, joint.localAnchorB), force)
        );
      }
      if (
        (joint.breakForce !== undefined && length(force) > joint.breakForce) ||
        (joint.breakTorque !== undefined && length(torque) > joint.breakTorque)
      ) {
        broken.push(handle);
        continue;
      }
      world.joints.byHandle.set(handle, {
        ...joint,
        reaction: { force, torque, ...parts },
      });
    }
    for (const handle of broken) removeJoint(world, handle);
  };

  return { rows: allRows, commit };
}
