/** Evaluate shape wind loading in SI units at a body's current pose. */
import { convexHull3D } from '@danielsimonjr/mathts-functions';
import type {
  ColliderHandle,
  ColliderRecord,
  World,
  NumericInput,
} from '@danielsimonjr/physjs-core';
import { readWorldVector } from './world/planar';
import { readValue, rejectUnknownKeys, requireRecord } from './world/validate';
import type { Payload } from './box-recording';
import { colliderProxy } from './collision/contacts';
import { pointToWorld } from './collision/pose';
import { add, cross, dot, length, neg, scale, sub, unit } from './collision/vector';
import { applyForceAtPoint, velocityAtPoint } from './dynamics/actions';
import { isSleeping, wakeBody } from './dynamics/sleep';
import { getBodyType, isBodyEnabled } from './world/bodies';

/** Controls for the wind load on a moving surface. */
export interface WindOptions {
  /** Multiplier of the surface velocity in the relative flow. Defaults to 1. */
  readonly drag?: number;
  /** Multiplier of the component perpendicular to the flow. Defaults to 0. */
  readonly lift?: number;
  /** Maximum relative speed in metres per second. Defaults to unbounded. */
  readonly maxSpeed?: number;
  /** Fluid density in kg/m³. Default 1.225. */
  readonly density?: number;
  /** Apply even to sleeping bodies, waking them. Defaults to true. */
  readonly wake?: boolean;
}

/** Aerodynamic load and its point of application. */
export interface WindLoad {
  readonly point: readonly number[];
  readonly force: readonly number[];
}

const keys = new Set(['drag', 'lift', 'maxSpeed', 'density', 'wake']);
const supported = new Set([
  'circle',
  'sphere',
  'capsule2d',
  'capsule',
  'polygon',
  'roundedPolygon',
  'rectangle',
  'roundedRectangle',
  'box',
  'roundedBox',
  'convexPolyhedron',
  'roundedConvexPolyhedron',
]);

/** Add projected pressure loads for the next step and return their world application points. */
export function applyWind(
  world: World,
  handle: ColliderHandle,
  velocity: NumericInput,
  options: WindOptions = {}
): WindLoad[] {
  const c = world.colliders.byHandle.get(handle);
  if (!c) throw new RangeError('unknown wind collider');
  if (!supported.has(c.shape.type)) throw new RangeError('unsupported wind geometry');
  requireRecord('wind', options);
  rejectUnknownKeys('wind', options, keys);
  function scalar(key: Exclude<keyof WindOptions, 'wake'>, fallback: number) {
    const x = options[key];
    if (x === undefined) return fallback;
    return readValue(key, x, {
      scalar: true,
      components: 1,
      rule: key === 'drag' || key === 'lift' ? 'finite' : 'nonNegative',
    })[0]!;
  }
  const wake = options.wake === undefined ? true : options.wake;
  if (typeof wake !== 'boolean') throw new TypeError('wind wake must be boolean');
  return apply(
    world,
    c,
    readWorldVector(world, 'wind', velocity),
    scalar('drag', 1),
    scalar('lift', 0),
    scalar('maxSpeed', Infinity),
    scalar('density', 1.225),
    wake
  );
}

/** Apply the recorded wind load to the body of a collider. */
export function applyBoxWind(world: World, c: ColliderRecord, r: Payload) {
  const wind = r.vec(),
    drag = r.number(),
    lift = r.number(),
    limit = world.dims === 3 ? r.number() : Infinity,
    wake = r.flag();
  if (world.dims === 2) wind.push(0);
  if (limit < 0) throw new RangeError('invalid wind speed cap');
  if (supported.has(c.shape.type)) apply(world, c, wind, drag, lift, limit, 1.225, wake);
}

function apply(
  world: World,
  c: ColliderRecord,
  wind: number[],
  drag: number,
  lift: number,
  limit: number,
  density: number,
  wake: boolean
) {
  const { body } = c;
  if (
    c.enabled === false ||
    !isBodyEnabled(world, body) ||
    getBodyType(world, body) !== 'dynamic' ||
    (!wake && isSleeping(world, body))
  )
    return [];
  const loads: WindLoad[] = [];
  collect(world, c, wind, drag, lift, limit, density, loads);
  if (wake) wakeBody(world, body);
  for (const { point, force } of loads) applyForceAtPoint(world, body, force, point);
  return loads;
}

function collect(
  world: World,
  c: ColliderRecord,
  wind: number[],
  drag: number,
  lift: number,
  limit: number,
  density: number,
  loads: WindLoad[]
) {
  const { body, shape } = c;
  const p = colliderProxy(world, c);
  function flow(point: readonly number[]) {
    const v = velocityAtPoint(world, body, point.slice(0, world.dims));
    if (world.dims === 2) v.push(0);
    const relative = sub(wind, scale(v, drag));
    const speed = length(relative);
    if (!Number.isFinite(speed)) throw new RangeError('wind velocity overflow');
    return {
      direction: speed ? scale(relative, 1 / speed) : [0, 0, 0],
      pressure: 0.5 * density * Math.min(speed, limit) ** 2,
    };
  }
  function load(
    { direction, pressure }: ReturnType<typeof flow>,
    normal: number[],
    area: number,
    point: number[]
  ) {
    if (area <= 0 || pressure === 0) return;
    const sideways = sub(scale(direction, dot(normal, direction)), normal);
    const force = scale(add(direction, scale(sideways, lift)), pressure * area);
    if (!force.every(Number.isFinite) || !point.every(Number.isFinite))
      throw new RangeError('wind load overflow');
    loads.push({ force: force.slice(0, world.dims), point: point.slice(0, world.dims) });
  }
  if (
    shape.type === 'convexPolyhedron' ||
    shape.type === 'roundedConvexPolyhedron' ||
    shape.type === 'box' ||
    shape.type === 'roundedBox'
  ) {
    // The hull's surface moves at the velocity of each triangle's centroid.
    const points =
      'vertices' in shape
        ? shape.vertices.map((v) => Array.from(v))
        : Array.from({ length: 8 }, (_, i) =>
            Array.from(shape.halfExtents, (h, k) => (i & (1 << k) ? -h : h))
          );
    for (const [i, j, k] of convexHull3D(points)) {
      const [a, b, c] = [i, j, k].map((index) => pointToWorld(p.pose!, points[index]!)) as [
        number[],
        number[],
        number[],
      ];
      const center = scale(add(add(a, b), c), 1 / 3);
      const face = cross(sub(b, a), sub(c, a));
      const area = length(face) / 2;
      if (!area) continue;
      const normal = scale(face, (dot(face, sub(center, p.center)) < 0 ? -1 : 1) / (2 * area));
      const wind = flow(center);
      const incidence = -dot(normal, wind.direction);
      if (incidence > 2 ** -23) load(wind, normal, area * incidence, center);
    }
    return;
  }
  const air = flow(p.center);
  const u = air.direction;
  if (p.ends) {
    const radius = p.radius,
      axis = sub(p.ends[1], p.ends[0]);
    const e = unit(axis);
    const width = length(cross(axis, u));
    const area = world.dims === 2 ? 2 * radius + width : Math.PI * radius ** 2 + 2 * radius * width;
    let normal = [0, 0, 0];
    if (e) {
      if (world.dims === 2) {
        normal = [-e[1]!, e[0]!, 0];
        if (dot(normal, u) > 0) normal = neg(normal);
      } else normal = sub(scale(e, dot(e, u)), u);
    }
    load(air, normal, area, add(p.center, scale(normal, radius)));
  } else if (p.planar) {
    // Polygon rounding is deliberately excluded by the native wind law.
    let prev = p.planar.at(-1)!;
    for (const next of p.planar) {
      const edge = sub(next, prev);
      const normal = unit([edge[1]!, -edge[0]!, 0]);
      if (normal) load(air, normal, cross(edge, u)[2]!, scale(add(prev, next), 0.5));
      prev = next;
    }
  }
}
