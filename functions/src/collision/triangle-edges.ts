/**
 * Shared-edge topology and Voronoi normal filtering for 3D triangle meshes and heightfields.
 * Derived edge data stays outside the world snapshot and is cached per collider map reference
 * so restores, clones and filtered queries stay isolated automatically. Collider records are
 * immutable, so a record comparison finds every edit, whichever function wrote the map.
 */
import {
  COLLISION_DEFAULTS,
  type BodyHandle,
  type ColliderHandle,
  type ColliderRecord,
  type NumericInput,
  type TriangleShape,
  type World,
} from '@danielsimonjr/physjs-core';
import { groupsEqual } from './group-masks';
import type { Proximity } from './narrowphase';
import { directionToLocal, directionToWorld, makePose, pointToLocal, pointToWorld } from './pose';
import type { Proxy } from './proxy';
import { cross, dot, length, neg, sub, unit, type Vec } from './vector';

/** Internal edge of a vertex-fan neighbor that blocks outward normals on that neighbor. */
export interface TriangleBlockedEdge {
  /** Outward edge normal of the neighbor's incident internal edge, in this triangle's local frame. */
  readonly edgeNormal: readonly [number, number, number];
  /** Signed dihedral indicator (`dot(nadj_other, edgeNormal)` aligned with this triangle's front face). */
  readonly ridgeDot: number;
}

/** Adjacent face normal expressed in the owning triangle's local coordinates. */
export interface TriangleEdgeNeighbor {
  readonly normal: readonly [number, number, number];
  /** Deterministic tie-break for exact convex-ridge bisector normals. */
  readonly ownsTie: boolean;
  /** Neighbor's incident internal edges at a shared vertex (used to skip neighbors that reject `n`). */
  readonly blockedEdges?: readonly TriangleBlockedEdge[];
}

/** Derived local-space adjacency for a triangle with `fixInternalEdges: true`. */
export interface TriangleEdgeData {
  readonly faceNormal: readonly [number, number, number];
  readonly edgeNormals: readonly [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ];
  readonly edges: readonly [
    readonly TriangleEdgeNeighbor[],
    readonly TriangleEdgeNeighbor[],
    readonly TriangleEdgeNeighbor[],
  ];
  readonly vertices: readonly [
    readonly TriangleEdgeNeighbor[],
    readonly TriangleEdgeNeighbor[],
    readonly TriangleEdgeNeighbor[],
  ];
  readonly tolerance: number;
}

/** Collider record annotated with derived triangle-mesh edge adjacency. */
export type TriangleSurfaceRecord = ColliderRecord & {
  readonly triangleEdges?: TriangleEdgeData;
};

/** Outcome of filtering a contact against a triangle collider's edges and orientation. */
export type TriangleContactDecision =
  | { readonly action: 'accept' }
  | { readonly action: 'reject' }
  | { readonly action: 'project'; readonly worldNormal: readonly [number, number, number] };

const ZERO = [0, 0, 0];
const IDENTITY = [1, 0, 0, 0];
type ColliderMap = ReadonlyMap<ColliderHandle, ColliderRecord>;

interface EdgeCache {
  /** Every opted-in triangle at the last comparison, including disabled and sensor triangles. */
  readonly records: Map<ColliderHandle, ColliderRecord>;
  /** Adjacency of each body. A triangle without edge data (degenerate, disabled) has no entry. */
  readonly bodies: Map<BodyHandle, WeakMap<ColliderRecord, TriangleEdgeData>>;
}
const cacheByMap = new WeakMap<ColliderMap, EdgeCache>();

/** Collider maps whose edge cache is already current. Share one set between the lookups of a
 * single detection or query pass, and discard it before the next collider edit. */
export type TriangleEdgePass = Set<ColliderMap>;

function toTriple(v: Vec | NumericInput): readonly [number, number, number] {
  return [v[0]!, v[1]!, v[2]!];
}

function sameMasks(a: ColliderRecord, b: ColliderRecord): boolean {
  if (a.activeCollisionTypes !== b.activeCollisionTypes) return false;
  if (!!a.oneSided !== !!b.oneSided) return false;
  return (
    groupsEqual(a.collisionGroups, b.collisionGroups) && groupsEqual(a.solverGroups, b.solverGroups)
  );
}

function triangleLocalNormal(shape: TriangleShape): readonly [number, number, number] {
  const v0 = toTriple(shape.vertices[0]);
  const v1 = toTriple(shape.vertices[1]);
  const v2 = toTriple(shape.vertices[2]);
  const n = unit(cross(sub(v1, v0), sub(v2, v0)));
  return n ? toTriple(n) : [0, 1, 0];
}

/** Drop cached triangle adjacency for one body (or the whole world). */
export function invalidateTriangleEdges(world: World, body?: BodyHandle): void {
  const bodies = cacheByMap.get(world.colliders.byHandle)?.bodies;
  if (!bodies) return;
  if (body === undefined) bodies.clear();
  else bodies.delete(body);
}

/**
 * Compare the opted-in triangles of `source` with those the cache was built from, and drop the
 * adjacency of each body with an added, removed or replaced triangle. An edited neighbour thus
 * also refreshes the triangles beside it, whose own records did not change.
 */
function currentEdges(source: ColliderMap): EdgeCache {
  let cache = cacheByMap.get(source);
  if (!cache) {
    cache = { records: new Map(), bodies: new Map() };
    cacheByMap.set(source, cache);
  }
  const { records, bodies } = cache;
  let count = 0;
  for (const [handle, record] of source) {
    const tracked = record.shape.type === 'triangle' && record.fixInternalEdges;
    if (tracked) count++;
    const old = records.get(handle);
    if (old === record) continue;
    if (old) bodies.delete(old.body);
    if (tracked) {
      bodies.delete(record.body);
      records.set(handle, record);
    } else if (old) records.delete(handle);
  }
  // Every tracked triangle now has an entry, so any surplus was deleted from the source.
  if (records.size !== count)
    for (const [handle, old] of records) {
      if (source.has(handle)) continue;
      records.delete(handle);
      bodies.delete(old.body);
    }
  return cache;
}

interface IndexedTriangle {
  readonly handle: ColliderHandle;
  readonly record: ColliderRecord;
  readonly shape: TriangleShape;
  readonly pose: ReturnType<typeof makePose>;
  readonly bodyVerts: readonly [number[], number[], number[]];
  readonly vertIds: [number, number, number];
  readonly bodyNormal: readonly [number, number, number];
  readonly localNormal: readonly [number, number, number];
  readonly edgeNormals: readonly [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ];
  readonly bodyEdgeNormals: readonly [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ];
  readonly edges: [TriangleEdgeNeighbor[], TriangleEdgeNeighbor[], TriangleEdgeNeighbor[]];
  readonly tolerance: number;
}

function buildBodyCache(
  source: ReadonlyMap<ColliderHandle, ColliderRecord>,
  body: BodyHandle
): WeakMap<ColliderRecord, TriangleEdgeData> {
  const items: IndexedTriangle[] = [];
  let maxCoord = 1;
  for (const [handle, record] of source) {
    if (
      record.body !== body ||
      record.shape.type !== 'triangle' ||
      !record.fixInternalEdges ||
      record.sensor ||
      record.enabled === false
    )
      continue;
    const pose = makePose(record.offset ?? ZERO, record.rotation ?? IDENTITY);
    const a = toTriple(record.shape.vertices[0]);
    const b = toTriple(record.shape.vertices[1]);
    const c = toTriple(record.shape.vertices[2]);
    const va = pointToWorld(pose, a);
    const vb = pointToWorld(pose, b);
    const vc = pointToWorld(pose, c);
    for (const p of [va, vb, vc]) {
      maxCoord = Math.max(maxCoord, Math.abs(p[0]!), Math.abs(p[1]!), Math.abs(p[2]!));
    }
    const localN = unit(cross(sub(b, a), sub(c, a)));
    if (!localN) continue;
    const bodyN = directionToWorld(pose, localN);
    const e0 = sub(b, a);
    const e1 = sub(c, b);
    const e2 = sub(a, c);
    const u0 = unit(cross(e0, localN));
    const u1 = unit(cross(e1, localN));
    const u2 = unit(cross(e2, localN));
    if (!u0 || !u1 || !u2) continue;
    const maxEdge = Math.max(length(e0), length(e1), length(e2));
    items.push({
      handle,
      record,
      shape: record.shape,
      pose,
      bodyVerts: [va, vb, vc],
      vertIds: [0, 0, 0],
      bodyNormal: toTriple(bodyN),
      localNormal: toTriple(localN),
      edgeNormals: [toTriple(u0), toTriple(u1), toTriple(u2)],
      bodyEdgeNormals: [
        toTriple(directionToWorld(pose, u0)),
        toTriple(directionToWorld(pose, u1)),
        toTriple(directionToWorld(pose, u2)),
      ],
      edges: [[], [], []],
      tolerance: Math.max(COLLISION_DEFAULTS.tolerance, 1e-7 * maxEdge),
    });
  }

  const out = new WeakMap<ColliderRecord, TriangleEdgeData>();
  if (items.length === 0) return out;

  // Spatial-hash vertex welding in O(N) so shared vertices match across centroid roundoff.
  const weldTol = Math.max(1e-9, 64 * Number.EPSILON * maxCoord);
  const weldTolSq = weldTol * weldTol;
  const cellSize = 10 * weldTol;
  const canonical: number[][] = [];
  const grid = new Map<string, number[]>();

  function weld(p: number[]): number {
    const bx = Math.floor(p[0]! / cellSize - 0.5);
    const by = Math.floor(p[1]! / cellSize - 0.5);
    const bz = Math.floor(p[2]! / cellSize - 0.5);
    for (let dx = 0; dx <= 1; dx++) {
      for (let dy = 0; dy <= 1; dy++) {
        for (let dz = 0; dz <= 1; dz++) {
          const bucket = grid.get(`${bx + dx},${by + dy},${bz + dz}`);
          if (!bucket) continue;
          for (const id of bucket) {
            const q = canonical[id]!;
            const rx = p[0]! - q[0]!;
            const ry = p[1]! - q[1]!;
            const rz = p[2]! - q[2]!;
            if (rx * rx + ry * ry + rz * rz <= weldTolSq) return id;
          }
        }
      }
    }
    const id = canonical.length;
    canonical.push(p);
    const cx = Math.floor(p[0]! / cellSize);
    const cy = Math.floor(p[1]! / cellSize);
    const cz = Math.floor(p[2]! / cellSize);
    const key = `${cx},${cy},${cz}`;
    let bucket = grid.get(key);
    if (!bucket) {
      bucket = [];
      grid.set(key, bucket);
    }
    bucket.push(id);
    return id;
  }

  interface EdgeRef {
    readonly item: IndexedTriangle;
    readonly edgeIdx: 0 | 1 | 2;
    readonly dir: boolean;
    readonly oppositeVertId: number;
  }

  const edgeMap = new Map<string, EdgeRef[]>();
  const vertMap = new Map<number, IndexedTriangle[]>();

  for (const item of items) {
    const v0 = weld(item.bodyVerts[0]);
    const v1 = weld(item.bodyVerts[1]);
    const v2 = weld(item.bodyVerts[2]);
    item.vertIds[0] = v0;
    item.vertIds[1] = v1;
    item.vertIds[2] = v2;
    const triVerts: readonly [number, number, number] = [v0, v1, v2];
    for (let k = 0 as 0 | 1 | 2; k < 3; k = (k + 1) as 0 | 1 | 2) {
      const a = triVerts[k]!;
      const b = triVerts[(k + 1) % 3]!;
      const opp = triVerts[(k + 2) % 3]!;
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      let list = edgeMap.get(key);
      if (!list) {
        list = [];
        edgeMap.set(key, list);
      }
      list.push({ item, edgeIdx: k, dir: a < b, oppositeVertId: opp });

      let vList = vertMap.get(a);
      if (!vList) {
        vList = [];
        vertMap.set(a, vList);
      }
      vList.push(item);
    }
  }

  // Pass 1: build shared-edge adjacency for every triangle first so vertex-fan ties
  // know which incident internal edges cause a neighbor to reject a contact normal.
  for (const item of items) {
    const triVerts = item.vertIds;
    for (let k = 0 as 0 | 1 | 2; k < 3; k = (k + 1) as 0 | 1 | 2) {
      const a = triVerts[k]!;
      const b = triVerts[(k + 1) % 3]!;
      const opp = triVerts[(k + 2) % 3]!;
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      const myDir = a < b;
      const list = edgeMap.get(key)!;
      for (const ref of list) {
        if (ref.item === item) continue;
        if (ref.oppositeVertId === opp) continue;
        if (
          (item.record.contactSkin ?? 0) !== (ref.item.record.contactSkin ?? 0) ||
          !sameMasks(item.record, ref.item.record)
        )
          continue;
        const consistentWinding = ref.dir !== myDir;
        if (item.record.oneSided && !consistentWinding) continue;
        const alignedBody = consistentWinding ? ref.item.bodyNormal : neg(ref.item.bodyNormal);
        const alignedLocal = directionToLocal(item.pose, alignedBody);
        item.edges[k].push({
          normal: toTriple(alignedLocal),
          ownsTie: item.handle < ref.item.handle,
        });
      }
    }
  }

  // Pass 2: build vertex-fan adjacency, recording each neighbor's incident internal edges.
  for (const item of items) {
    const vertices: [TriangleEdgeNeighbor[], TriangleEdgeNeighbor[], TriangleEdgeNeighbor[]] = [
      [],
      [],
      [],
    ];
    const triVerts = item.vertIds;
    for (let k = 0 as 0 | 1 | 2; k < 3; k = (k + 1) as 0 | 1 | 2) {
      const a = triVerts[k]!;
      const vList = vertMap.get(a)!;
      for (const other of vList) {
        if (other === item) continue;
        if (
          (item.record.contactSkin ?? 0) !== (other.record.contactSkin ?? 0) ||
          !sameMasks(item.record, other.record)
        )
          continue;
        // Align vertex-fan neighbor normal with this triangle's front face when two-sided.
        const otherFlip =
          !item.record.oneSided && dot(item.bodyNormal, other.bodyNormal) < 0 ? -1 : 1;
        const alignedBody: Vec = otherFlip === 1 ? other.bodyNormal : neg(other.bodyNormal);
        const alignedLocal = directionToLocal(item.pose, alignedBody);
        const j = other.vertIds.indexOf(a);
        const blockedEdges: TriangleBlockedEdge[] = [];
        if (j >= 0) {
          for (const ek of [(j + 2) % 3, j] as const) {
            const uOtherLocal = toTriple(directionToLocal(item.pose, other.bodyEdgeNormals[ek]!));
            const uOtherOwn = other.edgeNormals[ek]!;
            for (const en of other.edges[ek]!) {
              blockedEdges.push({
                edgeNormal: uOtherLocal,
                ridgeDot: otherFlip * dot(en.normal, uOtherOwn),
              });
            }
          }
        }
        vertices[k].push({
          normal: toTriple(alignedLocal),
          ownsTie: item.handle < other.handle,
          ...(blockedEdges.length > 0 && { blockedEdges }),
        });
      }
    }

    out.set(item.record, {
      faceNormal: item.localNormal,
      edgeNormals: item.edgeNormals,
      edges: item.edges,
      vertices,
      tolerance: item.tolerance,
    });
  }

  return out;
}

/**
 * Attach derived triangle edge adjacency to a triangle collider record. Each call compares the
 * cache with the collider map, or only the first call of a `pass` does.
 */
export function triangleFaces(
  world: World,
  c: ColliderRecord,
  selected?: ReadonlyMap<ColliderHandle, ColliderRecord>,
  pass?: TriangleEdgePass
): TriangleSurfaceRecord {
  if (c.shape.type !== 'triangle' || !c.fixInternalEdges || c.sensor) return c;
  const source = selected ?? world.colliders.byHandle;
  let cache = pass?.has(source) ? cacheByMap.get(source) : undefined;
  if (!cache) {
    cache = currentEdges(source);
    pass?.add(source);
  }
  let bodyCache = cache.bodies.get(c.body);
  if (!bodyCache) {
    bodyCache = buildBodyCache(source, c.body);
    cache.bodies.set(c.body, bodyCache);
  }
  // A missing entry now means that this triangle has no edge data, not that the cache is stale.
  const triangleEdges = bodyCache.get(c);
  return triangleEdges ? { ...c, triangleEdges } : c;
}

/** Reject ray hits arriving at the back face of a one-sided triangle. */
export function acceptTriangleRay(c: ColliderRecord, localNormal: Vec): boolean {
  if (!c.oneSided || c.shape.type !== 'triangle') return true;
  const v0 = toTriple(c.shape.vertices[0]);
  const v1 = toTriple(c.shape.vertices[1]);
  const v2 = toTriple(c.shape.vertices[2]);
  return dot(localNormal, cross(sub(v1, v0), sub(v2, v0))) > 0;
}

/**
 * Front/back test of a one-sided triangle in a sensor pair. Shared edges do not matter here: a
 * sensor reports an overlap and has no normal to correct. A normal in the triangle's plane, such
 * as that of a box side at a seam, has no side of its own. `other` is then in front when it
 * extends at least as far in front of the plane as behind it.
 */
export function acceptTriangleSensor(
  c: ColliderRecord,
  proxy: Proxy,
  near: Proximity,
  isA: boolean,
  other?: Proxy
): boolean {
  if (!c.oneSided || c.shape.type !== 'triangle') return true;
  const pose = proxy.pose!;
  const { tolerance } = COLLISION_DEFAULTS;
  const faceNormal = triangleLocalNormal(c.shape);
  const n = directionToLocal(pose, isA ? near.normal : neg(near.normal));
  const facing = dot(n, faceNormal);
  // A half-space has no finite extent to compare.
  if (Math.abs(facing) > tolerance || !other || other.halfSpace) return facing >= -tolerance;
  const up = directionToWorld(pose, faceNormal);
  const origin = pointToWorld(pose, toTriple(c.shape.vertices[0]));
  const front = dot(sub(other.support(up), origin), up);
  const back = dot(sub(other.support(neg(up)), origin), up);
  return front + back >= -2 * tolerance;
}

/**
 * Filter a triangle contact normal against one-sided orientation and shared-edge Voronoi regions.
 * When `allowProjection` is true and a sharp/deep core penetrates a flat or concave seam,
 * returns `{ action: 'project', worldNormal }` to redirect the normal onto the true face normal.
 */
export function resolveTriangleContact(
  c: TriangleSurfaceRecord,
  proxy: Proxy,
  near: Proximity,
  isA: boolean,
  allowProjection: boolean
): TriangleContactDecision {
  if (c.shape.type !== 'triangle') return { action: 'accept' };
  const pose = proxy.pose!;
  const witness = isA ? near.pointA : near.pointB;
  const p = pointToLocal(pose, witness);
  const n = directionToLocal(pose, isA ? near.normal : neg(near.normal));
  const data = c.triangleEdges;
  const faceNormal = data ? data.faceNormal : triangleLocalNormal(c.shape);
  const normalTol = COLLISION_DEFAULTS.tolerance;

  if (c.oneSided && dot(n, faceNormal) < -normalTol) return { action: 'reject' };
  if (!data) return { action: 'accept' };

  const flip = !c.oneSided && dot(n, faceNormal) < 0 ? -1 : 1;
  const nf: Vec = flip === 1 ? faceNormal : neg(faceNormal);
  const edgeTol = Math.max(
    data.tolerance,
    64 * Number.EPSILON * Math.max(1, ...witness.map(Math.abs), ...p.map(Math.abs))
  );
  const verts = c.shape.vertices;
  const onEdge: [boolean, boolean, boolean] = [false, false, false];
  let shouldProject = false;

  for (let k = 0; k < 3; k++) {
    const u = data.edgeNormals[k]!;
    const v = toTriple(verts[k]!);
    const distOut = dot(sub(p, v), u);
    const touchingEdge = distOut >= -edgeTol;
    onEdge[k] = touchingEdge;
    if (!touchingEdge) continue;
    const enc = dot(n, u);
    if (enc <= normalTol) continue;
    const neighbors = data.edges[k]!;
    for (const nb of neighbors) {
      const nadj: Vec = flip === 1 ? nb.normal : neg(nb.normal);
      const ridgeDot = dot(nadj, u);
      if (ridgeDot <= normalTol) {
        // Flat or concave internal edge: never expose a lateral edge normal.
        if (allowProjection && near.coreGap < 0) shouldProject = true;
        else return { action: 'reject' };
      } else {
        // Convex ridge: keep only normals inside this triangle's half of the dihedral fan.
        const diff = dot(n, nf) - dot(n, nadj);
        if (diff < -normalTol || (Math.abs(diff) <= normalTol && !nb.ownsTie))
          return { action: 'reject' };
      }
    }
  }

  // Vertex fan check when the witness sits on a shared vertex and leans outward.
  for (let i = 0; i < 3; i++) {
    const prevEdge = (i + 2) % 3;
    if (!onEdge[prevEdge] || !onEdge[i]) continue;
    if (
      dot(n, data.edgeNormals[prevEdge]!) <= normalTol &&
      dot(n, data.edgeNormals[i]!) <= normalTol
    )
      continue;
    const vNeighbors = data.vertices[i]!;
    for (const nb of vNeighbors) {
      const nadj: Vec = flip === 1 ? nb.normal : neg(nb.normal);
      // Do not lose a vertex tie to a neighbor that itself rejects this normal
      // (either via one-sided culling or via one of its own flat/concave internal edges).
      if (c.oneSided && dot(n, nadj) < -normalTol) continue;
      if (
        nb.blockedEdges?.some(
          (b) => dot(n, b.edgeNormal) > normalTol && flip * b.ridgeDot <= normalTol
        )
      )
        continue;
      const diff = dot(n, nf) - dot(n, nadj);
      if (diff < -normalTol || (Math.abs(diff) <= normalTol && !nb.ownsTie))
        return { action: 'reject' };
    }
  }

  if (shouldProject) {
    return { action: 'project', worldNormal: toTriple(directionToWorld(pose, nf)) };
  }
  return { action: 'accept' };
}
