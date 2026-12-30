import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionNormalize,
} from '@danielsimonjr/mathts-functions';
import type { BodyHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import { pointToWorld } from '../collision/pose';
import { velocityAtPoint } from '../dynamics/actions';
import { getAngularVelocity, getBodyType } from '../world/bodies';
import { originPose } from '../world/mass-frame';
import { readWorldRotation, readWorldVector } from '../world/planar';
import { getKinematicMotion } from '../world/targets';
import type { Fmi3Session } from './session';

/** A fixed marker on the authored body axes. Use the world's position and rotation dimensions. */
export interface FmiMarker {
  readonly position?: NumericInput;
  readonly rotation?: NumericInput;
}
/** Parent-space position, unit quaternion and velocities, always in three dimensions. */
export interface FmiMovingFrame {
  readonly position: readonly number[];
  readonly rotation: readonly number[];
  readonly linearVelocity: readonly number[];
  readonly angularVelocity: readonly number[];
}

const xyz = ['x', 'y', 'z'],
  components = ['e0', 'e1', 'e2', 'e3'];
function checkName(name: string) {
  if (typeof name !== 'string' || !name.trim() || name.includes('\0'))
    throw new TypeError('invalid FMI field name');
}
function fields(name: string, suffixes: readonly string[]) {
  checkName(name);
  return suffixes.map((suffix) => name + '.' + suffix);
}
/** Scalar names for a ChVector3d port. */
export function chronoFmiVector(name: string) {
  return fields(name, xyz);
}
/** Scalar names for a ChQuaternion port in scalar-first order. */
export function chronoFmiQuaternion(name: string) {
  return fields(name, components);
}

function finite(data: readonly number[], width: number) {
  if (data.length !== width) throw new RangeError('unexpected FMI frame dimension');
  const copy = Array.from(data);
  if (!copy.every(Number.isFinite)) throw new RangeError('non-finite FMI frame component');
  return copy;
}
function orientation(values: readonly number[]) {
  const q = finite(values, 4);
  if (Math.abs(Math.hypot(...q) - 1) > 1e-6)
    throw new RangeError('expected a unit FMI frame rotation');
  return quaternionNormalize(q);
}

/** Sample a moving marker, accounting for mass offsets and prescribed platform velocities. */
export function fmiBodyFrame(
  world: World,
  body: BodyHandle,
  marker: FmiMarker = {}
): FmiMovingFrame {
  const pose = originPose(world, body);
  const position =
    marker.position === undefined
      ? [...pose.position]
      : pointToWorld(pose, readWorldVector(world, 'marker position', marker.position));
  const rotation =
    marker.rotation === undefined
      ? [...pose.rotation]
      : quaternionMultiply(
          [...pose.rotation],
          orientation(readWorldRotation(world, 'marker rotation', marker.rotation))
        );
  const point = position.slice(0, world.dims);
  const motion =
    getBodyType(world, body) === 'kinematic-position'
      ? getKinematicMotion(world, body, point)
      : undefined;
  const v = motion?.pointVelocity ?? velocityAtPoint(world, body, point);
  const w = motion?.angularVelocity ?? getAngularVelocity(world, body);
  return {
    position: finite(position, 3),
    rotation: orientation(rotation),
    linearVelocity: finite(world.dims === 2 ? [...v, 0] : v, 3),
    angularVelocity: finite(world.dims === 2 ? [0, 0, ...w] : w, 3),
  };
}

/** Pack a ChFrame or ChFrameMoving into scalar inputs for either FMI version. */
export function chronoFmiFrameValues(
  name: string,
  frame:
    | (Pick<FmiMovingFrame, 'position' | 'rotation'> & {
        readonly linearVelocity?: never;
        readonly angularVelocity?: never;
      })
    | FmiMovingFrame
) {
  checkName(name);
  const values: Record<string, number> = Object.create(null);
  function put(keys: string[], data: readonly number[]) {
    const numbers = finite(data, keys.length);
    keys.forEach((key, i) => {
      values[key] = numbers[i]!;
    });
  }
  const q = orientation(frame.rotation);
  put(chronoFmiVector(name + '.pos'), frame.position);
  put(chronoFmiQuaternion(name + '.rot'), q);
  if ('linearVelocity' in frame || 'angularVelocity' in frame) {
    if (!('linearVelocity' in frame && 'angularVelocity' in frame))
      throw new TypeError('incomplete FMI frame velocity');
    put(chronoFmiVector(name + '.pos_dt'), frame.linearVelocity);
    const w = finite(frame.angularVelocity, 3);
    put(
      chronoFmiQuaternion(name + '.rot_dt'),
      quaternionMultiply([0, ...w], q).map((x) => 0.5 * x)
    );
  }
  return values;
}

/** Read a ChFrame or ChCoordsys. The sign of the reported quaternion is preserved. */
export function readChronoFmiFrame(session: Pick<Fmi3Session, 'real'>, name: string) {
  checkName(name);
  return {
    position: finite(
      chronoFmiVector(name + '.pos').map((key) => session.real(key)),
      3
    ),
    rotation: orientation(chronoFmiQuaternion(name + '.rot').map((key) => session.real(key))),
  };
}
/** Convert the parent-space quaternion derivative to a world angular velocity. */
export function readChronoFmiMovingFrame(
  session: Pick<Fmi3Session, 'real'>,
  name: string
): FmiMovingFrame {
  const pose = readChronoFmiFrame(session, name);
  const linearVelocity = finite(
    chronoFmiVector(name + '.pos_dt').map((key) => session.real(key)),
    3
  );
  const derivative = finite(
    chronoFmiQuaternion(name + '.rot_dt').map((key) => session.real(key)),
    4
  );
  const pure = finite(quaternionMultiply(derivative, quaternionConjugate(pose.rotation)), 4);
  if (Math.abs(pure[0]!) > 1e-6 * Math.max(1, Math.hypot(...derivative)))
    throw new RangeError('FMI rotation derivative must be tangent to the unit quaternion');
  return {
    ...pose,
    linearVelocity,
    angularVelocity: finite(
      pure.slice(1).map((x) => 2 * x),
      3
    ),
  };
}
