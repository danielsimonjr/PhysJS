/** Box2D can hold both the previous support and an empty neighbouring
 * segment across a flat seam. Restrict this to pure translation, where a
 * retained multi-point manifold has the same normal and torque response. */
import type {
  CachedManifold,
  ColliderHandle,
  ContactManifold,
  World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, type Pose } from './collision/pose';
import { dot, sub, type Vec } from './collision/vector';
import { getBodyType } from './world/bodies';

export type ChainPair = { readonly colliderA: ColliderHandle; readonly colliderB: ColliderHandle };
export type EmptyChainPose = readonly [number, number, number, number];

export function flatChain(world: World, pair: ChainPair) {
  if (world.dims !== 2 || !world.colliders.chains?.byHandle.size) return;
  const a = world.colliders.byHandle.get(pair.colliderA)!;
  const b = world.colliders.byHandle.get(pair.colliderB)!;
  const reverse = b.parentChain !== undefined;
  const edge = reverse ? b : a;
  const solid = reverse ? a : b;
  if (
    edge.parentChain === undefined ||
    edge.cornerPolicy !== 'box2d' ||
    edge.sensor ||
    edge.contactSkin ||
    edge.nextTurn ||
    edge.previousTurn ||
    solid.sensor ||
    solid.contactSkin ||
    solid.voxel ||
    solid.fixInternalEdges ||
    getBodyType(world, edge.body) !== 'static' ||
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
        reverse,
        chain: world.colliders.chains.byHandle.get(edge.parentChain)!,
        segment: reverse ? pair.colliderB : pair.colliderA,
        visitor: reverse ? pair.colliderA : pair.colliderB,
      };
    default:
      return;
  }
}
export type FlatChainContact = NonNullable<ReturnType<typeof flatChain>>;

export function emptyChainPoseAt(delta: Vec, edge: Pose, solid: Pose): EmptyChainPose {
  const angle = (p: Pose) => 2 * Math.atan2(p.rotation[3]!, p.rotation[0]!);
  return Object.freeze([delta[0]!, delta[1]!, angle(edge), angle(solid)] as const);
}

export function currentChainPose(world: World, r: FlatChainContact) {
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

/** The other edge must actually carry a parallel contact. In particular
 * collinear ghost vertices alone do not extend a finite open chain. */
export function hasNeighborSupport(
  r: FlatChainContact,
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
    if (n && dot(n, contact.normal) * (edge > r.visitor === r.reverse ? 1 : -1) > 0.999999)
      return true;
  }
  return false;
}

/** b2ClipSegments starts at the lower coordinate along the directed edge.
 * Preserve point order across a switch between imported and fresh rows.
 * An imported float centre can leave a sub-ulp gap at a touching face.
 * That gap would select the speculative, rather than compliant, solve. */
export function orderChainClip(track: FlatChainContact, m: ContactManifold) {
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
