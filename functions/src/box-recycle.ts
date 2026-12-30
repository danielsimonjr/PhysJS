/** Ordered replay of the larger touching-pair tolerance in Box2D and
 * Box3D (see b2CollideTask and b3CollideTask in physics_world.c). */
import {
  SOLVER_DEFAULTS,
  type CachedImpulse,
  type CachedManifold,
  type ColliderRecord,
  type ContactManifold,
  type TouchingPair,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, type Pose } from './collision/pose';
import { getContactRecycleDistance } from './collision/recycle';
import { add, dot, length, scale, sub, type Vec } from './collision/vector';
import { pairKey } from './dynamics/solver';

function convex(c: ColliderRecord) {
  if (c.sensor || c.oneSided || c.fixInternalEdges || c.voxel || c.contactSkin) return false;
  switch (c.shape.type) {
    case 'circle':
    case 'sphere':
    case 'capsule2d':
    case 'capsule':
    case 'rectangle':
    case 'polygon':
    case 'roundedPolygon':
    case 'convexPolyhedron':
    case 'box':
      return true;
    default:
      return false;
  }
}

/** The two native arms met at the same world point on the last clip.
 * A common translation is arbitrary. Use the midpoint at load time, so
 * both reference poses remain close to the recorded coordinates. */
export function seedBoxManifold(
  world: World,
  pair: TouchingPair,
  a: Pose,
  b: Pose,
  impulses: readonly CachedImpulse[],
  baseDepth: (index: number) => number
) {
  if (
    !getContactRecycleDistance(world) ||
    world.solver.freshContacts?.has(pair.bodyA) ||
    world.solver.freshContacts?.has(pair.bodyB) ||
    !convex(world.colliders.byHandle.get(pair.colliderA)!) ||
    !convex(world.colliders.byHandle.get(pair.colliderB)!)
  )
    return;
  const first = impulses[0]!;
  const direction = first.direction!;
  const positionA = sub(first.position, directionToWorld(a, first.localA!));
  const positionB = sub(first.position, directionToWorld(b, first.localB!));
  const points = impulses.map((p, i) => {
    const v = add(positionA, directionToWorld(a, p.localA!));
    const position: [number, number, number] = [v[0]!, v[1]!, v[2]!];
    return { position, depth: baseDepth(i) };
  });
  points.sort((p, q) => q.depth - p.depth);
  const manifold: ContactManifold = {
    ...pair,
    normal: [direction[0]!, direction[1]!, direction[2]!],
    points,
  };
  (world.solver.manifolds ??= new Map()).set(pairKey(pair), {
    manifold,
    poseA: [...positionA, ...a.rotation],
    poseB: [...positionB, ...b.rotation],
    margin: world.solver.options?.contactMargin ?? SOLVER_DEFAULTS.contactMargin,
  });
}

function translation(pose: Pose, old: Vec) {
  const sign = dot(pose.rotation, old.slice(3)) < 0 ? -1 : 1;
  if (pose.rotation.some((v, i) => Math.abs(v - sign * old[i + 3]!) > 1e-7)) return;
  return sub(pose.position, old.slice(0, 3));
}

// Require axial separation. A turn or a sideways slide can change the
// supporting face of a thin solid and must use the fresh geometry.
function project(world: World, cached: CachedManifold, limit: number): ContactManifold | undefined {
  const m = cached.manifold;
  const a = translation(bodyPose(world, m.bodyA), cached.poseA);
  const b = translation(bodyPose(world, m.bodyB), cached.poseB);
  if (!a || !b) return;
  const delta = sub(b, a);
  const travel = dot(delta, m.normal);
  if (
    length(delta) >= limit ||
    length(sub(delta, scale(m.normal, travel))) > 1e-7 ||
    m.points.some((p) => p.depth >= travel)
  )
    return;
  const shift = scale(add(a, b), 0.5);
  return {
    ...m,
    points: m.points.map((point) => {
      const p = add(point.position, shift);
      return { position: [p[0]!, p[1]!, p[2]!], depth: point.depth - travel };
    }),
  };
}

/** Keep a previously solved convex contact during a short separation.
 * No unallocated or rejected pair is allowed into the narrowphase. */
export class BoxSeparation {
  readonly surviving = new Set<string>();
  readonly projected = new Set<ContactManifold>();

  constructor(private readonly world: World) {}

  update(contacts: ContactManifold[], next: Map<string, CachedManifold>) {
    const { world } = this;
    const { solver, colliders } = world;
    const graph = solver.box2D ?? solver.box3D;
    this.projected.clear();
    if (!graph || graph.step !== world.steps || !solver.manifolds?.size || !this.surviving.size)
      return 0;
    const limit = getContactRecycleDistance(world);
    if (!limit) return 0;
    const byPair = new Map(contacts.map((m) => [pairKey(m), m]));
    let added = 0;
    for (const [key, old] of solver.manifolds) {
      const { colliderA: a, colliderB: b, bodyA, bodyB } = old.manifold;
      if (
        !this.surviving.has(key) ||
        !graph.colors.has('c' + a + ',' + b) ||
        solver.freshContacts?.has(bodyA) ||
        solver.freshContacts?.has(bodyB) ||
        !convex(colliders.byHandle.get(a)!) ||
        !convex(colliders.byHandle.get(b)!)
      )
        continue;
      const current = byPair.get(key);
      if (current?.points.some((p) => p.depth >= 0)) continue;
      const held = project(world, old, limit);
      if (!held) continue;
      if (current && dot(current.normal, held.normal) < 0.999999) continue;
      // Keep the last clip as reference. Replacing it on every frame
      // would allow unbounded drift through a series of small moves.
      next.set(key, old);
      this.projected.add(current ?? held);
      if (!current) {
        contacts.push(held);
        added++;
      }
    }
    if (added) contacts.sort((a, b) => a.colliderA - b.colliderA || a.colliderB - b.colliderB);
    return added;
  }
}
