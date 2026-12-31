/**
 * Shape-surface and projected-area explosions (`applyExplosion`), matching
 * Box2D (`b2World_Explode`) and Box3D (`b3World_Explode`) impulse physics.
 */

import { convexHull3D } from '@danielsimonjr/mathts-functions';
import type {
  BodyHandle,
  ColliderHandle,
  ColliderRecord,
  NumericInput,
  World,
} from '@danielsimonjr/physjs-core';
import { colliderProxy } from '../collision/contacts';
import { isHalfSpace } from '../collision/half-space';
import { proximity } from '../collision/narrowphase';
import { bodyPose, directionToLocal, directionToWorld } from '../collision/pose';
import { pointProxy, type Proxy } from '../collision/proxy';
import { queryAabb, raycast, type QueryFilter } from '../collision/queries';
import { cross, dot, length, neg, scale, sub } from '../collision/vector';
import { getBodyType } from '../world/bodies';
import { activeCollider } from '../world/handles';
import { readWorldVector } from '../world/planar';
import { rejectUnknownKeys, requireRecord } from '../world/validate';
import { applyImpulse } from './actions';
import { isSleeping } from './sleep';

/** Options for {@link applyExplosion}. */
export interface ExplosionOptions {
  /** Blast centre in world coordinates, metres. */
  readonly position: NumericInput;
  /** Full-strength inner radius from `position` to each shape's surface, metres (>= 0). */
  readonly radius: number;
  /** Linear attenuation distance beyond `radius`, metres (>= 0). Defaults to 0. */
  readonly falloff?: number;
  /**
   * Impulse per unit projected cross-section: N s / m in 2D or N s / m² in 3D.
   * Positive values push outward; negative values pull inward.
   */
  readonly impulsePerLength: number;
  /** Optional query filter (collision groups, excludeBody, excludeCollider, predicate, flags). */
  readonly filter?: QueryFilter;
  /** Cast an occlusion ray against solid static bodies before applying each impulse. Default false. */
  readonly occlusion?: boolean;
  /** Wake sleeping dynamic bodies hit by the blast. Default true. */
  readonly wake?: boolean;
}

/** One shape impulse applied by {@link applyExplosion}. */
export interface ExplosionHit {
  readonly body: BodyHandle;
  readonly collider: ColliderHandle;
  /** World point where the impulse was applied (nearest surface witness or shape centre). */
  readonly point: number[];
  /** Applied world linear impulse vector, N s. */
  readonly impulse: number[];
  /** Projected cross-section in metres (2D) or square metres (3D). */
  readonly crossSection: number;
  /** Attenuation factor in `(0, 1]`. */
  readonly attenuation: number;
}

const EXPLOSION_KEYS: ReadonlySet<string> = new Set([
  'position',
  'radius',
  'falloff',
  'impulsePerLength',
  'filter',
  'occlusion',
  'wake',
]);

const DIRECTION_EPS = 10 * 2 ** -23;

/** Projected cross-sectional width (2D, m) or area (3D, m²) normal to unit direction `n`. */
function projectedCrossSection(world: World, c: ColliderRecord, p: Proxy, n: number[]): number {
  if (world.dims === 2) {
    const transverse = [-n[1]!, n[0]!, 0];
    const span = sub(p.support(transverse), p.support(neg(transverse)));
    return dot(span, transverse) + 2 * p.radius;
  }
  const shape = c.shape;
  if (shape.type === 'sphere') return Math.PI * shape.radius ** 2;
  if (p.ends) {
    const axis = sub(p.ends[0], p.ends[1]);
    return Math.PI * p.radius ** 2 + 2 * p.radius * length(cross(axis, n));
  }
  const d = directionToLocal(p.pose!, n);
  if (shape.type === 'box' || shape.type === 'roundedBox') {
    const hx = shape.halfExtents[0]!;
    const hy = shape.halfExtents[1]!;
    const hz = shape.halfExtents[2]!;
    const dx = Math.abs(d[0]!);
    const dy = Math.abs(d[1]!);
    const dz = Math.abs(d[2]!);
    let area = 4 * (hy * hz * dx + hx * hz * dy + hx * hy * dz);
    if (shape.type === 'roundedBox') {
      const r = shape.borderRadius;
      area +=
        4 * r * (hx * Math.hypot(dy, dz) + hy * Math.hypot(dx, dz) + hz * Math.hypot(dx, dy)) +
        Math.PI * r * r;
    }
    return area;
  }
  if (shape.type === 'cylinder' || shape.type === 'roundedCylinder') {
    const r = shape.radius + (shape.type === 'roundedCylinder' ? shape.borderRadius : 0);
    const h = shape.halfHeight + (shape.type === 'roundedCylinder' ? shape.borderRadius : 0);
    const cos = Math.abs(d[1]!);
    const sin = Math.hypot(d[0]!, d[2]!);
    return Math.PI * r * r * cos + 4 * r * h * sin;
  }
  if (shape.type === 'cone' || shape.type === 'roundedCone') {
    const r = shape.radius + (shape.type === 'roundedCone' ? shape.borderRadius : 0);
    const h = shape.halfHeight + (shape.type === 'roundedCone' ? shape.borderRadius : 0);
    const cos = Math.abs(d[1]!);
    const sin = Math.hypot(d[0]!, d[2]!);
    return Math.PI * r * r * cos + 2 * r * h * sin;
  }
  if (shape.type === 'convexPolyhedron' || shape.type === 'roundedConvexPolyhedron') {
    const points = shape.vertices.map((v) => Array.from(v));
    const faces = shape.indices ? shape.indices.map((f) => Array.from(f)) : convexHull3D(points);
    let area = 0;
    for (const face of faces) {
      const i = face[0]!,
        j = face[1]!,
        k = face[2]!;
      area += Math.abs(dot(d, cross(sub(points[j]!, points[i]!), sub(points[k]!, points[i]!)))) / 4;
    }
    if (shape.type === 'roundedConvexPolyhedron') area += Math.PI * shape.borderRadius ** 2;
    return area;
  }
  if (shape.type === 'triangle' || shape.type === 'roundedTriangle') {
    const v0 = Array.from(shape.vertices[0]!);
    const v1 = Array.from(shape.vertices[1]!);
    const v2 = Array.from(shape.vertices[2]!);
    let area = Math.abs(dot(d, cross(sub(v1, v0), sub(v2, v0)))) / 2;
    if (shape.type === 'roundedTriangle') area += Math.PI * shape.borderRadius ** 2;
    return area;
  }
  return 0;
}

/**
 * Applies surface-proximity, projected-cross-section blast impulses to dynamic
 * colliders within `radius + falloff` of `position`, imparting realistic spin
 * when the nearest surface witness is offset from the centre of mass.
 */
export function applyExplosion(world: World, options: ExplosionOptions): ExplosionHit[] {
  const raw: unknown = options;
  requireRecord('explosion options', raw);
  rejectUnknownKeys('explosion options', raw, EXPLOSION_KEYS);
  const {
    position,
    radius,
    falloff = 0,
    impulsePerLength,
    filter,
    occlusion = false,
    wake = true,
  } = options;
  const origin = readWorldVector(world, 'position', position);
  if (!Number.isFinite(radius) || radius < 0)
    throw new RangeError('explosion radius must be finite and nonnegative');
  if (!Number.isFinite(falloff) || falloff < 0)
    throw new RangeError('explosion falloff must be finite and nonnegative');
  const reach = radius + falloff;
  if (!(reach > 0 && Number.isFinite(reach)))
    throw new RangeError('explosion radius + falloff must be positive');
  if (!Number.isFinite(impulsePerLength))
    throw new RangeError('explosion impulsePerLength must be finite');
  if (typeof occlusion !== 'boolean') throw new TypeError('explosion occlusion must be boolean');
  if (typeof wake !== 'boolean') throw new TypeError('explosion wake must be boolean');

  const min = origin.slice(0, world.dims).map((x) => x - reach);
  const max = origin.slice(0, world.dims).map((x) => x + reach);
  const candidates = queryAabb(world, min, max, { excludeSensors: true, ...filter });
  const target = pointProxy(origin);
  const hits: ExplosionHit[] = [];

  for (const collider of candidates) {
    const c = world.colliders.byHandle.get(collider);
    if (
      !c ||
      c.sensor ||
      isHalfSpace(c.shape) ||
      !activeCollider(world, c) ||
      getBodyType(world, c.body) !== 'dynamic'
    )
      continue;
    if (!wake && isSleeping(world, c.body)) continue;

    const p = colliderProxy(world, c);
    const near = proximity(p, target);
    if (near.separation > reach) continue;
    const attenuation =
      near.separation <= radius ? 1 : falloff > 0 ? (reach - near.separation) / falloff : 0;
    if (!(attenuation > 0)) continue;

    const contact = near.separation > 0 ? near.pointA : p.center;
    const offset = sub(contact, origin);
    const dist = length(offset);
    if (
      occlusion &&
      dist > DIRECTION_EPS &&
      raycast(world, position, offset.slice(0, world.dims), dist, {
        types: ['static'],
        excludeSensors: true,
      })
    )
      continue;

    const direction =
      dist > DIRECTION_EPS
        ? scale(offset, 1 / dist)
        : directionToWorld(bodyPose(world, c.body), [1, 0, 0]);
    const crossSection = projectedCrossSection(world, c, p, direction);
    if (!(crossSection > 0)) continue;

    const impulseVec = scale(direction, impulsePerLength * crossSection * attenuation).slice(
      0,
      world.dims
    );
    const pointVec = contact.slice(0, world.dims);
    applyImpulse(world, c.body, impulseVec, pointVec);
    hits.push({
      body: c.body,
      collider,
      point: pointVec,
      impulse: impulseVec,
      crossSection,
      attenuation,
    });
  }
  return hits;
}
