/** Vertical terrain profile and equivalent circular-segment contact of a rolling disc. */
import type { BodyHandle, NumericInput, RayHit, World } from '@danielsimonjr/physjs-core';
import { colliderPose, directionToLocal, directionToWorld, pointToLocal } from './collision/pose';
import { queryAabb, type QueryFilter } from './collision/queries';
import { kernelOf } from './collision/shape-kernels';
import { add, cross, dot, scale, sub, unit, type Vec } from './collision/vector';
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

// All parallel rays from a tread share this broadphase query and transform
// set. AABB candidates are in handle order, so an exact tie is deterministic.
export function terrain(
  world: World,
  c: Vec,
  r: number,
  travel: number,
  filter: QueryFilter,
  halfSpan: Vec = [0, 0, 0]
) {
  const x = r + Math.abs(halfSpan[0]!),
    y = Math.abs(halfSpan[1]!),
    z = r + Math.abs(halfSpan[2]!);
  const handles = queryAabb(
    world,
    [c[0]! - x, c[1]! - 2 * r - y, c[2]! - z],
    [c[0]! + x, c[1]! + r + travel + y, c[2]! + z],
    {
      ...filter,
      excludeSensors: true,
    }
  );
  const candidates = handles.map((collider) => {
    const record = world.colliders.byHandle.get(collider)!;
    const pose = colliderPose(world, record);
    const ray = directionToLocal(pose, down);
    const { body, shape } = record;
    // Adjacent samples on one face have identical normals.
    let previous: Vec | undefined, transformed: Vec;
    const normalAt = (n: Vec) => {
      if (!previous || previous[0] !== n[0] || previous[1] !== n[1] || previous[2] !== n[2]) {
        previous = n;
        transformed = directionToWorld(pose, n);
      }
      return transformed;
    };
    return { body, shape, collider, pose, ray, kernel: kernelOf(shape), normalAt };
  });
  return (center: Vec) => {
    const top = center[1]! + r + travel,
      bottom = center[1]! - 2 * r;
    const targets = candidates.map((item) => ({
      ...item,
      origin: pointToLocal(item.pose, [center[0]!, top, center[2]!]),
    }));
    return (x: number, z: number): RayHit | undefined => {
      let best: RayHit | undefined;
      for (const { body, shape, collider, pose, origin, ray, kernel, normalAt } of targets) {
        // M^T [x,0,z] maps horizontal offsets to the local shape frame.
        const m = pose.matrix;
        const p = origin.map((o, i) => o + x * m[0]![i]! + z * m[2]![i]!);
        const hit = kernel.raycast(shape, p, ray);
        if (!hit || hit.t > top - bottom || (best && hit.t >= best.distance)) continue;
        const normal = normalAt(hit.normal);
        if (normal[1]! <= 1e-8) continue;
        best = {
          body,
          collider,
          distance: hit.t,
          point: [center[0]! + x, top - hit.t, center[2]! + z],
          normal: [normal[0]!, normal[1]!, normal[2]!],
        };
      }
      return best;
    };
  };
}

export type Suspension = { travel: number; stiffness: number; tire: TMeasyModel };

/** A force balance can try many common lift values without recasting any rays. */
function captureProfile(
  center: Vec,
  axle: Vec,
  radius: number,
  height: ReturnType<ReturnType<typeof terrain>>,
  refineEdge = false
) {
  const heading = unit(cross(axle, up), 1e-9);
  if (!heading) return;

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
  const resolve = (compression: number): TireEnvelopeContact | undefined => {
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
    const supportPoint = (hit: RayHit) => {
      if (point?.body === hit.body) return point;
      if (!refineEdge) return hit;
      // Clamp a missing projection to the exposed edge, retaining a
      // real supporting ray even across gaps and disjoint surfaces.
      let best = hit,
        lo = 0,
        hi = 1;
      const x = hit.point[0] - center[0]!,
        z = hit.point[2] - center[2]!;
      for (let j = 0; j < 28; j++) {
        const t = (lo + hi) / 2;
        const next = height(x + (projected[0]! - x) * t, z + (projected[2]! - z) * t);
        if (next?.body === hit.body) {
          best = next;
          lo = t;
        } else hi = t;
      }
      return best;
    };
    const supports = ranked.map(({ hit, overlap }) => ({
      hit: supportPoint(hit),
      weight: (dx * overlap) / area,
    }));
    const hit = supports[0]!.hit;
    const frame = tireFrame(axle, hit.normal);
    if (!frame) return;
    return { center: hub, ...frame, area, depth, hit, supports };
  };
  return { areaAt, resolve };
}

export function balancedLift(
  suspension: Suspension | undefined,
  forceAt: (lift: number) => number,
  minLift = 0
) {
  if (!suspension) return 0;
  let lo = minLift,
    hi = suspension.travel;
  for (let i = 0; i < 48; i++) {
    const trial = (lo + hi) / 2;
    if (forceAt(trial) > suspension.stiffness * trial) lo = trial;
    else hi = trial;
  }
  return lo;
}

/** Determine contact from a prescribed hub pose, optionally solving a
 * massless vertical suspension in series with the radial tire spring. */
export function envelopeContact(
  world: World,
  center: Vec,
  axle: Vec,
  radius: number,
  filter: QueryFilter,
  suspension?: Suspension
): { compression: number; envelope: TireEnvelopeContact } | undefined {
  const profile = captureProfile(
    center,
    axle,
    radius,
    terrain(world, center, radius, suspension?.travel ?? 0, filter)(center)
  );
  if (!profile) return;
  const compression = balancedLift(suspension, (lift) =>
    radialForce(suspension!.tire, radius, deflection(profile.areaAt(lift), radius))
  );
  const envelope = profile.resolve(compression);
  return envelope && { compression, envelope };
}

/** All strips have one spindle. Solve the massless spring against the
 * width-integrated vertical reaction, counting unsupported strips as zero. */
export function treadContact(
  world: World,
  center: Vec,
  axle: Vec,
  radius: number,
  width: number,
  count: number,
  filter: QueryFilter,
  suspension?: Suspension,
  exposed?: ReturnType<typeof terrain>
) {
  const heights =
    exposed ??
    terrain(world, center, radius, suspension?.travel ?? 0, filter, scale(axle, width / 2));
  const profiles = Array.from({ length: count }, (_, index) => {
    const offset = width * ((index + 0.5) / count - 0.5);
    const local = add(center, scale(axle, offset));
    return {
      index,
      offset,
      profile: captureProfile(local, axle, radius, heights(local), exposed !== undefined),
    };
  });
  const compression = balancedLift(suspension, (lift) => {
    let force = 0;
    for (const { profile } of profiles)
      if (profile)
        force +=
          radialForce(suspension!.tire, radius, deflection(profile.areaAt(lift), radius)) / count;
    return force;
  });
  const samples: TireTreadSample[] = [];
  for (const { index, offset, profile } of profiles) {
    const envelope = profile?.resolve(compression);
    if (envelope) samples.push({ index, offset, envelope });
  }
  return { compression, center: add(center, scale(up, compression)), samples };
}

/** Sample a 3D wheel's terrain envelope without applying forces or waking bodies.
 * Sensors are always ignored. Optionally exclude the chassis and other geometry. */
export function sampleTireEnvelope(
  world: World,
  options: TireEnvelopeOptions,
  filter: QueryFilter = {}
): TireEnvelopeContact | undefined {
  fields('tire envelope', options, ['center', 'axle', 'radius']);
  const { center, axle, radius } = checkedDisc(world, options);
  return envelopeContact(world, center, axle, radius, filter)?.envelope;
}

export function checkedDisc(world: World, options: TireEnvelopeOptions) {
  if (world.dims !== 3) throw new RangeError('tire envelope requires a 3D world');
  const center = vector('center', options.center),
    radius = scalar('radius', options.radius);
  scalar('squared radius', radius * radius);
  const axle = unit(vector('axle', options.axle));
  if (!axle || !axle.every(Number.isFinite) || Math.hypot(axle[0]!, axle[2]!) <= 1e-9)
    throw new RangeError('expected nonvertical tire axle');
  return { center, axle, radius };
}

export interface TireTreadOptions extends TireEnvelopeOptions {
  /** Physical width of the tread along the positive spin axis (m). */
  readonly width: number;
  /** Number of equal-width strips sampled at their midpoints. */
  readonly strips: number;
}

/** One geometrically loaded strip. Other strips are absent from the result. */
export interface TireTreadSample {
  /** Zero-based index from the negative toward the positive spin axis. */
  readonly index: number;
  /** Signed distance from the wheel centre along the axle (m). */
  readonly offset: number;
  readonly envelope: TireEnvelopeContact;
}

export function checkStripCount(count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 64)
    throw new RangeError('expected 1 to 64 tire strips');
  return count;
}

/** Sample all strips at a prescribed hub pose. The positive spin axis defines
 * lateral offsets on both sides of the vehicle, including at nonzero camber. */
export function sampleTireTread(
  world: World,
  options: TireTreadOptions,
  filter: QueryFilter = {}
): TireTreadSample[] {
  fields('tire tread', options, ['center', 'axle', 'radius', 'width', 'strips']);
  const { center, axle, radius } = checkedDisc(world, options);
  return treadContact(
    world,
    center,
    axle,
    radius,
    scalar('tread width', options.width),
    checkStripCount(options.strips),
    filter
  ).samples;
}
