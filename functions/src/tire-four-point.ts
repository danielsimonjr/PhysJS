/** Four-point disc contact on a +Y-up height field. The sample order
 * matters on varying grades, as each hit updates the projection normal. */
import type { RayHit, World } from '@danielsimonjr/physjs-core';
import type { QueryFilter } from './collision/queries';
import { add, cross, dot, scale, sub, unit, type Vec } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { radialForce } from './tmeasy';
import {
  balancedLift,
  checkedDisc,
  terrain,
  tireFrame,
  type TireEnvelopeOptions,
  type Suspension,
} from './tire-envelope';

export interface TireFourPointOptions extends TireEnvelopeOptions {
  /** Tread width along the positive spin axis (m). */
  readonly width: number;
}

/** One contributing projection. These are geometric samples, with no separate load. */
export interface TireFourPointSample {
  readonly probe: 'forward' | 'backward' | 'positiveAxle' | 'negativeAxle';
  readonly depth: number;
  readonly hit: RayHit;
}

export interface TireFourPointContact {
  /** Solved hub centre and rolling frame in world coordinates. */
  readonly center: Vec;
  readonly forward: Vec;
  readonly lateral: Vec;
  readonly camber: number;
  /** Mean of the accepted penetration distances (m). */
  readonly depth: number;
  /** One contact at the average horizontal projection onto the terrain. */
  readonly hit: RayHit;
  /** Up to four accepted probes in projection order. */
  readonly samples: readonly TireFourPointSample[];
}

const up = [0, 1, 0];

export function fourPointContact(
  world: World,
  center: Vec,
  axle: Vec,
  radius: number,
  width: number,
  filter: QueryFilter,
  suspension?: Suspension
) {
  const heading = unit(cross(axle, up), 1e-9);
  if (!heading) return;
  const fore = 0.1 * radius,
    side = 0.3 * width;
  // Each offset can move by at most R + |offset| before losing contact.
  const pad = 2 * Math.max(fore, side);
  const height = terrain(world, center, radius, suspension?.travel ?? 0, filter, [pad, 0, pad])(
    center
  );
  const bottom = scale(cross(axle, heading), radius);
  const foot = height(bottom[0]!, bottom[2]!);
  if (!foot || center[1]! + (suspension?.travel ?? 0) <= foot.point[1]) return;
  const plane = unit(sub(foot.normal, scale(axle, dot(foot.normal, axle))), 1e-9);
  if (!plane) return;
  const forward = unit(cross(axle, plane), 1e-9);
  if (!forward) return;
  const relative = sub(center, foot.point);
  const directions = [
    ['forward', scale(forward, fore)],
    ['backward', scale(forward, -fore)],
    ['positiveAxle', scale(axle, side)],
    ['negativeAxle', scale(axle, -side)],
  ] as const;
  const probes = directions.map(([probe, offset]) => ({
    probe,
    offset,
    fromPlane: add(relative, offset),
    square: radius * radius - dot(offset, offset),
  }));
  const epsilon =
    32 * Number.EPSILON * Math.max(radius, Math.abs(center[1]!), Math.abs(foot.point[1]));
  // The plane origin stays at the vertical projection of the disc bottom.
  // The latest accepted terrain normal becomes the next projection axis.
  const project = (lift: number, samples?: TireFourPointSample[]) => {
    let normal: Vec = plane;
    let sum = 0,
      count = 0;
    for (const { probe, offset, fromPlane, square } of probes) {
      const along = dot(normal, offset);
      const discriminant = square + along ** 2;
      if (discriminant < 0) continue;
      const gap = dot(normal, fromPlane) + lift * normal[1]!;
      const depth = Math.abs(Math.sqrt(discriminant) - along) - Math.abs(gap);
      if (!(depth > epsilon)) continue;
      const hit = height(offset[0]! - normal[0]! * gap, offset[2]! - normal[2]! * gap);
      if (!hit) continue;
      samples?.push({ probe, depth, hit });
      count++;
      sum += depth;
      normal = hit.normal;
    }
    return count ? sum / count : 0;
  };
  // Active probes can change during lift. Keep the loaded side of the
  // bracket, using a single common suspension coordinate for the disc.
  const compression = balancedLift(
    suspension,
    (lift) => radialForce(suspension!.tire, radius, project(lift)),
    Math.max(0, -relative[1]!)
  );
  const hub = add(center, scale(up, compression));
  if (hub[1]! <= foot.point[1]) return;
  const samples: TireFourPointSample[] = [];
  const depth = project(compression, samples);
  if (!(depth > 0) || depth > radius) return;
  let x = 0,
    z = 0;
  for (const { hit } of samples) {
    x += hit.point[0] - center[0]!;
    z += hit.point[2] - center[2]!;
  }
  const hit = height(x / samples.length, z / samples.length);
  if (!hit) return;
  const frame = tireFrame(axle, hit.normal);
  if (!frame) return;
  return {
    compression,
    fourPoint: { center: hub, ...frame, depth, hit, samples } satisfies TireFourPointContact,
  };
}

/** Query the four-point disc model at a prescribed pose. Sensors and
 * disabled geometry are excluded. No forces or wake-ups are applied. */
export function sampleTireFourPoint(
  world: World,
  options: TireFourPointOptions,
  filter: QueryFilter = {}
): TireFourPointContact | undefined {
  fields('four-point tire', options, ['center', 'axle', 'radius', 'width']);
  const { center, axle, radius } = checkedDisc(world, options);
  const width = scalar('tread width', options.width);
  scalar('squared width', width ** 2);
  return fourPointContact(world, center, axle, radius, width, filter)?.fourPoint;
}
