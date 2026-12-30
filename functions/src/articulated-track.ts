/** Single-pin, double-pin and segmented band tracks built from ordinary world bodies, colliders and hinges. */
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import {
  JointAxesMask,
  type BodyHandle,
  type ColliderDescriptor,
  type ColliderHandle,
  type JointHandle,
  type NumericInput,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { add, cross, dot, length, scale, sub, unit } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import type { HydraulicAttachment } from './hydraulics';
import { requireEnabledChassis } from './dynamics/pending-loads';
import {
  addJoint,
  getJoint,
  getJointCoordinate,
  getJointAxisCoordinate,
  getJointReaction,
  getWheelState,
  replaceJoint,
} from './joints/joints';
import { alignment, pinRates } from './joints/pin-bushing';
import { applySoil, type Soil, type SoilContact } from './soil';
import { readValue } from './world/validate';
import { addBody, getAngularVelocity, getLinearVelocity } from './world/bodies';
import { addColliders } from './world/colliders';
import { MAX_BODIES } from './world/handles';
import { restore, snapshot } from './world/snapshot';
import {
  idlerGeometry,
  mountTrackIdler,
  type TrackIdler,
  type TrackIdlerOptions,
} from './track-idler';
import {
  distanceIdlerGeometry,
  mountDistanceIdler,
  type TrackDistanceIdler,
  type TrackDistanceIdlerOptions,
} from './track-distance-idler';
export {
  getTrackDistanceIdlerState,
  setTrackIdlerDistance,
  type TrackDistanceIdler,
  type TrackDistanceIdlerOptions,
  type TrackDistanceIdlerState,
} from './track-distance-idler';
import { trackOptions, type trackRoute, type RoutedTrackOptions } from './track-route';
export type { TrackRoute, RoutedTrackOptions } from './track-route';
import { bandGeometry, type TrackBand, type TrackBandOptions } from './track-band';
import { armGeometry, mountTrackArm, type TrackArm, type TrackArmOptions } from './track-arm';

export {
  getTrackIdlerState,
  setTrackIdlerPreload,
  type TrackIdler,
  type TrackIdlerOptions,
  type TrackIdlerState,
} from './track-idler';
export type { TrackBand, TrackBandOptions } from './track-band';
export {
  getTrackArmState,
  setTrackArmPreload,
  type TrackArm,
  type TrackArmOptions,
  type TrackArmState,
} from './track-arm';

/** A guided axle with a linear spring, viscous damper and two travel stops. */
export interface TrackSuspension {
  /** Positive spring rate, N/m. */
  readonly stiffness: number;
  /** Viscous resistance in N s/m. Defaults to zero. */
  readonly damping?: number;
  /** Spring force at the initial geometry, N. Positive presses outward. */
  readonly preload?: number;
  /** Signed travel interval in metres. Must include the initial zero position. */
  readonly limits: NumericInput;
}

/** A walking beam connects two consecutive road wheels to a shared chassis pivot. */
export interface TrackBogieOptions {
  /** Mass of one beam in kg, excluding its two wheels. */
  readonly mass: number;
  /** Principal moments about the pivot in the initial chassis frame, kg m². */
  readonly inertia: NumericInput;
  /** Pivot position forward of the midpoint between wheel centres in m. Default zero. */
  readonly pivotOffset?: number;
  /** Common suspension of the beam along chassis −Y. Default fixed pivot height. */
  readonly suspension?: TrackSuspension;
  /** Optional torsion spring between beam and chassis. */
  readonly torsion?: {
    /** Rate about +X, N m/rad. */
    readonly stiffness: number;
    /** Viscous damping, N m s/rad. Default zero. */
    readonly damping?: number;
    /** Signed torque at zero angle, N m. Positive raises the rear axle. */
    readonly preload?: number;
  };
  /** Rear-up rotation about +X, radians. Must include zero and stay within ±π/2. */
  readonly limits: NumericInput;
}

/** Double-pin track with a spanning connector or two independent outboard links. */
export interface DoublePinTrackOptions {
  /** Distance along the connector between its two hinges (m), less than one pitch. */
  readonly length: number;
  /** Lateral centre distance between the two outboard pin rows (m). */
  readonly spacing: number;
  /** Radius of the rounded engagement surfaces on each pin end (m). */
  readonly radius: number;
  /** Connector bodies per pitch. Choose 1 for a spanning bar (default) or 2 for separate sides. */
  readonly connectorCount?: number;
  /** Mass of each connector body (kg). */
  readonly mass: number;
  /** Principal moments of each connector body in local XYZ order (kg m²). */
  readonly inertia: NumericInput;
  /** Optional moments of one shoe (kg m²). Defaults to the uniform tread box. */
  readonly shoeInertia?: NumericInput;
}

/** Spring and damper coefficients of each track hinge, excluding free pitch. */
export interface TrackPinBushingOptions {
  /** Default backward Euler. Linearized retains the entering viscous load. */
  readonly integration?: 'implicit' | 'linearized';
  /** Isotropic translation stiffness (N/m). */
  readonly stiffness: number;
  /** Viscous coefficient in each translation direction (N s/m). Default zero. */
  readonly damping?: number;
  /** Resistance to pin axis misalignment (N m/rad). */
  readonly tiltStiffness: number;
  /** Viscous coefficient about each transverse axis (N m s/rad). Default zero. */
  readonly tiltDamping?: number;
}

/** One track, mounted in the chassis frame with +Y up and +Z forward. */
export interface ArticulatedTrackOptions {
  /** Midpoint between the end axles in chassis coordinates (m). */
  readonly center: NumericInput;
  /** Straight pitch from one shoe to the next (m), including any connector. */
  readonly pitch: number;
  /** Insert one or two connector bodies between neighboring shoes. Default single pin. */
  readonly doublePin?: DoublePinTrackOptions;
  /** Replace pin links with a compliant web. Requires pinBushing and implicit pinBending. */
  readonly band?: TrackBandOptions;
  /** Replace rigid pin translation and tilt constraints with compliant bearings. */
  readonly pinBushing?: TrackPinBushingOptions;
  /** Optional torsional resistance at every physical hinge between track links. */
  readonly pinBending?: {
    /** Default implicit. Sampled holds the entering torque constant for one solve. */
    readonly integration?: 'implicit' | 'sampled';
    /** Positive torsion spring rate per pin (N m/rad). */
    readonly stiffness: number;
    /** Viscous coefficient per pin (N m s/rad). Defaults to zero. */
    readonly damping?: number;
    /** Relative pitch about local +X (rad) at zero spring torque. Defaults to straight. */
    readonly restAngle?: number;
  };
  /** Even number of teeth on the rear sprocket. */
  readonly teeth: number;
  /** Number of shoes along each initial straight run. */
  readonly straightShoes: number;
  /** Equally spaced road wheels between the end axles. Defaults to zero. */
  readonly roadWheels?: number;
  /** Pair road wheels from rear to front using identical rocker beams. */
  readonly bogie?: TrackBogieOptions;
  /** Independent spring mounts along the local −Y of the chassis or beam. */
  readonly roadSuspension?: TrackSuspension;
  /** One independent torsion-bar carrier per wheel. Excludes bogies and vertical guides. */
  readonly roadArm?: TrackArmOptions;
  /** Idler tension spring along chassis +Z. Omit for a rigid bearing. */
  readonly idlerTensioner?: TrackSuspension;
  /** Separate massive carrier, guide and offset tensioner. Excludes idlerTensioner. */
  readonly idlerCarrier?: TrackIdlerOptions;
  /** Revolute idler driven by a variable-length link to the nearest road arm. */
  readonly distanceIdler?: TrackDistanceIdlerOptions;
  /** Size of a tread along the axle and along the outward normal (m). */
  readonly width: number;
  readonly thickness: number;
  /** Mass of each shoe and each wheel (kg). */
  readonly shoeMass: number;
  readonly wheelMass: number;
  /** Tread friction. Tooth engagement is by shape. */
  readonly friction: number;
  /** Friction on the free-running idler and road wheels. Defaults to 0.45. */
  readonly rollerFriction?: number;
  /** Record unwrapped rotation for coupling the sprocket to shafts. Default false. */
  readonly continuousDrive?: boolean;
  /** Optional force threshold (N) at which a shoe pin separates. */
  readonly pinBreakForce?: number;
}

/** Wheel that guides the articulated track. */
export interface TrackWheel {
  readonly body: BodyHandle;
  /** A hinge for a rigid mount, or a wheel joint for a sprung mount. */
  readonly axle: JointHandle;
  /** Radius of the cylindrical roller surface (m), excluding teeth. */
  readonly radius: number;
}

/** Pivoting support for a pair of track wheels. */
export interface TrackBogie {
  readonly body: BodyHandle;
  /** Hinge by default, or a generic joint with pitch and optional vertical travel. */
  readonly pivot: JointHandle;
  /** Rear and front wheel of this pair, respectively. */
  readonly wheels: readonly [TrackWheel, TrackWheel];
}

/** Bodies and connections of an articulated track. */
export interface ArticulatedTrack {
  readonly chassis: BodyHandle;
  readonly pitch: number;
  readonly pitchRadius: number;
  readonly wheelbase: number;
  readonly sprocket: TrackWheel;
  readonly idler: TrackWheel;
  /** Present only for a separate guided idler body. */
  readonly idlerCarrier?: TrackIdler;
  /** Present only for a pivoting idler linked to a road arm. */
  readonly distanceIdler?: TrackDistanceIdler;
  readonly roadWheels: readonly TrackWheel[];
  /** Present for paired road wheel mounts. */
  readonly bogies?: readonly TrackBogie[];
  /** Independent swinging carriers, in road-wheel order from rear to front. */
  readonly arms?: readonly TrackArm[];
  readonly shoes: readonly BodyHandle[];
  /** Present when assembled with a compliant web between the treads. */
  readonly band?: TrackBand;
  /** Connectors follow each shoe in belt order, left then right for a pair. */
  readonly doublePin?: {
    readonly length: number;
    /** Distance between pin rows (m), present only for two separate connectors. */
    readonly pairSpacing?: number;
    readonly connectors: readonly BodyHandle[];
  };
  /** Present when the hinges were assembled with torsional resistance. */
  readonly pinBending?: true;
  /** Single-pin i leads to the next shoe. In double-pin layouts 2i leads
   * to connector i and 2i+1 leads from it to the next shoe. For a continuous
   * band, each shoe starts a sequence of segmentsPerShoe + 1 pins. */
  readonly pins: readonly JointHandle[];
}

/** State of a joint between track links. */
export interface TrackPinState {
  readonly connected: boolean;
  /** Current distance in metres between the two pin centres. */
  readonly gap: number;
  /** Signed pull on the preceding link along its local −Z, in N (double-pin and band). */
  readonly tension?: number;
  /** Current deformation and loss of a connected compliant bearing. */
  readonly bushing?: {
    readonly integration: 'implicit' | 'linearized';
    /** Current material force and tilt couple on the following link, in world N and N m. */
    readonly force: readonly number[];
    readonly torque: readonly number[];
    /** Displacement of following anchor from preceding anchor in world coordinates (m). */
    readonly displacement: readonly number[];
    /** Relative velocity at the following anchor in world coordinates (m/s). */
    readonly velocity: readonly number[];
    /** Angle between pin axes (rad) and transverse angular speed (rad/s). */
    readonly tilt: number;
    readonly tiltSpeed: number;
    /** Stored energy (J) and viscous loss (W), excluding any pitch resistance. */
    readonly elasticEnergy: number;
    readonly dampingPower: number;
  };
  /** Live bending state for a connected torsion pin. */
  readonly bending?: {
    readonly integration: 'implicit' | 'sampled';
    /** Relative pitch above the rest angle (rad) and relative rate (rad/s). */
    readonly deflection: number;
    readonly speed: number;
    /** Last step's mean bending torque on the next link about +X (N m). */
    readonly torque: number;
    /** Stored spring energy (J) and current viscous dissipation (W). */
    readonly elasticEnergy: number;
    readonly dampingPower: number;
  };
  /** Previous step's reaction on the next link in world coordinates (N, N m). */
  readonly force: readonly number[];
  readonly torque: readonly number[];
}

/** Resultant on the following link(s) at a pair of outboard pins. */
export interface TrackPinPairState {
  readonly activePins: number;
  /** Midpoint of the two following-link anchors in world coordinates (m). */
  readonly point: readonly number[];
  /** Net force (N) and net moment about point (N m), in world coordinates. */
  readonly force: readonly number[];
  readonly torque: readonly number[];
  /** Sum of signed tensions in the two preceding links' tangent frames (N). */
  readonly tension: number;
}

/** Measured state of an articulated track. */
export interface ArticulatedTrackState {
  /** Sprocket rotation relative to the chassis, in rad/s about chassis +X. */
  readonly angularVelocity: number;
  /** Last motor reaction on the sprocket, in N m along the axle. */
  readonly driveTorque: number;
  /** Mean shoe velocity along the local belt tangent relative to the chassis (m/s). */
  readonly speed: number;
  readonly pins: readonly TrackPinState[];
  /** Paired connectors only. Stations 2i and 2i+1 flank the connector pair after shoe i. */
  readonly pinPairs?: readonly TrackPinPairState[];
  /** Maximum gap among connected pins (m). */
  readonly maxPinGap: number;
}

function restLength(preload: number, stiffness: number, signed = false) {
  const offset = scalar(
    'spring offset',
    scalar('preload', preload, signed ? 'finite' : 'nonNegative') / stiffness,
    'finite'
  );
  if ((preload !== 0 && !offset) || !Number.isFinite(offset * stiffness))
    throw new RangeError('unrepresentable suspension preload');
  return offset;
}

function suspension(input: TrackSuspension | undefined) {
  if (input === undefined) return;
  fields('track suspension', input, ['stiffness', 'damping', 'preload', 'limits']);
  const stiffness = scalar('stiffness', input.stiffness);
  const damping = scalar('damping', input.damping === undefined ? 0 : input.damping, 'nonNegative');
  const limits = readValue('travel limits', input.limits, { components: 2, rule: 'finite' });
  if (limits[0]! > 0 || limits[1]! < 0 || limits[0] === limits[1])
    throw new RangeError('expected a travel interval containing zero');
  return {
    stiffness,
    damping,
    limits,
    restLength: restLength(input.preload === undefined ? 0 : input.preload, stiffness),
  };
}

function beam(input: TrackBogieOptions | undefined, count: number) {
  if (input === undefined) return;
  if (!count || count % 2) throw new RangeError('a bogie needs an even positive road wheel count');
  fields('track bogie', input, [
    'mass',
    'inertia',
    'limits',
    'pivotOffset',
    'suspension',
    'torsion',
  ]);
  const mass = scalar('bogie mass', input.mass);
  const inertia = readValue('bogie inertia', input.inertia, { components: 3, rule: 'positive' });
  const limits = readValue('bogie limits', input.limits, { components: 2, rule: 'finite' });
  const [lo, hi] = limits;
  if (lo! < -Math.PI / 2 || hi! > Math.PI / 2 || lo! > 0 || hi! < 0 || lo === hi)
    throw new RangeError('expected a bogie interval containing zero within ±π/2');
  const pivotOffset = scalar(
    'bogie pivot offset',
    input.pivotOffset === undefined ? 0 : input.pivotOffset,
    'finite'
  );
  const heave = suspension(input.suspension);
  const t = input.torsion;
  if (t === undefined) return { mass, inertia, limits, pivotOffset, heave };
  fields('bogie torsion', t, ['stiffness', 'damping', 'preload']);
  const stiffness = scalar('torsion stiffness', t.stiffness);
  const damping = scalar('torsion damping', t.damping === undefined ? 0 : t.damping, 'nonNegative');
  return {
    mass,
    inertia,
    limits,
    pivotOffset,
    heave,
    torsion: {
      stiffness,
      damping,
      maxEffort: Number.MAX_VALUE,
      target: restLength(t.preload === undefined ? 0 : t.preload, stiffness, true),
    },
  };
}

function doublePinGeometry(o: ArticulatedTrackOptions) {
  const config = o.doublePin;
  if (config === undefined) return undefined;
  fields('double-pin connector', config, [
    'length',
    'spacing',
    'radius',
    'mass',
    'inertia',
    'shoeInertia',
    'connectorCount',
  ]);
  const count = config.connectorCount === undefined ? 1 : config.connectorCount;
  if (count !== 1 && count !== 2) throw new RangeError('expected one or two connector bodies');
  const span = scalar('connector length', config.length);
  const shoeSpan = scalar('distance between shoe pins', o.pitch - span);
  const spacing = scalar('connector spacing', config.spacing);
  const radius = scalar('connector radius', config.radius);
  if (2 * radius >= Math.min(shoeSpan, span) || 2 * radius > o.thickness)
    throw new RangeError('connector pins must clear each other and the tread plane');
  if (spacing <= o.width + 2 * radius)
    throw new RangeError('connector pins must clear the tread width');
  const mass = scalar('connector mass', config.mass);
  const moments = (label: string, value: NumericInput) =>
    readValue(label, value, { components: 3, rule: 'positive' });
  const inertia = moments('connector inertia', config.inertia);
  const shoeInertia =
    config.shoeInertia === undefined ? undefined : moments('shoe inertia', config.shoeInertia);
  return { count, span, shoeSpan, spacing, radius, mass, inertia, shoeInertia };
}

function geometry(o: ArticulatedTrackOptions, route?: ReturnType<typeof trackRoute>) {
  const dimensions = ['pitch', 'width', 'thickness', 'shoeMass', 'wheelMass'] as const;
  fields('articulated track', o, [
    ...dimensions,
    'center',
    'teeth',
    'straightShoes',
    'roadWheels',
    'bogie',
    'roadSuspension',
    'roadArm',
    'idlerTensioner',
    'idlerCarrier',
    'distanceIdler',
    'friction',
    'rollerFriction',
    'pinBreakForce',
    'pinBending',
    'pinBushing',
    'continuousDrive',
    'doublePin',
    'band',
  ]);
  for (const key of dimensions) scalar(key, o[key]);
  scalar('friction', o.friction, 'nonNegative');
  if (o.rollerFriction !== undefined) scalar('roller friction', o.rollerFriction, 'nonNegative');
  if (o.continuousDrive !== undefined && typeof o.continuousDrive !== 'boolean')
    throw new TypeError('expected a boolean continuousDrive');
  if (o.pinBreakForce !== undefined) scalar('pin break force', o.pinBreakForce);
  const center = vector('center', o.center);
  const { pitch, teeth, straightShoes, roadWheels = 0 } = o;
  if (!Number.isSafeInteger(teeth) || teeth < 8 || teeth % 2)
    throw new RangeError('expected an even tooth count of at least eight');
  if (
    !Number.isSafeInteger(straightShoes) ||
    (straightShoes < 1 && !route) ||
    !Number.isSafeInteger(roadWheels) ||
    roadWheels < 0
  )
    throw new RangeError('invalid shoe or road wheel count');
  const connector = doublePinGeometry(o);
  const band = bandGeometry(o);
  const mount = o.pinBushing;
  let pinBushing: Required<TrackPinBushingOptions> | undefined;
  if (mount !== undefined) {
    fields('pin bushing', mount, [
      'integration',
      'stiffness',
      'damping',
      'tiltStiffness',
      'tiltDamping',
    ]);
    if (
      mount.integration !== undefined &&
      mount.integration !== 'implicit' &&
      mount.integration !== 'linearized'
    )
      throw new RangeError('expected implicit or linearized pin bushing');
    pinBushing = {
      integration: mount.integration ?? 'implicit',
      stiffness: scalar('pin bushing stiffness', mount.stiffness),
      damping:
        mount.damping === undefined
          ? 0
          : scalar('pin bushing damping', mount.damping, 'nonNegative'),
      tiltStiffness: scalar('pin tilt stiffness', mount.tiltStiffness),
      tiltDamping:
        mount.tiltDamping === undefined
          ? 0
          : scalar('pin tilt damping', mount.tiltDamping, 'nonNegative'),
    };
  }
  const spring = o.pinBending;
  if (spring !== undefined) {
    fields('pin bending', spring, ['integration', 'stiffness', 'damping', 'restAngle']);
    if (
      spring.integration !== undefined &&
      spring.integration !== 'implicit' &&
      spring.integration !== 'sampled'
    )
      throw new RangeError('expected implicit or sampled pin bending');
    scalar('pin stiffness', spring.stiffness);
    if (spring.damping !== undefined) scalar('pin damping', spring.damping, 'nonNegative');
    if (
      spring.restAngle !== undefined &&
      Math.abs(scalar('pin rest angle', spring.restAngle, 'finite')) >= Math.PI
    )
      throw new RangeError('pin rest angle must lie strictly between -π and π');
  }
  const count = route?.pins.length ?? 2 * straightShoes + teeth;
  const bogie = beam(o.bogie, roadWheels);
  const carrier = idlerGeometry(o.idlerCarrier);
  if (carrier && o.idlerTensioner !== undefined)
    throw new RangeError('idler carrier replaces the guided wheel tensioner');
  const arm = o.roadArm === undefined ? undefined : armGeometry(o.roadArm);
  if (o.distanceIdler !== undefined && (carrier || o.idlerTensioner !== undefined || !arm))
    throw new RangeError('distance idler requires road arms and no other idler mount');
  if (arm && (!roadWheels || bogie || o.roadSuspension !== undefined))
    throw new RangeError('track arms require independent road wheels without guides or bogies');
  if (
    count * (1 + (connector?.count ?? band?.count ?? 0)) +
      roadWheels +
      (arm ? roadWheels : bogie ? roadWheels / 2 : 0) +
      (carrier || o.distanceIdler !== undefined ? 1 : 0) +
      2 >
    MAX_BODIES
  )
    throw new RangeError('too many track bodies');
  const wheelbase = route?.idler.center[1] ?? scalar('wheelbase', pitch * straightShoes);
  const angle = (2 * Math.PI) / teeth;
  // In a double-pin wrap the shoe and connector chords subtend one
  // tooth together. Their relative turn is half the tooth angle.
  const chord = connector
    ? Math.hypot(
        connector.shoeSpan + connector.span * Math.cos(angle / 2),
        connector.span * Math.sin(angle / 2)
      )
    : pitch;
  const pitchRadius =
    band?.pitchRadius ?? scalar('pitch radius', chord / (2 * Math.sin(angle / 2)));
  const linked = connector ?? band;
  const shoeAngle = linked ? 2 * Math.asin(linked.shoeSpan / (2 * pitchRadius)) : angle;
  const apothem = pitchRadius * Math.cos(shoeAngle / 2);
  const lugOffset = 0.28 * pitch,
    lugRadius = 0.22 * pitch;
  const orbit = apothem - lugOffset;
  const endRadius =
    route?.sprocket.radius ??
    (band ? Math.min(apothem, pitchRadius * Math.cos(band.turn / 2)) : apothem) - o.thickness / 2;
  const road = suspension(o.roadSuspension);
  const idler = suspension(o.idlerTensioner);
  if (road && !roadWheels) throw new RangeError('road suspension needs road wheels');
  // Lowering the centre and reducing the radius by the same amount
  // preserves the lower tangent and opens room for the compression stroke.
  const spacing = wheelbase / (roadWheels + 1);
  // The pivot must stay between the axles. Each end rises by the
  // length of its own lever arm times the sine of its maximum tilt.
  if (bogie && Math.abs(bogie.pivotOffset) >= spacing / 2)
    throw new RangeError('bogie pivot must lie strictly between wheel centres');
  const tilt = bogie ? Math.max(-bogie.limits[0]!, bogie.limits[1]!) : 0;
  const rise = arm
    ? arm.rise
    : bogie
      ? Math.max(
          (spacing / 2 + bogie.pivotOffset) * Math.sin(bogie.limits[1]!),
          (spacing / 2 - bogie.pivotOffset) * Math.sin(-bogie.limits[0]!)
        )
      : 0;
  // Common compression and the individual wheel stroke can coincide.
  const drop = (rise - (road?.limits[0] ?? 0) - (bogie?.heave?.limits[0] ?? 0)) / 2;
  const roadRadius =
    route?.road.radius ?? scalar('road wheel radius', pitchRadius - o.thickness / 2 - drop);
  // A rounded tooth occupies the gap between adjacent lugs. Use the
  // actual centre separation at half a tooth angle, with backlash.
  const toothOrbit = orbit - 0.17 * pitch;
  const toothRadius =
    Math.hypot(orbit * Math.sin(angle / 2), orbit * Math.cos(angle / 2) - toothOrbit) -
    lugRadius -
    0.01 * pitch;
  // A double-pin tooth sits between the two pin ends of a shoe.
  // Its contact is lateral to the tread and independent of the centre guide lug.
  const outboard = connector && {
    orbit: apothem - 0.1 * pitch,
    radius: scalar(
      'outboard tooth radius',
      Math.hypot(connector.shoeSpan / 2, 0.1 * pitch) - connector.radius - 0.01 * pitch
    ),
  };
  if (connector && outboard) {
    const halfAngle = angle / 2;
    // Project the two adjacent inner corners onto their intervening
    // connector. Sharp bends can otherwise start the boxes in contact.
    const clearance =
      connector.span +
      0.04 * connector.shoeSpan * Math.cos(halfAngle) -
      o.thickness * Math.sin(halfAngle);
    if (clearance <= 0) throw new RangeError('double-pin tread corners overlap on the wrap');
    if (
      outboard.orbit + outboard.radius >= pitchRadius + o.thickness / 2 ||
      outboard.radius >= outboard.orbit * Math.sin(halfAngle)
    )
      throw new RangeError('outboard teeth must clear each other and the tread plane');
  }
  if ((!connector && toothOrbit + toothRadius >= endRadius) || o.thickness >= 2 * lugOffset)
    throw new RangeError('tread thickness interferes with sprocket teeth');
  if (o.width < 4 * Math.max(connector ? 0 : toothRadius, lugRadius))
    throw new RangeError('tread width must cover lugs and teeth');
  // Independent sprung ends can also shift along the track as the beam rocks.
  const shift = bogie && road ? Math.max(-road.limits[0]!, road.limits[1]!) * Math.sin(tilt) : 0;
  // An arm may sweep toward the idler or the drive sprocket and two
  // independent wheels may reach opposite extremes at the same time.
  const distanceIdler =
    o.distanceIdler === undefined
      ? undefined
      : distanceIdlerGeometry(o.distanceIdler, arm!, spacing, drop);
  const idlerBack = distanceIdler?.back ?? carrier?.back ?? idler?.limits[0] ?? 0;
  const ends = arm
    ? Math.min(spacing + arm.back, spacing - arm.forward + idlerBack)
    : spacing - shift + idlerBack;
  const adjacent = arm
    ? spacing + arm.back - arm.forward
    : spacing - (roadWheels > 2 ? 2 * shift : 0);
  if (
    !route &&
    (ends <= endRadius + (roadWheels ? roadRadius : endRadius) ||
      (roadWheels > 1 && adjacent <= 2 * roadRadius))
  )
    throw new RangeError('wheel spacing too small');
  return {
    center,
    count,
    connector,
    band,
    pinBushing,
    outboard,
    shoeAngle,
    angle,
    wheelbase,
    pitchRadius,
    lugOffset,
    lugRadius,
    endRadius,
    roadRadius,
    arm,
    bogie,
    road,
    idler,
    carrier,
    distanceIdler,
    drop,
    toothOrbit,
    toothRadius,
    spacing,
    roadWheels,
  };
}

/**
 * Construct a closed chain around the driven rear sprocket and free idler.
 * Use setJointMotor(world, track.sprocket.axle, speed, torque) to drive or brake it.
 */
export function createArticulatedTrack(
  world: World,
  chassis: BodyHandle,
  config: ArticulatedTrackOptions | RoutedTrackOptions
): ArticulatedTrack {
  if (world.dims !== 3) throw new RangeError('expected a 3D world');
  const { options, route } = trackOptions(config);
  const g = geometry(options, route);
  const { pitch, teeth, straightShoes, width, thickness, shoeMass, wheelMass, friction } = options;
  const pose = bodyPose(world, chassis);
  const axis = directionToWorld(pose, [1, 0, 0]);
  const up = directionToWorld(pose, [0, 1, 0]),
    forward = directionToWorld(pose, [0, 0, 1]);
  const point = (y: number, z: number) => pointToWorld(pose, add(g.center, [0, y, z]));
  const half = route ? 0 : g.wheelbase / 2;
  const angularVelocity = getAngularVelocity(world, chassis);
  const body = (position: number[], rotation: number[], inertia?: number[], mass = wheelMass) =>
    addBody(world, {
      type: 'dynamic',
      position,
      rotation,
      ...(inertia && { mass, inertia }),
      angularVelocity,
      linearVelocity: velocityAtPoint(world, chassis, position),
    });
  const surfaces = route?.surfaces;
  const wheel = (
    z: number,
    radius: number,
    kind: 'drive' | 'idler' | 'road',
    parent = chassis,
    y = kind === 'road' ? -g.drop : 0
  ): TrackWheel => {
    const drive = kind === 'drive';
    const mount = kind === 'road' ? g.road : kind === 'idler' ? g.idler : undefined;
    const position = point(y, z);
    const routed = drive ? route?.sprocket : kind === 'idler' ? route?.idler : route?.road;
    const inertia =
      routed?.inertia ??
      (kind === 'idler' ? (g.carrier?.wheelInertia ?? g.distanceIdler?.wheelInertia) : undefined);
    const mass =
      routed && 'mass' in routed
        ? routed.mass
        : kind === 'idler'
          ? (g.distanceIdler?.wheelMass ?? wheelMass)
          : wheelMass;
    const handle = body(position, [...pose.rotation], inertia, mass);
    // Paired rims roll on the tread faces. The central channel guides
    // the shoe lugs and admits the sprocket teeth without overlap.
    const gap = 1.2 * Math.max(g.connector ? 0 : g.toothRadius, g.lugRadius);
    const profile = drive ? route?.sprocket.pockets : undefined;
    const rim = kind === 'road' ? surfaces?.road : kind === 'idler' ? surfaces?.idler : undefined;
    const tireWidth = profile
      ? Math.min(profile.separation, width - profile.separation)
      : (rim?.width ?? 0.45 * width - gap);
    const disk = profile ?? rim;
    const offset = disk ? disk.separation / 2 : gap + tireWidth / 2;
    const colliders: ColliderDescriptor[] = [-1, 1].map((side) => ({
      shape: { type: 'cylinder' as const, radius, halfHeight: tireWidth / 2 },
      offset: [side * offset, 0, 0],
      rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
      density: mass / (Math.PI * radius ** 2 * 2 * tireWidth),
      ...(inertia && { contributesMass: false }),
      friction: drive ? (profile?.friction ?? 0) : (options.rollerFriction ?? 0.45),
      ...surfaces?.material,
    }));
    if (drive && g.connector && g.outboard) {
      for (let i = 0; i < teeth; i++) {
        const a = i * g.angle + g.shoeAngle / 2;
        for (const side of [-1, 1])
          colliders.push({
            shape: {
              type: 'cylinder',
              radius: g.outboard.radius,
              halfHeight: g.connector.radius / 2,
            },
            offset: [
              (side * g.connector.spacing) / 2,
              -g.outboard.orbit * Math.cos(a),
              -g.outboard.orbit * Math.sin(a),
            ],
            rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
            density: 1,
            contributesMass: false,
            friction: 0,
          });
      }
    } else if (drive && !profile)
      for (let i = 0; i < teeth; i++) {
        const a =
          i * g.angle + (g.band ? (g.shoeAngle - g.angle) / 2 : (route?.sprocket.phase ?? 0));
        colliders.push({
          shape: { type: 'sphere', radius: g.toothRadius },
          offset: [0, -g.toothOrbit * Math.cos(a), -g.toothOrbit * Math.sin(a)],
          density: 1,
          contributesMass: false,
          friction: 0,
        });
      }
    const rims = addColliders(world, handle, colliders);
    if (profile)
      for (const h of rims) {
        const record = world.colliders.byHandle.get(h)!;
        world.colliders.byHandle.set(h, {
          ...record,
          trackPocket: {
            phase: route!.sprocket.phase,
            teeth,
            orbit: profile.orbit,
            radius: profile.radius,
          },
        });
      }
    const bearing = { bodyA: parent, bodyB: handle, anchorA: position };
    const axle = mount
      ? addJoint(world, {
          ...bearing,
          type: 'wheel',
          ...mount,
          axis: kind === 'road' ? scale(up, -1) : forward,
          axle: axis,
        })
      : addJoint(world, {
          ...bearing,
          type: 'hinge',
          axis,
          ...(drive && options.continuousDrive && { continuousAngle: true }),
        });
    return { body: handle, axle, radius };
  };
  const pin = (i: number, travel = 0, turn = 0) => {
    if (route) return point(...route.pins[i]!);
    if (i < straightShoes) return point(-g.pitchRadius, half - i * pitch - travel);
    i -= straightShoes;
    if (i < teeth / 2)
      return point(
        -g.pitchRadius * Math.cos(i * g.angle + turn),
        -half - g.pitchRadius * Math.sin(i * g.angle + turn)
      );
    i -= teeth / 2;
    if (i < straightShoes) return point(g.pitchRadius, -half + i * pitch + travel);
    const angle = (i - straightShoes) * g.angle + turn;
    return point(g.pitchRadius * Math.cos(angle), half + g.pitchRadius * Math.sin(angle));
  };
  const saved = snapshot(world);
  try {
    const sprocket = wheel(-half, g.endRadius, 'drive');
    const [iy, iz] = route?.idler.center ?? [0, half];
    const carrier = g.carrier && mountTrackIdler(world, chassis, pose, point(iy, iz), g.carrier);
    const guided = g.distanceIdler
      ? undefined
      : wheel(iz, route?.idler.radius ?? g.endRadius, 'idler', carrier?.body, iy);
    if (carrier)
      for (const handle of [carrier.guide, carrier.tensioner, guided!.axle])
        replaceJoint(world, handle, { ...getJoint(world, handle)!, trackIdler: true });
    const roadWheels: TrackWheel[] = [];
    const bogies: TrackBogie[] = [];
    const arms: TrackArm[] = [];
    for (let i = 0; i < g.roadWheels; i += g.bogie ? 2 : 1) {
      const [y, rear] = route?.road.centers[i] ?? [-g.drop, -half + (i + 1) * g.spacing];
      if (!g.bogie) {
        const mount = g.arm && mountTrackArm(world, chassis, pose, point(y, rear), g.arm);
        const road = wheel(rear, g.roadRadius, 'road', mount?.body, y);
        roadWheels.push(road);
        if (mount) {
          arms.push({ ...mount, wheel: road });
          if (route)
            for (const h of [mount.pivot, mount.shock, road.axle])
              if (h !== undefined)
                replaceJoint(world, h, { ...getJoint(world, h)!, trackIdler: mount.body });
        }
        continue;
      }
      const position = point(-g.drop, rear + g.spacing / 2 + g.bogie.pivotOffset);
      const beam = addBody(world, {
        type: 'dynamic',
        position,
        rotation: pose.rotation,
        angularVelocity,
        linearVelocity: velocityAtPoint(world, chassis, position),
        mass: g.bogie.mass,
        inertia: g.bogie.inertia,
      });
      const base = { bodyA: chassis, bodyB: beam, anchorA: position, axis };
      const { heave, torsion, limits } = g.bogie;
      // A single joint keeps both DOFs coupled through the actual beam
      // and wheel inertia, without introducing a massless slider body.
      const pivot =
        heave || torsion
          ? addJoint(world, {
              ...base,
              type: 'generic',
              secondaryAxis: scale(up, -1),
              lockedAxes: beamLock | (heave ? 0 : JointAxesMask.LinY),
              continuousAxis: 'AngX',
              axisControls: {
                AngX: { limits, ...(torsion && { motor: torsion }) },
                ...(heave && {
                  LinY: {
                    limits: heave.limits,
                    motor: {
                      target: heave.restLength,
                      stiffness: heave.stiffness,
                      damping: heave.damping,
                      maxEffort: Number.MAX_VALUE,
                    },
                  },
                }),
              },
            })
          : addJoint(world, { ...base, type: 'hinge', limits });
      const wheels = [
        wheel(rear, g.roadRadius, 'road', beam),
        wheel(rear + g.spacing, g.roadRadius, 'road', beam),
      ] as const;
      roadWheels.push(...wheels);
      bogies.push({ body: beam, pivot, wheels });
    }
    // Keep the end road arm and its linked idler adjacent in constraint order.
    const distanceIdler =
      g.distanceIdler &&
      mountDistanceIdler(
        world,
        chassis,
        pose,
        point(0, half),
        g.distanceIdler,
        arms[arms.length - 1]!,
        (parent) => wheel(half, g.endRadius, 'idler', parent)
      );
    const idler = guided ?? distanceIdler!.wheel;
    if (route?.filterWheels) {
      const rollers = [sprocket, ...roadWheels, idler];
      for (let i = 1; i < rollers.length; i++)
        for (let j = 0; j < i; j++)
          addJoint(world, {
            type: 'filter',
            anchorA: point(0, 0),
            bodyA: rollers[i]!.body,
            bodyB: rollers[j]!.body,
          });
    }
    const hinges = Array.from({ length: g.count }, (_, i) => pin(i));
    const { connector } = g;
    const linked = connector ?? g.band;
    const inside = linked ? hinges.map((_, i) => pin(i, linked.shoeSpan, g.shoeAngle)) : [];
    const linkPose = (a: number[], b: number[], span: number) => {
      // Local -Z is the direction of travel for a positive motor speed.
      const edge = sub(b, a);
      if (Math.abs(length(edge) - span) > 1e-7 * span)
        throw new RangeError('pitch lost at this world scale');
      const angle = Math.atan2(dot(edge, up), -dot(edge, forward));
      return {
        position: scale(add(a, b), 0.5),
        rotation: quaternionMultiply(
          [...pose.rotation],
          [Math.cos(angle / 2), Math.sin(angle / 2), 0, 0]
        ),
      };
    };
    const shoes = hinges.map((a, i) => {
      const b = inside[i] ?? hinges[(i + 1) % g.count]!;
      const span = linked?.shoeSpan ?? pitch;
      const { position, rotation } = linkPose(a, b, span);
      // Explicit principal moments keep the authored shoe frame at the pin
      // midpoint, even for asymmetric or overlapping collision pads.
      const handle = surfaces
        ? body(position, rotation, route!.shoeInertia, shoeMass)
        : body(position, rotation);
      const treadLength = 0.96 * span;
      const shoeInertia = linked?.shoeInertia ?? route?.shoeInertia;
      const profile = route?.sprocket.pockets;
      const rollers: ColliderDescriptor[] = profile
        ? [profile.front, profile.rear].map((u) => ({
            shape: { type: 'cylinder', radius: profile.rollerRadius, halfHeight: width / 2 },
            rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
            offset: [0, 0, -u],
            density: 1,
            contributesMass: false,
            friction: surfaces ? friction : profile.friction,
            ...surfaces?.material,
          }))
        : [];
      const tread: ColliderDescriptor[] = surfaces
        ? surfaces.pads.map(({ offset, halfExtents }) => ({
            shape: { type: 'box', halfExtents },
            offset,
            density: 1,
            contributesMass: false,
            friction,
            ...surfaces.material,
          }))
        : [
            {
              shape: { type: 'box', halfExtents: [width / 2, thickness / 2, treadLength / 2] },
              density: shoeMass / (width * thickness * treadLength),
              ...(shoeInertia && {
                massOverride: { mass: shoeMass, inertia: shoeInertia },
              }),
              friction,
            },
            ...(g.band
              ? [
                  {
                    shape: {
                      type: 'box' as const,
                      halfExtents: [width / 2, g.band.padThickness / 2, g.band.padLength / 2],
                    },
                    offset: [0, -(thickness + g.band.padThickness) / 2, 0],
                    density: 1,
                    contributesMass: false,
                    friction,
                  },
                ]
              : []),
            {
              shape: { type: 'sphere', radius: g.lugRadius },
              offset: [0, g.lugOffset, 0],
              density: 1,
              contributesMass: false,
              friction: 0,
            },
          ];
      const parts = addColliders(world, handle, [...tread, ...rollers]);
      if (profile)
        for (const [k, h] of parts.entries()) {
          const record = world.colliders.byHandle.get(h)!;
          world.colliders.byHandle.set(h, {
            ...record,
            trackShoe: { sprocket: sprocket.body, roller: k >= tread.length },
          });
        }
      return handle;
    });
    const pairSpacing = connector?.count === 2 ? connector.spacing : undefined;
    const offsets = pairSpacing ? [-pairSpacing / 2, pairSpacing / 2] : [0];
    const lateral = (p: number[], offset: number) => (offset ? add(p, scale(axis, offset)) : p);
    const doublePin = connector && {
      length: connector.span,
      ...(pairSpacing !== undefined && { pairSpacing }),
      connectors: hinges.flatMap((_, i) => {
        const link = linkPose(inside[i]!, hinges[(i + 1) % g.count]!, connector.span);
        return offsets.map((offset) => {
          const position = lateral(link.position, offset);
          const handle = addBody(world, {
            type: 'dynamic',
            position,
            rotation: link.rotation,
            mass: connector.mass,
            inertia: connector.inertia,
            linearVelocity: velocityAtPoint(world, chassis, position),
            angularVelocity,
          });
          const rows = pairSpacing ? [0] : [-connector.spacing / 2, connector.spacing / 2];
          addColliders(
            world,
            handle,
            rows.flatMap((x) =>
              [-1, 1].map((end) => ({
                shape: { type: 'sphere' as const, radius: connector.radius },
                offset: [x, 0, (end * connector.span) / 2],
                density: 1,
                contributesMass: false,
                friction: 0,
              }))
            )
          );
          return handle;
        });
      }),
    };
    const web = g.band;
    const corners =
      web &&
      hinges.map((_, i) =>
        Array.from({ length: web.count }, (_, k) =>
          k === 0
            ? inside[i]!
            : pin(i, web.shoeSpan + k * web.segmentLength, g.shoeAngle + k * web.turn)
        )
      );
    const band = web &&
      corners && {
        length: web.span,
        segmentsPerShoe: web.count,
        segments: corners.flatMap((path, i) =>
          path.map((p, k) => {
            const end = path[k + 1] ?? hinges[(i + 1) % g.count]!;
            const link = linkPose(p, end, web.segmentLength);
            const handle = body(link.position, link.rotation);
            addColliders(world, handle, [
              {
                shape: {
                  type: 'box',
                  halfExtents: [width / 2, thickness / 2, 0.48 * web.segmentLength],
                },
                massOverride: { mass: web.mass, inertia: web.inertia },
                density: 1,
                friction,
              },
            ]);
            return handle;
          })
        ),
      };
    const spring = options.pinBending;
    const tangent = (h: BodyHandle) => directionToWorld(bodyPose(world, h), [0, 0, 1]);
    const bending = (a: BodyHandle, b: BodyHandle) => {
      if (!spring) return {};
      // A hinge's scalar coordinate starts at zero, even around the end wheels.
      const u = tangent(a),
        v = tangent(b);
      const pitchAtAssembly = Math.atan2(dot(axis, cross(u, v)), dot(u, v));
      return {
        continuousAngle: true,
        motorStiffness: spring.stiffness,
        motorDamping: spring.damping ?? 0,
        motorTarget: (spring.restAngle ?? 0) - pitchAtAssembly,
        maxMotorTorque: Number.MAX_VALUE,
      };
    };
    const join = (bodyA: BodyHandle, bodyB: BodyHandle, anchorA: number[]) => {
      const pin = addJoint(world, {
        type: 'hinge',
        bodyA,
        bodyB,
        anchorA,
        axis,
        ...bending(bodyA, bodyB),
        ...(options.pinBreakForce !== undefined && { breakForce: options.pinBreakForce }),
      });
      const sampled = spring?.integration === 'sampled';
      if (route && !spring && !g.pinBushing)
        replaceJoint(world, pin, { ...getJoint(world, pin)!, trackPin: true });
      if (sampled || g.pinBushing) {
        const joint = getJoint(world, pin)!;
        replaceJoint(world, pin, {
          ...joint,
          ...(sampled && { servo: { ...joint.servo!, sampled: true as const } }),
          ...(g.pinBushing && {
            pinBushing: band ? { ...g.pinBushing, band: true as const } : g.pinBushing,
          }),
        });
      }
      return pin;
    };
    const pins = shoes.flatMap((a, i) => {
      const next = (i + 1) % g.count;
      if (band && corners) {
        let previous = a;
        const pins = corners[i]!.map((p, k) => {
          const segment = band.segments[i * band.segmentsPerShoe + k]!;
          const pin = join(previous, segment, p);
          previous = segment;
          return pin;
        });
        pins.push(join(previous, shoes[next]!, hinges[next]!));
        return pins;
      }
      const seam = route?.sphericalPin;
      if (seam !== undefined && (i === seam || i === (seam + 1) % shoes.length)) {
        const base = {
          bodyA: a,
          bodyB: shoes[next]!,
          anchorA: hinges[next]!,
          ...(options.pinBreakForce !== undefined && { breakForce: options.pinBreakForce }),
        };
        // Release two redundant tilt constraints at the ball and the
        // third at the next cross. Its axle and the shoe normal form
        // the two free directions of an initially planar assembly.
        return [
          addJoint(
            world,
            i === seam
              ? { ...base, type: 'spherical' }
              : {
                  ...base,
                  type: 'universal',
                  axis,
                  secondaryAxis: directionToWorld(bodyPose(world, a), [0, 1, 0]),
                }
          ),
        ];
      }
      if (!doublePin) return [join(a, shoes[next]!, hinges[next]!)];
      return offsets.flatMap((offset, k) => {
        const b = doublePin.connectors[i * offsets.length + k]!;
        return [
          join(a, b, lateral(inside[i]!, offset)),
          join(b, shoes[next]!, lateral(hinges[next]!, offset)),
        ];
      });
    });
    return {
      chassis,
      pitch,
      wheelbase: g.wheelbase,
      pitchRadius: g.pitchRadius,
      sprocket,
      idler,
      ...(carrier && { idlerCarrier: { ...carrier, wheel: idler } }),
      ...(distanceIdler && { distanceIdler }),
      roadWheels,
      ...(g.bogie && { bogies }),
      ...(g.arm && { arms }),
      shoes,
      ...(doublePin && { doublePin }),
      ...(band && { band }),
      ...(spring && { pinBending: true as const }),
      pins,
    };
  } catch (error) {
    restore(world, saved);
    throw error;
  }
}

/** Read the actual motion and pin reactions. No separate track stepping is needed. */
export function getArticulatedTrackState(
  world: World,
  track: ArticulatedTrack
): ArticulatedTrackState {
  const { chassis, sprocket, pins, shoes, pitch } = track;
  const axis = directionToWorld(bodyPose(world, chassis), [1, 0, 0]);
  const angularVelocity = getJointCoordinate(world, sprocket.axle).speed;
  const driveTorque = dot(getJointReaction(world, sprocket.axle, 'motor').torque, axis);
  const poses = shoes.map((shoe) => bodyPose(world, shoe));
  let speed = 0,
    maxPinGap = 0;
  const doublePin = track.doublePin;
  for (const [i, a] of poses.entries()) {
    const v = sub(getLinearVelocity(world, shoes[i]!), velocityAtPoint(world, chassis, a.position));
    speed += dot(v, directionToWorld(a, [0, 0, -1]));
  }
  const band = track.band;
  const bars = (doublePin?.connectors ?? band?.segments)?.map((body) => bodyPose(world, body));
  const webCount = band?.segmentsPerShoe ?? 0;
  const shoeSpan = pitch - (doublePin?.length ?? band?.length ?? 0);
  const barLength = band ? band.length / webCount : (doublePin?.length ?? 0);
  const spacing = doublePin?.pairSpacing;
  const anchors: number[][] = [];
  const state = pins.map((pin, i) => {
    const shoe = Math.floor(i / (doublePin ? (spacing ? 4 : 2) : 1 + webCount));
    const webIndex = i % (1 + webCount);
    const bar = band ? i - shoe : Math.floor(i / 2);
    const offset = spacing ? (bar % 2 ? spacing / 2 : -spacing / 2) : 0;
    const fromBar = band ? webIndex > 0 : doublePin && i % 2 === 1;
    const toBar = band ? webIndex < webCount : doublePin && !fromBar;
    const a = fromBar ? bars![band ? bar - 1 : bar]! : poses[shoe]!;
    const b = toBar ? bars![bar]! : poses[(shoe + 1) % shoes.length]!;
    const pointA = pointToWorld(a, fromBar ? [0, 0, -barLength / 2] : [offset, 0, -shoeSpan / 2]);
    const pointB = pointToWorld(b, toBar ? [0, 0, barLength / 2] : [offset, 0, shoeSpan / 2]);
    if (spacing) anchors.push(pointB);
    const gap = length(sub(pointA, pointB));
    const joint = getJoint(world, pin);
    const connected = joint !== undefined;
    if (connected) maxPinGap = Math.max(maxPinGap, gap);
    const reaction = connected
      ? getJointReaction(world, pin)
      : { force: [0, 0, 0], torque: [0, 0, 0] };
    let bushing: TrackPinState['bushing'];
    if (joint?.pinBushing) {
      const { stiffness, damping, tiltStiffness, tiltDamping } = joint.pinBushing;
      const u = directionToWorld(a, joint.localAxisA),
        v = directionToWorld(b, joint.localAxisB);
      const tiltVector = alignment(u, v);
      const tilt = length(tiltVector);
      const { velocity, tiltRate } = pinRates(world, joint.bodyA, joint.bodyB, pointB, u);
      const tiltSpeed = length(tiltRate);
      const displacement = sub(pointB, pointA);
      bushing = {
        integration: joint.pinBushing.integration,
        displacement,
        force: add(scale(displacement, -stiffness), scale(velocity, -damping)),
        torque: add(scale(tiltVector, -tiltStiffness), scale(tiltRate, -tiltDamping)),
        velocity,
        tilt,
        tiltSpeed,
        elasticEnergy: 0.5 * (stiffness * gap ** 2 + tiltStiffness * tilt ** 2),
        dampingPower: damping * dot(velocity, velocity) + tiltDamping * tiltSpeed ** 2,
      };
    }
    let bending: TrackPinState['bending'];
    if (track.pinBending && joint?.servo) {
      const { position, speed } = getJointCoordinate(world, pin);
      const { target, stiffness, damping } = joint.servo;
      const deflection = position - target;
      const motor = getJointReaction(world, pin, 'motor').torque;
      const sign = dot(motor, directionToWorld(a, joint.localAxisA)) < 0 ? -1 : 1;
      bending = {
        integration: joint.servo.sampled ? 'sampled' : 'implicit',
        deflection,
        speed,
        torque: sign * length(motor),
        elasticEnergy: 0.5 * stiffness * deflection ** 2,
        dampingPower: damping * speed ** 2,
      };
    }
    // Reaction acts on B. Its negative acts on A, whose outgoing tangent is −Z.
    return {
      connected,
      gap,
      ...reaction,
      ...(bushing && { bushing }),
      ...(bending && { bending }),
      ...((doublePin || band) && { tension: dot(reaction.force, directionToWorld(a, [0, 0, 1])) }),
    };
  });
  const pinPairs =
    spacing === undefined
      ? undefined
      : Array.from({ length: 2 * poses.length }, (_, j) => {
          const left = 4 * Math.floor(j / 2) + (j % 2),
            right = left + 2;
          const l = state[left]!,
            r = state[right]!;
          const point = scale(add(anchors[left]!, anchors[right]!), 0.5);
          // Shift both couples to the station midpoint, including unequal side loads.
          const arm = scale(sub(anchors[left]!, anchors[right]!), 0.5);
          return {
            point,
            activePins: Number(l.connected) + Number(r.connected),
            force: add(l.force, r.force),
            torque: add(add(l.torque, r.torque), cross(arm, sub(l.force, r.force))),
            tension: l.tension! + r.tension!,
          };
        });
  return {
    angularVelocity,
    driveTorque,
    speed: speed / shoes.length,
    pins: state,
    maxPinGap,
    ...(pinPairs && { pinPairs }),
  };
}

const beamLock = JointAxesMask.LinX | JointAxesMask.LinZ | JointAxesMask.AngY | JointAxesMask.AngZ;

function bogiePivot(world: World, bogie: TrackBogie) {
  const joint = getJoint(world, bogie.pivot);
  if (!joint || joint.bodyB !== bogie.body)
    throw new RangeError('expected a live track bogie pivot');
  if (joint.type === 'hinge') return joint;
  const tilt = joint.axisControls?.AngX,
    slide = joint.axisControls?.LinY;
  if (
    joint.type !== 'generic' ||
    joint.continuousAxis !== 'AngX' ||
    joint.lockedAxes !== (beamLock | (slide ? 0 : JointAxesMask.LinY)) ||
    !tilt?.limits ||
    (slide && (!slide.limits || !slide.motor)) ||
    !(tilt.motor || slide?.motor)
  )
    throw new RangeError('expected a live sprung bogie pivot');
  for (const m of [tilt.motor, slide?.motor])
    if (
      m &&
      (m.target === undefined ||
        m.speed !== undefined ||
        m.stiffness === undefined ||
        m.maxEffort !== Number.MAX_VALUE ||
        m.model === 'acceleration')
    )
      throw new RangeError('expected passive bogie springs');
  return joint;
}

/**
 * Fit a vertical hydraulic strut to a sprung walking beam. The fixed pin is
 * referenceLength metres above the unloaded pivot. The moving pin is at the
 * beam pivot, so positive hydraulic stroke follows suspension extension.
 */
export function trackBogieHydraulicAttachment(
  world: World,
  bogie: TrackBogie,
  referenceLength: number
): HydraulicAttachment {
  const pivot = bogiePivot(world, bogie);
  const travel = pivot.axisControls?.LinY?.limits;
  if (!travel || !pivot.localSecondaryA)
    throw new RangeError('hydraulic strut requires a sprung bogie');
  if (scalar('hydraulic reference length', referenceLength) <= -travel[0]!)
    throw new RangeError('hydraulic length too short for bogie compression');
  return {
    bodyA: pivot.bodyA,
    bodyB: pivot.bodyB,
    anchorA: sub(pivot.localAnchorA, scale(pivot.localSecondaryA, referenceLength)),
    anchorB: [...pivot.localAnchorB],
    referenceLength,
  };
}

/** Adjust the spring loads at the assembled pose without moving the pivot.
 * Force acts downward (N), signed torque about chassis +X (N m). */
export function setTrackBogiePreload(
  world: World,
  bogie: TrackBogie,
  input: { readonly force?: number; readonly torque?: number }
) {
  fields('bogie preload', input, ['force', 'torque']);
  const joint = bogiePivot(world, bogie);
  const controls = { ...joint.axisControls };
  let changed = false;
  if (input.force === undefined && input.torque === undefined)
    throw new RangeError('expected force or torque');
  for (const [name, load] of [
    ['LinY', input.force],
    ['AngX', input.torque],
  ] as const) {
    if (load === undefined) continue;
    const control = controls[name],
      motor = control?.motor;
    if (!motor) throw new RangeError('missing bogie spring for ' + name);
    const target = restLength(load, motor.stiffness!, name === 'AngX');
    if (motor.target !== target) {
      controls[name] = { ...control, motor: { ...motor, target } };
      changed = true;
    }
  }
  if (changed) replaceJoint(world, bogie.pivot, { ...joint, axisControls: controls });
}

/** Measured pivot motion and the last reaction on the beam. */
export interface TrackBogieState {
  /** Relative pitch about chassis +X (rad) and angular rate (rad/s). */
  angle: number;
  speed: number;
  /** Total pivot force and couple in world components (N and N m). */
  force: number[];
  torque: number[];
  /** Common suspension along chassis −Y, in m, m/s, N, J and W. */
  readonly suspension?: {
    readonly travel: number;
    readonly speed: number;
    readonly preload: number;
    readonly springForce: number;
    readonly stopForce: number;
    readonly elasticEnergy: number;
    readonly dampingPower: number;
  };
  /** Pitch spring loads about chassis +X (N m), energy (J) and dissipation (W). */
  readonly torsion?: {
    readonly preload: number;
    readonly springTorque: number;
    readonly stopTorque: number;
    readonly elasticEnergy: number;
    readonly dampingPower: number;
  };
}

/** Motion relative to the chassis and the previous pivot reaction on the beam in world axes. */
export function getTrackBogieState(world: World, bogie: TrackBogie): TrackBogieState {
  const joint = bogiePivot(world, bogie);
  const handle = bogie.pivot;
  const { position: angle, speed } =
    joint.type === 'hinge'
      ? getJointCoordinate(world, handle)
      : getJointAxisCoordinate(world, handle, 'AngX');
  const { force, torque } = getJointReaction(world, handle);
  if (joint.type === 'hinge') return { angle, speed, force, torque };
  const slide = joint.axisControls?.LinY?.motor,
    pitch = joint.axisControls?.AngX?.motor;
  const spring = getJointReaction(world, handle, 'motor');
  const frame = bodyPose(world, joint.bodyA);
  // Recover the solve direction from each motor impulse when available.
  function state(axis: readonly number[], reaction: readonly number[], total: readonly number[]) {
    const dir = unit(reaction, 1e-12);
    const d = dir ? (dot(dir, axis) < 0 ? scale(dir, -1) : dir) : axis;
    return { load: dot(reaction, d), stop: dot(sub(total, reaction), d) };
  }
  function heaveState() {
    const { position: travel, speed } = getJointAxisCoordinate(world, handle, 'LinY');
    const { load, stop } = state(
      directionToWorld(frame, joint.localSecondaryA!),
      spring.force,
      force
    );
    return {
      travel,
      speed,
      preload: slide!.target! * slide!.stiffness!,
      springForce: load,
      stopForce: stop,
      elasticEnergy: 0.5 * slide!.stiffness! * (travel - slide!.target!) ** 2,
      dampingPower: (slide!.damping ?? 0) * speed ** 2,
    };
  }
  function pitchState() {
    const { load, stop } = state(directionToWorld(frame, joint.localAxisA), spring.torque, torque);
    return {
      preload: pitch!.target! * pitch!.stiffness!,
      springTorque: load,
      stopTorque: stop,
      elasticEnergy: 0.5 * pitch!.stiffness! * (angle - pitch!.target!) ** 2,
      dampingPower: (pitch!.damping ?? 0) * speed ** 2,
    };
  }
  return {
    angle,
    speed,
    force,
    torque,
    ...(slide && { suspension: heaveState() }),
    ...(pitch && { torsion: pitchState() }),
  };
}

function mountedJoint(world: World, wheel: TrackWheel) {
  const joint = getJoint(world, wheel.axle);
  if (joint?.type !== 'wheel' || joint.bodyB !== wheel.body || !joint.axle || !joint.stiffness)
    throw new RangeError('expected a live spring-mounted track wheel');
  return joint;
}

/** Set the outward spring force at zero travel (N), preserving the current pose and velocity. */
export function setTrackPreload(world: World, wheel: TrackWheel, preload: number): void {
  const joint = mountedJoint(world, wheel);
  replaceJoint(world, wheel.axle, { ...joint, restLength: restLength(preload, joint.stiffness) });
}

/** Current suspension measurements for one track wheel. */
export interface TrackSuspensionState {
  /** Relative displacement in m and speed in m/s along the outward axis. */
  readonly travel: number;
  readonly speed: number;
  /** Relative spin about the local mount +X in rad/s. */
  readonly spinSpeed: number;
  /** Spring force at zero travel and zero speed in N. */
  readonly preload: number;
  /** Last spring and stop forces on the wheel along the suspension direction in N. */
  readonly springForce: number;
  readonly stopForce: number;
  /** Total bearing force on the wheel in world axes, N. */
  readonly force: readonly number[];
}

/** Read the suspension joint for a wheel in the world. */
export function getTrackSuspensionState(world: World, wheel: TrackWheel): TrackSuspensionState {
  const joint = mountedJoint(world, wheel);
  const axis = directionToWorld(bodyPose(world, joint.bodyA), joint.localAxisA);
  const { travel, spinSpeed } = getWheelState(world, wheel.axle);
  const { speed } = getJointCoordinate(world, wheel.axle);
  const { force } = getJointReaction(world, wheel.axle);
  const spring = getJointReaction(world, wheel.axle, 'spring').force;
  // A bearing force includes transverse constraint reactions. Resolve it
  // on the axis used during the solve, before the chassis rotated. A zero
  // spring load leaves only the current chassis direction as a reference.
  const n = unit(spring, 1e-12);
  const direction = n ? (dot(n, axis) < 0 ? scale(n, -1) : n) : axis;
  return {
    travel,
    speed,
    spinSpeed,
    preload: joint.restLength * joint.stiffness,
    springForce: dot(spring, direction),
    stopForce: dot(sub(force, spring), direction),
    force,
  };
}

/** Soil reaction on an articulated track. */
export interface ArticulatedTrackSoilReaction {
  /** Contact per shoe, in the same order as track.shoes. */
  readonly shoes: readonly SoilContact[];
  /** Band web reactions in the same order as track.band.segments. */
  readonly web?: readonly SoilContact[];
  /** Total world-space soil force on the belt in N. */
  readonly force: readonly number[];
  /** Total world-space moment about the chassis origin in N m. */
  readonly torque: readonly number[];
  /** Projected active area in m². */
  readonly area: number;
}

/**
 * Queue the soil wrench on each actual shoe before step(). Submit all tracks
 * on the same grid together, including any shoes detached by a broken pin.
 */
export function applyArticulatedTrackSoil(
  world: World,
  soil: Soil,
  tracks: readonly ArticulatedTrack[],
  dt: number
): ArticulatedTrackSoilReaction[] {
  if (!Array.isArray(tracks)) throw new TypeError('expected an array of articulated tracks');
  // Resolve current compound geometry once. Surface speed already includes
  // the motion of each shoe, so no virtual belt speed is added.
  const byBody = new Map<BodyHandle, ColliderHandle[]>();
  const groups = tracks.map((track: ArticulatedTrack) => {
    requireEnabledChassis(world, track.chassis);
    const origin = bodyPose(world, track.chassis).position;
    const offset = byBody.size;
    const links = track.band ? [...track.shoes, ...track.band.segments] : track.shoes;
    const arms = links.map((body) => {
      if (byBody.has(body)) throw new RangeError('duplicate soil shoe');
      byBody.set(body, []);
      return sub(bodyPose(world, body).position, origin);
    });
    return { offset, arms, count: track.shoes.length };
  });
  for (const [id, c] of world.colliders.byHandle) byBody.get(c.body)?.push(id);
  const loads = Array.from(byBody, ([body, colliders]) => ({ body, colliders }));
  const contacts = applySoil(world, soil, loads, dt);
  return groups.map(({ offset, arms, count }) => {
    const links = contacts.slice(offset, offset + arms.length);
    let area = 0,
      force = [0, 0, 0],
      torque = [0, 0, 0];
    for (const [i, c] of links.entries()) {
      area += c.area;
      force = add(force, c.force);
      torque = add(torque, add(c.torque, cross(arms[i]!, c.force)));
    }
    return {
      shoes: links.slice(0, count),
      ...(links.length > count && { web: links.slice(count) }),
      area,
      force,
      torque,
    };
  });
}
