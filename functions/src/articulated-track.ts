/** Pin-connected single-shoe tracks built from ordinary world bodies, colliders and hinges. */
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import type {
  BodyHandle,
  ColliderDescriptor,
  JointHandle,
  NumericInput,
  World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { add, dot, length, scale, sub } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { addJoint, getJoint, getJointCoordinate, getJointReaction } from './joints/joints';
import { addBody, getAngularVelocity, getLinearVelocity } from './world/bodies';
import { addColliders } from './world/colliders';
import { MAX_BODIES } from './world/handles';
import { restore, snapshot } from './world/snapshot';

/** One track, mounted in the chassis frame with +Y up and +Z forward. */
export interface ArticulatedTrackOptions {
  /** Midpoint between the end axles in chassis coordinates (m). */
  readonly center: NumericInput;
  /** Distance between consecutive hinges (m). */
  readonly pitch: number;
  /** Even number of teeth on the rear sprocket. */
  readonly teeth: number;
  /** Number of shoes along each initial straight run. */
  readonly straightShoes: number;
  /** Equally spaced road wheels between the end axles. Defaults to zero. */
  readonly roadWheels?: number;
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
  /** Optional force threshold (N) at which a shoe pin separates. */
  readonly pinBreakForce?: number;
}

export interface TrackWheel {
  readonly body: BodyHandle;
  readonly axle: JointHandle;
  /** Radius of the cylindrical roller surface (m), excluding teeth. */
  readonly radius: number;
}

export interface ArticulatedTrack {
  readonly chassis: BodyHandle;
  readonly pitch: number;
  readonly pitchRadius: number;
  readonly wheelbase: number;
  readonly sprocket: TrackWheel;
  readonly idler: TrackWheel;
  readonly roadWheels: readonly TrackWheel[];
  readonly shoes: readonly BodyHandle[];
  /** Pin i connects shoe i to shoe (i + 1) modulo the number of shoes. */
  readonly pins: readonly JointHandle[];
}

export interface TrackPinState {
  readonly connected: boolean;
  /** Current distance in metres between the two pin centres. */
  readonly gap: number;
  /** Previous step's reaction on the next shoe in world coordinates (N, N m). */
  readonly force: readonly number[];
  readonly torque: readonly number[];
}

export interface ArticulatedTrackState {
  /** Sprocket rotation relative to the chassis, in rad/s about chassis +X. */
  readonly angularVelocity: number;
  /** Last motor reaction on the sprocket, in N m along the axle. */
  readonly driveTorque: number;
  /** Mean shoe velocity along the local belt tangent relative to the chassis (m/s). */
  readonly speed: number;
  readonly pins: readonly TrackPinState[];
  /** Maximum gap among connected pins (m). */
  readonly maxPinGap: number;
}

function geometry(o: ArticulatedTrackOptions) {
  const dimensions = ['pitch', 'width', 'thickness', 'shoeMass', 'wheelMass'] as const;
  fields('articulated track', o, [
    ...dimensions,
    'center',
    'teeth',
    'straightShoes',
    'roadWheels',
    'friction',
    'rollerFriction',
    'pinBreakForce',
  ]);
  for (const key of dimensions) scalar(key, o[key]);
  scalar('friction', o.friction, 'nonNegative');
  if (o.rollerFriction !== undefined) scalar('roller friction', o.rollerFriction, 'nonNegative');
  if (o.pinBreakForce !== undefined) scalar('pin break force', o.pinBreakForce);
  const center = vector('center', o.center);
  const { pitch, teeth, straightShoes, roadWheels = 0 } = o;
  if (!Number.isSafeInteger(teeth) || teeth < 8 || teeth % 2)
    throw new RangeError('expected an even tooth count of at least eight');
  if (
    !Number.isSafeInteger(straightShoes) ||
    straightShoes < 1 ||
    !Number.isSafeInteger(roadWheels) ||
    roadWheels < 0
  )
    throw new RangeError('invalid shoe or road wheel count');
  const count = 2 * straightShoes + teeth;
  if (count + roadWheels + 2 > MAX_BODIES) throw new RangeError('too many track bodies');
  const wheelbase = scalar('wheelbase', pitch * straightShoes);
  const angle = (2 * Math.PI) / teeth;
  // The pitch polygon is inscribed in the end circles. Each half-wrap
  // contains exactly teeth/2 chords, so no closure preload is necessary.
  const pitchRadius = scalar('pitch radius', pitch / (2 * Math.sin(angle / 2)));
  const apothem = pitchRadius * Math.cos(angle / 2);
  const lugOffset = 0.28 * pitch,
    lugRadius = 0.22 * pitch;
  const orbit = apothem - lugOffset;
  const endRadius = apothem - o.thickness / 2;
  const roadRadius = pitchRadius - o.thickness / 2;
  // A rounded tooth occupies the gap between adjacent lugs. Use the
  // actual centre separation at half a tooth angle, with backlash.
  const toothOrbit = orbit - 0.17 * pitch;
  const toothRadius =
    Math.hypot(orbit * Math.sin(angle / 2), orbit * Math.cos(angle / 2) - toothOrbit) -
    lugRadius -
    0.01 * pitch;
  if (toothOrbit + toothRadius >= apothem - o.thickness / 2 || o.thickness >= 2 * lugOffset)
    throw new RangeError('tread thickness interferes with sprocket teeth');
  if (o.width < 4 * Math.max(toothRadius, lugRadius))
    throw new RangeError('tread width must cover lugs and teeth');
  const spacing = wheelbase / (roadWheels + 1);
  if (
    spacing <= endRadius + (roadWheels ? roadRadius : endRadius) ||
    (roadWheels > 1 && spacing <= 2 * roadRadius)
  )
    throw new RangeError('wheel spacing too small');
  return {
    center,
    count,
    angle,
    wheelbase,
    pitchRadius,
    lugOffset,
    lugRadius,
    endRadius,
    roadRadius,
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
  options: ArticulatedTrackOptions
): ArticulatedTrack {
  if (world.dims !== 3) throw new RangeError('expected a 3D world');
  const g = geometry(options);
  const { pitch, teeth, straightShoes, width, thickness, shoeMass, wheelMass, friction } = options;
  const pose = bodyPose(world, chassis);
  const axis = directionToWorld(pose, [1, 0, 0]);
  const up = directionToWorld(pose, [0, 1, 0]),
    forward = directionToWorld(pose, [0, 0, 1]);
  const point = (y: number, z: number) => pointToWorld(pose, add(g.center, [0, y, z]));
  const half = g.wheelbase / 2;
  const angularVelocity = getAngularVelocity(world, chassis);
  const body = (position: number[], rotation: number[]) =>
    addBody(world, {
      type: 'dynamic',
      position,
      rotation,
      angularVelocity,
      linearVelocity: velocityAtPoint(world, chassis, position),
    });
  const wheel = (z: number, radius: number, drive = false): TrackWheel => {
    const position = point(0, z);
    const handle = body(position, [...pose.rotation]);
    // Paired rims roll on the tread faces. The central channel guides
    // the shoe lugs and admits the sprocket teeth without overlap.
    const gap = 1.2 * Math.max(g.toothRadius, g.lugRadius);
    const tireWidth = 0.45 * width - gap;
    const colliders: ColliderDescriptor[] = [-1, 1].map((side) => ({
      shape: { type: 'cylinder' as const, radius, halfHeight: tireWidth / 2 },
      offset: [side * (gap + tireWidth / 2), 0, 0],
      rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
      density: wheelMass / (Math.PI * radius ** 2 * 2 * tireWidth),
      friction: drive ? 0 : (options.rollerFriction ?? 0.45),
    }));
    if (drive)
      for (let i = 0; i < teeth; i++)
        colliders.push({
          shape: { type: 'sphere', radius: g.toothRadius },
          offset: [0, -g.toothOrbit * Math.cos(i * g.angle), -g.toothOrbit * Math.sin(i * g.angle)],
          density: 1,
          contributesMass: false,
          friction: 0,
        });
    addColliders(world, handle, colliders);
    const axle = addJoint(world, {
      type: 'hinge',
      bodyA: chassis,
      bodyB: handle,
      anchorA: position,
      axis,
    });
    return { body: handle, axle, radius };
  };
  const pin = (i: number) => {
    if (i < straightShoes) return point(-g.pitchRadius, half - i * pitch);
    i -= straightShoes;
    if (i < teeth / 2)
      return point(
        -g.pitchRadius * Math.cos(i * g.angle),
        -half - g.pitchRadius * Math.sin(i * g.angle)
      );
    i -= teeth / 2;
    if (i < straightShoes) return point(g.pitchRadius, -half + i * pitch);
    const angle = (i - straightShoes) * g.angle;
    return point(g.pitchRadius * Math.cos(angle), half + g.pitchRadius * Math.sin(angle));
  };
  const saved = snapshot(world);
  try {
    const sprocket = wheel(-half, g.endRadius, true);
    const idler = wheel(half, g.endRadius);
    const roadWheels = Array.from({ length: g.roadWheels }, (_, i) =>
      wheel(-half + (i + 1) * g.spacing, g.roadRadius)
    );
    const hinges = Array.from({ length: g.count }, (_, i) => pin(i));
    const shoes = hinges.map((a, i) => {
      const b = hinges[(i + 1) % g.count]!;
      // Local -Z is the direction of travel for a positive motor speed.
      const edge = sub(b, a);
      if (Math.abs(length(edge) - pitch) > 1e-7 * pitch)
        throw new RangeError('pitch lost at this world scale');
      const angle = Math.atan2(dot(edge, up), -dot(edge, forward));
      const handle = body(
        scale(add(a, b), 0.5),
        quaternionMultiply([...pose.rotation], [Math.cos(angle / 2), Math.sin(angle / 2), 0, 0])
      );
      const treadLength = 0.96 * pitch;
      addColliders(world, handle, [
        {
          shape: { type: 'box', halfExtents: [width / 2, thickness / 2, treadLength / 2] },
          density: shoeMass / (width * thickness * treadLength),
          friction,
        },
        {
          shape: { type: 'sphere', radius: g.lugRadius },
          offset: [0, g.lugOffset, 0],
          density: 1,
          contributesMass: false,
          friction: 0,
        },
      ]);
      return handle;
    });
    const pins = shoes.map((a, i) => {
      const next = (i + 1) % g.count;
      return addJoint(world, {
        type: 'hinge',
        bodyA: a,
        bodyB: shoes[next]!,
        anchorA: hinges[next]!,
        axis,
        ...(options.pinBreakForce !== undefined && { breakForce: options.pinBreakForce }),
      });
    });
    return {
      chassis,
      pitch,
      wheelbase: g.wheelbase,
      pitchRadius: g.pitchRadius,
      sprocket,
      idler,
      roadWheels,
      shoes,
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
  const state = pins.map((pin, i) => {
    const a = poses[i]!,
      b = poses[(i + 1) % poses.length]!;
    const v = sub(getLinearVelocity(world, shoes[i]!), velocityAtPoint(world, chassis, a.position));
    speed += dot(v, directionToWorld(a, [0, 0, -1]));
    const gap = length(
      sub(pointToWorld(a, [0, 0, -pitch / 2]), pointToWorld(b, [0, 0, pitch / 2]))
    );
    const connected = getJoint(world, pin) !== undefined;
    if (connected) maxPinGap = Math.max(maxPinGap, gap);
    const reaction = connected
      ? getJointReaction(world, pin)
      : { force: [0, 0, 0], torque: [0, 0, 0] };
    return { connected, gap, ...reaction };
  });
  return { angularVelocity, driveTorque, speed: speed / shoes.length, pins: state, maxPinGap };
}
