/** Box2D can hold both the previous support and an empty neighbouring
 * segment across a seam. Restrict this to pure translation, where a
 * retained multi-point manifold has the same normal and torque response. */
import type {
  CachedManifold,
  ColliderHandle,
  ContactManifold,
  World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, type Pose } from './collision/pose';
import { dot, sub, type Vec } from './collision/vector';
import type { BoxSurface, BoxMixCallback } from './box-material';
import type { ContactMaterial } from './dynamics/solver';
import { getBodyType } from './world/bodies';

export type ChainPair = { readonly colliderA: ColliderHandle; readonly colliderB: ColliderHandle };
export type EmptyChainPose = readonly [number, number, number, number];

export function chainSupport(world: World, pair: ChainPair) {
  if (world.dims !== 2 || !world.colliders.chains?.byHandle.size) return;
  const a = world.colliders.byHandle.get(pair.colliderA)!;
  const b = world.colliders.byHandle.get(pair.colliderB)!;
  const reverse = b.parentChain !== undefined;
  const edge = reverse ? b : a;
  const solid = reverse ? a : b;
  // A circle can cross a bend without switching its feature id. Keep
  // the last normal only inside an acute fan formed by adjacent faces.
  const turn = Math.max(Math.abs(edge.nextTurn ?? 0), Math.abs(edge.previousTurn ?? 0));
  if (
    edge.parentChain === undefined ||
    edge.cornerPolicy !== 'box2d' ||
    edge.sensor ||
    edge.contactSkin ||
    turn >= Math.PI / 2 ||
    (turn > 0 && solid.shape.type !== 'circle') ||
    solid.sensor ||
    solid.contactSkin ||
    solid.voxel ||
    solid.fixInternalEdges ||
    getBodyType(world, edge.body) === 'dynamic' ||
    world.locks?.get(solid.body)?.rotation !== true
  )
    return;
  switch (solid.shape.type) {
    case 'circle':
    case 'rectangle':
    case 'polygon':
    case 'capsule2d':
      return {
        edge,
        solid,
        minDot: Math.cos(turn) - 1e-6,
        reverse,
        chain: world.colliders.chains.byHandle.get(edge.parentChain)!,
        segment: reverse ? pair.colliderB : pair.colliderA,
        visitor: reverse ? pair.colliderA : pair.colliderB,
      };
    default:
      return;
  }
}
export type ChainSupport = NonNullable<ReturnType<typeof chainSupport>>;

export function emptyChainPoseAt(delta: Vec, edge: Pose, solid: Pose): EmptyChainPose {
  const angle = (p: Pose) => 2 * Math.atan2(p.rotation[3]!, p.rotation[0]!);
  return Object.freeze([delta[0]!, delta[1]!, angle(edge), angle(solid)] as const);
}

export function currentChainPose(world: World, r: ChainSupport) {
  const edge = bodyPose(world, r.edge.body),
    solid = bodyPose(world, r.solid.body);
  return emptyChainPoseAt(sub(solid.position, edge.position), edge, solid);
}

export function withinEmptyTolerance(p: EmptyChainPose, q: EmptyChainPose, limit: number) {
  return (
    Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.min(limit, 0.02) &&
    Math.abs(Math.sin((p[2] - q[2]) / 2)) <= 1e-7 &&
    Math.abs(Math.sin((p[3] - q[3]) / 2)) <= 1e-7
  );
}

/** The other edge must carry a contact in the same normal fan. In particular
 * collinear ghost vertices alone do not extend a finite open chain. */
export function hasNeighborSupport(
  r: ChainSupport,
  contact: ContactManifold,
  others: ReadonlyMap<string, CachedManifold>
) {
  const { handles, closed } = r.chain;
  const i = handles.indexOf(r.segment);
  if (i < 0) return false;
  for (const j of [i - 1, i + 1]) {
    const edge = handles[closed ? (j + handles.length) % handles.length : j];
    if (edge === undefined) continue;
    const n = others.get(edge < r.visitor ? edge + ':' + r.visitor : r.visitor + ':' + edge)
      ?.manifold.normal;
    const sameOrder = edge > r.visitor === r.reverse;
    const minDot = Math.cos((j < i ? r.edge.previousTurn : r.edge.nextTurn) ?? 0) - 1e-6;
    if (n && dot(n, contact.normal) * (sameOrder ? 1 : -1) >= minDot) return true;
  }
  return false;
}

/** b2ClipSegments starts at the lower coordinate along the directed edge.
 * Preserve point order across a switch between imported and fresh rows.
 * An imported float centre can leave a sub-ulp gap at a touching face.
 * That gap would select the speculative, rather than compliant, solve. */
export function orderChainClip(track: ChainSupport, m: ContactManifold) {
  if (m.points.length !== 2) return m;
  const [a, b] = m.points;
  const tangent = [-m.normal[1]!, m.normal[0]!, 0];
  const direction = track.reverse ? -1 : 1;
  if (Math.abs(a!.depth - b!.depth) > 2 ** -24) return m;
  const points = m.points.map((p) => (Math.abs(p.depth) < 2 ** -24 ? { ...p, depth: 0 } : p));
  if (points[0]!.depth !== points[1]!.depth) return m;
  if (dot(sub(b!.position, a!.position), tangent) * direction < 0) points.reverse();
  return { ...m, points };
}

/** b2CreateContact and b2UpdateContact both call the material mixers.
 * Even an empty clip has two surface IDs. The segment or capsule precedes a circle,
 * regardless of the collider handle order after restoring a recording. */
export function planarMixer(
  world: World,
  surfaces: ReadonlyMap<ColliderHandle, BoxSurface>,
  friction?: BoxMixCallback,
  restitution?: BoxMixCallback
) {
  return ({ colliderA, colliderB }: ChainPair, contact?: ContactManifold): ContactMaterial => {
    const a = surfaces.get(colliderA),
      b = surfaces.get(colliderB);
    const edge = world.colliders.byHandle.get(colliderA)!,
      solid = world.colliders.byHandle.get(colliderB)!;
    const ia = a?.userMaterialId ?? 0n,
      ib = b?.userMaterialId ?? 0n;
    const speed = (a?.tangentSpeed ?? 0) + (b?.tangentSpeed ?? 0);
    const f = friction?.(edge.friction, ia, solid.friction, ib);
    const r = restitution?.(edge.restitution, ia, solid.restitution, ib);
    if (
      (friction && (f === undefined || !Number.isFinite(f) || f < 0)) ||
      (restitution && (r === undefined || !Number.isFinite(r) || r < 0 || r > 1))
    )
      throw new RangeError(
        edge.parentChain !== undefined
          ? 'invalid Box chain contact coefficient'
          : 'invalid Box contact coefficient'
      );
    return {
      ...(f !== undefined && { friction: f }),
      ...(r !== undefined && { restitution: r }),
      ...(speed &&
        contact && {
          relativeSurfaceVelocity: [speed * contact.normal[1], -speed * contact.normal[0]],
        }),
    };
  };
}

/** Non-touching pairs form an unordered solver-set array, separate from
 * graph rows. New allocations append before transitions are processed.
 * A start fills its vacant slot with the last member. An end appends. */
export function updateChainOrder(
  world: World,
  order: Map<string, number>,
  created: ReadonlySet<string>
) {
  const graph = world.solver.box2D;
  if (!graph?.allocated || !world.colliders.chains?.byHandle.size) {
    order.clear();
    return;
  }
  const entries = [];
  const existing = new Set<string>();
  for (const [i, pair] of graph.allocated.pairs.entries()) {
    if (!chainSupport(world, pair)) continue;
    const key = pair.colliderA + ':' + pair.colliderB;
    existing.add(key);
    entries.push({
      key,
      slot: pair.slot ?? i,
      active: graph.colors.has('c' + pair.colliderA + ',' + pair.colliderB),
    });
  }
  const previous = [...order]
    .filter(([key]) => existing.has(key) && !created.has(key))
    .sort((a, b) => a[1] - b[1]);
  order.clear();
  const slots: string[] = [];
  const append = (key: string) => {
    order.set(key, slots.length);
    slots.push(key);
  };
  for (const [key] of previous) append(key);
  for (const { key } of entries) if (created.has(key)) append(key);
  for (const { key, active } of entries.sort((a, b) => a.slot - b.slot)) {
    const i = order.get(key);
    if (i === undefined) {
      if (!active) append(key);
      continue;
    }
    if (!active) continue;
    const tail = slots.pop()!;
    if (tail !== key) {
      slots[i] = tail;
      order.set(tail, i);
    }
    order.delete(key);
  }
}
