/**
 * Joint types, as rows of constrained degrees of freedom. `linear` says what
 * happens between the two anchors and `angular` what happens to the relative
 * rotation; the solver builds its rows from these modes, so a joint type is a
 * row here, not code. Parameters are checked like shape parameters. In a 2-D
 * world a spherical joint is the revolute joint about z; hinge is 3-D only.
 */

import { deepFreeze } from './freeze';
import type { ValueRule } from './value-rules';

/** Bitwise OR selects the locked degrees of freedom in a generic joint. */
export const JointAxesMask = deepFreeze({
  LinX: 1,
  LinY: 2,
  LinZ: 4,
  AngX: 8,
  AngY: 16,
  AngZ: 32,
} as const);

/** Axis identifier for a joint constraint. */
export type JointAxis = keyof typeof JointAxesMask;

/** What a joint does to the anchor separation. */
export type LinearMode =
  /** The anchors coincide: three velocity rows. */
  | 'locked'
  /** Equal tangential velocity at a pair of pitch points. */
  | 'transmission'
  /** A fixed separation between anchors. */
  | 'distance'
  /** An upper bound on the anchor separation. */
  | 'rope'
  /** Translation along the axis attached to body A. */
  | 'slider'
  /** Anchor B stays on the plane through anchor A normal to A's axis. */
  | 'plane'
  /** Coupled axial translation and rotation along A's axis (s = pitch / (2*pi) * theta). */
  | 'screw'
  /** A damped spring along the anchor line, applied as a load. */
  | 'spring'
  /** Bounded world velocity drive. */
  | 'motor'
  /** Relative centre velocity with independent force bounds per component. */
  | 'mover'
  /** Character suspension along a contact normal. */
  | 'pogo'
  /** Per-axis locks, motors and limits. */
  | 'generic'
  /** Nothing. */
  | 'free';

/** What a joint does to the relative rotation. */
export type AngularMode =
  /** The relative rotation stays as it was when the joint was added: three rows. */
  | 'locked'
  /** Only rotation about the hinge axis is free: two rows. */
  | 'hinge'
  /** The two journals of a universal joint stay perpendicular. */
  | 'universal'
  /** Rotation with optional swing and twist stops, spring and motor. */
  | 'spherical'
  /** Wheel rotation about the axle. */
  | 'axle'
  /** Bounded world velocity drive. */
  | 'motor'
  /** Per-axis locks, motors and limits. */
  | 'generic'
  /** Nothing. */
  | 'free';

/** Schema of one joint parameter. */
export interface JointParamRecord {
  /** Numbers in the parameter. */
  readonly components: number;
  /** The parameter is a plain number instead of an array. */
  readonly scalar?: boolean;
  /** Rule every component must satisfy. */
  readonly rule: ValueRule;
  /** The descriptor may omit the parameter. */
  readonly optional?: boolean;
}

/** One joint type. */
export interface JointTypeRecord {
  /** The fourJS joint type name. */
  readonly name: string;
  /** Linear mode. */
  readonly linear: LinearMode;
  /** Angular mode. */
  readonly angular: AngularMode;
  /** World dimensions the joint type works in. */
  readonly dims: readonly number[];
  /** Optional controlled coordinate, measured in metres or radians. */
  readonly drive?: 'linear' | 'angular' | 'wheel' | 'cylindrical';
  /** Optional axisControls map, validated separately from flat numeric fields. */
  readonly axisControls?: 'all' | 'angular';
  /** Type-specific parameters, keyed by descriptor field. */
  readonly params: Readonly<Record<string, JointParamRecord>>;
}

const axis = { components: 3, rule: 'finite' } as const;
const positiveScalar = { components: 1, scalar: true, rule: 'positive' } as const;
const optionalNonNegative = {
  components: 1,
  scalar: true,
  rule: 'nonNegative',
  optional: true,
} as const;
const frequency = { hertz: optionalNonNegative, dampingRatio: optionalNonNegative } as const;
const frameSpring = {
  linearHertz: optionalNonNegative,
  angularHertz: optionalNonNegative,
  linearDampingRatio: optionalNonNegative,
  angularDampingRatio: optionalNonNegative,
} as const;
const drive = {
  limits: { components: 2, rule: 'finite', optional: true },
  motorSpeed: { components: 1, scalar: true, rule: 'finite', optional: true },
} as const;
const servo = {
  motorTarget: { components: 1, scalar: true, rule: 'finite', optional: true },
  motorStiffness: { components: 1, scalar: true, rule: 'positive', optional: true },
  motorDamping: optionalNonNegative,
} as const;
const rotary = { ...drive, maxMotorTorque: optionalNonNegative } as const;
const angular = { ...rotary, ...servo, ...frequency, targetAngle: drive.motorSpeed } as const;
const linear = {
  ...drive,
  ...servo,
  ...frequency,
  targetTranslation: drive.motorSpeed,
  axis,
  maxMotorForce: optionalNonNegative,
} as const;
const cylindricalRotary = {
  angularLimits: drive.limits,
  angularMotorSpeed: drive.motorSpeed,
  maxMotorTorque: optionalNonNegative,
  angularMotorTarget: drive.motorSpeed,
  angularMotorStiffness: { components: 1, scalar: true, rule: 'positive', optional: true },
  angularMotorDamping: optionalNonNegative,
  angularHertz: optionalNonNegative,
  angularDampingRatio: optionalNonNegative,
  targetAngle: drive.motorSpeed,
} as const;

/** Every joint type. */
export const JOINT_TYPES = deepFreeze([
  { name: 'fixed', linear: 'locked', angular: 'locked', dims: [2, 3], params: frameSpring },
  {
    name: 'generic',
    linear: 'generic',
    angular: 'generic',
    dims: [2, 3],
    axisControls: 'all',
    params: {
      axis: { ...axis, optional: true },
      secondaryAxis: { ...axis, optional: true },
      lockedAxes: optionalNonNegative,
    },
  },
  {
    name: 'pulley',
    linear: 'transmission',
    angular: 'free',
    dims: [2, 3],
    params: { axis: { ...axis, optional: true }, radiusA: positiveScalar, radiusB: positiveScalar },
  },
  {
    name: 'gear',
    linear: 'transmission',
    angular: 'free',
    dims: [2, 3],
    params: { axis: { ...axis, optional: true }, ratio: positiveScalar },
  },
  {
    name: 'rackPinion',
    linear: 'transmission',
    angular: 'free',
    dims: [2, 3],
    params: {
      axis: { ...axis, optional: true },
      rackAxis: axis,
      pitchRadius: positiveScalar,
    },
  },
  { name: 'filter', linear: 'free', angular: 'free', dims: [2, 3], params: {} },
  {
    name: 'universal',
    linear: 'locked',
    angular: 'universal',
    dims: [3],
    params: { axis, secondaryAxis: axis },
  },
  {
    name: 'hinge',
    linear: 'locked',
    angular: 'hinge',
    dims: [3],
    drive: 'angular',
    params: { axis, ...angular },
  },
  {
    name: 'revolute',
    linear: 'locked',
    angular: 'hinge',
    dims: [2],
    drive: 'angular',
    params: angular,
  },
  {
    name: 'prismatic',
    linear: 'slider',
    angular: 'locked',
    dims: [2, 3],
    drive: 'linear',
    params: linear,
  },
  {
    name: 'cylindrical',
    linear: 'slider',
    angular: 'hinge',
    dims: [3],
    drive: 'cylindrical',
    params: { ...linear, ...cylindricalRotary },
  },
  {
    name: 'screw',
    linear: 'screw',
    angular: 'hinge',
    dims: [3],
    drive: 'angular',
    params: {
      axis,
      pitch: { components: 1, scalar: true, rule: 'finite' },
      ...angular,
    },
  },
  {
    name: 'planar',
    linear: 'plane',
    angular: 'hinge',
    dims: [3],
    drive: 'angular',
    params: { axis, ...angular },
  },
  {
    name: 'pointOnLine',
    linear: 'slider',
    angular: 'free',
    dims: [2, 3],
    drive: 'linear',
    params: linear,
  },
  {
    name: 'pointOnPlane',
    linear: 'plane',
    angular: 'free',
    dims: [3],
    params: { axis },
  },
  {
    name: 'parallel',
    linear: 'free',
    angular: 'hinge',
    dims: [3],
    params: {
      axis,
      stiffness: optionalNonNegative,
      damping: optionalNonNegative,
      maxTorque: optionalNonNegative,
      ...frequency,
    },
  },
  {
    name: 'motor',
    linear: 'motor',
    angular: 'motor',
    dims: [2, 3],
    params: {
      ...frameSpring,
      maxSpringForce: optionalNonNegative,
      maxSpringTorque: optionalNonNegative,
      linearVelocity: { ...axis, optional: true },
      angularVelocity: { ...axis, optional: true },
      maxMotorForce: optionalNonNegative,
      maxMotorTorque: optionalNonNegative,
    },
  },
  {
    name: 'mover',
    linear: 'mover',
    angular: 'free',
    dims: [2],
    params: {
      linearVelocity: { components: 2, rule: 'finite' },
      maxVelocityForce: { components: 2, rule: 'nonNegative' },
    },
  },
  {
    name: 'pogo',
    linear: 'pogo',
    angular: 'free',
    dims: [2],
    params: {
      normal: { components: 2, rule: 'finite' },
      axis: { components: 2, rule: 'finite', optional: true },
      ...frequency,
      hertz: { ...optionalNonNegative, optional: false },
      restLength: optionalNonNegative,
      maxTensionForce: optionalNonNegative,
      maxCompressionForce: { ...optionalNonNegative, optional: false },
      impulse: drive.motorSpeed,
      velocity: drive.motorSpeed,
    },
  },
  {
    name: 'wheel',
    linear: 'slider',
    angular: 'axle',
    dims: [2, 3],
    drive: 'wheel',
    params: {
      axis,
      ...rotary,
      axle: { ...axis, optional: true },
      steeringAngle: drive.motorSpeed,
      steeringLimits: drive.limits,
      steeringHertz: optionalNonNegative,
      steeringDampingRatio: optionalNonNegative,
      maxSteeringTorque: optionalNonNegative,
      suspensionHertz: optionalNonNegative,
      suspensionDampingRatio: optionalNonNegative,
      stiffness: optionalNonNegative,
      damping: optionalNonNegative,
      restLength: { components: 1, scalar: true, rule: 'finite', optional: true },
    },
  },
  {
    name: 'distance',
    linear: 'distance',
    angular: 'free',
    dims: [2, 3],
    drive: 'linear',
    params: {
      restLength: optionalNonNegative,
      ...drive,
      ...servo,
      motorTarget: optionalNonNegative,
      motorStiffness: optionalNonNegative,
      ...frequency,
      maxMotorForce: optionalNonNegative,
      lowerSpringForce: drive.motorSpeed,
      upperSpringForce: optionalNonNegative,
    },
  },
  {
    name: 'rope',
    linear: 'rope',
    angular: 'free',
    dims: [2, 3],
    params: {
      maxLength: optionalNonNegative,
      stiffness: { ...positiveScalar, optional: true },
      damping: optionalNonNegative,
    },
  },
  {
    name: 'spherical',
    linear: 'locked',
    angular: 'spherical',
    axisControls: 'angular',
    dims: [2, 3],
    params: {
      axis: { ...axis, optional: true },
      coneAngle: optionalNonNegative,
      twistLimits: drive.limits,
      ...frequency,
      targetRotation: { components: 4, rule: 'finite', optional: true },
      motorVelocity: { ...axis, optional: true },
      maxMotorTorque: optionalNonNegative,
    },
  },
  {
    name: 'spring',
    linear: 'spring',
    angular: 'free',
    dims: [2, 3],
    params: {
      stiffness: { components: 1, scalar: true, rule: 'positive' },
      damping: { components: 1, scalar: true, rule: 'nonNegative', optional: true },
      restLength: optionalNonNegative,
    },
  },
] as const satisfies readonly JointTypeRecord[]);

/** A joint type name. */
export type JointTypeName = (typeof JOINT_TYPES)[number]['name'];
