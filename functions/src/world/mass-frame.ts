/** Changes of basis for bodies that keep an authored origin in addition to the
 * solver's centre of mass. All internal poses are spatial, including in 2D. */
import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import type {
  BodyHandle,
  ColliderDescriptor,
  ColliderHandle,
  ColliderRecord,
  JointRecord,
  NumericInput,
  World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, makePose, type Pose } from '../collision/pose';
import { add, cross, sub, type Vec } from '../collision/vector';
import { wakeSlot } from '../dynamics/sleep';
import { requireSlot } from './handles';
import { PLANAR_VIEWS, readWorldRotation, readWorldVector } from './planar';
import { writeColumn } from './storage';
import { markQueryBodyDirty } from '../collision/query-bvh';

type Placement = NonNullable<ColliderRecord['authoredPose']>;
const identity = { position: [0, 0, 0], rotation: [1, 0, 0, 0] };
const product = (a: Vec, b: Vec) => quaternionNormalize(quaternionMultiply([...a], [...b]));
const rotate = (q: Vec, p: Vec) => quaternionRotate([...q], [...p]);
const inverse = (q: Vec) => quaternionConjugate([...q]);

function checked(v: number[]) {
  if (!v.every(Number.isFinite)) throw new RangeError('mass frame transform out of range');
  return v;
}

function compose(a: Placement, b: Placement) {
  return {
    position: checked(add(a.position, rotate(a.rotation, b.position))),
    rotation: product(a.rotation, b.rotation),
  };
}
function relative(base: Placement, target: Placement) {
  const q = inverse(base.rotation);
  return {
    position: checked(rotate(q, sub(target.position, base.position))),
    rotation: product(q, target.rotation),
  };
}
function external(world: World, frame: Placement) {
  return {
    position: frame.position.slice(0, world.dims),
    rotation: world.dims === 2 ? PLANAR_VIEWS.angle.project(frame.rotation) : [...frame.rotation],
  };
}

/** Pose of the solver's principal axes and mass centre in the original body frame. */
export function getBodyMassFrame(world: World, body: BodyHandle) {
  requireSlot(world.bodies, body);
  return external(world, world.bodies.massFrames?.get(body) ?? identity);
}

/** The body pose used by author-space geometry such as linked voxel lattices. */
export function originPose(world: World, body: BodyHandle): Pose {
  const p = bodyPose(world, body),
    f = world.bodies.massFrames?.get(body);
  if (!f) return p;
  const rotation = product(p.rotation, inverse(f.rotation));
  return makePose(checked(sub(p.position, rotate(rotation, f.position))), rotation);
}

/** World pose of the original body frame. getPosition and getRotation use the solver frame. */
export function getBodyOriginPose(world: World, body: BodyHandle) {
  return external(world, originPose(world, body));
}

/** Convert an internal target back to the authored frame without mutating the world. */
export function targetOrigin(world: World, body: BodyHandle) {
  const target = world.targets?.get(body);
  if (!target) return getBodyOriginPose(world, body);
  const frame = world.bodies.massFrames?.get(body) ?? identity;
  const rotation = product(target.rotation, inverse(frame.rotation));
  return external(world, {
    rotation,
    position: checked(sub(target.position, rotate(rotation, frame.position))),
  });
}

export function solverPose(
  world: World,
  body: BodyHandle,
  position: NumericInput,
  rotation: NumericInput
) {
  return compose(
    {
      position: readWorldVector(world, 'position', position),
      rotation: quaternionNormalize(readWorldRotation(world, 'rotation', rotation)),
    },
    world.bodies.massFrames?.get(body) ?? identity
  );
}

/** Move the original body frame as a unit, keeping both world velocities. */
export function setBodyOriginPose(
  world: World,
  body: BodyHandle,
  position: NumericInput,
  rotation: NumericInput
) {
  const slot = requireSlot(world.bodies, body);
  const pose = solverPose(world, body, position, rotation);
  writeColumn(world.bodies, 'position', slot, pose.position);
  writeColumn(world.bodies, 'rotation', slot, pose.rotation);
  markQueryBodyDirty(world, body);
  wakeSlot(world, slot);
}

/** Collider placement in the original body frame, suitable for a subsequent edit. */
export function getColliderPlacement(world: World, handle: ColliderHandle) {
  const c = world.colliders.byHandle.get(handle);
  if (!c) throw new RangeError('expected live collider');
  const p = external(
    world,
    c.authoredPose ?? {
      position: c.offset ?? identity.position,
      rotation: c.rotation ?? identity.rotation,
    }
  );
  return { offset: p.position, rotation: p.rotation };
}

export function authoredPlacement(
  world: World,
  d: ColliderDescriptor,
  previous?: ColliderRecord
): Placement {
  const prior = previous?.authoredPose ?? identity;
  return {
    position: d.offset === undefined ? prior.position : readWorldVector(world, 'offset', d.offset),
    rotation:
      d.rotation === undefined
        ? prior.rotation
        : quaternionNormalize(readWorldRotation(world, 'rotation', d.rotation)),
  };
}

export function inMassFrame(world: World, frame: Placement, placement: Placement) {
  const p = external(world, relative(frame, placement));
  return { offset: p.position, rotation: p.rotation };
}

// For a change of basis A' = A P, B' = B Q, the relative rest rotation
// becomes P^-1 reference Q. A rotation target is expressed in A's axes.
function jointChange(j: JointRecord, first: boolean, delta: Placement) {
  const q = inverse(delta.rotation);
  const dir = (d: Vec) => checked(rotate(q, d)) as [number, number, number];
  const point = (p: Vec) => dir(sub(p, delta.position));
  const patch = first
    ? {
        localAnchorA: point(j.localAnchorA),
        localAxisA: dir(j.localAxisA),
        ...(j.localSecondaryA && { localSecondaryA: dir(j.localSecondaryA) }),
        ...(j.rotationSpring && {
          rotationSpring: {
            ...j.rotationSpring,
            target: product(product(q, j.rotationSpring.target), delta.rotation),
          },
        }),
      }
    : { localAnchorB: point(j.localAnchorB), localAxisB: dir(j.localAxisB) };
  const axle = j.axle && (first ? { a: dir(j.axle.a) } : { b: dir(j.axle.b) });
  // Both endpoints may move in a batch. Compose against the live record
  // so the second update cannot overwrite the first.
  return (current: JointRecord): JointRecord => {
    const { reaction: _last, ...rest } = current;
    return {
      ...rest,
      ...patch,
      ...(axle && current.axle && { axle: { ...current.axle, ...axle } }),
      reference: (first
        ? product(q, current.reference)
        : product(current.reference, delta.rotation)) as [number, number, number, number],
    };
  };
}

/** Validate every dependent transform before any part of a batch is committed. */
export function stageMassFrame(
  world: World,
  body: BodyHandle,
  frame: { position: number[]; rotation: number[] }
) {
  const slot = requireSlot(world.bodies, body);
  const before = world.bodies.massFrames?.get(body) ?? identity;
  const delta = relative(before, frame);
  const pose = bodyPose(world, body);
  const next = compose(pose, delta);
  const target = world.targets?.get(body);
  // A pending authored pose must survive a new centre or principal basis.
  const nextTarget =
    target?.angularStepLimit === undefined
      ? undefined
      : { ...compose(target, delta), angularStepLimit: target.angularStepLimit };
  const loads = world.bodies.fields;
  const force = Array.from(loads.force.subarray(slot * 3, slot * 3 + 3));
  // Retain the resultant moment about a fixed world point when the COM moves.
  const torque = checked(
    add(
      Array.from(loads.torque.subarray(slot * 3, slot * 3 + 3)),
      cross(sub(pose.position, next.position), force)
    )
  );
  const joints: Array<() => void> = [];
  for (const [h, j] of world.joints.byHandle) {
    if (j.bodyA !== body && j.bodyB !== body) continue;
    const change = jointChange(j, j.bodyA === body, delta);
    const other = requireSlot(world.bodies, j.bodyA === body ? j.bodyB : j.bodyA);
    joints.push(() => {
      world.joints.byHandle.set(h, change(world.joints.byHandle.get(h)!));
      wakeSlot(world, other);
    });
  }
  return () => {
    (world.bodies.massFrames ??= new Map()).set(body, frame);
    if (nextTarget) world.targets!.set(body, nextTarget);
    writeColumn(world.bodies, 'position', slot, next.position);
    writeColumn(world.bodies, 'rotation', slot, next.rotation);
    writeColumn(world.bodies, 'torque', slot, torque);
    markQueryBodyDirty(world, body);
    for (const commit of joints) commit();
    wakeSlot(world, slot);
  };
}
