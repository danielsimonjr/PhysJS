import { quaternionMultiply, quaternionRotate } from '@danielsimonjr/mathts-functions';
import { add, cross, dot } from '../collision/vector';
import { columns, forwardKinematics, type MultibodyFrame } from '../multibody/dynamics';
import type { LoadedScenario } from '../scenario';
import { readWorldRotation, readWorldVector } from '../world/planar';
import type { FmiMarker, FmiMovingFrame } from './frames';

export interface LinkTarget {
  readonly mechanism: string;
  readonly link: string;
}

/** Reuse each tree's forward pass while sampling or applying all loads at one instant. */
export function linkMarkers(scene: LoadedScenario) {
  const poses = new Map<string, MultibodyFrame[]>();
  return ({ mechanism, link }: LinkTarget, marker: FmiMarker) => {
    const tree = scene.reduced?.mechanisms.get(mechanism)?.multibody;
    if (!tree) throw new RangeError('missing FMI mechanism ' + mechanism);
    const frames = poses.get(mechanism) ?? forwardKinematics(tree);
    poses.set(mechanism, frames);
    const index = frames.findIndex((f) => f.id === link);
    const com = frames[index];
    if (!com) throw new RangeError('missing FMI link ' + link);
    const r =
      marker.position === undefined
        ? [0, 0, 0]
        : quaternionRotate(
            com.rotation,
            readWorldVector(scene.world, 'marker position', marker.position)
          );
    const position = add(com.position, r);
    const frame: FmiMovingFrame = {
      position,
      rotation:
        marker.rotation === undefined
          ? com.rotation
          : quaternionMultiply(
              com.rotation,
              readWorldRotation(scene.world, 'marker rotation', marker.rotation)
            ),
      linearVelocity: add(com.linearVelocity, cross(com.angularVelocity, r)),
      angularVelocity: com.angularVelocity,
    };
    const apply = (
      efforts: Map<string, Float64Array>,
      force: Float64Array,
      torque: Float64Array
    ) => {
      // The translational columns already include the moment arm to the marker.
      const f = force.length === 2 ? [...force, 0] : [...force];
      const t = torque.length === 1 ? [0, 0, ...torque] : [...torque];
      const q = efforts.get(mechanism) ?? new Float64Array(tree.velocity.length);
      for (const col of columns(tree, frames, index, position)) {
        q[col.dof] = q[col.dof]! + dot(col.linear, f) + dot(col.angular, t);
      }
      efforts.set(mechanism, q);
    };
    return { frame, apply };
  };
}
