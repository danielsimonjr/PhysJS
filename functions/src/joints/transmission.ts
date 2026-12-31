/** Ideal open belts and external spur gears between parallel shafts. */
import type { JointRecord } from '@danielsimonjr/physjs-core';
import { add, cross, dot, length, scale, sub, type Vec } from '../collision/vector';
import { rotate } from './coordinates';

/** Both rigid joints and mechanism links bind the same world shaft to
 * their own local axes at creation. */
export interface ShaftMount {
  readonly transmission?: JointRecord['transmission'];
  readonly localAxisA: Vec;
  readonly localAxisB: Vec;
  readonly localAnchorA: Vec;
  readonly localAnchorB: Vec;
}

interface Frame {
  position: Vec;
  rotation: Vec;
}

/** Tangency points and the common direction of positive line speed.
 * A collapsed or misaligned pair has no well-defined contact line. */
export function transmissionGeometry(joint: ShaftMount, a: Frame, b: Frame, strict = false) {
  const drive = joint.transmission!;
  const axis = rotate(a.rotation, joint.localAxisA);
  const other = rotate(b.rotation, joint.localAxisB);
  const centerA = add(a.position, rotate(a.rotation, joint.localAnchorA));
  const centerB = add(b.position, rotate(b.rotation, joint.localAnchorB));
  if (drive.kind === 'rackPinion') {
    const tilt = dot(axis, other);
    if (strict && Math.abs(tilt) > 1e-6) return;
    const proj = sub(other, scale(axis, tilt));
    const len = length(proj);
    if (!(len > 1e-6 && Number.isFinite(len))) return;
    const direction = scale(proj, 1 / len);
    // Pinion spin +omega around `axis` drives the rack at +R * omega along `direction`.
    const pitch = add(centerA, scale(cross(direction, axis), drive.pitchRadius));
    return { centerA, centerB, pointA: pitch, pointB: [...pitch], direction };
  }
  if (length(sub(axis, other)) > 1e-6) return;
  const delta = sub(centerB, centerA);
  const axial = dot(delta, axis);
  const span = sub(delta, scale(axis, axial));
  const d = length(span);
  if (!(d > 1e-12 && Number.isFinite(d)) || Math.abs(axial) > 1e-6 * d) return;
  const radial = scale(span, 1 / d);
  const tangent = cross(axis, radial);
  if (drive.kind === 'gear') {
    // Pitch circles meet at the same point, with opposite moment arms.
    const pitch = add(centerA, scale(radial, d * (drive.ratio / (1 + drive.ratio))));
    return { centerA, centerB, pointA: pitch, pointB: [...pitch], direction: tangent };
  }
  const { radiusA, radiusB } = drive;
  // For the exterior common tangent, the belt normal projects onto
  // the line of centres by (rA-rB)/d. Keep the same side as axis × span.
  const cos = (radiusA - radiusB) / d;
  if (Math.abs(cos) >= 1) return;
  const sin = Math.sqrt((1 - cos) * (1 + cos));
  const normal = add(scale(radial, cos), scale(tangent, sin));
  const direction = sub(scale(radial, sin), scale(tangent, cos));
  return {
    centerA,
    centerB,
    pointA: add(centerA, scale(normal, radiusA)),
    pointB: add(centerB, scale(normal, radiusB)),
    direction,
  };
}
