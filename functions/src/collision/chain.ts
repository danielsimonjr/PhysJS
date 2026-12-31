/** One-sided planar segments. All normals here point away from the segment. */
import {
  COLLISION_DEFAULTS,
  type ColliderDescriptor,
  type ColliderRecord,
  type NumericInput,
} from '@danielsimonjr/physjs-core';
import { readValue } from '../world/validate';
import type { Proximity } from './narrowphase';
import type { Proxy } from './proxy';
import { cross, dot, length, neg, sub, type Vec } from './vector';

const { tolerance } = COLLISION_DEFAULTS;
const crossZ = (a: Vec, b: Vec) => cross(a, b)[2]!;
const lift = (a: NumericInput) => [a[0]!, a[1]!, 0];
// Adjacent segments rotate around different local origins. Allow a few
// rounding units at their shared world endpoint before switching ownership.
const seamRoundoff = (p: Vec) =>
  16 * Number.EPSILON * Math.max(1, Math.abs(p[0]!), Math.abs(p[1]!));

function turn(incoming: Vec, outgoing: Vec) {
  if (!length(incoming) || !length(outgoing))
    throw new RangeError('ghost vertices must be distinct from their associated endpoint');
  const angle = Math.atan2(crossZ(incoming, outgoing), dot(incoming, outgoing));
  if (!Number.isFinite(angle)) throw new RangeError('chain turn is out of range');
  if (Math.abs(angle) === Math.PI) throw new RangeError('a one-sided chain cannot double back');
  return angle;
}

/** The alternate discrete manifold policy requires a directed segment. */
export function checkCornerPolicy(value: unknown, oneSided: boolean | undefined) {
  if (value === undefined) return;
  if (!oneSided || (value !== 'unique' && value !== 'box2d'))
    throw new TypeError("cornerPolicy must be 'unique' or 'box2d' on a one-sided segment");
}

/** Store the two signed corner angles. They remain valid under any rigid motion. */
export function chainSettings(d: ColliderDescriptor) {
  checkCornerPolicy(d.cornerPolicy, d.oneSided);
  if (d.oneSided === undefined && d.ghostBefore === undefined && d.ghostAfter === undefined)
    return {};
  if (d.shape.type === 'triangle') {
    if (d.cornerPolicy !== undefined) throw new TypeError('cornerPolicy requires a segment2d');
    if (d.ghostBefore !== undefined || d.ghostAfter !== undefined)
      throw new TypeError('ghost vertices require a segment2d');
    if (d.oneSided !== undefined && typeof d.oneSided !== 'boolean')
      throw new TypeError('oneSided must be boolean');
    return d.oneSided !== undefined ? { oneSided: d.oneSided } : {};
  }
  if (d.shape.type !== 'segment2d') throw new TypeError('chain settings require a segment2d');
  if (d.oneSided !== undefined && typeof d.oneSided !== 'boolean')
    throw new TypeError('oneSided must be boolean');
  if (!d.oneSided) {
    if (d.ghostBefore !== undefined || d.ghostAfter !== undefined)
      throw new TypeError('ghost vertices require a one-sided segment');
    return { oneSided: false };
  }
  const start = lift(d.shape.vertices[0]),
    end = lift(d.shape.vertices[1]);
  const edge = sub(end, start);
  const ghost = (key: 'ghostBefore' | 'ghostAfter') =>
    lift(readValue(key, d[key], { components: 2, rule: 'finite' }));
  return {
    oneSided: true,
    ...(d.cornerPolicy !== undefined && { cornerPolicy: d.cornerPolicy }),
    ...(d.ghostBefore !== undefined && {
      previousTurn: turn(sub(start, ghost('ghostBefore')), edge),
    }),
    ...(d.ghostAfter !== undefined && { nextTurn: turn(edge, sub(ghost('ghostAfter'), end)) }),
  };
}

/** The two-sided ray kernel returns the local face opposing the incoming ray. */
export function acceptChainRay(c: ColliderRecord, normal: Vec): boolean {
  if (!c.oneSided || c.shape.type !== 'segment2d') return true;
  const [a, b] = c.shape.vertices;
  return crossZ(normal, sub(lift(b), lift(a))) > 0;
}

/**
 * A right-facing convex corner has a fan of possible outward normals. Split
 * that fan at its bisector so adjacent segments cannot both claim a radial
 * contact. A flat or concave junction has no exposed radial directions.
 */
export function acceptChainContact(
  c: ColliderRecord,
  proxy: Proxy,
  near: Proximity,
  isA: boolean,
  sensorPair = false
): boolean {
  if (!c.oneSided || c.shape.type !== 'segment2d') return true;
  if (sensorPair && c.cornerPolicy === 'box2d') return true;
  const [a, b] = proxy.ends!;
  const edge = sub(b, a);
  const size = length(edge);
  const normal = isA ? near.normal : neg(near.normal);
  const front = crossZ(normal, edge);
  if (front < -tolerance * size) return sensorPair;
  const witness = isA ? near.pointA : near.pointB;
  const location = dot(sub(witness, a), edge) / size;
  const along = dot(normal, edge);
  const angle = Math.atan2(along, front);
  if (location <= tolerance && c.previousTurn !== undefined) {
    // Project the other core witness into the same length units on each
    // side of a flat seam. The incoming segment owns the shared endpoint.
    if (c.parentChain !== undefined && Math.abs(c.previousTurn) <= tolerance)
      return (
        near.coreGap > 0 &&
        dot(sub(witness, a), edge) + near.coreGap * along > size * seamRoundoff(a)
      );
    if (c.previousTurn <= 0) return Math.abs(angle) <= tolerance;
    return angle >= -0.5 * c.previousTurn - tolerance && angle <= tolerance;
  }
  if (location >= size - tolerance && c.nextTurn !== undefined) {
    if (c.parentChain !== undefined && Math.abs(c.nextTurn) <= tolerance)
      return near.coreGap > 0
        ? dot(sub(witness, b), edge) + near.coreGap * along <= size * seamRoundoff(b)
        : Math.abs(angle) <= tolerance;
    if (c.nextTurn < 0) return Math.abs(angle) <= tolerance;
    // The outgoing edge owns the bisector and flat seams of loose colliders.
    return angle >= -tolerance && angle < 0.5 * c.nextTurn - tolerance;
  }
  return true;
}
