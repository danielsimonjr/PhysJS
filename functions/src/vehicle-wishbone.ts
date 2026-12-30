/** Double wishbone arms with nominal pivot axes along chassis +Z. */
import {
  JointAxesMask,
  type BodyHandle,
  type JointHandle,
  type World,
} from '@danielsimonjr/physjs-core';
import {
  bodyPose,
  directionToLocal,
  directionToWorld,
  pointToWorld,
  type Pose,
} from './collision/pose';
import { add, dot, length, scale, sub } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import {
  addJoint,
  getJoint,
  getJointAxisCoordinate,
  getJointCoordinate,
  getJointReaction,
  replaceJoint,
} from './joints/joints';
import { addBody, getAngularVelocity, getBodyType, isBodyEnabled } from './world/bodies';
import { readValue } from './world/validate';

/** Geometry in the chassis frame at the configured initial hub height. */
export interface VehicleArmOptions {
  /** Horizontal distance from inboard pivot to outer ball in metres. */
  readonly span: number;
  /** Outer ball height minus inboard pivot height in metres. Defaults to zero. */
  readonly rise?: number;
  /** Arm mass in kg, in addition to the upright. */
  readonly mass: number;
  /** Principal inertia at the arm midpoint in the initial chassis axes, kg m². */
  readonly inertia: readonly number[];
}

export interface VehicleWishboneOptions {
  /** Centre distance between the two ball joints along local +Y in metres. */
  readonly height: number;
  readonly upper: VehicleArmOptions;
  readonly lower: VehicleArmOptions;
  /** Three diagonal inboard spring and damping coefficients along chassis XYZ. */
  readonly bushing?: {
    readonly stiffness: readonly number[];
    readonly damping: readonly number[];
    /** Optional positive elastic yield force along each axis (N). The viscous branch remains uncapped. */
    readonly yieldForce?: readonly number[];
  };
}

export interface VehicleArm {
  readonly body: BodyHandle;
  readonly pivot: JointHandle;
  readonly ball: JointHandle;
}
export interface VehicleWishbone {
  readonly upper: VehicleArm;
  readonly lower: VehicleArm;
}

export interface VehicleArmState {
  /** Rotation and rotation rate around local +Z, relative to assembly. */
  readonly angle: number;
  readonly speed: number;
  /** Pivot offset in chassis XYZ (m) and its derivative (m/s). */
  readonly deflection: readonly number[];
  readonly deflectionRate: readonly number[];
  /** Residual separation at the outer ball joint, m. */
  readonly ballGap: number;
  /** Signed permanent set along each chassis axis (m) and cumulative plastic loss (J). */
  readonly plasticOffset?: readonly number[];
  readonly plasticWork?: number;
  /** Recoverable bushing energy (J) and instantaneous damping loss (W). Zero at a rigid pin. */
  readonly elasticEnergy: number;
  readonly dampingPower: number;
  /** Reactions on the arm at the pivot and on the carrier at the ball, in world N. */
  readonly pivotForce: readonly number[];
  readonly ballForce: readonly number[];
}
export interface VehicleWishboneState {
  /** Angle of the carrier +X axis above the chassis XZ plane, before steering or tyre tilt. */
  readonly camber: number;
  readonly upper: VehicleArmState;
  readonly lower: VehicleArmState;
}

function triple(name: string, x: unknown, rule: 'positive' | 'nonNegative' = 'positive') {
  return Object.freeze(readValue(name, x, { components: 3, rule }));
}

export function checkedWishbone(input: VehicleWishboneOptions) {
  fields('wishbone', input, ['height', 'upper', 'lower', 'bushing']);
  const height = scalar('wishbone height', input.height);
  function arm(a: VehicleArmOptions) {
    fields('arm', a, ['span', 'rise', 'mass', 'inertia']);
    return Object.freeze({
      span: scalar('arm span', a.span),
      rise: scalar('arm rise', a.rise === undefined ? 0 : a.rise, 'finite'),
      mass: scalar('arm mass', a.mass),
      inertia: triple('arm inertia', a.inertia),
    });
  }
  const upper = arm(input.upper),
    lower = arm(input.lower);
  if (!(upper.rise - lower.rise < height))
    throw new RangeError('upper pivot must sit above lower pivot');
  const b = input.bushing;
  if (b === undefined) return Object.freeze({ height, upper, lower });
  fields('bushing', b, ['stiffness', 'damping', 'yieldForce']);
  const bushing = Object.freeze({
    stiffness: triple('bushing stiffness', b.stiffness),
    damping: triple('bushing damping', b.damping, 'nonNegative'),
    ...(b.yieldForce !== undefined && { yieldForce: triple('bushing yield force', b.yieldForce) }),
  });
  return Object.freeze({ height, upper, lower, bushing });
}

export function mountWishbone(
  world: World,
  chassis: BodyHandle,
  carrier: BodyHandle,
  pose: Pose,
  localHub: number[],
  options: VehicleWishboneOptions
): VehicleWishbone {
  const side = Math.sign(localHub[0]!);
  const b = options.bushing;
  const x = directionToWorld(pose, [1, 0, 0]),
    y = directionToWorld(pose, [0, 1, 0]),
    axis = directionToWorld(pose, [0, 0, 1]);
  const compliance = (i: number) => ({
    motor: {
      target: 0,
      stiffness: b!.stiffness[i]!,
      damping: b!.damping[i]!,
      maxEffort: Number.MAX_VALUE,
    },
  });
  const arm = (a: VehicleArmOptions, dy: number): VehicleArm => {
    const outer = add(localHub, [0, dy, 0]);
    const inner = sub(outer, [side * a.span, a.rise ?? 0, 0]);
    const center = pointToWorld(pose, scale(add(inner, outer), 0.5));
    const eye = pointToWorld(pose, inner);
    const body = addBody(world, {
      type: 'dynamic',
      mass: a.mass,
      inertia: a.inertia,
      position: center,
      rotation: pose.rotation,
      enabled: isBodyEnabled(world, chassis),
      linearVelocity: velocityAtPoint(world, chassis, center),
      angularVelocity: getAngularVelocity(world, chassis),
    });
    const base = { bodyA: chassis, bodyB: body, anchorA: eye };
    const pivot = addJoint(
      world,
      b
        ? {
            ...base,
            type: 'generic',
            axis: x,
            secondaryAxis: y,
            lockedAxes: JointAxesMask.AngX | JointAxesMask.AngY,
            ...(!b.yieldForce && {
              axisControls: { LinX: compliance(0), LinY: compliance(1), LinZ: compliance(2) },
            }),
          }
        : { ...base, type: 'hinge', axis }
    );
    if (b?.yieldForce)
      replaceJoint(world, pivot, {
        ...getJoint(world, pivot)!,
        bushing: {
          stiffness: b.stiffness,
          damping: b.damping,
          yieldForce: b.yieldForce,
          offset: [0, 0, 0],
          plasticWork: 0,
        },
      });
    const ball = addJoint(world, {
      type: 'spherical',
      bodyA: body,
      bodyB: carrier,
      anchorA: pointToWorld(pose, outer),
    });
    return Object.freeze({ body, pivot, ball });
  };
  return Object.freeze({
    upper: arm(options.upper, options.height / 2),
    lower: arm(options.lower, -options.height / 2),
  });
}

export function checkWishbone(
  world: World,
  chassis: BodyHandle,
  carrier: BodyHandle,
  links: VehicleWishbone,
  bushed: boolean,
  active: boolean
) {
  for (const { body, pivot, ball } of [links.upper, links.lower]) {
    const a = getJoint(world, pivot),
      b = getJoint(world, ball);
    if (
      a?.type !== (bushed ? 'generic' : 'hinge') ||
      a.bodyA !== chassis ||
      a.bodyB !== body ||
      b?.type !== 'spherical' ||
      b.bodyA !== body ||
      b.bodyB !== carrier ||
      getBodyType(world, body) !== 'dynamic'
    )
      throw new RangeError('wishbone arm is missing or detached');
    if (active && !isBodyEnabled(world, body)) throw new RangeError('disabled wishbone arm');
  }
}

export function wishboneState(
  world: World,
  pose: Pose,
  carrier: BodyHandle,
  links: VehicleWishbone
): VehicleWishboneState {
  const upright = bodyPose(world, carrier);
  const lateral = directionToWorld(upright, [1, 0, 0]);
  const up = directionToWorld(pose, [0, 1, 0]);
  function arm({ body, pivot, ball }: VehicleArm): VehicleArmState {
    const frame = bodyPose(world, body);
    const inner = getJoint(world, pivot)!;
    const outer = getJoint(world, ball)!;
    const soft = inner.type === 'generic';
    const angle = soft
      ? getJointAxisCoordinate(world, pivot, 'AngZ')
      : getJointCoordinate(world, pivot);
    const ballGap = length(
      sub(pointToWorld(frame, outer.localAnchorA), pointToWorld(upright, outer.localAnchorB))
    );
    const eye = pointToWorld(frame, inner.localAnchorB);
    const deflection = directionToLocal(pose, sub(eye, pointToWorld(pose, inner.localAnchorA)));
    // Differentiate in the rotating chassis basis at the displaced eye.
    const deflectionRate = directionToLocal(
      pose,
      sub(velocityAtPoint(world, body, eye), velocityAtPoint(world, inner.bodyA, eye))
    );
    let elasticEnergy = 0,
      dampingPower = 0;
    const plastic = inner.bushing;
    if (plastic)
      for (let i = 0; i < 3; i++) {
        elasticEnergy += 0.5 * plastic.stiffness[i]! * (deflection[i]! - plastic.offset[i]!) ** 2;
        dampingPower += plastic.damping[i]! * deflectionRate[i]! ** 2;
      }
    if (soft)
      for (const [i, axis] of (['LinX', 'LinY', 'LinZ'] as const).entries()) {
        const drive = inner.axisControls?.[axis]?.motor;
        if (!drive) continue;
        elasticEnergy += 0.5 * (drive.stiffness ?? 0) * (deflection[i]! - (drive.target ?? 0)) ** 2;
        dampingPower += (drive.damping ?? 0) * (deflectionRate[i]! - (drive.speed ?? 0)) ** 2;
      }
    return {
      angle: angle.position,
      speed: angle.speed,
      deflection,
      deflectionRate,
      ballGap,
      ...(plastic && { plasticOffset: plastic.offset.slice(), plasticWork: plastic.plasticWork }),
      elasticEnergy,
      dampingPower,
      pivotForce: getJointReaction(world, pivot).force,
      ballForce: getJointReaction(world, ball).force,
    };
  }
  return {
    camber: Math.asin(Math.min(1, Math.max(-1, dot(lateral, up)))),
    upper: arm(links.upper),
    lower: arm(links.lower),
  };
}
