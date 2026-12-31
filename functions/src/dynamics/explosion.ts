/**
 * Shape-surface and projected-area explosions (`applyExplosion`), matching
 * Box2D (`b2World_Explode`) and Box3D (`b3World_Explode`) impulse physics.
 */

import { convexHull2D, ellipticE, ellipticEIncomplete } from '@danielsimonjr/mathts-functions';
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
import { cross, dot, length, neg, scale, sub, unit } from '../collision/vector';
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

/** Complete elliptic integral of the second kind E(m) for parameter m in [0, 1]. */
function completeEllipticE(m: number): number {
  if (m <= 0) return Math.PI / 2;
  if (m >= 1) return 1;
  return Number(ellipticE(m));
}

/** Incomplete elliptic integral of the second kind E(phi | m) for phi in [0, pi/2], m in [0, 1]. */
function incompleteEllipticE(phi: number, m: number): number {
  if (phi <= 0) return 0;
  if (m <= 0) return phi;
  if (m >= 1) return Math.sin(phi);
  if (phi >= Math.PI / 2) return completeEllipticE(m);
  return Number(ellipticEIncomplete(phi, m));
}

/**
 * Projected cross-sectional width (2D, m) or area (3D, m²) normal to unit direction `n`.
 * Rounded 3D shapes are Minkowski sums `S ⊕ B_r`, so their 2D orthographic projections
 * obey Steiner's formula: `Area(S_2D ⊕ D_r) = Area(S_2D) + r * Perimeter(S_2D) + pi * r^2`.
 */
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
    const R = shape.radius;
    const H = shape.halfHeight;
    const cos = Math.abs(d[1]!);
    const sinSq = Math.min(1, d[0]! * d[0]! + d[2]! * d[2]!);
    const sin = Math.sqrt(sinSq);
    let area = Math.PI * R * R * cos + 4 * R * H * sin;
    if (shape.type === 'roundedCylinder') {
      const r = shape.borderRadius;
      const perim = 4 * H * sin + 4 * R * completeEllipticE(sinSq);
      area += r * perim + Math.PI * r * r;
    }
    return area;
  }
  if (shape.type === 'cone' || shape.type === 'roundedCone') {
    const R = shape.radius;
    const H = shape.halfHeight;
    const cos = Math.abs(d[1]!);
    const sinSq = Math.min(1, d[0]! * d[0]! + d[2]! * d[2]!);
    const sin = Math.sqrt(sinSq);
    const b = R * cos;
    const yA = 2 * H * sin;
    let area: number;
    let perim = 0;
    if (yA <= b) {
      area = Math.PI * R * b;
      if (shape.type === 'roundedCone') perim = 4 * R * completeEllipticE(sinSq);
    } else {
      const sinAlpha = b / yA;
      const alpha = Math.asin(sinAlpha);
      const cosAlpha = Math.sqrt(Math.max(0, 1 - sinAlpha * sinAlpha));
      area = R * b * (Math.PI / 2 + alpha) + 2 * R * H * sin * cosAlpha;
      if (shape.type === 'roundedCone') {
        const tangentLen = Math.hypot(R * cosAlpha, yA - b * sinAlpha);
        const outerArc =
          4 * R * completeEllipticE(sinSq) -
          2 * R * incompleteEllipticE(Math.PI / 2 - alpha, sinSq);
        perim = 2 * tangentLen + outerArc;
      }
    }
    if (shape.type === 'roundedCone') {
      const r = shape.borderRadius;
      area += r * perim + Math.PI * r * r;
    }
    return area;
  }
  if (shape.type === 'convexPolyhedron' || shape.type === 'roundedConvexPolyhedron') {
    const ref = Math.abs(d[0]!) < 0.8 ? [1, 0, 0] : [0, 1, 0];
    const u = unit(cross(ref, d))!;
    const v = cross(d, u);
    const projected = shape.vertices.map((pt) => {
      const p3 = Array.from(pt);
      return [dot(p3, u), dot(p3, v)];
    });
    const hull = convexHull2D(projected);
    let twiceArea = 0;
    let perim = 0;
    const m = hull.length;
    if (m >= 2) {
      for (let i = 0; i < m; i++) {
        const a = hull[i]!;
        const b = hull[(i + 1) % m]!;
        twiceArea += a[0]! * b[1]! - b[0]! * a[1]!;
        perim += Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!);
      }
    }
    let area = Math.abs(twiceArea) / 2;
    if (shape.type === 'roundedConvexPolyhedron') {
      const r = shape.borderRadius;
      area += r * perim + Math.PI * r * r;
    }
    return area;
  }
  if (shape.type === 'triangle' || shape.type === 'roundedTriangle') {
    const v0 = Array.from(shape.vertices[0]!);
    const v1 = Array.from(shape.vertices[1]!);
    const v2 = Array.from(shape.vertices[2]!);
    const e01 = sub(v1, v0);
    const e12 = sub(v2, v1);
    const e20 = sub(v0, v2);
    let area = Math.abs(dot(d, cross(e01, sub(v2, v0)))) / 2;
    if (shape.type === 'roundedTriangle') {
      const perim = length(cross(e01, d)) + length(cross(e12, d)) + length(cross(e20, d));
      const r = shape.borderRadius;
      area += r * perim + Math.PI * r * r;
    }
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
