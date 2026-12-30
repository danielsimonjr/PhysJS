/** Single-point disc contact on a +Y-up height field. */
import type { RayHit, World } from '@danielsimonjr/physjs-core';
import type { QueryFilter } from './collision/queries';
import { cross, dot, scale, sub, unit, type Vec } from './collision/vector';
import { fields } from './continuum/common';
import { radialForce } from './tmeasy';
import {
  balancedLift,
  checkedDisc,
  terrain,
  tireFrame,
  type TireEnvelopeOptions,
  type Suspension,
} from './tire-envelope';

export interface TireSinglePointContact {
  /** Solved hub centre and orthonormal rolling frame in world coordinates. */
  readonly center: Vec;
  readonly forward: Vec;
  readonly lateral: Vec;
  readonly camber: number;
  /** Radial overlap in the wheel plane (m). */
  readonly depth: number;
  /** Vertical projection of the unloaded disc bottom. Defines the local grade. */
  readonly foot: RayHit;
  /** Projected support carrying the entire load, including at a change of grade. */
  readonly hit: RayHit;
}

const up = [0, 1, 0];

export function singlePointContact(
  world: World,
  center: Vec,
  axle: Vec,
  radius: number,
  filter: QueryFilter,
  suspension?: Suspension
) {
  const heading = unit(cross(axle, up), 1e-9);
  if (!heading) return;
  const travel = suspension?.travel ?? 0;
  const height = terrain(world, center, radius, travel, filter)(center);
  const bottom = scale(cross(axle, heading), radius);
  const foot = height(bottom[0]!, bottom[2]!);
  if (!foot || center[1]! + travel <= foot.point[1]) return;

  // Project the initial terrain normal into the spinning disc. The radius
  // and the centre-to-plane separation are both measured on that axis.
  const n = foot.normal;
  const radial = unit(sub(n, scale(axle, dot(n, axle))), 1e-9);
  if (!radial || radial[1]! <= 1e-9) return;
  const reach = radius * dot(n, radial);
  const relative = sub(center, foot.point);
  const gap = dot(relative, radial);
  const overlap = reach - gap;
  const epsilon =
    32 * Number.EPSILON * Math.max(radius, Math.abs(center[1]!), Math.abs(foot.point[1]));
  if (overlap <= epsilon) return;
  const compression = balancedLift(
    suspension,
    (lift) => radialForce(suspension!.tire, radius, Math.max(0, overlap - lift * radial[1]!)),
    Math.max(0, -relative[1]!)
  );
  const distance = gap + compression * radial[1]!;
  const depth = reach - distance;
  if (distance <= 0 || depth <= epsilon || center[1]! + compression <= foot.point[1]) return;
  // The second sample resolves the actual support, friction and normal.
  // Keep the depth of the first projection at an edge, as in ChTire.
  const hit = height(-distance * radial[0]!, -distance * radial[2]!);
  if (!hit) return;
  const frame = tireFrame(axle, hit.normal);
  if (!frame) return;
  const hub = [center[0]!, center[1]! + compression, center[2]!];
  return {
    compression,
    singlePoint: { center: hub, ...frame, depth, foot, hit } satisfies TireSinglePointContact,
  };
}

/** Resolve a single-point disc contact at a prescribed pose, without applying loads.
 * Sensors and disabled colliders are excluded from both terrain samples. */
export function sampleTireSinglePoint(
  world: World,
  options: TireEnvelopeOptions,
  filter: QueryFilter = {}
): TireSinglePointContact | undefined {
  fields('single-point tire', options, ['center', 'axle', 'radius']);
  const { center, axle, radius } = checkedDisc(world, options);
  return singlePointContact(world, center, axle, radius, filter)?.singlePoint;
}
