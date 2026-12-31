import {
  COMBINE_RULES,
  type BodyHandle,
  type CombineRule,
  type RayHit,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, colliderPose, directionToWorld, pointToWorld } from './collision/pose';
import { add, cross, dot, length, neg, scale, sub, unit } from './collision/vector';
import { raycast, type QueryFilter } from './collision/queries';
import { COMBINERS } from './dynamics/solver';
import {
  createMappedPowertrain,
  previewPowertrain,
  setPowertrainState,
  type AutomaticTransmissionOptions,
  type CVTTransmissionOptions,
  type MappedPowertrain,
  type PowertrainState,
  type PowertrainTelemetry,
} from './vehicle-powertrain';
import {
  createVehicleShaftDrive,
  previewVehicleShaftDrive,
  vehicleShaftState,
  setVehicleShaftState,
  type VehicleShaftDrive,
  type VehicleShaftDriveOptions,
  type VehicleShaftDriveState,
  type VehicleShaftTelemetry,
} from './vehicle-shafts';
import {
  checkedSpinAxes,
  initialSpinAxes,
  steeredAxis,
  spinReaction,
  spinTransport,
  type VehicleSpinTransport,
} from './vehicle-spin';
import type { DifferentialLocks } from './vehicle-driveline';
import { vehicleHousing, validateHousing } from './vehicle-housing';
import { PendingLoads, requireEnabledChassis } from './dynamics/pending-loads';
import { trailingHeading } from './vehicle-trailing';
import { pac02Transport, readRelaxedSlip } from './pac02';
import { pac89RollingLimit } from './pac89';
import { checkTireRadius, hasTread, prepareTread, radialForce } from './tmeasy';
import { singlePointContact, type TireSinglePointContact } from './tire-single-point';
import { fourPointContact, type TireFourPointContact } from './tire-four-point';
import { mixedTread, solveTread, type VehicleTreadState } from './vehicle-tread';
import {
  checkStripCount,
  envelopeContact,
  tireFrame,
  type TireEnvelopeContact,
} from './tire-envelope';
import {
  commandRack,
  heading as wheelHeading,
  steeringMoment,
  type VehicleSteeringRack,
} from './vehicle-steering';
import { columnBodies } from './vehicle-column';
import {
  checkedSteeringMode,
  computeLimitedSlipBiases,
  computeWheelSteerAngles,
  legacySteerAngles,
  resolveVehicleAxles,
  validateMultiAxleSteering,
  type ResolvedVehicleAxle,
  type VehicleAxleOptions,
  type VehicleSteeringMode,
} from './vehicle-multi-axle';
import {
  applyRockerBogieDamping,
  checkedRockerBogie,
  getVehicleRockerBogieState,
  mountRockerBogie,
  rockerBogieBodies,
  rockerBogieCornerMass,
  type VehicleRockerBogie,
  type VehicleRockerBogieLinkOptions,
  type VehicleRockerBogieOptions,
  type VehicleRockerBogieSideHandles,
  type VehicleRockerBogieSideState,
  type VehicleRockerBogieState,
} from './vehicle-rocker-bogie';
import { checkedTire, patchForces, type TireInput, type TireModel, type TireForces } from './tires';
import { fields, scalar } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { previewRayWheel, type WheelContact } from './dynamics/controller';
import {
  getBodyType,
  getMass,
  getPosition,
  getLinearVelocity,
  getAngularVelocity,
} from './world/bodies';
import { stepSoilWheels, type Soil, type SoilContact, type SoilContactShear } from './soil';
import { rearLinkage } from './vehicle-axle';
import { checkedShear } from './soil-wheel';
import { readValue } from './world/validate';
import {
  checkedSuspension,
  checkStruts,
  mountStruts,
  strutTarget,
  suspensionBodies,
  suspensionCornerMass,
  type VehicleStrut,
  type VehicleSuspensionOptions,
} from './vehicle-suspension';
export {
  getVehicleSuspensionState,
  getVehicleAntiRollState,
  getVehicleSteeringState,
  setVehicleSteering,
  setVehicleTelescopeLength,
  applyVehicleHandwheelLoad,
  setVehicleEnabled,
  detachVehicleSuspension,
  type VehicleStrut,
  type VehicleSuspensionOptions,
  type VehicleSuspensionState,
} from './vehicle-suspension';

export {
  stepShaftDriveline,
  type DrivenAxleOptions,
  type ShaftDrivelineOptions,
  type DifferentialLocks,
  type ConicalGearState,
  type ShaftDrivelineTelemetry,
  type ShaftDrivelineStand,
  type ShaftDrivelineInput,
  type ShaftDrivelineResult,
} from './vehicle-driveline';
export type {
  ShaftFlexOptions,
  ShaftTwist,
  ShaftFlexState,
  ShaftFlexReaction,
  ShaftFlexTelemetry,
} from './vehicle-torsion';
export type { ShaftHousingReaction } from './vehicle-housing';
export type { HalfShaftOptions, AxleHalfShafts } from './vehicle-halfshaft';
export * from './vehicle-powertrain';
export type { VehicleSpinReaction, VehicleSpinTransport } from './vehicle-spin';
export type {
  VehicleShaftDrive,
  VehicleShaftDriveOptions,
  VehicleShaftDriveState,
  VehicleShaftTelemetry,
} from './vehicle-shafts';

export type {
  VehicleTelescope,
  VehicleTelescopeOptions,
  VehicleTelescopeState,
} from './vehicle-telescope';
export type {
  VehicleTrailingArmOptions,
  VehicleTrailingArm,
  VehicleTrailingArmState,
} from './vehicle-trailing';
export type {
  VehicleThreeLinkAxleOptions,
  VehicleThreeLinkAxle,
  VehicleThreeLinkAxleState,
  VehicleAxleLink,
  VehicleAxleLinkOptions,
  VehicleAxleLinkState,
} from './vehicle-three-link';
export type {
  VehicleMacPherson,
  VehicleMacPhersonState,
  VehicleMacPhersonOptions,
} from './vehicle-macpherson';
export type { VehicleLeafAxleOptions, VehicleLeafAxle, VehicleLeafAxleState } from './vehicle-leaf';
export type { VehicleTreadState, VehicleTreadStrip } from './vehicle-tread';
export type { VehicleCardan, VehicleCardanOptions, VehicleCardanState } from './vehicle-cardan';

export type { VehicleSuspensionStops, VehicleStopState } from './vehicle-stops';
export type {
  VehicleColumnOptions,
  VehicleSteeringColumn,
  VehicleColumnState,
  VehicleSteeringRotor,
} from './vehicle-column';
export type { VehiclePitman, VehiclePitmanState, VehiclePitmanOptions } from './vehicle-pitman';
export type {
  VehicleSteeringOptions,
  VehicleSteeringRack,
  VehicleSteeringState,
  VehicleTieRod,
  VehicleTieRodState,
} from './vehicle-steering';

export type {
  VehicleAntiRollArm,
  VehicleAntiRollArmState,
  VehicleAntiRollOptions,
  VehicleAntiRollState,
  VehicleAxles,
  VehicleShockOptions,
  VehicleShockState,
} from './vehicle-axle';

export type {
  VehicleArmOptions,
  VehicleArm,
  VehicleArmState,
  VehicleWishboneOptions,
  VehicleWishbone,
  VehicleWishboneState,
} from './vehicle-wishbone';
export {
  getVehicleRockerBogieState,
  type VehicleRockerBogie,
  type VehicleRockerBogieLinkOptions,
  type VehicleRockerBogieOptions,
  type VehicleRockerBogieSideHandles,
  type VehicleRockerBogieSideState,
  type VehicleRockerBogieState,
  type VehicleAxleOptions,
  type VehicleSteeringMode,
};

/** Multi-axle wheeled vehicle configuration (2 or more axles), local forward +Z and up +Y. */
export interface VehicleOptions {
  readonly wheelbase: number;
  readonly track: number;
  /** Optional N-axle layout (2+ axles, 6x6, 8x8, etc.) overriding the 2-axle rectangular footprint. */
  readonly axles?: readonly VehicleAxleOptions[];
  /** Rear-axle steering gain for 2-axle 4WS (-1 counter-steer, +1 parallel, 0 default). Mutually exclusive with axles. */
  readonly rearSteerRatio?: number;
  /** Multi-axle steering mode ('ackermann' default, 'counter' or 'crab'). */
  readonly steeringMode?: VehicleSteeringMode;
  /** Optional explicit longitudinal turn center Z_icr (m) in chassis local +Z for multi-axle Ackermann. */
  readonly steeringCenterZ?: number;
  /** Physical 6-wheel rocker-bogie rover suspension with differential bar. Requires 3 axles and excludes suspension/shaftDrive. */
  readonly rockerBogie?: VehicleRockerBogieOptions;
  /** Height of the suspension mounts relative to the chassis origin. */
  readonly anchorY: number;
  readonly radius: number;
  readonly restLength: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly friction: number;
  readonly cornering: number;
  /** Configure a combined-slip model and independent wheel state. */
  readonly tire?: TireModel;
  /** Alternate tread shear law when the vehicle drives on deformable soil. */
  readonly soilShear?: SoilContactShear;
  /** Split tire support between exposed pavement and soil. Requires suspension and tread strips. */
  readonly mixedTerrain?: boolean;
  /** TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala terrain sampling. Single-point, four-point and envelope methods use a +Y-up terrain. Default ray. */
  readonly tireContact?: 'ray' | 'singlePoint' | 'envelope' | 'fourPoint';
  /** Equal-width lateral tread elements (1–64). Requires envelope contact and explicit integration. */
  readonly treadStrips?: number;
  /** TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala slip and rolling moment. PAC02 and Chrono Fiala use entering speeds. Other tread models default to implicit. */
  readonly tireIntegration?: 'explicit' | 'implicit';
  /** Wheel torque from the effective radius (default) or the projected
   * hub moment of a single disc with explicit tire integration. */
  readonly spindleTorque?: 'effectiveRadius' | 'contactMoment';
  /** Optional physical wheel carriers. Without these, suspension is massless. */
  readonly suspension?: VehicleSuspensionOptions;
  /** Per-wheel spindle tilt in radians, positive toward local +Y. Requires TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala width. */
  readonly camber?: readonly number[];
  /** Optional tire/road friction mixing for the inertial model. */
  readonly frictionRule?: CombineRule;
  /** Inertia of each wheel (kg m²), required with tire. */
  readonly wheelInertia?: number;
  /** Input-shaft inertia in kg m². With shaftDrive this is the positive crank inertia. */
  readonly drivetrainInertia?: number;
  /** Optional two-map engine, stepped automatic or CVT and physical flywheel. Requires wheel inertia. */
  readonly automatic?: AutomaticTransmissionOptions;
  /** Physical engine, converter, shifts and differentials. Requires explicit TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala. */
  readonly shaftDrive?: VehicleShaftDriveOptions;
  /** Apply the vector reaction due to steering, carrier and chassis rotation. */
  readonly spinTransport?: boolean;
  /** Centre steering limit in radians. With a rack this sets full-scale mean yaw at assembly. */
  readonly maxSteer: number;
  /** Combined torque of all four service brakes in N m. */
  readonly maxBrakeTorque: number;
  /** Front axle fractions, each in [0,1]. */
  readonly frontBrake: number;
  readonly frontDrive: number;
  /** Ordered pairs of shaft rpm and full-throttle torque in N m. */
  readonly torqueCurve: readonly (readonly number[])[];
  readonly gears: readonly number[];
  readonly reverseRatio: number;
  readonly finalDrive: number;
  readonly efficiency: number;
}

/** Vehicle model and its current state. */
export interface Vehicle {
  readonly chassis: BodyHandle;
  readonly options: VehicleOptions;
  /** Present for a vehicle with a mapped engine and automatic transmission. */
  readonly powertrain?: MappedPowertrain;
  readonly shaftDrive?: VehicleShaftDrive;
  /** Present for a vehicle with physical suspension. Wheel order follows telemetry. */
  readonly struts?: readonly VehicleStrut[];
  /** Present for a 6-wheel rover with physical rocker-bogie linkage and differential bar. */
  readonly rockerBogie?: VehicleRockerBogie;
  /** The front rack, when physical steering is enabled. */
  readonly rack?: VehicleSteeringRack;
  /** Present only when an inertial tire model was selected. */
  readonly state?: {
    readonly wheelSpeeds: Float64Array;
    readonly wheelAngles: Float64Array;
    readonly bristles?: Float64Array;
    readonly relaxedSlip?: Float64Array;
    readonly spinAxes?: Float64Array;
  };
}

/** Control inputs for the vehicle. */
export interface VehicleInput {
  readonly throttle: number;
  readonly brake: number;
  /** Signed steering in [-1,1]. Positive steers toward +X. */
  readonly steering: number;
  /** Optional runtime steering mode override ('ackermann', 'counter' or 'crab'). */
  readonly steeringMode?: VehicleSteeringMode;
  /** Optional end-of-step Ackermann steering for spin transport only, in [-1,1]. */
  readonly nextSteering?: number;
  /** -1 reverse, 0 neutral, 1 through gears.length forward, or 'auto' for automatic shifting. */
  readonly gear: number | 'auto';
  /** Engagement fraction. Mapped engine clutch defaults to one. Shaft converter lockup defaults to zero. */
  readonly clutch?: number;
  /** Shaft engine commands. Ignition defaults on and starter defaults off. */
  readonly ignition?: boolean;
  readonly starter?: boolean;
  /** Independent axle and center clutch commands for shaftDrive.driveline. */
  readonly differentialLocks?: DifferentialLocks;
}

/** Wheel attached to a vehicle. */
export interface VehicleWheel {
  readonly anchor: readonly number[];
  /** Entering wheel heading relative to the chassis in radians. */
  readonly steering: number;
  /** Signed road contact moment about an optional physical kingpin, N m. */
  readonly roadSteeringTorque?: number;
  /** Estimated signed speed at the tyre in m/s relative to the world. */
  readonly speed: number;
  /** Drive torque reaching the wheel in N m, after any flexible half-shaft. */
  readonly driveTorque: number;
  readonly contact: WheelContact | undefined;
  /** End-of-step spin rate and unwrapped angle, rad/s and rad. */
  readonly angularSpeed?: number;
  readonly angle?: number;
  /** Service torque directly at the wheel in N m. Zero for an inboard brake. */
  readonly brakeTorque?: number;
  /** Signed rolling resistance torque in N m. */
  readonly rollingTorque?: number;
  /** Absent while airborne and in the default ideal rolling model. */
  readonly tire?: TireForces;
  /** Total external force and hub moment from both surfaces in mixed terrain mode. */
  readonly combined?: {
    readonly force: readonly number[];
    readonly moment: readonly number[];
    readonly axleTorque: number;
  };
  /** Wrench about the wheel hub when a deformable terrain is supplied. */
  readonly soil?: SoilContact;
  /** Signed component of the soil moment about the positive spin axis, in N m. */
  readonly soilTorque?: number;
  /** Road couple about the hub in world axes and its signed projection
   * on the positive spin axis, in N m. Present for loaded contactMoment discs. */
  readonly spindle?: { readonly moment: readonly number[]; readonly axleTorque: number };
  /** Sampled profile and load shares when using envelope contact. */
  readonly envelope?: TireEnvelopeContact;
  /** Contributing four-point probes and final patch while loaded. */
  readonly fourPoint?: TireFourPointContact;
  /** Disc bottom and final projected contact when using single-point contact. */
  readonly singlePoint?: TireSinglePointContact;
  /** Per-strip envelope samples, loads and their hub moment for a width-resolved tread. */
  readonly tread?: VehicleTreadState;
}

/** Measurements from the vehicle simulation. */
export interface VehicleTelemetry {
  readonly rpm: number;
  readonly engineTorque: number;
  readonly ratio: number;
  /** Updated engine and transmission state, including output torque and shift timing. */
  readonly powertrain?: PowertrainTelemetry;
  /** End speeds, shift phase and accepted shaft and chassis reactions. */
  readonly shaftDrive?: VehicleShaftTelemetry;
  /** Additional gyroscopic moments and spin angular momentum in world axes. */
  readonly spinTransport?: VehicleSpinTransport;
  /** Front -X, front +X, rear -X, rear +X. */
  readonly wheels: readonly VehicleWheel[];
}

/** A detached, JSON-serializable controller checkpoint. Save alongside the world snapshot. */
export interface VehicleState {
  /** Previous map exchange and optional flywheel and clutch state. */
  readonly powertrain?: PowertrainState;
  readonly shaftDrive?: VehicleShaftDriveState;
  /** Four wheel axes followed by transverse and optional longitudinal drive axes, flat xyz triples. */
  readonly spinAxes?: readonly number[];
  readonly wheelSpeeds: readonly number[];
  readonly wheelAngles: readonly number[];
  /** TMeasy, TMsimple, PAC89 and PAC02. One longitudinal/lateral displacement pair (m) per wheel and strip, wheel first. */
  readonly bristles?: readonly number[];
  /** Transient PAC02 only. Ratio and angle (rad) per wheel and strip in bristle order. */
  readonly relaxedSlip?: readonly number[];
}

/** Read the initialized vehicle state. */
export function getVehicleState(vehicle: Vehicle): VehicleState {
  if (!vehicle.state) throw new RangeError('wheel state requires an inertial vehicle');
  return {
    ...(vehicle.powertrain && { powertrain: { ...vehicle.powertrain.state } }),
    ...(vehicle.shaftDrive && { shaftDrive: vehicleShaftState(vehicle.shaftDrive) }),
    wheelSpeeds: Array.from(vehicle.state.wheelSpeeds),
    wheelAngles: Array.from(vehicle.state.wheelAngles),
    ...(vehicle.state.spinAxes && { spinAxes: Array.from(vehicle.state.spinAxes) }),
    ...(vehicle.state.bristles && { bristles: Array.from(vehicle.state.bristles) }),
    ...(vehicle.state.relaxedSlip && { relaxedSlip: Array.from(vehicle.state.relaxedSlip) }),
  };
}

/** Replace all four signed wheel speeds (rad/s) and accumulated angles (rad) atomically. */
export function setVehicleState(vehicle: Vehicle, state: VehicleState): void {
  if (!vehicle.state) throw new RangeError('wheel state requires an inertial vehicle');
  fields('vehicle state', state, [
    'wheelSpeeds',
    'wheelAngles',
    ...(vehicle.state.bristles ? ['bristles'] : []),
    ...(vehicle.state.relaxedSlip ? ['relaxedSlip'] : []),
    ...(vehicle.state.spinAxes ? ['spinAxes'] : []),
    ...(vehicle.powertrain ? ['powertrain'] : []),
    ...(vehicle.shaftDrive ? ['shaftDrive'] : []),
  ]);
  const relaxedSlip = vehicle.state.relaxedSlip
    ? readRelaxedSlip(state.relaxedSlip, vehicle.state.relaxedSlip.length)
    : undefined;
  const axes = vehicle.state.spinAxes
    ? checkedSpinAxes(state.spinAxes, vehicle.state.spinAxes.length)
    : undefined;
  const bristles = vehicle.state.bristles
    ? readValue('bristles', state.bristles, {
        components: vehicle.state.bristles.length,
        rule: 'finite',
      })
    : undefined;
  const wheelCount = vehicle.state.wheelSpeeds.length;
  const vector = (key: keyof VehicleState) =>
    readValue(key, state[key], { components: wheelCount, rule: 'finite' });
  const speeds = vector('wheelSpeeds'),
    angles = vector('wheelAngles');
  if (vehicle.powertrain) setPowertrainState(vehicle.powertrain, state.powertrain!);
  if (vehicle.shaftDrive) setVehicleShaftState(vehicle.shaftDrive, state.shaftDrive!);
  vehicle.state.wheelSpeeds.set(speeds);
  vehicle.state.wheelAngles.set(angles);
  if (bristles) vehicle.state.bristles!.set(bristles);
  if (relaxedSlip) vehicle.state.relaxedSlip!.set(relaxedSlip);
  if (axes) vehicle.state.spinAxes!.set(axes);
}

function initialSpeeds(
  world: World,
  chassis: BodyHandle,
  o: VehicleOptions,
  axles: readonly ResolvedVehicleAxle[]
) {
  const pose = bodyPose(world, chassis);
  const forward = directionToWorld(pose, [0, 0, 1]);
  const wheelCount = axles.length * 2;
  return Float64Array.from({ length: wheelCount }, (_, i) => {
    const axle = axles[Math.floor(i / 2)]!;
    const hub = pointToWorld(pose, [
      ((i % 2 === 0 ? -1 : 1) * axle.track) / 2,
      axle.anchorY - (o.suspension?.initialLength ?? axle.restLength),
      axle.z,
    ]);
    const toe = i < 2 ? (o.suspension?.steering?.toe ?? 0) : 0;
    const heading = toe
      ? directionToWorld(pose, [(i === 0 ? 1 : -1) * Math.sin(toe), 0, Math.cos(toe)])
      : forward;
    const rolling = dot(velocityAtPoint(world, chassis, hub), heading) / axle.radius;
    if (!o.shaftDrive?.housingFeedback) return rolling;
    const axis = steeredAxis(pose, 0, o.camber?.[i] ?? 0);
    return rolling - dot(axis, getAngularVelocity(world, chassis));
  });
}

function chassisMass(world: World, chassis: BodyHandle): number {
  if (world.dims !== 3 || getBodyType(world, chassis) !== 'dynamic')
    throw new RangeError('Expected a dynamic 3D chassis');
  return scalar('chassis mass', getMass(world, chassis));
}

/** Compact CVT input. Vehicle.options retains the standard automatic settings shape. */
export interface CVTVehicleOptions extends Omit<VehicleOptions, 'automatic'> {
  readonly automatic: CVTTransmissionOptions;
}

/** Multi-axle input where wheelbase, frontDrive and frontBrake derive automatically from axles. */
export interface MultiAxleVehicleOptions extends Omit<
  VehicleOptions,
  'wheelbase' | 'frontDrive' | 'frontBrake' | 'axles'
> {
  readonly axles: readonly VehicleAxleOptions[];
  readonly wheelbase?: number;
  readonly frontDrive?: number;
  readonly frontBrake?: number;
}

function compactCVT(
  v: VehicleOptions | CVTVehicleOptions | MultiAxleVehicleOptions
): v is CVTVehicleOptions {
  return v.automatic?.cvt !== undefined && v.automatic.shiftBands === undefined;
}

/** Validate and detach an authored driveline and suspension from its input data. */
export function createVehicle(
  world: World,
  chassis: BodyHandle,
  options: VehicleOptions | CVTVehicleOptions | MultiAxleVehicleOptions
): Vehicle;
export function createVehicle(world: World, chassis: BodyHandle, options: VehicleOptions): Vehicle;
export function createVehicle(
  world: World,
  chassis: BodyHandle,
  input: VehicleOptions | CVTVehicleOptions | MultiAxleVehicleOptions
): Vehicle {
  chassisMass(world, chassis);
  const positive = [
    'track',
    'radius',
    'restLength',
    'stiffness',
    'maxSteer',
    'reverseRatio',
    'finalDrive',
  ] as const;
  const nonnegative = ['damping', 'friction', 'cornering', 'maxBrakeTorque'] as const;
  fields('vehicle', input, [
    'wheelbase',
    'frontDrive',
    'frontBrake',
    'efficiency',
    ...positive,
    ...nonnegative,
    'anchorY',
    'axles',
    'rearSteerRatio',
    'steeringMode',
    'steeringCenterZ',
    'rockerBogie',
    'torqueCurve',
    'gears',
    'tire',
    'tireContact',
    'soilShear',
    'mixedTerrain',
    'treadStrips',
    'tireIntegration',
    'spindleTorque',
    'suspension',
    'camber',
    'frictionRule',
    'wheelInertia',
    'drivetrainInertia',
    'automatic',
    'shaftDrive',
    'spinTransport',
  ]);
  for (const name of positive) scalar(name, input[name]);
  for (const name of nonnegative) scalar(name, input[name], 'nonNegative');
  scalar('efficiency', input.efficiency, 'unitInterval');
  scalar('anchorY', input.anchorY, 'finite');
  const resolved = resolveVehicleAxles(input);
  const { axles } = resolved;
  const wheelCount = axles.length * 2;
  const steeringMode = checkedSteeringMode(input.steeringMode);
  if (input.steeringCenterZ !== undefined)
    scalar('steeringCenterZ', input.steeringCenterZ, 'finite');
  const options: VehicleOptions = {
    ...(compactCVT(input)
      ? { ...input, automatic: { ...input.automatic, shiftBands: [] } }
      : (input as VehicleOptions)),
    wheelbase: resolved.wheelbase,
    frontDrive: resolved.frontDrive,
    frontBrake: resolved.frontBrake,
    ...(input.axles !== undefined && {
      axles: Object.freeze(input.axles.map((a) => Object.freeze({ ...a }))),
    }),
  };
  const checkedRb =
    options.rockerBogie === undefined ? undefined : checkedRockerBogie(options.rockerBogie, axles);
  if (checkedRb && options.suspension !== undefined)
    throw new RangeError('rockerBogie cannot be combined with suspension');
  if (checkedRb && options.shaftDrive !== undefined)
    throw new RangeError('rockerBogie cannot be combined with shaftDrive');
  if (options.shaftDrive !== undefined && axles.length !== 2)
    throw new RangeError('shaftDrive requires exactly two axles');
  if (options.spinTransport !== undefined && typeof options.spinTransport !== 'boolean')
    throw new TypeError('spinTransport must be boolean');
  if (options.spinTransport && !options.tire)
    throw new RangeError('spinTransport requires wheel inertia');
  if (
    options.spinTransport &&
    options.drivetrainInertia &&
    !options.shaftDrive &&
    options.automatic?.clutchTorque === undefined
  )
    throw new RangeError('spinTransport requires a physical rotor or zero drivetrainInertia');
  if (options.suspension?.steering === undefined)
    validateMultiAxleSteering(axles, options.maxSteer, steeringMode, options.steeringCenterZ);
  if (
    options.shaftDrive !== undefined &&
    (options.tireIntegration !== 'explicit' ||
      !hasTread(options.tire) ||
      options.automatic !== undefined)
  )
    throw new RangeError(
      'shaftDrive requires explicit TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala and excludes automatic'
    );
  if (options.automatic !== undefined && !options.tire)
    throw new RangeError('automatic transmission requires an inertial tire model');
  if (!Array.isArray(options.gears) || !options.gears.length)
    throw new TypeError('Expected positive gear ratios');
  const gears = Object.freeze(Array.from(options.gears, (ratio) => scalar('gear ratio', ratio)));
  if (!Array.isArray(options.torqueCurve) || options.torqueCurve.length < 2)
    throw new TypeError('Expected at least two torque curve samples');
  let last = -1;
  const torqueCurve = Object.freeze(
    Array.from(options.torqueCurve, (pair) => {
      const sample = readValue('torqueCurve', pair, {
        components: 2,
        rule: options.automatic === undefined ? 'nonNegative' : 'finite',
      });
      if (sample[0]! <= last) throw new RangeError('Engine rpm must increase strictly');
      last = sample[0]!;
      return Object.freeze(sample);
    })
  );
  if (
    options.tireContact !== undefined &&
    options.tireContact !== 'ray' &&
    options.tireContact !== 'singlePoint' &&
    options.tireContact !== 'envelope' &&
    options.tireContact !== 'fourPoint'
  )
    throw new RangeError('unknown tire contact method');
  if (
    (options.tireContact === 'envelope' ||
      options.tireContact === 'singlePoint' ||
      options.tireContact === 'fourPoint' ||
      options.camber !== undefined ||
      options.suspension?.wishbone !== undefined ||
      options.suspension?.frontMacPherson !== undefined ||
      options.suspension?.rearTrailingArm !== undefined ||
      options.suspension?.rearLeafAxle !== undefined ||
      options.suspension?.rearThreeLinkAxle !== undefined) &&
    (!hasTread(options.tire) || options.tire.width === undefined)
  )
    throw new RangeError(
      'camber, wishbone, MacPherson, rear arm or beam, single-point, four-point and envelope contact require TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala tire width'
    );
  if (
    options.tireIntegration !== undefined &&
    (!hasTread(options.tire) ||
      (options.tireIntegration !== 'explicit' && options.tireIntegration !== 'implicit'))
  )
    throw new RangeError(
      'expected explicit or implicit TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala integration'
    );
  if (
    options.spindleTorque !== undefined &&
    options.spindleTorque !== 'effectiveRadius' &&
    options.spindleTorque !== 'contactMoment'
  )
    throw new RangeError('unknown spindle torque method');
  if (
    options.spindleTorque === 'contactMoment' &&
    (options.tireIntegration !== 'explicit' ||
      !options.tireContact ||
      options.tireContact === 'ray' ||
      options.treadStrips !== undefined)
  )
    throw new RangeError('contactMoment requires explicit disc contact without tread strips');
  if (options.mixedTerrain !== undefined && typeof options.mixedTerrain !== 'boolean')
    throw new TypeError('mixedTerrain must be boolean');
  if (
    options.mixedTerrain &&
    ((!options.suspension && !checkedRb) || options.treadStrips === undefined)
  )
    throw new RangeError('mixedTerrain requires physical suspension and treadStrips');
  if (options.treadStrips !== undefined) {
    checkStripCount(options.treadStrips);
    if (options.tireContact !== 'envelope' || options.tireIntegration !== 'explicit')
      throw new RangeError('treadStrips requires envelope contact and explicit tire integration');
  }
  if (options.tireContact !== undefined && options.tireContact !== 'ray')
    scalar('squared radius', options.radius ** 2);
  if (options.suspension !== undefined && !hasTread(options.tire))
    throw new RangeError(
      'unsprung suspension requires a TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala tire'
    );
  if (
    options.soilShear !== undefined &&
    ((!options.suspension && !checkedRb) ||
      !hasTread(options.tire) ||
      options.tire.width === undefined)
  )
    throw new RangeError('soil shear requires physical suspension and tire width');
  if (options.tire?.model === 'chronoFiala' && options.tireIntegration === 'implicit')
    throw new RangeError('Chrono Fiala requires explicit wheel integration');
  if (options.tire?.model === 'pac02' && options.tireIntegration === 'implicit')
    throw new RangeError('PAC02 requires explicit wheel integration');
  if (options.tire !== undefined) {
    const tire = checkedTire(options.tire);
    if (hasTread(tire) && options.tireContact === 'fourPoint')
      scalar('squared width', tire.width! ** 2);
    if (hasTread(tire)) {
      for (const axle of axles) checkTireRadius(tire, axle.radius);
    }
    const camber =
      options.camber === undefined
        ? undefined
        : Object.freeze(
            readValue('camber', options.camber, { components: wheelCount, rule: 'finite' })
          );
    if (camber?.some((a) => Math.abs(a) >= Math.PI / 2))
      throw new RangeError('camber outside upright range');
    if (options.frictionRule !== undefined && !COMBINE_RULES.includes(options.frictionRule))
      throw new RangeError('unknown tire friction rule');
    scalar('wheelInertia', options.wheelInertia);
    if (options.drivetrainInertia !== undefined)
      scalar('drivetrainInertia', options.drivetrainInertia, 'nonNegative');
    const driveSq = axles.reduce((sum, a) => sum + a.driveShare ** 2, 0);
    // A weighted wheel speed sees sum(share^2 / I) under a common output impulse.
    const powertrain =
      options.automatic === undefined
        ? undefined
        : createMappedPowertrain({
            automatic: options.automatic,
            gears,
            torqueCurve,
            reverseRatio: options.reverseRatio,
            finalDrive: options.finalDrive,
            efficiency: options.efficiency,
            ...(options.drivetrainInertia !== undefined && {
              drivetrainInertia: options.drivetrainInertia,
            }),
            ...(options.automatic?.clutchTorque !== undefined && {
              outputInertia: (2 * options.wheelInertia!) / driveSq,
            }),
          });
    const suspension =
      options.suspension === undefined
        ? undefined
        : checkedSuspension(options.suspension, options.restLength, options.track);
    const state = {
      wheelSpeeds: initialSpeeds(world, chassis, options, axles),
      wheelAngles: new Float64Array(wheelCount),
      ...(options.spinTransport && {
        spinAxes: initialSpinAxes(bodyPose(world, chassis), options, wheelCount),
      }),
      ...(tire.model === 'pac02' &&
        tire.relaxation && {
          relaxedSlip: new Float64Array(2 * wheelCount * (options.treadStrips ?? 1)),
        }),
      ...(hasTread(tire) &&
        tire.model !== 'chronoFiala' && {
          bristles: new Float64Array(2 * wheelCount * (options.treadStrips ?? 1)),
        }),
    };
    const shaftDrive =
      options.shaftDrive === undefined
        ? undefined
        : createVehicleShaftDrive(options, state.wheelSpeeds);
    if (shaftDrive?.options.housingFeedback)
      validateHousing(
        world,
        chassis,
        state.spinAxes!,
        shaftDrive.inertias,
        shaftDrive.longitudinalCount ?? 0,
        options.wheelInertia!
      );
    const soilShear = options.soilShear === undefined ? undefined : checkedShear(options.soilShear);
    const rockerBogie = checkedRb && mountRockerBogie(world, chassis, axles, checkedRb);
    return Object.freeze({
      chassis,
      ...(shaftDrive && { shaftDrive }),
      options: Object.freeze({
        ...options,
        ...(soilShear && { soilShear }),
        gears,
        torqueCurve,
        ...(powertrain && { automatic: powertrain.options.automatic }),
        ...(shaftDrive && { shaftDrive: shaftDrive.options }),
        tire,
        ...(camber && { camber }),
        ...(suspension && { suspension }),
      }),
      ...(powertrain && { powertrain }),
      ...(suspension && mountStruts(world, chassis, options, suspension, axles)),
      ...(rockerBogie && { rockerBogie }),
      state: Object.freeze(state),
    });
  }
  if (
    options.wheelInertia !== undefined ||
    options.drivetrainInertia !== undefined ||
    options.frictionRule !== undefined
  )
    throw new TypeError('inertia and a tire friction rule require a tire model');
  const rockerBogie = checkedRb && mountRockerBogie(world, chassis, axles, checkedRb);
  return Object.freeze({
    chassis,
    ...(rockerBogie && { rockerBogie }),
    options: Object.freeze({ ...options, gears, torqueCurve }),
  });
}

function engineTorque(options: VehicleOptions, rpm: number): number {
  const curve = options.torqueCurve;
  for (let i = 1; i < curve.length; i++) {
    const a = curve[i - 1]!,
      b = curve[i]!;
    if (rpm <= b[0]!) {
      const t = (rpm - a[0]!) / (b[0]! - a[0]!);
      return a[1]! + t * (b[1]! - a[1]!);
    }
  }
  return 0;
}

interface WheelCommand {
  anchor: number[];
  endSteering?: number;
  steering: number;
  forward: number[];
  speed: number;
  share: number;
  brakeShare: number;
  radius: number;
  restLength: number;
  stiffness: number;
  damping: number;
}

/** Solve the bounded wheel torque, including static brake lock. */
function wheelSpin(
  initial: number,
  drive: number,
  brake: number,
  rolling: number,
  dt: number,
  inertia: number,
  smooth = false,
  explicit = false,
  fittedTorque?: number
) {
  const sampled = explicit
    ? (fittedTorque ?? -rolling * (smooth ? Math.tanh(initial) : Math.sign(initial)))
    : 0;
  const freeTorque = (initial * inertia) / dt + drive + sampled;
  const brakeTorque = -Math.sign(freeTorque) * Math.min(Math.abs(freeTorque), brake);
  const remaining = freeTorque + brakeTorque;
  if (explicit)
    return { angularSpeed: (remaining * dt) / inertia, brakeTorque, rollingTorque: sampled };
  if (smooth && rolling > 0) {
    // The tread rolling moment is proportional to tanh of the end rate.
    // Newton from zero approaches the unique positive root from below.
    const free = (Math.abs(remaining) * dt) / inertia,
      gain = (rolling * dt) / inertia;
    let rate = 0;
    for (let i = 0; i < 32; i++) {
      const t = Math.tanh(rate);
      const change = (free - rate - gain * t) / (1 + gain * (1 - t * t));
      rate += change;
      if (Math.abs(change) <= 1e-13 * (1 + rate)) break;
    }
    const angularSpeed = Math.sign(remaining) * rate;
    return { angularSpeed, brakeTorque, rollingTorque: -rolling * Math.tanh(angularSpeed) };
  }
  const rollingTorque = -Math.sign(remaining) * Math.min(Math.abs(remaining), rolling);
  const angularSpeed = ((remaining + rollingTorque) * dt) / inertia;
  return { angularSpeed, brakeTorque, rollingTorque };
}

/**
 * Implicit Euler for slip, wheel momentum and a quarter-car estimate of
 * relative road acceleration. Bracket each reaction within the traction
 * bound of the selected curve. The tread law includes the elastic tread limit.
 */
function solveTire(
  model: TireModel,
  input: TireInput,
  response: number,
  spin: (force: number) => ReturnType<typeof wheelSpin>,
  tm?: ReturnType<typeof prepareTread>
) {
  const bound = tm?.bound ?? input.normalLoad * input.friction;
  const tol = 1e-10 * Math.max(1, bound);
  const lateralStop = -input.lateralSpeed / response;
  let lo = -bound,
    hi = bound;
  for (let i = 0; ; i++) {
    const x = (lo + hi) / 2;
    const longitudinalSpeed = input.longitudinalSpeed + response * x;
    const { angularSpeed } = spin(x);
    // Stored tread strain can supply a lateral reaction even from rest.
    let left = tm ? -bound : Math.max(-bound, Math.min(0, lateralStop)),
      right = tm ? bound : Math.min(bound, Math.max(0, lateralStop));
    let tire: TireForces;
    for (let j = 0; ; j++) {
      const y = (left + right) / 2;
      const lateralSpeed = input.lateralSpeed + response * y;
      const candidate = { ...input, longitudinalSpeed, lateralSpeed, angularSpeed };
      tire = tm ? tm.evaluate(candidate) : patchForces(model, candidate);
      const residual = tire.lateralForce - y;
      if (j === 40 || Math.abs(residual) <= tol || left === right) break;
      if (residual > 0) left = y;
      else right = y;
    }
    const residual = tire.longitudinalForce - x;
    if (i === 40 || Math.abs(residual) <= tol || lo === hi) return tire;
    if (residual > 0) lo = x;
    else hi = x;
  }
}

/** Sample a support at its own contact point. Conveyor motion affects
 * slip but does not create a suspension damping force. */
function supportMotion(world: World, o: VehicleOptions, hit: RayHit) {
  const surface = world.colliders.byHandle.get(hit.collider)!;
  const roadRule = surface.combine?.friction;
  const rule =
    COMBINE_RULES[
      Math.max(
        o.frictionRule ? COMBINE_RULES.indexOf(o.frictionRule) : -1,
        roadRule ? COMBINE_RULES.indexOf(roadRule) : -1
      )
    ];
  return {
    road: velocityAtPoint(world, hit.body, hit.point),
    conveyor: surface.surfaceVelocity
      ? directionToWorld(colliderPose(world, surface), surface.surfaceVelocity)
      : undefined,
    friction: rule ? COMBINERS[rule](o.friction, surface.friction) : o.friction,
    inverse: getBodyType(world, hit.body) === 'dynamic' ? 1 / getMass(world, hit.body) : 0,
  };
}

function roadMotion(world: World, o: VehicleOptions, hit: RayHit, envelope?: TireEnvelopeContact) {
  if (!envelope || envelope.supports.length === 1) return supportMotion(world, o, hit);
  let road = [0, 0, 0],
    conveyor = [0, 0, 0],
    friction = 0,
    inverse = 0;
  for (const { hit, weight } of envelope.supports) {
    const part = supportMotion(world, o, hit);
    road = add(road, scale(part.road, weight));
    if (part.conveyor) conveyor = add(conveyor, scale(part.conveyor, weight));
    friction += weight * part.friction;
    // Reaction and measured velocity each contain one factor of weight.
    inverse += weight * weight * part.inverse;
  }
  return { road, conveyor, friction, inverse };
}

interface SolvedWheel {
  shaft?: { torque: number; axis: readonly number[] };
  report: VehicleWheel & { angle: number; angularSpeed: number };
  couple: readonly number[];
  reaction: readonly number[];
  bristles: ArrayLike<number>;
  loadedBody: BodyHandle;
}

function inertialWheels(
  world: World,
  vehicle: Vehicle,
  axles: readonly ResolvedVehicleAxle[],
  wheels: WheelCommand[],
  mass: number,
  ratio: number,
  axleTorque: number,
  input: VehicleInput,
  dt: number,
  rotorSpeed?: number,
  soil?: Soil
) {
  const { options: o, chassis } = vehicle;
  const state = vehicle.state!,
    model = o.tire!;
  const wheelCount = wheels.length;
  const lsdBiases = vehicle.shaftDrive
    ? undefined
    : computeLimitedSlipBiases(axles, state.wheelSpeeds, o.wheelInertia!, dt);
  const pose = bodyPose(world, chassis);
  const down = directionToWorld(pose, [0, -1, 0]);
  const explicit =
    o.tireIntegration === 'explicit' || model.model === 'pac02' || model.model === 'chronoFiala';
  // A physical rotor is advanced by the clutch impulse and must not be counted twice.
  const reflected =
    vehicle.powertrain || vehicle.shaftDrive ? 0 : (o.drivetrainInertia ?? 0) * ratio * ratio;
  const spindle = (wheel: WheelCommand, i: number) => {
    const strut = vehicle.struts?.[i];
    const upright =
      strut && (strut.wishbone || strut.tieRod || rearLinkage(strut))
        ? bodyPose(world, strut.body)
        : pose;
    const wheelDown = upright === pose ? down : directionToWorld(upright, [0, -1, 0]);
    const heading = directionToWorld(upright, wheel.forward);
    const tilt = o.camber?.[i] ?? 0;
    const nominal = cross(heading, wheelDown);
    const axle = tilt
      ? sub(scale(nominal, Math.cos(tilt)), scale(wheelDown, Math.sin(tilt)))
      : nominal;
    const target =
      wheel.endSteering === undefined ? axle : steeredAxis(upright, wheel.endSteering, tilt);
    return { strut, upright, heading, nominal, axle, target };
  };
  const flywheelReaction = (loads: PendingLoads) => {
    if (rotorSpeed !== undefined) {
      // A transverse engine stores spin angular momentum independently of
      // the driven wheels. React only its net speed change on the chassis.
      const change = rotorSpeed - vehicle.powertrain!.state.rotorSpeed!;
      const torque = scalar('flywheel reaction', (-o.drivetrainInertia! * change) / dt, 'finite');
      loads.add(chassis, [0, 0, 0], directionToWorld(pose, [torque, 0, 0]));
    }
  };
  const struts = vehicle.struts;
  const rb = vehicle.rockerBogie;
  const suspension =
    struts || rb
      ? new Set([
          ...(struts ? struts.flatMap(suspensionBodies) : []),
          ...(rb ? rockerBogieBodies(rb) : []),
        ])
      : undefined;
  if (vehicle.rack) suspension!.add(vehicle.rack.body);
  if (vehicle.rack?.pitman) suspension!.add(vehicle.rack.pitman.arm);
  const column = vehicle.rack?.column;
  const shafts = column ? columnBodies(column) : [];
  for (const body of shafts) suspension!.add(body);
  const frontMass = vehicle.rack
    ? (getMass(world, vehicle.rack.body) +
        (vehicle.rack.pitman ? getMass(world, vehicle.rack.pitman.arm) : 0) +
        shafts.reduce((sum, body) => sum + getMass(world, body), 0)) /
      2
    : 0;
  const filter: QueryFilter = {
    excludeBody: chassis,
    excludeSensors: true,
    ...(suspension && { predicate: (_, c) => !suspension.has(c.body) }),
  };
  // Sample road profiles and soil from the same entering hub poses.
  const hubs = wheels.map((wheel, i) => {
    const frame = spindle(wheel, i);
    const rbWheel = rb?.wheels[i];
    const hub = frame.strut
      ? getPosition(world, frame.strut.body)
      : rbWheel
        ? pointToWorld(bodyPose(world, rbWheel.body), rbWheel.localHub)
        : undefined;
    const mixed =
      soil && o.mixedTerrain && hub && hasTread(model)
        ? mixedTread(world, soil, hub, frame.axle, wheel.radius, model.width!, filter)
        : undefined;
    return { ...frame, hub, rbWheel, mixed };
  });
  const solveWheel = (wheel: WheelCommand, i: number, ground?: SoilContact): SolvedWheel => {
    const {
      anchor,
      steering,
      speed,
      share,
      brakeShare,
      radius: wheelRadius,
      restLength: wheelRestLength,
      stiffness: wheelStiffness,
      damping: wheelDamping,
    } = wheel;
    const inertia = scalar('reflected wheel inertia', o.wheelInertia! + reflected * share);
    const initial = state.wheelSpeeds[i]!;
    const driveTorque = axleTorque * share + (lsdBiases ? lsdBiases[i]! : 0);
    const service = input.brake * o.maxBrakeTorque * brakeShare;
    const { strut, upright, heading, nominal, axle, hub, rbWheel, mixed } = hubs[i]!;
    const mount = pointToWorld(pose, anchor);
    const loadedBody = strut?.body ?? rbWheel?.body ?? chassis;
    // Rotor coordinates are relative to their moving housing. The tyre
    // sees absolute spin including the projection of chassis rotation.
    const surfaceSpin = vehicle.shaftDrive?.options.housingFeedback
      ? initial + dot(axle, getAngularVelocity(world, chassis))
      : initial;
    if ((ground || o.treadStrips !== undefined) && hasTread(model)) {
      const stride = 2 * (o.treadStrips ?? 1);
      const road =
        !ground || mixed
          ? solveTread({
              ...(mixed && { exposed: mixed.exposed }),
              world,
              body: loadedBody,
              model,
              side: i % 2 ? 'right' : 'left',
              options: o,
              spring: {
                radius: wheelRadius,
                restLength: wheelRestLength,
                stiffness: wheelStiffness,
                damping: wheelDamping,
              },
              ...(rbWheel && { carrier: { tireDamping: o.rockerBogie?.tireDamping ?? 0 } }),
              center: hub ?? add(mount, scale(down, wheelRestLength)),
              axle,
              down,
              initial: surfaceSpin,
              dt,
              filter,
              memory: state.bristles?.subarray(stride * i, stride * (i + 1)),
              relaxedSlip: state.relaxedSlip?.subarray(stride * i, stride * (i + 1)),
              ...(strut &&
                hub && {
                  compression:
                    strutTarget(world, strut, wheelRestLength) - dot(sub(hub, mount), down),
                }),
              surface: (e) => roadMotion(world, o, e.hit, e),
            })
          : undefined;
      const {
        tread,
        contact,
        tire,
        couple = [0, 0, 0],
        rollingTorque = 0,
        bristles = new Float64Array(stride),
      } = road ?? {};
      // One brake, drive and inertia serve the whole tread. All tread laws use
      // effective rolling radius. Soil contributes its full hub moment.
      const soilTorque = ground ? dot(ground.torque, axle) : 0;
      const totalTorque = (tread?.axleTorque ?? 0) + soilTorque;
      const { angularSpeed, brakeTorque } = vehicle.shaftDrive
        ? { angularSpeed: initial, brakeTorque: 0 }
        : wheelSpin(initial, driveTorque + totalTorque, service, 0, dt, inertia);
      const angle = state.wheelAngles[i]! + dt * angularSpeed;
      const spinTorque = scale(axle, (-o.wheelInertia! * (angularSpeed - initial)) / dt);
      const reaction = add(ground ? add(ground.torque, couple) : couple, spinTorque);
      const force = ground
        ? contact
          ? add(contact.force, ground.force)
          : ground.force
        : contact?.force;
      const moment = ground
        ? tread
          ? add(tread.moment, ground.torque)
          : ground.torque
        : tread?.moment;
      const tie = strut?.tieRod;
      const roadSteeringTorque =
        tie && force && moment ? steeringMoment(pose, upright, tie, hub!, force, moment) : 0;
      if (
        ![
          angle,
          angularSpeed,
          brakeTorque,
          totalTorque,
          roadSteeringTorque,
          ...reaction,
          ...(force ?? []),
          ...(moment ?? []),
        ].every(Number.isFinite)
      )
        throw new RangeError('wheel dynamics overflow');
      return {
        report: {
          anchor,
          steering,
          speed,
          driveTorque,
          contact,
          angularSpeed,
          angle,
          brakeTorque,
          rollingTorque,
          ...(tread && { tread }),
          ...(tire && { tire }),
          ...(ground && { soil: ground, soilTorque }),
          ...(mixed && { combined: { force: force!, moment: moment!, axleTorque: totalTorque } }),
          ...(tie && { roadSteeringTorque }),
        },
        ...(vehicle.shaftDrive && { shaft: { torque: totalTorque, axis: axle } }),
        bristles,
        reaction,
        couple,
        loadedBody,
      };
    }
    const useDisc = o.tireContact !== undefined && o.tireContact !== 'ray';
    const disc = useDisc && hasTread(model) && down[1]! < -1e-6;
    const center = disc ? (hub ?? add(mount, scale(down, wheelRestLength))) : undefined;
    const spring =
      disc && !strut && !rbWheel
        ? { travel: wheelRestLength, stiffness: wheelStiffness, tire: model }
        : undefined;
    const sampled =
      center && disc
        ? o.tireContact === 'singlePoint'
          ? singlePointContact(world, center, axle, wheelRadius, filter, spring)
          : o.tireContact === 'fourPoint'
            ? fourPointContact(world, center, axle, wheelRadius, model.width!, filter, spring)
            : envelopeContact(world, center, axle, wheelRadius, filter, spring)
        : undefined;
    const envelope = sampled && 'envelope' in sampled ? sampled.envelope : undefined;
    const fourPoint = sampled && 'fourPoint' in sampled ? sampled.fourPoint : undefined;
    const singlePoint = sampled && 'singlePoint' in sampled ? sampled.singlePoint : undefined;
    const patch = envelope ?? fourPoint ?? singlePoint;
    const hit = useDisc
      ? patch?.hit
      : raycast(
          world,
          hub ?? mount,
          down,
          hub ? wheelRadius : wheelRestLength + wheelRadius,
          filter
        );
    const tilted = hasTread(model) && model.width !== undefined;
    const frame = patch ?? (tilted && hit ? tireFrame(axle, hit.normal) : undefined);
    const tangent =
      hit && dot(hit.normal, down) < -1e-6
        ? tilted
          ? frame?.lateral
          : unit(cross(hit.normal, heading), 1e-9)
        : undefined;
    const side = tangent ?? nominal;
    let contact: WheelContact | undefined;
    let tire: TireForces | undefined;
    let rolling = 0,
      radius = wheelRadius;
    let rollingAtForce: ((force: number) => number) | undefined;
    let bristles: readonly [number, number] = [0, 0];
    const spin = (force: number) =>
      wheelSpin(
        initial,
        driveTorque - radius * force,
        service,
        rollingAtForce ? rollingAtForce(force) : rolling,
        dt,
        inertia,
        hasTread(model) && model.model !== 'pac89',
        explicit,
        tire?.rollingTorque
      );
    if (hit && tangent) {
      const n = hit.normal,
        forward = frame?.forward ?? cross(side, n);
      const {
        road,
        conveyor,
        friction,
        inverse: roadInverse,
      } = roadMotion(world, o, hit, envelope);
      const relative = sub(
        velocityAtPoint(world, loadedBody, hub ?? patch?.center ?? hit.point),
        road
      );
      const velocity = conveyor ? sub(relative, conveyor) : relative;
      const compression =
        strut && hub
          ? strutTarget(world, strut, wheelRestLength) - dot(sub(hub, mount), down)
          : rbWheel
            ? Math.max(0, wheelRadius - hit.distance)
            : (sampled?.compression ??
              Math.min(wheelRestLength, wheelRadius + wheelRestLength - hit.distance));
      const depth = patch?.depth ?? (hub ? Math.max(0, wheelRadius - hit.distance) : undefined);
      const elastic =
        depth !== undefined && hasTread(model)
          ? radialForce(model, wheelRadius, depth)
          : wheelStiffness * compression;
      // The rigid guide provides its own spring and damper. At an unsprung
      // carrier only tire compliance and hub-to-road velocity load the tread.
      const damping = strut
        ? (o.suspension?.tireDamping ?? 0)
        : rbWheel
          ? (o.rockerBogie?.tireDamping ?? (hasTread(model) ? 0 : wheelDamping))
          : wheelDamping;
      const normalLoad = Math.max(0, elastic - damping * dot(relative, n));
      if (!Number.isFinite(normalLoad)) throw new RangeError('wheel load overflow');
      // A separating damper can unload a geometric overlap completely.
      // Preserve the existing massless ray report at zero load.
      if (depth === undefined || normalLoad > 0) {
        rolling =
          model.model === 'pac02' || model.model === 'chronoFiala'
            ? 0
            : (model.rollingResistance ?? 0) * normalLoad * wheelRadius;
        const input = {
          radius: wheelRadius,
          normalLoad,
          friction,
          longitudinalSpeed: dot(velocity, forward),
          lateralSpeed: dot(velocity, side),
          angularSpeed: surfaceSpin,
          ...(frame && { camber: frame.camber }),
          ...(depth !== undefined && { deflection: depth }),
          ...(model.model === 'pac02' && { side: i % 2 ? ('right' as const) : ('left' as const) }),
          ...((model.model === 'tmeasy' || model.model === 'tmsimple') &&
            model.startup && { time: world.time }),
        };
        // Guide constraints couple carrier and sprung mass transversely.
        const supported =
          mass / wheelCount +
          (strut?.tieRod ? frontMass : 0) +
          (strut ? suspensionCornerMass(world, strut) : 0) +
          (rb ? rockerBogieCornerMass(world, rb, i) : 0);
        const response = dt * (1 / supported + wheelCount * roadInverse);
        const tm = hasTread(model)
          ? prepareTread(
              model,
              input,
              state.bristles ? [state.bristles[2 * i]!, state.bristles[2 * i + 1]!] : undefined,
              pac02Transport(state.relaxedSlip, 2 * i, dt)
            )
          : undefined;
        if (tm) {
          radius = tm.effectiveRadius;
          if (model.model === 'pac89') {
            // Hub velocity determines the PAC89 rolling limit. During the
            // implicit search evaluate its ramp at each trial hub speed.
            rolling = pac89RollingLimit(model, normalLoad, radius, input.longitudinalSpeed);
            if (!explicit)
              rollingAtForce = (force) =>
                pac89RollingLimit(
                  model,
                  normalLoad,
                  radius,
                  input.longitudinalSpeed + response * force
                );
          } else rolling *= tm.startup;
        }
        tire = explicit && tm ? tm.evaluate(input) : solveTire(model, input, response, spin, tm);
        // The inner force search only reads the old tread state. Advance it
        // exactly once at the accepted wheel rate and relative patch speed.
        if (tm)
          bristles = tm.advance(
            explicit
              ? input
              : {
                  ...input,
                  longitudinalSpeed: input.longitudinalSpeed + response * tire.longitudinalForce,
                  lateralSpeed: input.lateralSpeed + response * tire.lateralForce,
                  angularSpeed: spin(tire.longitudinalForce).angularSpeed,
                },
            dt
          );
        const force = add(
          scale(n, normalLoad),
          add(scale(forward, tire.longitudinalForce), scale(side, tire.lateralForce))
        );
        contact = { hit, compression, normalLoad, force };
      }
    }
    const project = o.spindleTorque === 'contactMoment';
    const spinState =
      vehicle.shaftDrive || project
        ? {
            angularSpeed: initial,
            brakeTorque: 0,
            rollingTorque:
              tire?.rollingTorque ??
              -rolling *
                (model.model === 'pac89' ? Math.sign(surfaceSpin) : Math.tanh(surfaceSpin)),
          }
        : spin(tire?.longitudinalForce ?? 0);
    const { rollingTorque } = spinState;
    let couple = add(
      scale(side, rollingTorque),
      scale(hit?.normal ?? down, tire?.aligningMoment ?? 0)
    );
    if (frame && tire?.overturningMoment)
      couple = add(couple, scale(frame.forward, tire.overturningMoment));
    // Keep the tyre law's radius for slip, but let an explicitly sampled
    // road wrench act at its actual support(s), including at grade breaks.
    let spindle: VehicleWheel['spindle'];
    if (project && contact && patch) {
      let moment = couple;
      const supports = envelope?.supports ?? [{ hit: contact.hit, weight: 1 }];
      for (const { hit, weight } of supports)
        moment = add(moment, scale(cross(sub(hit.point, patch.center), contact.force), weight));
      const axleTorque = dot(axle, moment);
      if (![...moment, axleTorque].every(Number.isFinite))
        throw new RangeError('spindle torque overflow');
      spindle = { moment, axleTorque };
    }
    const { angularSpeed, brakeTorque } =
      project && !vehicle.shaftDrive
        ? wheelSpin(initial, driveTorque + (spindle?.axleTorque ?? 0), service, 0, dt, inertia)
        : spinState;
    const angle = state.wheelAngles[i]! + dt * angularSpeed;
    // Remove only the moment stored as wheel angular momentum. The road
    // still sees the full contact couple, and the bearing sees the balance.
    const spinTorque = (-o.wheelInertia! * (angularSpeed - initial)) / dt;
    const reaction = add(couple, scale(tilted || state.spinAxes ? axle : side, spinTorque));
    if (
      ![
        angle,
        angularSpeed,
        brakeTorque,
        rollingTorque,
        ...bristles,
        ...reaction,
        ...couple,
        ...(contact?.force ?? []),
        ...Object.values(tire ?? {}),
      ].every(Number.isFinite)
    )
      throw new RangeError('wheel dynamics overflow');
    const tie = strut?.tieRod;
    let roadSteeringTorque = 0;
    if (tie && contact) {
      const supports = envelope?.supports ?? [{ hit: contact.hit, weight: 1 }];
      for (const { hit, weight } of supports)
        roadSteeringTorque +=
          weight * steeringMoment(pose, upright, tie, hit.point, contact.force, couple);
      scalar('kingpin moment', roadSteeringTorque, 'finite');
    }
    const report = {
      ...(tie && { roadSteeringTorque }),
      anchor,
      steering,
      speed,
      driveTorque,
      contact,
      angularSpeed,
      angle,
      brakeTorque,
      rollingTorque,
      ...(tire ? { tire } : {}),
      ...(contact && envelope && { envelope }),
      ...(contact && fourPoint && { fourPoint }),
      ...(contact && singlePoint && { singlePoint }),
      ...(spindle && { spindle }),
    };
    return {
      report,
      couple,
      reaction,
      bristles,
      loadedBody,
      ...(vehicle.shaftDrive && {
        shaft: {
          axis: axle,
          torque: spindle?.axleTorque ?? rollingTorque - radius * (tire?.longitudinalForce ?? 0),
        },
      }),
    };
  };
  const loads = new PendingLoads(world);
  let solved: SolvedWheel[] = [];
  let shaft: ReturnType<typeof previewVehicleShaftDrive> | undefined;
  let transport: VehicleSpinTransport | undefined;
  // Stage the complete batch before any wheel, terrain or body update.
  const prepare = (batch?: readonly SoilContact[]) => {
    solved = wheels.map((w, i) => solveWheel(w, i, batch?.[i]));
    if (vehicle.shaftDrive) {
      // All four tire loads enter the same solve. Only the wheel momentum
      // increment at its own upright is removed from the road reaction.
      shaft = previewVehicleShaftDrive(
        vehicle.shaftDrive,
        input,
        state.wheelAngles,
        state.wheelSpeeds,
        solved.map((s) => s.shaft!.torque),
        dt,
        vehicle.shaftDrive.options.housingFeedback
          ? vehicleHousing(
              world,
              chassis,
              pose,
              state.spinAxes!,
              hubs.map((h) => h.target),
              solved,
              dt
            )
          : undefined
      );
      for (const [i, w] of shaft.wheels.entries()) {
        const s = solved[i]!;
        const change = (-o.wheelInertia! * (w.angularSpeed - state.wheelSpeeds[i]!)) / dt;
        s.reaction = add(s.reaction, scale(s.shaft!.axis, change));
        s.report = { ...s.report, ...w };
      }
      loads.add(
        chassis,
        [0, 0, 0],
        directionToWorld(pose, [
          shaft.report.housingTorque,
          0,
          shaft.report.longitudinalHousingTorque ?? 0,
        ])
      );
    }
    if (state.spinAxes) {
      const history = state.spinAxes;
      const wheels = solved.map((s, i) => {
        const { axle, upright, target } = hubs[i]!;
        const carrier = upright === pose ? chassis : s.loadedBody;
        const w = spinReaction(
          history,
          i,
          axle,
          getAngularVelocity(world, carrier),
          o.wheelInertia! * state.wheelSpeeds[i]!,
          o.wheelInertia! * s.report.angularSpeed,
          dt,
          target
        );
        s.reaction = add(s.reaction, w.transportTorque);
        return w;
      });
      const momentum = shaft?.momentum();
      const { old, next } =
        momentum ??
        (rotorSpeed === undefined
          ? { old: 0, next: 0 }
          : {
              old: o.drivetrainInertia! * vehicle.powertrain!.state.rotorSpeed!,
              next: o.drivetrainInertia! * rotorSpeed,
            });
      const drive = spinReaction(
        history,
        wheelCount,
        directionToWorld(pose, [1, 0, 0]),
        getAngularVelocity(world, chassis),
        old,
        next,
        dt
      );
      const longitudinal =
        momentum?.longitudinal &&
        spinReaction(
          history,
          wheelCount + 1,
          directionToWorld(pose, [0, 0, 1]),
          getAngularVelocity(world, chassis),
          momentum.longitudinal.old,
          momentum.longitudinal.next,
          dt
        );
      transport = spinTransport(wheels, drive, longitudinal);
      if (longitudinal) loads.add(chassis, [0, 0, 0], longitudinal.transportTorque);
      loads.add(chassis, [0, 0, 0], drive.transportTorque);
    }
    for (const [i, { report, reaction, couple, loadedBody }] of solved.entries()) {
      if (report.contact) {
        const { hit, force } = report.contact;
        const patches = report.tread?.strips ?? [{ force, couple, envelope: report.envelope }];
        for (const patch of patches) {
          const supports = patch.envelope?.supports ?? [{ hit, weight: 1 }];
          for (const { hit: point, weight } of supports) {
            loads.contact(
              loadedBody,
              point.body,
              weight === 1 ? patch.force : scale(patch.force, weight),
              point.point
            );
            if (getBodyType(world, point.body) === 'dynamic')
              loads.add(
                point.body,
                [0, 0, 0],
                weight === 1 ? neg(patch.couple) : scale(patch.couple, -weight)
              );
          }
        }
      }
      const { rbWheel, hub } = hubs[i]!;
      if (rbWheel && report.soil) {
        // The arm centre is not the hub, so the force keeps its lever arm.
        loads.atPoint(loadedBody, report.soil.force, hub!);
        loads.add(loadedBody, [0, 0, 0], reaction);
      } else loads.add(loadedBody, report.soil?.force ?? [0, 0, 0], reaction);
    }
    applyRockerBogieDamping(world, vehicle, loads);
    flywheelReaction(loads);
  };
  if (soil !== undefined) {
    if ((!vehicle.struts && !vehicle.rockerBogie) || !hasTread(model) || model.width === undefined)
      throw new RangeError('soil wheels require physical suspension and tire width');
    const width = model.width;
    const treads = hubs.map(({ strut, rbWheel, axle, hub, mixed }, i) => {
      const body = strut ? strut.body : rbWheel!.body;
      return {
        center: hub!,
        axis: axle,
        radius: wheels[i]!.radius,
        width,
        velocity: strut ? getLinearVelocity(world, body) : velocityAtPoint(world, body, hub!),
        angularVelocity: add(getAngularVelocity(world, body), scale(axle, state.wheelSpeeds[i]!)),
        ...(o.soilShear && { shear: o.soilShear }),
        ...(mixed && { covered: mixed.covered }),
      };
    });
    stepSoilWheels(soil, treads, dt, prepare);
  } else prepare();
  loads.commit();
  shaft?.commit();
  if (transport) {
    for (const [i, w] of transport.wheels.entries()) state.spinAxes!.set(w.predictedAxis, i * 3);
    state.spinAxes!.set(transport.drive.predictedAxis, wheelCount * 3);
    if (transport.longitudinal)
      state.spinAxes!.set(transport.longitudinal.predictedAxis, (wheelCount + 1) * 3);
  }
  // Commit only loaded patches. Uncovered strips, including those now
  // supported entirely by soil, release their previous slip history.
  const slip = state.relaxedSlip;
  slip?.fill(0);
  const reports = solved.map(({ report, bristles }, i) => {
    const { angle, angularSpeed } = report;
    state.wheelSpeeds[i] = angularSpeed;
    state.wheelAngles[i] = angle;
    state.bristles?.set(bristles, bristles.length * i);
    if (slip && report.tire) {
      if (report.tread) {
        for (const strip of report.tread.strips) {
          const offset = bristles.length * i + 2 * strip.index;
          slip[offset] = strip.tire.relaxedSlipRatio!;
          slip[offset + 1] = strip.tire.relaxedSlipAngle!;
        }
      } else {
        slip[2 * i] = report.tire.relaxedSlipRatio!;
        slip[2 * i + 1] = report.tire.relaxedSlipAngle!;
      }
    }
    return report;
  });
  return { reports, shaft, ...(transport && { spinTransport: transport }) };
}

/**
 * Apply suspension, drive, steering and braking loads once before each fixed step.
 * Supplying soil advances one four-wheel batch. Set mixedTerrain to include exposed road supports.
 */
export function applyVehicle(
  world: World,
  vehicle: Vehicle,
  input: VehicleInput,
  dt: number,
  soil?: Soil
): VehicleTelemetry {
  const { options: o, chassis } = vehicle;
  requireEnabledChassis(world, chassis);
  const mass = chassisMass(world, chassis);
  checkStruts(world, vehicle, true);
  if (soil !== undefined && !vehicle.struts && !vehicle.rockerBogie)
    throw new RangeError('soil wheels require physical suspension and tire width');
  scalar('dt', dt);
  fields('vehicle input', input, [
    'throttle',
    'brake',
    'steering',
    'steeringMode',
    'gear',
    ...(vehicle.powertrain || vehicle.shaftDrive?.options.lockupTorque !== undefined
      ? ['clutch']
      : []),
    ...(vehicle.shaftDrive ? ['starter', 'ignition'] : []),
    ...(vehicle.shaftDrive?.longitudinalCount ? ['differentialLocks'] : []),
    ...(vehicle.state?.spinAxes && !vehicle.rack ? ['nextSteering'] : []),
  ]);
  const { throttle, brake, steering, gear } = input;
  const steeringMode = checkedSteeringMode(input.steeringMode ?? o.steeringMode);
  scalar('throttle', throttle, 'unitInterval');
  scalar('brake', brake, 'unitInterval');
  scalar('steering', steering, 'finite');
  if (Math.abs(steering) > 1) throw new RangeError('Steering outside [-1,1]');
  if (
    input.nextSteering !== undefined &&
    Math.abs(scalar('nextSteering', input.nextSteering, 'finite')) > 1
  )
    throw new RangeError('nextSteering outside [-1,1]');
  if (gear === 'auto' && !vehicle.powertrain && !vehicle.shaftDrive)
    throw new RangeError('automatic shifting requires a mapped powertrain');
  if (gear !== 'auto' && (!Number.isInteger(gear) || gear < -1 || gear > o.gears.length))
    throw new RangeError('Unavailable gear');
  const manualRatio =
    gear === 'auto'
      ? 0
      : scalar(
          'drive ratio',
          o.finalDrive * (gear === -1 ? -o.reverseRatio : gear === 0 ? 0 : o.gears[gear - 1]!),
          'finite'
        );
  const { axles } = resolveVehicleAxles(o);
  const wheelCount = axles.length * 2;
  const pose = bodyPose(world, chassis);
  const legacySteering =
    o.axles === undefined &&
    !o.rearSteerRatio &&
    o.steeringCenterZ === undefined &&
    steeringMode === 'ackermann';
  const steerAnglesFor = (command: number) =>
    legacySteering
      ? legacySteerAngles(o.wheelbase!, o.track, o.maxSteer, command)
      : computeWheelSteerAngles(axles, o.maxSteer, command, steeringMode, o.steeringCenterZ);
  const steerAngles = steerAnglesFor(steering);
  const endSteerAngles =
    input.nextSteering === undefined ? undefined : steerAnglesFor(input.nextSteering);
  const wheels: WheelCommand[] = Array.from({ length: wheelCount }, (_, i) => {
    const axle = axles[Math.floor(i / 2)]!;
    const x = ((i % 2 === 0 ? -1 : 1) * axle.track) / 2;
    const anchor = [x, axle.anchorY, axle.z];
    // A physical rack steers the upright itself. Keep the tyre aligned
    // with its carrier even while the servo lags the driver's request.
    const strut = vehicle.struts?.[i];
    const rbWheel = vehicle.rockerBogie?.wheels[i];
    const rear = rearLinkage(strut);
    const frame =
      strut && (strut.wishbone || strut.tieRod || rear) ? bodyPose(world, strut.body) : pose;
    const angle = rear
      ? trailingHeading(pose, frame)
      : strut?.tieRod
        ? wheelHeading(pose, frame)
        : steerAngles[i]!;
    const forward = rear || strut?.tieRod ? [0, 0, 1] : [Math.sin(angle), 0, Math.cos(angle)];
    const hub = rbWheel
      ? pointToWorld(bodyPose(world, rbWheel.body), rbWheel.localHub)
      : pointToWorld(pose, [x, axle.anchorY - axle.restLength, anchor[2]!]);
    const velocity = vehicle.struts
      ? getLinearVelocity(world, vehicle.struts[i]!.body)
      : rbWheel
        ? velocityAtPoint(world, rbWheel.body, hub)
        : velocityAtPoint(world, chassis, hub);
    // Suspension pitch turns the carrier about the bearing. Project the rolling
    // direction into the chassis plane so bump velocity alone adds no road speed.
    const rollingDirection = rear
      ? directionToWorld(pose, [Math.sin(angle), 0, Math.cos(angle)])
      : directionToWorld(frame, forward);
    const speed = dot(velocity, rollingDirection);
    const share = axle.driveShare / 2;
    const brakeShare = axle.brakeShare / 2;
    return {
      anchor,
      steering: angle,
      forward,
      speed,
      share,
      brakeShare,
      radius: axle.radius,
      restLength: axle.restLength,
      stiffness: axle.stiffness,
      damping: axle.damping,
      ...(endSteerAngles !== undefined &&
        axle.steerRatio !== 0 && {
          endSteering: endSteerAngles[i]!,
        }),
    };
  });
  if (vehicle.shaftDrive) {
    const { reports, shaft, spinTransport } = inertialWheels(
      world,
      vehicle,
      axles,
      wheels,
      mass,
      0,
      0,
      input,
      dt,
      undefined,
      soil
    );
    if (vehicle.rack) commandRack(world, vehicle, steering);
    const shaftDrive = shaft!.report;
    return {
      wheels: reports,
      ...(spinTransport && { spinTransport }),
      shaftDrive,
      rpm: shaft!.rpm,
      engineTorque: shaftDrive.engine.torques[0]!,
      ratio: shaftDrive.gearbox.ratio,
    };
  }
  // A weighted sum of one radius can round away from it.
  const meanRadius =
    o.axles === undefined ? o.radius : axles.reduce((sum, a) => sum + a.radius * a.driveShare, 0);
  const road = vehicle.state
    ? wheels.reduce((speed, w, i) => speed + vehicle.state!.wheelSpeeds[i]! * w.radius * w.share, 0)
    : wheels.reduce((speed, w) => speed + w.speed * w.share, 0);
  const powertrain =
    vehicle.powertrain &&
    previewPowertrain(
      vehicle.powertrain,
      {
        gear,
        throttle,
        speed: road / meanRadius,
        ...(input.clutch !== undefined && { clutch: input.clutch }),
      },
      dt
    );
  const ratio = powertrain?.ratio ?? manualRatio;
  const rpm =
    powertrain?.rpm ??
    scalar(
      'engine rpm',
      Math.max(o.torqueCurve[0]![0]!, (Math.abs(road * ratio) * 30) / (Math.PI * meanRadius)),
      'nonNegative'
    );
  const torque = powertrain?.engineTorque ?? engineTorque(o, rpm) * throttle;
  const axleTorque =
    powertrain?.outputTorque ?? scalar('axle torque', torque * ratio * o.efficiency, 'finite');
  if (vehicle.state) {
    const { reports, spinTransport } = inertialWheels(
      world,
      vehicle,
      axles,
      wheels,
      mass,
      ratio,
      axleTorque,
      input,
      dt,
      powertrain?.state.rotorSpeed,
      soil
    );
    // Commit the validated rack target only after all wheel loads succeed.
    if (vehicle.rack) commandRack(world, vehicle, steering);
    if (powertrain) vehicle.powertrain!.state = powertrain.state;
    return {
      rpm,
      engineTorque: torque,
      ratio,
      wheels: reports,
      ...(powertrain && { powertrain }),
      ...(spinTransport && { spinTransport }),
    };
  }
  const commands = wheels.map((w) => {
    const driveTorque = axleTorque * w.share;
    // Limit the viscous coefficient near rest to avoid reversing a rolling chassis.
    const resistance = Math.min(
      mass / (wheelCount * dt),
      (brake * o.maxBrakeTorque * w.brakeShare) / (w.radius * Math.max(0.1, Math.abs(w.speed)))
    );
    return {
      ...w,
      driveTorque,
      drive: scalar('drive', driveTorque / w.radius, 'finite'),
      resistance: scalar('brake resistance', resistance, 'nonNegative'),
    };
  });
  const loads = new PendingLoads(world);
  const rb = vehicle.rockerBogie;
  const rbExclude = rb ? new Set(rockerBogieBodies(rb)) : undefined;
  const rbFilter: QueryFilter | undefined = rbExclude
    ? { excludeBody: chassis, excludeSensors: true, predicate: (_, c) => !rbExclude.has(c.body) }
    : undefined;
  const down = rb ? directionToWorld(pose, [0, -1, 0]) : undefined;
  const reports = commands.map(
    (
      {
        anchor,
        steering,
        forward,
        speed,
        driveTorque,
        drive,
        resistance,
        radius,
        restLength,
        stiffness,
        damping,
      },
      i
    ) => {
      if (rb) {
        const rbWheel = rb.wheels[i]!;
        const hub = pointToWorld(bodyPose(world, rbWheel.body), rbWheel.localHub);
        const hit = raycast(world, hub, down!, radius, rbFilter);
        let contact: WheelContact | undefined;
        if (hit && dot(hit.normal, down!) < -1e-6) {
          const n = hit.normal;
          const heading = directionToWorld(pose, forward);
          const side = unit(cross(n, heading), 1e-9);
          if (side) {
            const forwardDir = cross(side, n);
            const v = sub(
              velocityAtPoint(world, rbWheel.body, hit.point),
              velocityAtPoint(world, hit.body, hit.point)
            );
            const compression = Math.max(0, radius - hit.distance);
            const normalLoad = Math.max(0, stiffness * compression - damping * dot(v, n));
            const traction = add(
              scale(forwardDir, drive - resistance * dot(v, forwardDir)),
              scale(side, -o.cornering * dot(v, side))
            );
            const demand = length(traction);
            const force = add(
              scale(n, normalLoad),
              scale(traction, demand > 0 ? Math.min(1, (o.friction * normalLoad) / demand) : 0)
            );
            if (!Number.isFinite(normalLoad) || !force.every(Number.isFinite))
              throw new RangeError('wheel force overflow');
            contact = { hit, compression, normalLoad, force };
            loads.contact(rbWheel.body, hit.body, force, hit.point);
          }
        }
        return { anchor, steering, speed, driveTorque, contact };
      }
      const contact = previewRayWheel(world, chassis, {
        anchor,
        forward,
        direction: [0, -1, 0],
        radius,
        restLength,
        stiffness,
        damping,
        friction: o.friction,
        cornering: o.cornering,
        drive,
        brake: resistance,
      });
      if (contact) loads.contact(chassis, contact.hit.body, contact.force, contact.hit.point);
      return { anchor, steering, speed, driveTorque, contact };
    }
  );
  applyRockerBogieDamping(world, vehicle, loads);
  loads.commit();
  return { rpm, engineTorque: torque, ratio, wheels: reports };
}
