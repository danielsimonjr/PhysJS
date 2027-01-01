/** Unsprung carriers and suspension readback for the four-wheel driveline. */
import {
  JointAxesMask,
  type BodyHandle,
  type JointHandle,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { add, dot, length, scale, sub, unit } from './collision/vector';
import {
  checkedTrailingArm,
  checkTrailingArm,
  mountTrailingArm,
  trailingState,
  type VehicleTrailingArm,
  type VehicleTrailingArmOptions,
  type VehicleTrailingArmState,
} from './vehicle-trailing';
import {
  checkedLeafAxle,
  checkLeafAxle,
  mountLeafAxle,
  leafAxleState,
  type VehicleLeafAxle,
  type VehicleLeafAxleOptions,
  type VehicleLeafAxleState,
} from './vehicle-leaf';
import {
  checkedThreeLinkAxle,
  checkThreeLinkAxle,
  mountThreeLinkAxle,
  threeLinkAxleState,
  type VehicleThreeLinkAxle,
  type VehicleThreeLinkAxleOptions,
  type VehicleThreeLinkAxleState,
} from './vehicle-three-link';
import {
  checkedMacPherson,
  checkMacPherson,
  mountMacPherson,
  macPhersonState,
  type VehicleMacPherson,
  type VehicleMacPhersonOptions,
  type VehicleMacPhersonState,
} from './vehicle-macpherson';
import { columnBodies } from './vehicle-column';
import { fields, scalar } from './continuum/common';
import { PendingLoads, requireEnabledChassis } from './dynamics/pending-loads';
import { velocityAtPoint } from './dynamics/actions';
import {
  addJoint,
  getJoint,
  getJointAxisCoordinate,
  getJointCoordinate,
  getJointReaction,
  setJointServo,
} from './joints/joints';
import {
  checkedWishbone,
  checkWishbone,
  mountWishbone,
  wishboneState,
  type VehicleWishboneOptions,
  type VehicleWishbone,
  type VehicleWishboneState,
} from './vehicle-wishbone';
import {
  barState,
  checkedAxles,
  checkAxles,
  mountAxles,
  shockState,
  type VehicleAntiRollArm,
  type VehicleAntiRollOptions,
  type VehicleAxles,
  type VehicleAntiRollState,
  type VehicleShockOptions,
  type VehicleShockState,
} from './vehicle-axle';
import {
  checkSteering,
  checkedSteering,
  commandRack,
  knucklePose,
  mountSteering,
  rackTravel,
  steeringState,
  type VehicleSteeringOptions,
  type VehicleSteeringRack,
  type VehicleSteeringState,
  type VehicleTieRod,
} from './vehicle-steering';
import type { Vehicle, VehicleOptions } from './vehicle';
import type { ResolvedVehicleAxle } from './vehicle-multi-axle';
import { checkRockerBogie, detachRockerBogie, setRockerBogieEnabled } from './vehicle-rocker-bogie';
import {
  addBody,
  getAngularVelocity,
  getBodyType,
  getLinearVelocity,
  getMass,
  getPosition,
  isBodyEnabled,
  removeBody,
  setBodyEnabled,
} from './world/bodies';
import { restore, snapshot } from './world/snapshot';
import { readValue } from './world/validate';
import {
  attachStops,
  checkedStops,
  stopState,
  type VehicleSuspensionStops,
  type VehicleStopState,
} from './vehicle-stops';

/** One sprung carrier per wheel. The chassis mass excludes carriers and any arms. */
export interface VehicleSuspensionOptions {
  /** Mass per carrier including the wheel and upright, kg. */
  readonly unsprungMass: number;
  /** Carrier principal moments about the chassis axes in kg m². Wheel spin remains separate. */
  readonly inertia: readonly number[];
  /** Normal tyre damping in N s/m, separate from the suspension damper. Defaults to zero. */
  readonly tireDamping?: number;
  /** Initial distance below the mount in m. Defaults to restLength. */
  readonly initialLength?: number;
  /** Minimum and maximum strut length in m. Defaults to [0, restLength]. */
  readonly limits?: readonly number[];
  /** Passive bump and rebound buffers evaluated on the projected strut length. */
  readonly stops?: VehicleSuspensionStops;
  /** Two physical control arms and an upright in place of a sliding guide. */
  readonly wishbone?: VehicleWishboneOptions;
  /** Replace the front suspension with telescoping struts. Requires steering. */
  readonly frontMacPherson?: VehicleMacPhersonOptions;
  /** Replace rear guides or rear wishbones and shocks with two independent swept arms and their own coilovers. */
  readonly rearTrailingArm?: VehicleTrailingArmOptions;
  /** A rigid rear tube carried by two lower rods and a hinged triangular upper arm. */
  readonly rearThreeLinkAxle?: VehicleThreeLinkAxleOptions;
  /** Couple both rear carriers on a single sprung beam. Select at most one rear override. */
  readonly rearLeafAxle?: VehicleLeafAxleOptions;
  /** Replace the guided spring by an axial spring-damper between two physical eyes. */
  readonly shock?: VehicleShockOptions;
  /** Independent settings for the front and rear torsion bars. */
  readonly antiRoll?: VehicleAxles<VehicleAntiRollOptions>;
  /** Front rack and tie rods, replacing prescribed steering on physical uprights. */
  readonly steering?: VehicleSteeringOptions;
}

/** Live rigid-body and joint handles, owned by the world. */
export interface VehicleStrut {
  readonly body: BodyHandle;
  readonly joint: JointHandle;
  readonly wishbone?: VehicleWishbone;
  readonly frontStrut?: VehicleMacPherson;
  readonly trailingArm?: VehicleTrailingArm;
  readonly leafAxle?: VehicleLeafAxle;
  readonly threeLinkAxle?: VehicleThreeLinkAxle;
  /** Optional axial spring-damper joint, separate from the travel guide. */
  readonly shock?: JointHandle;
  readonly antiRoll?: VehicleAntiRollArm;
  /** Front upright connection to a physical steering rack. */
  readonly tieRod?: VehicleTieRod;
}

/** Geometry now and reaction on the carrier from the last rigid solve. */
export interface VehicleSuspensionState extends VehicleStrut {
  readonly center: readonly number[];
  readonly velocity: readonly number[];
  /** Strut length (m) and signed extension rate (m/s). */
  readonly length: number;
  readonly speed: number;
  /** Guided spring target (or nominal travel reference with a shock) minus hub length, m. */
  readonly compression: number;
  /** Spring plus damper thrust along its own axis, positive in compression (N). */
  readonly springForce: number;
  /** End-stop force along the guide, positive away from chassis (N). */
  readonly stopForce: number;
  /** Compliant part of the guide stop force, if configured. */
  readonly stops?: VehicleStopState;
  /** Total suspension force on the carrier, including direct pickups, in world axes (N). */
  readonly force: readonly number[];
  /** Link deflections and loads for an optional double-wishbone assembly. */
  readonly linkage?: VehicleWishboneState;
  readonly macPherson?: VehicleMacPhersonState;
  /** Rear arm motion, alignment and reactions at both attachments. */
  readonly trailing?: VehicleTrailingArmState;
  /** Shared axle motion, guide reactions and this hub attachment. */
  readonly leaf?: VehicleLeafAxleState;
  /** Three-link rear tube motion, bearing alignment and link reactions. */
  readonly threeLink?: VehicleThreeLinkAxleState;
  /** Offset spring-damper kinematics and reaction, if configured. */
  readonly damper?: VehicleShockState;
}

export function checkedSuspension(
  input: VehicleSuspensionOptions,
  restLength: number,
  track: number
) {
  fields('vehicle suspension', input, [
    'unsprungMass',
    'inertia',
    'tireDamping',
    'initialLength',
    'limits',
    'stops',
    'wishbone',
    'frontMacPherson',
    'rearTrailingArm',
    'rearLeafAxle',
    'rearThreeLinkAxle',
    'shock',
    'antiRoll',
    'steering',
  ]);
  if (
    [input.rearTrailingArm, input.rearLeafAxle, input.rearThreeLinkAxle].filter(
      (s) => s !== undefined
    ).length > 1
  )
    throw new RangeError('choose either rear trailing arms, a leaf axle or a three-link axle');
  if (input.frontMacPherson !== undefined && !input.steering)
    throw new RangeError('front MacPherson struts require a physical steering rack');
  const inertia = Object.freeze(
    readValue('carrier inertia', input.inertia, { components: 3, rule: 'positive' })
  );
  const limits = Object.freeze(
    readValue('strut limits', input.limits === undefined ? [0, restLength] : input.limits, {
      components: 2,
      rule: 'nonNegative',
    })
  );
  const initialLength = scalar(
    'strut length',
    input.initialLength === undefined ? restLength : input.initialLength,
    'nonNegative'
  );
  if (limits[0]! >= limits[1]! || initialLength < limits[0]! || initialLength > limits[1]!)
    throw new RangeError('initial strut length must be inside increasing limits');
  return Object.freeze({
    unsprungMass: scalar('unsprung mass', input.unsprungMass),
    tireDamping: scalar(
      'tire damping',
      input.tireDamping === undefined ? 0 : input.tireDamping,
      'nonNegative'
    ),
    inertia,
    initialLength,
    limits,
    ...(input.stops !== undefined && { stops: checkedStops(input.stops, limits) }),
    ...(input.wishbone !== undefined && { wishbone: checkedWishbone(input.wishbone) }),
    ...(input.rearTrailingArm !== undefined && {
      rearTrailingArm: checkedTrailingArm(input.rearTrailingArm),
    }),
    ...(input.rearLeafAxle !== undefined && {
      rearLeafAxle: checkedLeafAxle(input.rearLeafAxle, track, initialLength),
    }),
    ...(input.rearThreeLinkAxle !== undefined && {
      rearThreeLinkAxle: checkedThreeLinkAxle(input.rearThreeLinkAxle, track, initialLength),
    }),
    ...(input.frontMacPherson !== undefined && {
      frontMacPherson: checkedMacPherson(input.frontMacPherson),
    }),
    ...checkedAxles(input),
    ...(input.steering !== undefined && { steering: checkedSteering(input.steering) }),
  });
}

const cylinderMask =
  JointAxesMask.LinY | JointAxesMask.LinZ | JointAxesMask.AngY | JointAxesMask.AngZ;

export function mountStruts(
  world: World,
  chassis: BodyHandle,
  o: VehicleOptions,
  s: ReturnType<typeof checkedSuspension>,
  resolvedAxles?: readonly ResolvedVehicleAxle[]
): { struts: readonly VehicleStrut[]; rack?: VehicleSteeringRack } {
  const axleCount = resolvedAxles?.length ?? 2;
  if (
    axleCount !== 2 &&
    (s.steering ||
      s.frontMacPherson ||
      s.rearTrailingArm ||
      s.rearLeafAxle ||
      s.rearThreeLinkAxle ||
      s.antiRoll ||
      s.shock)
  )
    throw new RangeError('2-axle linkage suspension requires exactly two axles');
  const travel = s.steering ? rackTravel(s.steering, o, s.frontMacPherson) : 0;
  const pose = bodyPose(world, chassis);
  const axis = directionToWorld(pose, [0, -1, 0]);
  const angularVelocity = getAngularVelocity(world, chassis);
  const enabled = isBodyEnabled(world, chassis);
  const saved = snapshot(world);
  try {
    const beam = s.rearLeafAxle
      ? mountLeafAxle(world, chassis, pose, o, s.initialLength, s.rearLeafAxle)
      : s.rearThreeLinkAxle
        ? mountThreeLinkAxle(world, chassis, pose, o, s.initialLength, s.rearThreeLinkAxle)
        : undefined;
    const struts: VehicleStrut[] = Array.from({ length: axleCount * 2 }, (_, i) => {
      const axle = resolvedAxles?.[Math.floor(i / 2)];
      const track = axle?.track ?? o.track;
      const anchorY = axle?.anchorY ?? o.anchorY;
      const restLength = axle?.restLength ?? o.restLength;
      const stiffness = axle?.stiffness ?? o.stiffness;
      const damping = axle?.damping ?? o.damping;
      const x = ((i % 2 === 0 ? -1 : 1) * track) / 2,
        z = axle ? axle.z : ((i < 2 ? 1 : -1) * o.wheelbase) / 2;
      const localHub = [x, anchorY - s.initialLength, z];
      const knuckle =
        i < 2 && s.steering ? knucklePose(pose, localHub, s.steering, Math.sign(x)) : undefined;
      const position = pointToWorld(pose, localHub);
      const body = addBody(world, {
        type: 'dynamic',
        mass: s.unsprungMass,
        inertia: s.inertia,
        position,
        rotation: knuckle?.rotation ?? pose.rotation,
        enabled,
        linearVelocity: velocityAtPoint(world, chassis, position),
        angularVelocity,
      });
      const rear = i >= 2 && !!(s.rearTrailingArm || beam);
      const frontStrut = i < 2 ? s.frontMacPherson : undefined;
      if (rear || s.wishbone || knuckle) {
        // Arm and beam linkages locate their own uprights. A guided
        // knuckle instead rotates and slides along its kingpin.
        const pivot = knuckle?.pivot ?? localHub;
        const guide = rear || frontStrut || s.wishbone ? localHub : pivot;
        const lockedAxes =
          rear || frontStrut || (s.wishbone && knuckle)
            ? 0
            : s.wishbone
              ? JointAxesMask.AngX
              : cylinderMask;
        const joint = addJoint(world, {
          type: 'generic',
          bodyA: chassis,
          bodyB: body,
          axis,
          secondaryAxis: directionToWorld(pose, [0, 0, 1]),
          anchorA: pointToWorld(pose, [guide[0]!, anchorY, guide[2]!]),
          anchorB: pointToWorld(pose, guide),
          lockedAxes,
          axisControls: {
            LinX: {
              limits: s.limits,
              ...(!s.shock &&
                !rear &&
                !frontStrut && {
                  motor: {
                    target: restLength,
                    stiffness,
                    damping,
                    maxEffort: Number.MAX_VALUE,
                  },
                }),
            },
          },
        });
        // With an arm or a beam the chassis-down coordinate controls
        // only projected travel limits and optional buffers.
        if (frontStrut)
          return Object.freeze({
            body,
            joint,
            ...mountMacPherson(world, chassis, body, pose, localHub, o, frontStrut),
          });
        if (rear && beam)
          return Object.freeze({ body, joint, ...beam(body, position, Math.sign(x)) });
        if (rear && s.rearTrailingArm)
          return Object.freeze({
            body,
            joint,
            ...mountTrailingArm(world, chassis, body, pose, localHub, s.rearTrailingArm),
          });
        if (!s.wishbone) return Object.freeze({ body, joint });
        const wishbone = mountWishbone(world, chassis, body, pose, pivot, s.wishbone);
        return Object.freeze({ body, joint, wishbone });
      }
      // A force-based position drive is an implicit spring-damper. Lock the
      // carrier frame to the chassis. Spin is already integrated by the tire.
      const joint = addJoint(world, {
        type: 'prismatic',
        bodyA: chassis,
        bodyB: body,
        axis,
        anchorA: pointToWorld(pose, [x, anchorY, z]),
        anchorB: position,
        limits: s.limits,
        ...(!s.shock && {
          motorTarget: restLength,
          motorStiffness: stiffness,
          motorDamping: damping,
          maxMotorForce: Number.MAX_VALUE,
        }),
      });
      return Object.freeze({ body, joint });
    });
    if (s.stops) for (const strut of struts) attachStops(world, strut.joint, s.stops);
    if (axleCount === 2) mountAxles(world, chassis, pose, o, s, struts);
    const rack = s.steering
      ? mountSteering(world, chassis, pose, o, s.steering, s.initialLength, struts, travel)
      : undefined;
    return { struts: Object.freeze(struts), ...(rack && { rack }) };
  } catch (error) {
    restore(world, saved);
    throw error;
  }
}

/** Reject removed, reused or detached carriers before a load or checkpoint. */
export function checkStruts(world: World, vehicle: Vehicle, active = false) {
  if (vehicle.rockerBogie) checkRockerBogie(world, vehicle, active);
  if (!vehicle.struts) return;
  checkSteering(world, vehicle, active);
  checkAxles(world, vehicle.chassis, vehicle.options.suspension!, vehicle.struts, active);
  for (const {
    body,
    joint,
    wishbone,
    tieRod,
    trailingArm,
    leafAxle,
    threeLinkAxle,
    frontStrut,
    shock,
  } of vehicle.struts) {
    const record = getJoint(world, joint);
    const rear = trailingArm || leafAxle || threeLinkAxle;
    const generic = rear || wishbone || tieRod;
    const drive = generic ? record?.axisControls?.LinX?.motor : record?.servo;
    if (
      record?.type !== (generic ? 'generic' : 'prismatic') ||
      record.bodyA !== vehicle.chassis ||
      record.bodyB !== body ||
      (rear || frontStrut || vehicle.options.suspension?.shock
        ? drive || record.motor
        : drive?.target === undefined) ||
      getBodyType(world, body) !== 'dynamic'
    )
      throw new RangeError('vehicle strut is missing or detached');
    if (
      tieRod &&
      (record.axisControls?.AngX ||
        record.lockedAxes !== (wishbone || frontStrut ? 0 : cylinderMask))
    )
      throw new RangeError('steering kingpin is locked or has conflicting controls');
    if (rear || frontStrut) {
      if (
        record.lockedAxes ||
        Object.keys(record.axisControls ?? {}).length !== 1 ||
        !record.axisControls?.LinX?.limits
      )
        throw new RangeError('invalid suspension travel control');
      if (frontStrut) checkMacPherson(world, vehicle.chassis, body, frontStrut, shock, active);
      else if (leafAxle) checkLeafAxle(world, vehicle.chassis, body, leafAxle, shock, active);
      else if (threeLinkAxle)
        checkThreeLinkAxle(world, vehicle.chassis, body, threeLinkAxle, shock, active);
      else checkTrailingArm(world, vehicle.chassis, body, trailingArm!, shock, active);
    }
    if (wishbone)
      checkWishbone(
        world,
        vehicle.chassis,
        body,
        wishbone,
        !!vehicle.options.suspension?.wishbone?.bushing,
        active
      );
    if (active && !isBodyEnabled(world, body)) throw new RangeError('disabled vehicle carrier');
  }
}

/** Current motor setpoint, including edits made after assembly. */
export function strutTarget(world: World, strut: VehicleStrut, restLength: number) {
  if (strut.shock !== undefined) return restLength;
  const record = getJoint(world, strut.joint)!;
  return strut.wishbone || strut.tieRod
    ? record.axisControls!.LinX!.motor!.target!
    : record.servo!.target;
}

/** Read four suspension states in the same order as applyVehicle(). */
export function getVehicleSuspensionState(
  world: World,
  vehicle: Vehicle
): VehicleSuspensionState[] {
  if (!vehicle.struts) throw new RangeError('vehicle has no unsprung carriers');
  checkStruts(world, vehicle);
  const pose = bodyPose(world, vehicle.chassis);
  return vehicle.struts.map((strut) => {
    const { body, joint, wishbone } = strut;
    const trailing = strut.trailingArm
      ? trailingState(world, pose, body, strut.trailingArm)
      : undefined;
    const leaf = strut.leafAxle ? leafAxleState(world, body, strut.leafAxle) : undefined;
    const threeLink = strut.threeLinkAxle
      ? threeLinkAxleState(world, pose, body, strut.threeLinkAxle)
      : undefined;
    const macPherson = strut.frontStrut
      ? macPhersonState(world, pose, body, strut.frontStrut)
      : undefined;
    const linkage = wishbone ? wishboneState(world, pose, body, wishbone) : undefined;
    const { position, speed } =
      leaf || threeLink || trailing || wishbone || strut.tieRod
        ? getJointAxisCoordinate(world, joint, 'LinX')
        : getJointCoordinate(world, joint);
    const record = getJoint(world, joint)!;
    const axis = directionToWorld(pose, record.localAxisA);
    const { force } = getJointReaction(world, joint);
    const spring = getJointReaction(world, joint, 'motor').force;
    const damper = strut.shock !== undefined ? shockState(world, strut.shock, speed) : undefined;
    const shockAxis = damper && unit(sub(damper.pickup, damper.mount));
    let total = linkage ? add(force, add(linkage.upper.ballForce, linkage.lower.ballForce)) : force;
    if (macPherson) total = add(total, add(macPherson.ballForce, macPherson.guideForce));
    if (leaf) total = add(total, leaf.carrierForce);
    if (threeLink) total = add(total, threeLink.carrierForce);
    if (trailing) total = add(total, trailing.carrierForce);
    if (strut.tieRod) total = add(total, getJointReaction(world, strut.tieRod.joint).force);
    if (damper && getJoint(world, strut.shock!)!.bodyB === body) total = add(total, damper.force);
    const link = strut.antiRoll?.link;
    if (link !== undefined && getJoint(world, link)!.bodyB === body)
      total = add(total, getJointReaction(world, link).force);
    // The last solve may precede a chassis rotation. Its purely axial spring
    // reaction retains the direction used when applying the impulse.
    const n = unit(spring, 1e-12);
    const direction = n ? (dot(n, axis) < 0 ? scale(n, -1) : n) : axis;
    return {
      ...strut,
      center: getPosition(world, body),
      velocity: getLinearVelocity(world, body),
      length: position,
      speed,
      compression: strutTarget(world, strut, vehicle.options.restLength) - position,
      springForce:
        damper && shockAxis
          ? Math.sign(dot(damper.force, shockAxis)) * length(damper.force)
          : dot(spring, direction),
      stopForce: dot(sub(force, spring), direction),
      ...(record.travelStops && {
        stops: stopState(world, joint, record.travelStops, position, direction),
      }),
      force: total,
      ...(damper && { damper }),
      ...(linkage && { linkage }),
      ...(trailing && { trailing }),
      ...(leaf && { leaf }),
      ...(macPherson && { macPherson }),
      ...(threeLink && { threeLink }),
    };
  });
}

/** Read the installed axle bars once each, with world reactions and energy. */
export function getVehicleAntiRollState(
  world: World,
  vehicle: Vehicle
): VehicleAxles<VehicleAntiRollState> {
  checkStruts(world, vehicle);
  const struts = vehicle.struts;
  if (!struts) return {};
  const pose = bodyPose(world, vehicle.chassis);
  return {
    ...(struts[0]!.antiRoll && {
      front: barState(world, pose, struts[0]!.antiRoll, struts[1]!.antiRoll!),
    }),
    ...(struts[2]!.antiRoll && {
      rear: barState(world, pose, struts[2]!.antiRoll, struts[3]!.antiRoll!),
    }),
  };
}

export function suspensionBodies({
  body,
  wishbone,
  antiRoll,
  trailingArm,
  leafAxle,
  threeLinkAxle,
  frontStrut,
}: VehicleStrut) {
  const bodies = wishbone ? [body, wishbone.upper.body, wishbone.lower.body] : [body];
  if (trailingArm) bodies.push(trailingArm.body);
  if (frontStrut) bodies.push(frontStrut.body, frontStrut.lower.body);
  if (leafAxle) bodies.push(leafAxle.body);
  if (threeLinkAxle)
    bodies.push(threeLinkAxle.body, threeLinkAxle.triangle.body, threeLinkAxle.lower.body);
  if (antiRoll) bodies.push(antiRoll.body);
  return bodies;
}

/** Count half the mass of each body shared between two rear wheels. */
export function suspensionCornerMass(world: World, strut: VehicleStrut) {
  const tube = strut.leafAxle?.body ?? strut.threeLinkAxle?.body;
  const triangle = strut.threeLinkAxle?.triangle.body;
  return suspensionBodies(strut).reduce(
    (sum, body) => sum + (body === tube || body === triangle ? 0.5 : 1) * getMass(world, body),
    0
  );
}

/** Pause or resume the chassis and all attached suspension carriers together. */
export function setVehicleEnabled(world: World, vehicle: Vehicle, enabled: boolean) {
  checkStruts(world, vehicle);
  setBodyEnabled(world, vehicle.chassis, enabled);
  if (vehicle.rack?.column) {
    for (const body of columnBodies(vehicle.rack.column)) setBodyEnabled(world, body, enabled);
  }
  if (vehicle.rack?.pitman) setBodyEnabled(world, vehicle.rack.pitman.arm, enabled);
  if (vehicle.rack) setBodyEnabled(world, vehicle.rack.body, enabled);
  for (const body of new Set(vehicle.struts?.flatMap(suspensionBodies)))
    setBodyEnabled(world, body, enabled);
  if (vehicle.rockerBogie) setRockerBogieEnabled(world, vehicle.rockerBogie, enabled);
}

/** Retire the controller's suspension bodies and their joints, keeping the chassis. */
export function detachVehicleSuspension(world: World, vehicle: Vehicle) {
  if (!vehicle.struts && !vehicle.rockerBogie)
    throw new RangeError('vehicle has no unsprung carriers');
  checkStruts(world, vehicle);
  if (vehicle.rockerBogie) {
    detachRockerBogie(world, vehicle.rockerBogie);
    return;
  }
  if (vehicle.rack?.column) {
    for (const body of columnBodies(vehicle.rack.column).reverse()) removeBody(world, body);
  }
  if (vehicle.rack?.pitman) removeBody(world, vehicle.rack.pitman.arm);
  if (vehicle.rack) removeBody(world, vehicle.rack.body);
  for (const body of new Set(vehicle.struts!.flatMap(suspensionBodies))) removeBody(world, body);
}

/** Read physical wheel headings, tie-rod reactions and equivalent pinion torque. */
export function getVehicleSteeringState(world: World, vehicle: Vehicle): VehicleSteeringState {
  if (!vehicle.rack) throw new RangeError('vehicle has no steering rack');
  checkStruts(world, vehicle);
  return steeringState(world, vehicle);
}

/** Set the physical rack target without evaluating tyres. Positive steers towards +X. */
export function setVehicleSteering(world: World, vehicle: Vehicle, input: number): void {
  if (!vehicle.rack) throw new RangeError('vehicle has no steering rack');
  if (Math.abs(scalar('steering', input, 'finite')) > 1)
    throw new RangeError('Steering outside [-1,1]');
  checkStruts(world, vehicle);
  commandRack(world, vehicle, input);
}

/** Set the rest length of the telescoping section (m). Held until changed. */
export function setVehicleTelescopeLength(world: World, vehicle: Vehicle, length: number): void {
  const t = vehicle.rack?.column?.telescope;
  if (!t) throw new RangeError('vehicle has no telescoping column');
  checkStruts(world, vehicle);
  scalar('telescope target', length);
  const { servo, limits } = getJoint(world, t.joint)!;
  if (length < limits![0] || length > limits![1])
    throw new RangeError('telescope target outside travel limits');
  if (length !== servo!.target)
    setJointServo(world, t.joint, length, servo!.stiffness, servo!.damping, servo!.maxEffort);
}

/** Load the handwheel relative to the seat for one step. Positive pull (N)
 * acts towards the driver and positive torque (N m) steers right. */
export function applyVehicleHandwheelLoad(
  world: World,
  vehicle: Vehicle,
  load: { readonly pull?: number; readonly torque?: number }
): void {
  const c = vehicle.rack?.column;
  if (!c) throw new RangeError('vehicle has no steering column');
  fields('handwheel load', load, ['pull', 'torque']);
  const pull = load.pull === undefined ? 0 : scalar('handwheel pull', load.pull, 'finite');
  const torque = load.torque === undefined ? 0 : scalar('handwheel torque', load.torque, 'finite');
  requireEnabledChassis(world, vehicle.chassis);
  checkStruts(world, vehicle, true);
  if (!pull && !torque) return;
  const rim = bodyPose(world, c.handwheel);
  const axis = directionToWorld(rim, [0, 0, -1]);
  const pending = new PendingLoads(world);
  if (pull) pending.contact(c.handwheel, vehicle.chassis, scale(axis, pull), rim.position);
  if (torque) {
    const couple = scale(axis, -Math.sign(c.ratio) * torque);
    pending.add(c.handwheel, [0, 0, 0], couple);
    pending.add(vehicle.chassis, [0, 0, 0], scale(couple, -1));
  }
  pending.commit();
}
