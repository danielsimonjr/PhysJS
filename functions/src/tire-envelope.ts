/** Vertical terrain profile and equivalent circular-segment contact of a rolling disc. */
import type { BodyHandle, NumericInput, RayHit, World } from '@danielsimonjr/physjs-core';
import { colliderPose, directionToLocal, directionToWorld, pointToLocal } from './collision/pose';
import { queryAabb, type QueryFilter } from './collision/queries';
import { kernelOf } from './collision/shape-kernels';
import { cross, dot, scale, sub, unit, type Vec } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { radialForce, type TMeasyModel } from './tmeasy';

/** Prescribed disc in a world with +Y up. */
export interface TireEnvelopeOptions {
  readonly center: NumericInput;
  /** Positive spin axis. A +X axle rolls toward +Z on level ground. */
  readonly axle: NumericInput;
  readonly radius: number;
}

export interface TireEnvelopeContact {
  /** Solved hub centre and terrain frame, in world coordinates. */
  readonly center: readonly number[];
  readonly forward: readonly number[];
  readonly lateral: readonly number[];
  readonly camber: number;
  /** Overlap area (m²) and equivalent radial compression (m). */
  readonly area: number;
  readonly depth: number;
  /** Contact point and normal on the support with the largest overlap. */
  readonly hit: RayHit;
  /** Overlap shares sum to unity across distinct supporting bodies. */
  readonly supports: readonly { readonly hit: RayHit; readonly weight: number }[];
}

const up = [0, 1, 0];
const down = [0, -1, 0];
const divisions = 100;

// The circular-segment area is quadratic in radius. A single unit-radius
// table serves all discs and preserves the 90-knot TMeasy interpolation.
const areas = Array.from({ length: 90 }, (_, i) => {
  const angle = 2 * Math.acos(1 - i / 89);
  return (angle - Math.sin(angle)) / 2;
});

function deflection(area: number, radius: number) {
  const a = area / (radius * radius);
  if (a >= areas[89]!) return radius;
  let lo = 0,
    hi = 89;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (areas[mid]! < a) lo = mid;
    else hi = mid;
  }
  return (radius * (lo + (a - areas[lo]!) / (areas[hi]! - areas[lo]!))) / 89;
}

/** Orthonormal rolling frame for a tilted axle. The road normal is a unit vector. */
export function tireFrame(axle: Vec, normal: Vec) {
  const forward = unit(cross(axle, normal), 1e-9);
  if (!forward) return;
  const lateral = cross(normal, forward);
  const camber = Math.atan2(dot(axle, normal), dot(axle, lateral));
  return { forward, lateral, camber };
}

// Capture each candidate transform once for the parallel height queries.
// AABB candidates are in handle order, so an exact tie is deterministic.
function terrain(world: World, c: Vec, r: number, travel: number, filter: QueryFilter) {
  const top = c[1]! + r + travel;
  const bottom = c[1]! - 2 * r;
  const handles = queryAabb(world, [c[0]! - r, bottom, c[2]! - r], [c[0]! + r, top, c[2]! + r], {
    ...filter,
    excludeSensors: true,
  });
  const targets = handles.map((collider) => {
    const record = world.colliders.byHandle.get(collider)!;
    const pose = colliderPose(world, record);
    const origin = pointToLocal(pose, [c[0]!, top, c[2]!]);
    const ray = directionToLocal(pose, down);
    const { body, shape } = record;
    return { body, shape, collider, pose, origin, ray, kernel: kernelOf(shape) };
  });
  return (x: number, z: number): RayHit | undefined => {
    let best: RayHit | undefined;
    for (const { body, shape, collider, pose, origin, ray, kernel } of targets) {
      // M^T [x,0,z] maps horizontal offsets to the local shape frame.
      const m = pose.matrix;
      const p = origin.map((o, i) => o + x * m[0]![i]! + z * m[2]![i]!);
      const hit = kernel.raycast(shape, p, ray);
      if (!hit || hit.t > top - bottom || (best && hit.t >= best.distance)) continue;
      const normal = directionToWorld(pose, hit.normal);
      if (normal[1]! <= 1e-8) continue;
      best = {
        body,
        collider,
        distance: hit.t,
        point: [c[0]! + x, top - hit.t, c[2]! + z],
        normal: [normal[0]!, normal[1]!, normal[2]!],
      };
    }
    return best;
  };
}

/** Determine contact from a prescribed hub pose, optionally solving a
 * massless vertical suspension in series with the radial tire spring. */
export function envelopeContact(
  world: World,
  center: Vec,
  axle: Vec,
  radius: number,
  filter: QueryFilter,
  suspension?: { travel: number; stiffness: number; tire: TMeasyModel }
): { compression: number; envelope: TireEnvelopeContact } | undefined {
  const heading = unit(cross(axle, up), 1e-9);
  if (!heading) return;
  const travel = suspension?.travel ?? 0;
  const height = terrain(world, center, radius, travel, filter);
  const dx = (2 * radius) / divisions;
  const profile: { excess: number; hit: RayHit }[] = [];
  for (let i = 0; i <= divisions; i++) {
    const s = i * dx - radius;
    const hit = height(heading[0]! * s, heading[2]! * s);
    if (!hit) continue;
    const excess = hit.point[1] - center[1]! + Math.sqrt(Math.max(0, radius ** 2 - s * s));
    // A transformed face at exact tangency can differ by a few ulps.
    const tolerance =
      32 * Number.EPSILON * Math.max(radius, Math.abs(center[1]!), Math.abs(hit.point[1]));
    if (excess > tolerance) profile.push({ excess, hit });
  }
  if (!profile.length) return;
  const areaAt = (lift: number) =>
    dx * profile.reduce((sum, p) => sum + Math.max(0, p.excess - lift), 0);
  let compression = 0;
  if (suspension) {
    // Raising a wheel can only reduce the measured area. There is one
    // force balance unless the suspension reaches its upper travel stop.
    let lo = 0,
      hi = travel;
    for (let i = 0; i < 48; i++) {
      const trial = (lo + hi) / 2;
      const depth = deflection(areaAt(trial), radius);
      if (radialForce(suspension.tire, radius, depth) > suspension.stiffness * trial) lo = trial;
      else hi = trial;
    }
    compression = lo;
  }
  const area = areaAt(compression);
  if (!(area > 0) || area > (Math.PI * radius ** 2) / 2) return;
  const depth = deflection(area, radius);
  const hub = [center[0]!, center[1]! + compression, center[2]!];
  const bottom = scale(cross(axle, heading), radius);
  const under = height(bottom[0]!, bottom[2]!);
  if (under && hub[1]! <= under.point[1]) return;

  // With a gap under the hub there may still be support at a lip.
  // Keep the deepest ray of each support to resolve such missing points.
  const parts = new Map<BodyHandle, { hit: RayHit; overlap: number; peak: number }>();
  for (const { excess, hit } of profile) {
    const penetration = excess - compression;
    if (penetration <= 0) continue;
    const part = parts.get(hit.body) ?? { hit, overlap: 0, peak: 0 };
    part.overlap += penetration;
    if (penetration > part.peak) {
      part.hit = hit;
      part.peak = penetration;
    }
    parts.set(hit.body, part);
  }
  const ranked = [...parts.values()].sort(
    (a, b) => b.overlap - a.overlap || a.hit.collider - b.hit.collider
  );
  const n = under?.normal ?? ranked[0]!.hit.normal;
  const projected = scale(sub(n, scale(axle, dot(n, axle))), radius - depth);
  const point = height(projected[0]!, projected[2]!);
  const supports = ranked.map(({ hit, overlap }) => ({
    hit: point?.body === hit.body ? point : hit,
    weight: (dx * overlap) / area,
  }));
  const hit = supports[0]!.hit;
  const frame = tireFrame(axle, hit.normal);
  if (!frame) return;
  return { compression, envelope: { center: hub, ...frame, area, depth, hit, supports } };
}

/** Sample a 3D wheel's terrain envelope without applying forces or waking bodies.
 * Sensors are always ignored. Optionally exclude the chassis and other geometry. */
export function sampleTireEnvelope(
  world: World,
  options: TireEnvelopeOptions,
  filter: QueryFilter = {}
): TireEnvelopeContact | undefined {
  if (world.dims !== 3) throw new RangeError('tire envelope requires a 3D world');
  fields('tire envelope', options, ['center', 'axle', 'radius']);
  const center = vector('center', options.center),
    radius = scalar('radius', options.radius);
  scalar('squared radius', radius * radius);
  const axle = unit(vector('axle', options.axle));
  if (!axle || !axle.every(Number.isFinite) || Math.hypot(axle[0]!, axle[2]!) <= 1e-9)
    throw new RangeError('expected nonvertical tire axle');
  return envelopeContact(world, center, axle, radius, filter)?.envelope;
}
