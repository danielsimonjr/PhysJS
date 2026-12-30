/**
 * Rigid body and collider poses for collision.
 * Rotations are MathTS `[w, x, y, z]` unit quaternions.
 */

import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
  quatRotate,
  quaternionToRotationMatrix,
} from '@danielsimonjr/mathts-functions';
import {
  BODY_FIELDS,
  type BodyHandle,
  type ColliderRecord,
  type World,
} from '@danielsimonjr/physjs-core';
import { requireSlot } from '../world/handles';
import { readColumn } from '../world/storage';
import { add, sub, type Vec } from './vector';

/** A rigid transform with its inverse rotation and rotation matrix. */
export interface Pose {
  /** Origin, world frame. */
  readonly position: readonly number[];
  /** Unit quaternion `[w, x, y, z]`. */
  readonly rotation: readonly number[];
  /** Conjugate of `rotation`. */
  readonly inverse: readonly number[];
  /** Rotation matrix of `rotation`, rows. */
  readonly matrix: readonly (readonly number[])[];
}

function normalizedPose(position: number[], rotation: Vec): Pose {
  const q = quaternionNormalize(rotation);
  return {
    position,
    rotation: q,
    inverse: quaternionConjugate(q),
    matrix: quaternionToRotationMatrix(q),
  };
}

// Compute the exact MathTS identity once. Signed zeros in the source
// quaternion matter to its conjugate, so only shortcut the canonical input.
const identity = normalizedPose([0, 0, 0], BODY_FIELDS.rotation.initial);

function fromColumns(position: number[], rotation: Vec): Pose {
  if (
    rotation.length === 4 &&
    rotation[0] === 1 &&
    Object.is(rotation[1], 0) &&
    Object.is(rotation[2], 0) &&
    Object.is(rotation[3], 0)
  ) {
    return {
      position,
      rotation: identity.rotation.slice(),
      inverse: identity.inverse.slice(),
      matrix: identity.matrix.map((row) => row.slice()),
    };
  }
  return normalizedPose(position, rotation);
}

/** A pose from a position and a quaternion, which is normalized. */
export function makePose(position: Vec, rotation: Vec): Pose {
  return fromColumns(Array.from(position), rotation);
}

/** The pose of a live body. */
export function bodyPose(world: World, body: BodyHandle): Pose {
  const slot = requireSlot(world.bodies, body);
  return fromColumns(
    readColumn(world.bodies, 'position', slot, new Array<number>(BODY_FIELDS.position.components)),
    readColumn(world.bodies, 'rotation', slot, new Array<number>(BODY_FIELDS.rotation.components))
  );
}

/** A local direction in the world frame. */
export const directionToWorld = (pose: Pose, d: Vec): number[] =>
  d.length === 3
    ? (quatRotate([0, 0, 0], pose.rotation, d) as number[])
    : quaternionRotate(pose.rotation as number[], d as number[]);
/** A world direction in the local frame. */
export const directionToLocal = (pose: Pose, d: Vec): number[] =>
  d.length === 3
    ? (quatRotate([0, 0, 0], pose.inverse, d) as number[])
    : quaternionRotate(pose.inverse as number[], d as number[]);
/** A local point in the world frame. */
export const pointToWorld = (pose: Pose, p: Vec): number[] =>
  add(directionToWorld(pose, p), pose.position);
/** A world point in the local frame. */
export const pointToLocal = (pose: Pose, p: Vec): number[] =>
  directionToLocal(pose, sub(p, pose.position));

/** Compose the local collider transform with its parent body transform. */
export function colliderPose(world: World, collider: ColliderRecord): Pose {
  return composeColliderPose(bodyPose(world, collider.body), collider);
}

/** Place a collider relative to an explicit parent pose, including query-only transforms. */
export function composeColliderPose(parent: Pose, collider: ColliderRecord): Pose {
  if (!collider.offset && !collider.rotation) return parent;
  const position = collider.offset ? pointToWorld(parent, collider.offset) : parent.position;
  return collider.rotation
    ? makePose(position, quaternionMultiply([...parent.rotation], [...collider.rotation]))
    : { ...parent, position };
}
