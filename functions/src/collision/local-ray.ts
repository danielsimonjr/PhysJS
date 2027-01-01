import { COLLISION_DEFAULTS, type ShapeDescriptor } from '@danielsimonjr/physjs-core';
import { halfSpaceNormal, isHalfSpace } from './half-space';
import { kernelOf } from './shape-kernels';
import { directionToLocal, directionToWorld, pointToLocal, type Pose } from './pose';
import { rayFeature, type ShapeFeature } from './projection';
import { add, dot, length, neg, scale, type Vec } from './vector';

export interface SurfaceRayOptions {
  /** Identify the local feature and hit point. Defaults to false. */
  readonly features?: boolean;
  /** False finds the exit surface when starting inside. Defaults to true. */
  readonly solid?: boolean;
  /** Use Rapier face numbers on boxes and its solid-interior normals for boxes, balls and capsules. */
  readonly rayConvention?: 'physjs' | 'rapier';
}
export interface SurfaceRayHit {
  readonly distance: number;
  readonly point: readonly [number, number, number];
  readonly normal: readonly [number, number, number];
  readonly feature?: ShapeFeature;
  readonly localPoint?: readonly [number, number, number];
}

/** Keep normalisation identical across direct, indexed and scene queries.
 * Scale extreme values before squaring or taking a reciprocal. */
export function normalizeRay(d: Vec) {
  const magnitude = Math.max(...d.map(Math.abs));
  if (!magnitude) throw new RangeError('direction must not be the zero vector');
  const factor = magnitude < 1e-150 || magnitude > 1e150 ? magnitude : 1;
  const v = factor === 1 ? d : d.map((x) => x / factor);
  const norm = length(v);
  const speed = norm * factor;
  if (!Number.isFinite(speed)) throw new RangeError('direction must have finite length');
  return { direction: scale(v, 1 / norm), speed };
}

export function checkRayOptions(filter?: SurfaceRayOptions) {
  if (filter?.features !== undefined && typeof filter.features !== 'boolean')
    throw new TypeError('features must be boolean');
  if (filter?.solid !== undefined && typeof filter.solid !== 'boolean')
    throw new TypeError('solid must be boolean');
  if (
    filter?.rayConvention !== undefined &&
    filter.rayConvention !== 'rapier' &&
    filter.rayConvention !== 'physjs'
  )
    throw new RangeError('invalid rayConvention');
}

function triple(v: Vec): [number, number, number] {
  return [v[0]!, v[1]!, v[2]!];
}

/** Reverse an exterior ray along the same line. Convexity makes that first
 * intersection the far wall, including rounded edges and corners. */
function exitRay(shape: ShapeDescriptor, o: number[], d: number[]) {
  if (isHalfSpace(shape)) {
    const n = halfSpaceNormal(shape);
    const rate = dot(n, d);
    if (rate <= 0) return;
    const t = -dot(n, o) / rate;
    if (Number.isFinite(t)) return { t: Math.max(0, t), normal: neg(n) };
    return;
  }
  const kernel = kernelOf(shape);
  const half = kernel.halfExtents(shape);
  let bound = Infinity;
  for (let k = 0; k < 3; k++) {
    if (!d[k]) continue;
    const edge = Math.sign(d[k]!) * half[k]!;
    bound = Math.min(bound, (edge - o[k]!) / d[k]!);
  }
  // Start strictly beyond the local bounding slab, including when the
  // original point lies exactly on that slab.
  const padding = Math.max(
    0.125 * bound,
    4 * COLLISION_DEFAULTS.tolerance,
    32 * Number.EPSILON * Math.max(...o.map(Math.abs))
  );
  const span = bound + padding;
  if (!(span > 0 && Number.isFinite(span))) return;
  const hit = kernel.raycast(shape, add(o, scale(d, span)), neg(d));
  if (!hit) return;
  const t = span - hit.t;
  const error = 64 * Number.EPSILON * Math.max(span, ...o.map(Math.abs));
  if (t < -error) return;
  return { t: t <= error ? 0 : t, normal: neg(hit.normal) };
}

/** Rapier uses the exit face even when the solid ray stops at t=0. Its
 * positive face IDs start at three in both two and three dimensions. */
function boxFace(
  half: ArrayLike<number>,
  point: Vec,
  normal: Vec,
  direction: Vec,
  interior: boolean
) {
  let axis = 0;
  if (interior) {
    let t = Infinity;
    for (let k = 0; k < half.length; k++) {
      const d = direction[k]!;
      if (d === 0) continue;
      const u = (Math.sign(d) * half[k]! - point[k]!) / d;
      if (u < t) {
        axis = k;
        t = u;
      }
    }
  } else {
    for (let k = 1; k < half.length; k++)
      if (Math.abs(normal[k]!) > Math.abs(normal[axis]!)) axis = k;
  }
  return axis + ((interior ? direction : point)[axis]! > 0 ? 3 : 0);
}

/** The input direction is a world-space unit vector. */
export function rayOnPose(
  shape: ShapeDescriptor,
  pose: Pose,
  o: Vec,
  d: Vec,
  limit: number,
  options?: SurfaceRayOptions
) {
  const local = pointToLocal(pose, o),
    ray = directionToLocal(pose, d);
  let hit = kernelOf(shape).raycast(shape, local, ray);
  if (
    options?.solid === false &&
    hit?.t === 0 &&
    shape.type !== 'segment' &&
    shape.type !== 'segment2d' &&
    shape.type !== 'triangle'
  )
    hit = exitRay(shape, local, ray);
  if (!hit || hit.t > limit) return;
  const start = hit.t === 0 && options?.solid !== false;
  const convention = options?.rayConvention === 'rapier';
  const box = shape.type === 'rectangle' || shape.type === 'box';
  const ball = shape.type === 'circle' || shape.type === 'sphere';
  const capsule = shape.type === 'capsule' || shape.type === 'capsule2d';
  const special = convention && (box || ball || capsule);
  const point = options?.features ? add(local, scale(ray, hit.t)) : local;
  const projection =
    options?.features || (special && start)
      ? rayFeature(shape, point, hit.normal, start)
      : undefined;
  const interior = start && !projection?.feature;
  let normal = hit.normal;
  if (special && interior) {
    const radius = ball ? length(local) : 0;
    normal = radius > 0 ? scale(local, -1 / radius) : [0, 0, 0];
  }
  let feature: ShapeFeature | undefined = projection?.feature;
  if (options?.features && special)
    feature = {
      type: 'face',
      id: box ? boxFace(shape.halfExtents, point, hit.normal, ray, interior) : 0,
    };
  const result: SurfaceRayHit = {
    distance: hit.t,
    point: triple(add(o, scale(d, hit.t))),
    normal: triple(directionToWorld(pose, normal)),
    ...(options?.features && feature && { feature, localPoint: triple(point) }),
  };
  return { hit: result, localNormal: hit.normal };
}
