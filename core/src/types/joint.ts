/** Joint records. Anchors and axes are given in world frame and stored per body. */

import type { JointAxis, JointTypeName } from '../catalog/joints';
import type { BodyHandle } from './body';
import type { NumericInput } from './numeric';

/** Opaque joint handle, unique within its world. */
export type JointHandle = number & { readonly __physjsBrand: 'JointHandle' };

/** A bounded speed command or implicit spring-damper for one coordinate. */
export interface JointAxisMotor {
  /** Metres or radians. Requires positive stiffness. */
  readonly target?: number;
  /** Metres per second or radians per second. Defaults to zero for a position drive. */
  readonly speed?: number;
  readonly stiffness?: number;
  readonly damping?: number;
  /** Physical force (N) or torque (N m) cap for this motor alone. */
  readonly maxEffort: number;
  /** Acceleration gains are scaled by the row effective mass. Defaults to force. */
  readonly model?: 'force' | 'acceleration';
}

/** Control settings for a single joint axis. */
export interface JointAxisControl {
  readonly motor?: JointAxisMotor;
  /** Lower and upper coordinate stops, in metres or radians. */
  readonly limits?: NumericInput;
}

/** Per-axis control settings for a joint. */
export type JointAxisControls = Readonly<Partial<Record<JointAxis, JointAxisControl>>>;

/** Non-destructive joint event thresholds stored on a joint. */
export interface JointEventThresholds {
  /** Inclusive reaction force threshold in newtons (>= 0). Omit to disable. */
  readonly forceThreshold?: number;
  /** Inclusive reaction torque threshold in newton-metres (>= 0). Omit to disable. */
  readonly torqueThreshold?: number;
}

/** Soft constraint spring tuning stored on a joint. */
export interface JointConstraintTuning {
  /** Constraint spring frequency in Hz (>= 0). */
  readonly hertz: number;
  /** Dimensionless damping ratio (>= 0). Defaults to 2 when omitted. */
  readonly dampingRatio?: number;
}

/** What `addJoint` takes. */
export interface JointDescriptor {
  /** Joint type: one of `JOINT_TYPES`. */
  readonly type: JointTypeName;
  /** First body. */
  readonly bodyA: BodyHandle;
  /** Second body. */
  readonly bodyB: BodyHandle;
  /** Anchor on body A, world frame, metres. */
  readonly anchorA: NumericInput;
  /** Anchor on body B, world frame. Defaults to `anchorA`. */
  readonly anchorB?: NumericInput;
  /** Whether the two bodies still collide with each other. Defaults to false. */
  readonly collideConnected?: boolean;
  /** Whether the joint participates in stepping and body-pair exclusion. Defaults to true. */
  readonly enabled?: boolean;
  /** Inclusive reaction force threshold in newtons (>= 0) for emitting `jointThreshold` events. */
  readonly forceThreshold?: number;
  /** Inclusive reaction torque threshold in newton-metres (>= 0) for emitting `jointThreshold` events. */
  readonly torqueThreshold?: number;
  /** Soft constraint spring frequency in Hz (>= 0) used when no per-step `jointResponse` overrides it.
   * Matches `hooks.jointResponse`: `0` disables stiffness in ordinary unordered steps and acts as rigid in ordered Box2D/Box3D graphs. */
  readonly constraintHertz?: number;
  /** Soft constraint damping ratio (>= 0). Requires `constraintHertz`. */
  readonly constraintDampingRatio?: number;
  /** Spring integration model for spring joints: 'explicit' (default), 'force' or 'acceleration'. */
  readonly springModel?: 'explicit' | 'force' | 'acceleration';
  /** Generic joint lock mask, the bitwise OR of JointAxesMask entries. Defaults to zero. */
  readonly lockedAxes?: number;
  /** Per-axis controls for generic joints or the angular axes of spherical joints. */
  readonly axisControls?: JointAxisControls;
  /** Track turns on this generic or spherical angular coordinate. The other
   * angular coordinates measure swing. Only AngZ is available in 2D. */
  readonly continuousAxis?: 'AngX' | 'AngY' | 'AngZ';
  /** World Y of a spatial generic frame, or the required journal direction on B of a universal joint. Perpendicular to axis. */
  readonly secondaryAxis?: NumericInput;
  /** External gear pitch radius A divided by pitch radius B. */
  readonly ratio?: number;
  /** Pulley pitch radii in metres. */
  readonly radiusA?: number;
  readonly radiusB?: number;
  /** Rack travel direction in world space for `rackPinion`, perpendicular to the pinion `axis`. */
  readonly rackAxis?: NumericInput;
  /** Pinion pitch radius in metres (> 0) for `rackPinion`. */
  readonly pitchRadius?: number;
  /** Helical lead in metres per full revolution (signed nonzero) for `screw`. */
  readonly pitch?: number;
  /** Rotary limits (rad) for the angular axis of a `cylindrical` joint. */
  readonly angularLimits?: NumericInput;
  /** Rotary motor speed (rad/s) for the angular axis of a `cylindrical` joint. */
  readonly angularMotorSpeed?: number;
  /** Rotary servo target (rad), stiffness and damping for a `cylindrical` joint. */
  readonly angularMotorTarget?: number;
  readonly angularMotorStiffness?: number;
  readonly angularMotorDamping?: number;
  /** World axis for generic (X), hinge, slider, wheel, pogo (default +y), spherical (default +z) or the first universal joint journal on A. */
  readonly axis?: NumericInput;
  /** Spin axis of a 3D wheel. Perpendicular to the suspension axis. */
  readonly axle?: NumericInput;
  /** World-frame velocity commands on a motor joint, m/s and rad/s. */
  readonly linearVelocity?: NumericInput;
  readonly angularVelocity?: NumericInput;
  /** World x and y force caps (N) for a planar mover. */
  readonly maxVelocityForce?: NumericInput;
  /** Pogo contact normal in world coordinates and independent pulling and pushing caps (N). */
  readonly normal?: NumericInput;
  readonly maxTensionForce?: number;
  readonly maxCompressionForce?: number;
  /** Initial pogo impulse (N s) and internal spring speed (m/s). */
  readonly impulse?: number;
  readonly velocity?: number;
  /** Spring target (m or rad) independent of the scalar motor. */
  readonly targetTranslation?: number;
  readonly targetAngle?: number;
  /** Signed distance spring force bounds (N), negative tension and positive compression. */
  readonly lowerSpringForce?: number;
  readonly upperSpringForce?: number;
  /** Optional frame spring settings for fixed or vector motor joints. */
  readonly linearHertz?: number;
  readonly linearDampingRatio?: number;
  readonly angularHertz?: number;
  readonly angularDampingRatio?: number;
  /** Resultant caps on the motor joint's spring force (N) and torque (N m). */
  readonly maxSpringForce?: number;
  readonly maxSpringTorque?: number;
  /** Spring frequency (Hz) and dimensionless damping ratio. */
  readonly hertz?: number;
  readonly dampingRatio?: number;
  /** Spherical swing cone half-angle and lower/upper twist limits in radians. */
  readonly coneAngle?: number;
  readonly twistLimits?: NumericInput;
  /** Spherical spring offset [w,x,y,z] relative to the original pose in A's frame. */
  readonly targetRotation?: NumericInput;
  /** Spherical motor's world angular velocity of B relative to A (rad/s). */
  readonly motorVelocity?: NumericInput;
  /** Alternative to wheel stiffness and damping, based on effective suspension mass. */
  readonly suspensionHertz?: number;
  readonly suspensionDampingRatio?: number;
  /** Optional 3D wheel steering bounds (rad), spring frequency, damping ratio and cap (N m). */
  readonly steeringLimits?: NumericInput;
  readonly steeringHertz?: number;
  readonly steeringDampingRatio?: number;
  readonly maxSteeringTorque?: number;
  /** Steering target in radians around the 3D suspension axis. */
  readonly steeringAngle?: number;
  /** Maximum alignment torque in N m for a parallel joint. */
  readonly maxTorque?: number;
  /** Servo target (metres or radians), stiffness and optional damping. */
  readonly motorTarget?: number;
  /** A distance servo accepts zero stiffness together with positive damping. */
  readonly motorStiffness?: number;
  readonly motorDamping?: number;
  /** Spring stiffness, N/m for spring, elastic rope or wheel and N m/rad for parallel. */
  readonly stiffness?: number;
  /** Spring damping, N s/m (spring or wheel). Defaults to 0. */
  readonly damping?: number;
  /** Spring or distance rest length in metres, or signed wheel offset along its axis. */
  readonly restLength?: number;
  /** Rope length in metres. Defaults to the initial anchor separation. */
  readonly maxLength?: number;
  /** Track complete turns on a hinge or revolute joint. Defaults to false. */
  readonly continuousAngle?: boolean;
  /** Lower and upper bounds, in metres for sliders and radians for hinges. */
  readonly limits?: NumericInput;
  /** Speed of B relative to A. Linear drives use m/s, rotary and wheel drives use rad/s. */
  readonly motorSpeed?: number;
  /** Required with motorSpeed on prismatic, cylindrical and distance joints, N. */
  readonly maxMotorForce?: number;
  /** Required with motorSpeed on hinge, wheel and revolute joints, N m. */
  readonly maxMotorTorque?: number;
  /** Remove this joint after a step exceeding this reaction force, N. */
  readonly breakForce?: number;
  /** Remove this joint after a step exceeding this reaction couple, N m. */
  readonly breakTorque?: number;
  /** Optional application metadata associated with this joint. */
  readonly userData?: unknown;
}

interface JointReaction {
  readonly force: readonly number[];
  readonly torque: readonly number[];
}

interface FrequencySpring {
  readonly hertz: number;
  readonly dampingRatio: number;
}

/** A stored joint. Local vectors are in each body's frame. */
export interface JointRecord {
  /** Joint type. */
  readonly type: JointTypeName;
  /** First body. */
  readonly bodyA: BodyHandle;
  /** Second body. */
  readonly bodyB: BodyHandle;
  /** Anchor in body A's frame. */
  readonly localAnchorA: readonly [number, number, number];
  /** Anchor in body B's frame. */
  readonly localAnchorB: readonly [number, number, number];
  /** Joint axis in body A's frame (unit), or zeros. */
  readonly localAxisA: readonly [number, number, number];
  /** Joint axis in body B's frame (unit), or zeros. */
  readonly localAxisB: readonly [number, number, number];
  /** Optional passive suspension stops, with [deflection in m, force in N] sample pairs. */
  readonly travelStops?: Readonly<
    Partial<
      Record<
        'bump' | 'rebound',
        {
          readonly length: number;
          readonly curve: readonly (readonly number[])[];
        }
      >
    >
  >;
  /** Group a translating idler (true) or a linked pivot idler and road arm by carrier. */
  readonly trackIdler?: true | BodyHandle;
  /** Member of a rigid single-pin route. */
  readonly trackPin?: true;
  /** Linear motion of the tensioner rod, advanced only on completed solves. */
  readonly idlerRamp?: {
    readonly initial: number;
    readonly distance: number;
    readonly duration: number;
    readonly elapsed: number;
  };
  /** Compliant track hinge. Three translation and two tilt directions are elastic. */
  readonly pinBushing?: {
    /** Assemble adjacent compliant web bearings in a single implicit solve. */
    readonly band?: true;
    readonly integration: 'implicit' | 'linearized';
    readonly stiffness: number;
    readonly damping: number;
    readonly tiltStiffness: number;
    readonly tiltDamping: number;
  };
  /** An independent elastoplastic spring and viscous damper per generic translation axis. */
  readonly bushing?: {
    readonly stiffness: readonly number[];
    readonly damping: readonly number[];
    readonly yieldForce: readonly number[];
    readonly offset: readonly number[];
    readonly plasticWork: number;
  };
  /** Relative coordinate tracks multiplier * source coordinate + offset. */
  readonly mimic?: {
    readonly joint: JointHandle;
    readonly multiplier: number;
    readonly offset: number;
    /** Optional backlash half-width in follower units. */
    readonly backlash?: number;
  };
  /** Ideal rolling connection between shafts or rack-and-pinion pairs. */
  readonly transmission?:
    | { readonly kind: 'gear'; readonly ratio: number }
    | { readonly kind: 'pulley'; readonly radiusA: number; readonly radiusB: number }
    | { readonly kind: 'rackPinion'; readonly pitchRadius: number };
  /** Signed helical lead in metres per revolution for `screw` joints. */
  readonly pitch?: number;
  /** Optional rotary axis controls for dual-actuated `cylindrical` joints. */
  readonly rotary?: {
    readonly limits?: readonly [number, number];
    readonly motor?: { readonly speed: number; readonly maxEffort: number };
    readonly servo?: {
      readonly target: number;
      readonly stiffness: number;
      readonly damping: number;
      readonly maxEffort: number;
    };
    readonly spring?: FrequencySpring & { readonly target: number };
  };
  /** Generic joint frame Y direction in body A. */
  readonly localSecondaryA?: readonly number[];
  readonly lockedAxes?: number;
  readonly axisControls?: JointAxisControls;
  /** Relative rotation `conj(qA) qB` when the joint was added. */
  readonly reference: readonly [number, number, number, number];
  /** Selected generic or spherical twist coordinate, if any. */
  readonly continuousAxis?: 'AngX' | 'AngY' | 'AngZ';
  /** Last completed step's continuous hinge angle or twist. */
  readonly unwrappedAngle?: number;
  /** Whether the bodies collide with each other. */
  readonly collideConnected: boolean;
  /** Omitted when enabled; false while paused via setJointEnabled. */
  readonly enabled?: boolean;
  /** Inclusive reaction force threshold in newtons (>= 0) for emitting `jointThreshold` events. */
  readonly forceThreshold?: number;
  /** Inclusive reaction torque threshold in newton-metres (>= 0) for emitting `jointThreshold` events. */
  readonly torqueThreshold?: number;
  /** Soft constraint spring frequency in Hz (>= 0). */
  readonly constraintHertz?: number;
  /** Soft constraint damping ratio (>= 0). */
  readonly constraintDampingRatio?: number;
  /** Integration model for spring joints. Omitted for explicit force loads. */
  readonly springModel?: 'force' | 'acceleration';
  /** Spring, elastic rope or wheel stiffness in N/m. */
  readonly stiffness: number;
  /** Spring damping, N s/m. */
  readonly damping: number;
  /** Spring, distance, maximum rope length or signed wheel rest offset in metres. */
  readonly restLength: number;
  readonly axisSpring?: FrequencySpring & {
    readonly target: number;
    readonly lower?: number;
    readonly upper?: number;
  };
  readonly linearSpring?: FrequencySpring & { readonly cap?: number };
  readonly angularSpring?: FrequencySpring & { readonly cap?: number };
  /** World-frame velocity and component force caps of the centre-of-mass drive. */
  readonly mover?: { readonly velocity: readonly number[]; readonly cap: readonly number[] };
  /** Pogo contact row and its persistent spring state. */
  readonly pogo?: {
    readonly normal: readonly number[];
    readonly hertz: number;
    readonly dampingRatio: number;
    readonly maxTensionForce: number;
    readonly maxCompressionForce: number;
    readonly impulse: number;
    readonly velocity: number;
  };
  readonly coneAngle?: number;
  readonly twistLimits?: readonly [number, number];
  readonly rotationSpring?: {
    readonly target: readonly number[];
    readonly hertz: number;
    readonly dampingRatio: number;
  };
  readonly suspension?: FrequencySpring;
  /** Wheel spin axes in body frames and steering command in radians. */
  readonly axle?: {
    readonly a: readonly number[];
    readonly b: readonly number[];
    readonly steeringAngle: number;
    readonly steeringLimits?: readonly [number, number];
    readonly steeringSpring?: FrequencySpring;
    readonly maxSteeringTorque?: number;
  };
  readonly maxTorque?: number;
  readonly linearDrive?: { readonly velocity: readonly number[]; readonly cap: number };
  readonly angularDrive?: { readonly velocity: readonly number[]; readonly cap: number };
  readonly servo?: {
    /** Hold a track pin's torque at the value sampled before external loads. */
    readonly sampled?: true;
    readonly target: number;
    readonly stiffness: number;
    readonly damping: number;
    readonly maxEffort: number;
  };
  /** Lower and upper slider or angular stops. */
  readonly limits?: readonly [number, number];
  /** Relative velocity motor and absolute force or torque cap. */
  readonly motor?: { readonly speed: number; readonly maxEffort: number };
  readonly breakForce?: number;
  readonly breakTorque?: number;
  /** World reaction force and pure couple applied to B at its anchor. */
  readonly reaction?: JointReaction & {
    /** Signed guide stop force along the solve-time idler axis, in N. */
    readonly idlerStopForce?: number;
    readonly motor?: JointReaction;
    readonly mimic?: JointReaction;
    /** Per-gear world torques keep other gear trains readable after a release. */
    readonly planetary?: JointReaction & {
      readonly gears?: ReadonlyMap<string, readonly number[]>;
    };
    /** Per-pack world torques keep other packs readable after a release. */
    readonly clutch?: JointReaction & { readonly packs?: ReadonlyMap<string, readonly number[]> };
    /** Independent transmissions sharing these bearings. */
    readonly shaftGearbox?: JointReaction & {
      readonly gearboxes?: ReadonlyMap<string, readonly number[]>;
    };
    /** Individual power units acting on the same bearings. */
    readonly shaftEngine?: JointReaction & {
      readonly engines?: ReadonlyMap<string, readonly number[]>;
    };
    /** Individual converter torques retain independent channels on shared shafts. */
    readonly torqueConverter?: JointReaction & {
      readonly converters?: ReadonlyMap<string, readonly number[]>;
    };
    readonly spring?: JointReaction;
    readonly steering?: JointReaction;
  };
}

/** Angular coupling on three ports. A false entry denotes a grounded port.
 * Normalize the coefficients for the mass solve and retain the authored ratios
 * for position and speed readback. */
export interface PlanetaryRecord<Port = JointHandle> {
  readonly id: string;
  readonly ports: readonly (Port | false)[];
  readonly ratios: readonly number[];
  readonly coefficients: readonly number[];
  readonly phase: number;
  /** Independent viscous wheel-to-carrier reactions in port order. */
  readonly bearings?: {
    readonly damping: readonly number[];
    readonly impulse: Float64Array;
    readonly force: Float64Array;
  };
  /** Gear tooth properties measured at the last port. */
  readonly mesh?: {
    readonly stiffness?: number;
    readonly damping: number;
    readonly backlash: number;
    readonly pitchRadius?: number;
  };
  readonly stabilization: number;
  readonly impulse: Float64Array;
  readonly force: Float64Array;
}

/** Velocity-only torque limiter. A false port denotes a stationary shaft. */
export interface ClutchRecord<Port = JointHandle> {
  /** Apply constant track brake torque opposing the entering relative speed. */
  sampledBrake?: true;
  readonly id: string;
  readonly ports: readonly (Port | false)[];
  limits: readonly [number, number];
  modulation: number;
  /** Optional lumped clutch pack. State stores sensible energy relative
   * to ambient, total generated heat and net rejected heat, in joules. */
  readonly thermal?: {
    readonly heatCapacity: number;
    readonly ambientTemperature: number;
    readonly cooling: number;
    readonly fade?: {
      readonly start: number;
      readonly end: number;
      readonly minimumFactor: number;
    };
    readonly wearEnergy?: number;
    readonly initialWear: number;
    readonly state: Float64Array;
  };
  readonly impulse: Float64Array;
  readonly force: Float64Array;
}

/** Hydrodynamic torque converter. Port order is impeller, turbine, stator. */
export interface TorqueConverterRecord<Port = JointHandle> {
  readonly id: string;
  readonly ports: readonly (Port | false)[];
  readonly capacityFactor: readonly (readonly [number, number])[];
  readonly torqueRatio: readonly (readonly [number, number])[];
  readonly speedReference: 'pump' | 'stator';
  /** Lumped oil temperature scales the capacity coefficient K. */
  readonly thermal?: {
    readonly heatCapacity: number;
    readonly ambientTemperature: number;
    readonly cooling: number;
    readonly initialEnergy: number;
    readonly capacityScale?: readonly (readonly [number, number])[];
    /** Stored energy, fluid work, cooler rejection and transfer to gearbox packs in J. */
    readonly state: Float64Array;
  };
  readonly impulse: Float64Array;
  readonly force: Float64Array;
}

/** Torque on the crank and its opposing block. The rotor inertias are
 * supplied by the bodies or links. Angles and speeds use radians and seconds. */
export interface ShaftEngineRecord<Port = JointHandle> {
  readonly id: string;
  readonly ports: readonly (Port | false)[];
  readonly torqueCurve: readonly (readonly [number, number])[];
  readonly lossCurve?: readonly (readonly [number, number])[];
  readonly governor?: {
    readonly starterTorque: number;
    readonly starterSpeed: number;
    readonly fireSpeed: number;
    readonly stallSpeed: number;
    readonly idleSpeed: number;
    readonly idleGain: number;
    readonly responseTime: number;
    readonly cutoffSpeed?: number;
  };
  command: { readonly throttle: number; readonly ignition: boolean; readonly starter: boolean };
  /** Running latch and current manifold charge fraction. */
  readonly state: Float64Array;
  readonly impulse: Float64Array;
  readonly force: Float64Array;
  /** Signed combustion, starter and parasitic drag contributions at the crank. */
  readonly loads: { readonly impulse: Float64Array; readonly force: Float64Array };
}

/** Three-port, input-referred, finite-capacity stepped transmission. */
export interface ShaftGearboxRecord<Port = JointHandle> {
  readonly id: string;
  readonly ports: readonly (Port | false)[];
  readonly gears: readonly number[];
  readonly reverseRatio?: number;
  readonly shiftBands?: readonly (readonly [number, number])[];
  readonly torqueLimit: number;
  readonly synchronizerTorque: number;
  readonly syncTolerance: number;
  readonly releaseTime: number;
  readonly neutralTime: number;
  readonly engageTime: number;
  readonly minimumHold: number;
  selector: 'auto' | number;
  /** Shared plate calibration. Each gear keeps its own thermal history. */
  readonly thermal?: Omit<NonNullable<ClutchRecord<Port>['thermal']>, 'state'> & {
    readonly initialEnergy: number;
  };
  /** Gear, requested gear, phase, phase time, nominal capacity, change count and slip work.
   * Thermal gearboxes append the applied capacity, then [stored, generated, rejected]
   * energy in joules per forward gear and finally reverse when present. */
  readonly state: Float64Array;
  readonly impulse: Float64Array;
  readonly force: Float64Array;
}

/** Joints of a world, keyed by handle. */
export interface JointStore {
  /** Named three-port constraints on existing shaft joints. */
  planetaries?: Map<string, PlanetaryRecord>;
  clutches?: Map<string, ClutchRecord>;
  torqueConverters?: Map<string, TorqueConverterRecord>;
  shaftEngines?: Map<string, ShaftEngineRecord>;
  shaftGearboxes?: Map<string, ShaftGearboxRecord>;
  /** Next handle to hand out. */
  next: number;
  /** Live joints. */
  readonly byHandle: Map<JointHandle, JointRecord>;
}
