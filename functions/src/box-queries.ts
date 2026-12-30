/** Native callback transcripts and independent PhysJS queries at the same stream position. */
import { convexHull2D } from '@danielsimonjr/mathts-functions';
import type { ColliderHandle, InteractionGroups, World } from '@danielsimonjr/physjs-core';
import { boxQueryFilter, projected, type BoxQueryFilter, type BoxShapeFilter } from './box-filters';
import type { BoxSurface } from './box-material';
import type { BoxQueryTag } from './box-geometry';
import type { Payload } from './box-recording';
import { acceptChainContact } from './collision/chain';
import { colliderProxy } from './collision/contacts';
import type { Proxy } from './collision/proxy';
import { queryAabb, raycastAll } from './collision/queries';
import { sweepProxy } from './collision/sweep';
import { BOX_LINEAR_SLOP as slop } from './collision/sweep-target';
import { add, dot, neg, scale, sub } from './collision/vector';

const common = ['overlapAabb', 'overlapShape', 'castRay', 'castShape'] as const;
const planar = [...common, 'collideMover', 'castRayClosest', 'castMover'] as const;
const spatial = [...common, 'castRayClosest', 'castMover', 'collideMover'] as const;
type Kind = (typeof planar)[number];

/** Look up a query operation for the specified world dimension. */
export function queryKind(dims: 2 | 3, op: number): Kind | undefined {
  return dims === 2 ? planar[op - 0xe0] : spatial[op - 0xe8];
}

interface Plane {
  normal: number[];
  offset: number;
  point: number[];
  hit?: boolean;
}
interface NativeHit {
  shapeId: bigint;
  callback?: number | boolean;
  fraction?: number;
  point?: number[];
  normal?: number[];
  userMaterialId?: bigint;
  triangleIndex?: number;
  childIndex?: number;
  planes?: Plane[];
}
interface NativeResult {
  hits: NativeHit[];
  /** CastMover records a fraction without a hit ID. Its 3D filter calls are in hits. */
  fraction?: number;
  nodeVisits?: number;
  leafVisits?: number;
}
interface EvaluatedHit {
  /** Live Box3D material at the time of the query. */
  userMaterialId?: bigint;
  collider: ColliderHandle;
  /** Undefined for an unbound local collider, e.g. a segment of a newly created chain. */
  shapeId?: bigint;
  fraction?: number;
  point?: number[];
  normal?: number[];
  planes?: Plane[];
}

/** Recorded spatial query and its position in the replay sequence. */
export interface BoxQuery {
  kind: Kind;
  /** Number of completed native steps before this command, independent of history eviction. */
  afterFrame: number;
  tag?: BoxQueryTag;
  origin: number[];
  /** Conservative 32-bit projection for PhysJS candidates. */
  groups: InteractionGroups;
  /** Original native query category and mask. */
  filter: BoxQueryFilter;
  bounds?: { min: number[]; max: number[] };
  translation?: number[];
  proxy?: { points: number[][]; radius: number };
  native: NativeResult;
  evaluated: { hits: EvaluatedHit[]; fraction?: number };
}

function fraction(r: Payload) {
  const f = r.number();
  if (f < 0 || f > 1) throw new RangeError('invalid query fraction');
  return f;
}

function count(r: Payload, stride: number) {
  const n = r.int();
  if (n < 0 || n > (r.view.byteLength - r.at) / stride)
    throw new RangeError('invalid query result count');
  return n;
}

function readResult(r: Payload, kind: Kind): NativeResult {
  const result: NativeResult = { hits: [] };
  const space = r.dims === 3;
  function stats() {
    const nodeVisits = r.int(),
      leafVisits = r.int();
    if (nodeVisits < 0 || leafVisits < 0) throw new RangeError('invalid query tree statistics');
    Object.assign(result, { nodeVisits, leafVisits });
  }
  if (kind === 'castRayClosest') {
    const hit: NativeHit = { shapeId: r.id(), point: r.vec(), normal: r.vec() };
    if (space) hit.userMaterialId = r.id();
    hit.fraction = fraction(r);
    if (space) {
      hit.triangleIndex = r.int();
      hit.childIndex = r.int();
    } else stats();
    if (r.flag()) {
      if (!hit.shapeId) throw new RangeError('invalid closest hit ID');
      result.hits.push(hit);
    }
    return result;
  }
  if (kind !== 'castMover' || space) {
    const n = count(r, 9);
    for (let i = 0; i < n; i++) {
      const hit: NativeHit = { shapeId: r.id() };
      if (!hit.shapeId) throw new RangeError('invalid query hit ID');
      if (kind === 'castRay' || kind === 'castShape') {
        hit.point = r.vec();
        hit.normal = r.vec();
        hit.fraction = fraction(r);
        if (space) {
          hit.userMaterialId = r.id();
          hit.triangleIndex = r.int();
          hit.childIndex = r.int();
        }
        hit.callback = r.number();
      } else {
        if (kind === 'collideMover') {
          const planeCount = space ? count(r, 28) : 1;
          hit.planes = Array.from({ length: planeCount }, () => ({
            normal: r.vec(),
            offset: r.number(),
            point: r.vec(),
            ...(!space && { hit: r.flag() }),
          }));
        }
        hit.callback = r.flag();
      }
      result.hits.push(hit);
    }
  }
  if (kind === 'castMover') result.fraction = fraction(r);
  else if (kind !== 'collideMover') stats();
  return result;
}

// Proxies may be unordered, flat or of zero radius. No solid mass or centering is required.
function cloud(vertices: number[][], radius: number, planar: boolean): Proxy {
  const n = vertices.length;
  const center = scale(
    vertices.reduce((a, b) => add(a, b)),
    1 / n
  );
  return {
    core: n === 1 ? 'point' : n === 2 ? 'segment' : 'polytope',
    radius,
    center,
    ...(planar && { planar: vertices }),
    ...(n <= 2 && { ends: [vertices[0]!, vertices[n - 1]!] as const }),
    support: (d) => [...vertices.reduce((p, q) => (dot(p, d) >= dot(q, d) ? p : q))],
    feature(d) {
      const height = dot(this.support(d), d);
      return vertices.filter((p) => dot(p, d) === height);
    },
  };
}

function evaluate(
  world: World,
  q: Omit<BoxQuery, 'evaluated'>,
  parts: Map<bigint, ColliderHandle[]>,
  filters: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
  surfaces: ReadonlyMap<ColliderHandle, BoxSurface>
): BoxQuery['evaluated'] {
  const { kind, origin, bounds, translation, proxy, native } = q;
  const filter = boxQueryFilter(filters, q.filter);
  const dims = world.dims;
  const ids = new Map<ColliderHandle, bigint>();
  for (const [id, handles] of parts) for (const h of handles) ids.set(h, id);
  function identify(collider: ColliderHandle): EvaluatedHit {
    const shapeId = ids.get(collider);
    const userMaterialId = dims === 3 ? surfaces.get(collider)?.userMaterialId : undefined;
    return {
      collider,
      ...(shapeId !== undefined && { shapeId }),
      ...(userMaterialId !== undefined && { userMaterialId }),
    };
  }
  if (bounds) return { hits: queryAabb(world, bounds.min, bounds.max, filter).map(identify) };
  if (!proxy) {
    const distance = Math.hypot(...translation!);
    if (!distance) return { hits: [] };
    const rays = raycastAll(world, origin, translation!, distance, filter);
    if (kind === 'castRayClosest') rays.splice(1);
    return {
      hits: rays.map((h) => ({
        ...identify(h.collider),
        normal: h.normal.slice(0, dims),
        point: h.point.slice(0, dims),
        fraction: h.distance / distance,
      })),
    };
  }
  const points = dims === 2 && proxy.points.length > 2 ? convexHull2D(proxy.points) : proxy.points;
  const xyz = (p: readonly number[]) => [p[0]!, p[1]!, p[2] ?? 0];
  const o = xyz(origin);
  const velocity = translation ? xyz(translation) : [0, 0, 0];
  const vertices = points.map((p) => add(o, xyz(p)));
  const radius = proxy.radius + (translation ? 1.25 * slop : 0);
  const min = origin.map(
    (_, k) => Math.min(...vertices.map((p) => p[k]!)) + Math.min(0, velocity[k]!) - radius
  );
  const max = origin.map(
    (_, k) => Math.max(...vertices.map((p) => p[k]!)) + Math.max(0, velocity[k]!) + radius
  );
  const initial = cloud(vertices, proxy.radius, dims === 2);
  const probeAt = (t: number) =>
    t === 0
      ? initial
      : cloud(
          vertices.map((p) => add(p, scale(velocity, t))),
          proxy.radius,
          dims === 2
        );
  const hits: EvaluatedHit[] = [];
  const ignored = new Set(
    kind === 'castMover'
      ? native.hits.filter((h) => h.callback === false).map((h) => h.shapeId)
      : []
  );
  for (const handle of queryAabb(world, min, max, filter)) {
    const hit = identify(handle);
    if (hit.shapeId !== undefined && ignored.has(hit.shapeId)) continue;
    const c = world.colliders.byHandle.get(handle)!;
    const target = colliderProxy(world, c);
    const gap = Math.max(slop - proxy.radius - target.radius, -slop);
    const cast = translation
      ? sweepProxy(probeAt, velocity, target, gap, 1, undefined, {
          linearSlop: slop,
          canEncroach: kind === 'castMover' && (dims === 2 || proxy.radius > 0),
        })
      : sweepProxy(probeAt, velocity, target);
    if (!cast || !acceptChainContact(c, target, cast.near, false)) continue;
    const { near, fraction } = cast;
    const normal = neg(near.normal).slice(0, dims);
    if (kind === 'collideMover') {
      hit.planes = [
        { normal, offset: -near.separation, point: sub(near.pointB, o).slice(0, dims) },
      ];
    } else if (translation) {
      if (kind === 'castMover' && !fraction && cast.closing <= 0) continue;
      hit.fraction = fraction;
      hit.normal = normal;
      hit.point = near.pointB.slice(0, dims);
    }
    hits.push(hit);
  }
  if (translation) hits.sort((a, b) => a.fraction! - b.fraction! || a.collider - b.collider);
  if (kind === 'castMover') return { hits: hits.slice(0, 1), fraction: hits[0]?.fraction ?? 1 };
  return { hits };
}

/** Decode a query command from the Box recording. */
export function readBoxQuery(
  world: World,
  r: Payload,
  kind: Kind,
  afterFrame: number,
  parts: Map<bigint, ColliderHandle[]>,
  filters: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
  surfaces: ReadonlyMap<ColliderHandle, BoxSurface>,
  tag?: BoxQueryTag
): BoxQuery {
  const origin = kind === 'overlapAabb' && r.dims === 3 ? [0, 0, 0] : r.vec();
  const absolute = () => r.vec().map((x, i) => x + origin[i]!);
  const bounds = kind === 'overlapAabb' ? { min: absolute(), max: absolute() } : undefined;
  let proxy: BoxQuery['proxy'];
  if (
    kind === 'castShape' ||
    kind === 'overlapShape' ||
    kind === 'castMover' ||
    kind === 'collideMover'
  ) {
    const n = kind === 'castMover' || kind === 'collideMover' ? 2 : r.int();
    if (n < 1 || n > (r.dims === 2 ? 8 : 64)) throw new RangeError('invalid query proxy count');
    proxy = { points: Array.from({ length: n }, () => r.vec()), radius: r.number() };
    if (proxy.radius < 0) throw new RangeError('invalid query proxy radius');
  }
  const translation = kind.startsWith('cast') ? r.vec() : undefined;
  const filter = { categoryBits: r.id(), maskBits: r.id() };
  const groups = projected(filter);
  const query = {
    kind,
    afterFrame,
    origin,
    groups,
    filter,
    ...(tag && { tag }),
    ...(bounds && { bounds }),
    ...(proxy && { proxy }),
    ...(translation && { translation }),
    native: readResult(r, kind),
  };
  return { ...query, evaluated: evaluate(world, query, parts, filters, surfaces) };
}
