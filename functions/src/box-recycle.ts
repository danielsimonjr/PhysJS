/** Ordered replay of the larger touching-pair tolerance in Box2D and
 * Box3D (see b2CollideTask and b3CollideTask in physics_world.c). */
import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import {
  SOLVER_DEFAULTS,
  type BodyHandle,
  type CachedImpulse,
  type ColliderHandle,
  type CachedManifold,
  type ColliderRecord,
  type ContactManifold,
  type TouchingPair,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, colliderPose, directionToWorld, type Pose } from './collision/pose';
import {
  chainSupport,
  orderChainClip,
  updateChainOrder,
  currentChainPose,
  withinEmptyTolerance,
  hasNeighborSupport,
  type EmptyChainPose,
  type ChainPair,
  type ChainSupport,
} from './box-chain-recycling';
import { currentRoundPose, withinRoundTolerance, type EmptyRoundPose } from './box-round-recycling';
import { admitSpatial } from './dynamics/box-spatial';
import { testContact } from './collision/contacts';
import { overflow } from './dynamics/box-topology';
import { getBodyType } from './world/bodies';
import { getContactRecycleDistance } from './collision/recycle';
import { add, dot, length, scale, sub, type Vec } from './collision/vector';
import {
  pairKey,
  material,
  retainedContactAnchor,
  sameCircleFeature,
  type ContactMaterial,
} from './dynamics/solver';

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
  baseDepth: (index: number) => number,
  nativeCallbacks = false
) {
  if (
    (!convex(world.colliders.byHandle.get(pair.colliderA)!) ||
      !convex(world.colliders.byHandle.get(pair.colliderB)!)) &&
    !(nativeCallbacks && chainSupport(world, pair))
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

function unchanged(pose: Pose, old: Vec) {
  const sign = dot(pose.rotation, old.slice(3)) < 0 ? -1 : 1;
  return pose.rotation.every((v, i) => Math.abs(v - sign * old[i + 3]!) <= 1e-7);
}

function ball(c: ColliderRecord) {
  return c.shape.type === 'sphere' || c.shape.type === 'circle' ? c.shape.radius : 0;
}

// b2CollideTask and b3CollideTask in physics_world.c bound the swept
// relative pose using the extents of the entire non-static body. A
// centered ball has equal extents and a rotation-invariant support map.
function spin(
  world: World,
  body: ColliderRecord,
  support: ColliderRecord,
  pose: Pose,
  old: Vec,
  arm: Vec,
  single: (h: BodyHandle) => boolean
) {
  const radius = ball(body);
  if (
    !radius ||
    body.offset?.some(Boolean) ||
    getBodyType(world, support.body) !== 'static' ||
    getBodyType(world, body.body) === 'static' ||
    !single(body.body)
  )
    return;
  const original = old.slice(3);
  const inverse = quaternionConjugate(original);
  const local = quaternionMultiply(inverse, [...pose.rotation]);
  const [w, x, y, z] = local.map(Math.abs) as [number, number, number, number];
  if (w * w <= (world.dims === 2 ? 0.99 : 0.99240388)) return;
  const arc = 2 * radius * (world.dims === 2 ? w * z : Math.hypot(y + z, x + z, x + y));
  const rotated = quaternionRotate(quaternionMultiply([...pose.rotation], inverse), [...arm]);
  return { arc, shift: sub(rotated, arm) };
}

function reference(cached: CachedManifold) {
  const point = cached.manifold.points[0]!;
  const rotationA = cached.poseA.slice(3),
    rotationB = cached.poseB.slice(3);
  const a = sub(point.position, cached.poseA.slice(0, 3));
  const b = sub(point.position, cached.poseB.slice(0, 3));
  return {
    a,
    b,
    localA: quaternionRotate(quaternionConjugate(rotationA), a),
    localB: quaternionRotate(quaternionConjugate(rotationB), b),
    meshAnchor: {
      index: 0,
      count: 1,
      depth: point.depth,
      rotationA,
      rotationB,
      feature: 'round:0',
    },
  };
}

function project(
  world: World,
  cached: CachedManifold,
  limit: number,
  single: (h: BodyHandle) => boolean,
  fresh?: ContactManifold,
  support?: ChainSupport
): { contact: ContactManifold; anchor?: ReturnType<typeof reference> } | undefined {
  const m = cached.manifold;
  const poseA = bodyPose(world, m.bodyA),
    poseB = bodyPose(world, m.bodyB);
  const a = sub(poseA.position, cached.poseA.slice(0, 3));
  const b = sub(poseB.position, cached.poseB.slice(0, 3));
  const delta = sub(b, a);
  const distance = length(delta);
  if (distance >= limit) return;
  const linear = dot(delta, m.normal);
  const slide = length(sub(delta, scale(m.normal, linear))) > 1e-7;
  const left = world.colliders.byHandle.get(m.colliderA)!;
  const right = world.colliders.byHandle.get(m.colliderB)!;
  const round = m.points.length === 1 && (ball(left) || ball(right));
  const turnA = !unchanged(poseA, cached.poseA),
    turnB = !unchanged(poseB, cached.poseB);
  if (fresh && dot(fresh.normal, m.normal) < (support?.minDot ?? 0.999999)) return;
  if (support && (turnA || turnB)) return;
  if (!round && !support) {
    if (turnA || turnB || slide) return;
    if (fresh) return { contact: fresh };
  }
  if (!support && !fresh && m.points.some((p) => p.depth >= linear)) return;
  if (slide && !support) {
    // Certify that the same support plane still exists. In particular a
    // ball sliding past the end of a capsule must not stay on its flank.
    const current =
      fresh ??
      testContact(
        [
          { handle: m.colliderA, record: left, pose: colliderPose(world, left) },
          { handle: m.colliderB, record: right, pose: colliderPose(world, right) },
        ],
        limit + cached.margin,
        world.dims === 2
      );
    if (
      !current ||
      current.points.length !== 1 ||
      dot(current.normal, m.normal) < 0.999999 ||
      Math.abs(current.points[0]!.depth - (m.points[0]!.depth - linear)) > 1e-6
    )
      return;
  }
  const anchor = round ? reference(cached) : undefined;
  let travel = linear;
  if (turnA || turnB) {
    if (!anchor || (turnA && turnB)) return;
    const move = turnA
      ? spin(world, left, right, poseA, cached.poseA, anchor.a, single)
      : spin(world, right, left, poseB, cached.poseB, anchor.b, single);
    if (!move || distance + move.arc >= limit) return;
    travel += (turnA ? -1 : 1) * dot(move.shift, m.normal);
  }
  const shift = scale(add(a, b), 0.5);
  const contact: ContactManifold = {
    ...m,
    points: m.points.map((point) => {
      const p = add(point.position, shift);
      return { position: [p[0]!, p[1]!, p[2]!], depth: point.depth - travel };
    }),
  };
  return { contact, ...(anchor && { anchor }) };
}

/** Effective, mixed coefficients at the last narrowphase refresh.
 * A native image stores rolling friction as a length, already scaled by radius. */
export interface BoxContactMaterial {
  readonly friction: number;
  readonly restitution: number;
  readonly rollingFriction?: number;
  readonly rollingResistance?: number;
  readonly relativeSurfaceVelocity?: readonly number[];
}

export function checkedContactMaterial(
  world: World,
  value: BoxContactMaterial
): BoxContactMaterial {
  const {
    friction,
    restitution,
    rollingResistance,
    rollingFriction,
    relativeSurfaceVelocity: velocity,
  } = value;
  const rolling = rollingFriction ?? rollingResistance;
  if (
    !Number.isFinite(friction) ||
    friction < 0 ||
    !Number.isFinite(restitution) ||
    restitution < 0 ||
    restitution > 1 ||
    rolling === undefined ||
    !Number.isFinite(rolling) ||
    rolling < 0 ||
    (rollingFriction !== undefined && rollingResistance !== undefined) ||
    (velocity !== undefined &&
      (!Array.isArray(velocity) ||
        velocity.length !== world.dims ||
        !Array.from(velocity).every(Number.isFinite)))
  )
    throw new RangeError('invalid Box contact material');
  return Object.freeze({
    friction,
    restitution,
    ...(rollingFriction !== undefined ? { rollingFriction } : { rollingResistance: rolling }),
    ...(velocity && { relativeSurfaceVelocity: Object.freeze([...velocity]) }),
  });
}

/** Keep a previously solved convex contact during a short separation.
 * No unallocated or rejected pair is allowed into the narrowphase. */
export class BoxSeparation {
  readonly surviving = new Set<string>();
  readonly projected = new Map<ContactManifold, ReturnType<typeof reference> | undefined>();

  readonly created = new Set<string>();
  readonly emptyOrder = new Map<string, number>();
  planarCallback?: (pair: ChainPair, contact?: ContactManifold) => ContactMaterial | undefined;
  private readonly sampled = new Map<ContactManifold, ContactMaterial>();
  readonly emptyRound = new Map<string, EmptyRoundPose>();
  readonly empty = new Map<string, EmptyChainPose>();
  readonly materials = new Map<string, BoxContactMaterial>();
  constructor(
    private readonly world: World,
    private readonly permission: (key: string) => boolean | undefined,
    private readonly allocation: (contact: ContactManifold) => string,
    private readonly pairs: (() => Iterable<ChainPair>) | undefined,
    private readonly isRound: (p: ChainPair) => boolean
  ) {}

  /** All triangles of one native mesh child share a single allocation. */
  meshKey(contact: ContactManifold) {
    const key = this.allocation(contact);
    return this.permission(key) ? key : undefined;
  }
  enabled(a: ColliderHandle, b: ColliderHandle) {
    return this.permission(a + ':' + b);
  }
  prepare() {
    this.projected.clear();
    this.sampled.clear();
    for (const key of this.emptyRound.keys())
      if (!this.surviving.has(key)) this.emptyRound.delete(key);
    for (const key of this.empty.keys()) if (!this.surviving.has(key)) this.empty.delete(key);
    for (const key of this.materials.keys())
      if (!this.surviving.has(key)) this.materials.delete(key);
  }
  // A Box3D veto empties the manifold but preserves its pose. Box2D
  // invalidates the pose and always re-evaluates the next frame.
  rejectRound(m: ContactManifold) {
    if (!this.pairs || this.world.dims !== 3 || !this.isRound(m)) return;
    const key = pairKey(m);
    this.materials.delete(key);
    if (this.permission(key)) this.emptyRound.set(key, currentRoundPose(this.world, m));
  }
  finishChains() {
    if (this.pairs) updateChainOrder(this.world, this.emptyOrder, this.created);
  }
  mixer(mix: (m: ContactManifold) => ContactMaterial | undefined) {
    const { world } = this;
    return (m: ContactManifold): ContactMaterial | undefined => {
      const key = pairKey(m);
      const anchor = this.projected.get(m);
      if (this.projected.has(m)) {
        const held = this.materials.get(key);
        if (held) return anchor ? { ...held, [retainedContactAnchor]: anchor } : held;
      }
      const next = this.sampled.get(m) ?? mix(m);
      const left = world.colliders.byHandle.get(m.colliderA)!;
      const right = world.colliders.byHandle.get(m.colliderB)!;
      if (
        this.permission(key) &&
        ((convex(left) && convex(right)) || (this.pairs && chainSupport(world, m)))
      ) {
        this.materials.set(
          key,
          checkedContactMaterial(world, {
            friction: material(world, m, 'friction', next),
            restitution: material(world, m, 'restitution', next),
            rollingResistance: material(world, m, 'rollingResistance', next),
            ...(next?.relativeSurfaceVelocity && {
              relativeSurfaceVelocity: next.relativeSurfaceVelocity,
            }),
          })
        );
        // The circle narrowphase always assigns point id zero, even when
        // a fresh clip moves beyond the usual anchor matching distance.
        if (
          !anchor &&
          world.dims === 2 &&
          m.points.length === 1 &&
          (ball(left) || ball(right)) &&
          this.surviving.has(key)
        )
          return { ...next, [sameCircleFeature]: true };
      }
      return anchor ? { ...next, [retainedContactAnchor]: anchor } : next;
    };
  }

  update(contacts: ContactManifold[], next: Map<string, CachedManifold>) {
    const { world } = this;
    const { solver, colliders } = world;
    const graph = solver.box2D ?? solver.box3D;
    this.projected.clear();
    const limit = getContactRecycleDistance(world);
    const chains = world.dims === 2 && colliders.chains?.byHandle.size ? this.pairs : undefined;
    const previous =
      limit && graph?.step === world.steps && this.surviving.size ? solver.manifolds : undefined;
    if (!previous?.size && !this.pairs) return 0;
    const byPair = new Map(contacts.map((m, i) => [pairKey(m), i]));
    if (chains)
      for (const [key, index] of byPair) {
        const fresh = contacts[index]!;
        const track = chainSupport(world, fresh);
        if (!track || !this.permission(key)) continue;
        const ordered = orderChainClip(track, fresh);
        if (ordered !== fresh) {
          contacts[index] = ordered;
          const cached = next.get(key);
          if (cached) next.set(key, { ...cached, manifold: structuredClone(ordered) });
        }
      }
    let counts: Map<BodyHandle, number> | undefined;
    const single = (h: BodyHandle) => {
      if (!counts) {
        counts = new Map();
        for (const c of colliders.byHandle.values())
          counts.set(c.body, (counts.get(c.body) ?? 0) + 1);
      }
      return counts.get(h) === 1;
    };
    let added = 0;
    for (const [key, old] of previous ?? []) {
      const { colliderA: a, colliderB: b } = old.manifold;
      if (!this.surviving.has(key) || !graph!.colors.has('c' + a + ',' + b)) continue;
      const index = byPair.get(key);
      const track = chains ? chainSupport(world, old.manifold) : undefined;
      if (track) {
        if (index === undefined && !hasNeighborSupport(track, old.manifold, next)) continue;
      } else if (!convex(colliders.byHandle.get(a)!) || !convex(colliders.byHandle.get(b)!))
        continue;
      const held = project(
        world,
        old,
        limit,
        single,
        index === undefined ? undefined : contacts[index],
        track
      );
      if (!held) continue;
      // Keep the last clip as reference. Replacing it on every frame
      // would allow unbounded drift through a series of small moves.
      next.set(key, old);
      this.projected.set(held.contact, held.anchor);
      if (index !== undefined) contacts[index] = held.contact;
      else {
        contacts.push(held.contact);
        added++;
      }
    }
    if (this.pairs) {
      const held = new Map<string, CachedManifold>();
      for (const contact of this.projected.keys()) {
        const key = pairKey(contact);
        held.set(key, next.get(key)!);
      }
      const omitted: number[] = [];
      const callback = this.planarCallback;
      const refreshed: {
        support: ChainPair;
        position: number;
        contact: ContactManifold | undefined;
      }[] = [];
      const schedule = (support: ChainPair, p: ChainPair, index?: number) => {
        if (!callback) return;
        const contact = index === undefined ? undefined : contacts[index];
        if (held.has(pairKey(p))) return;
        const key = pairKey(p);
        const row = graph?.colors.get('c' + p.colliderA + ',' + p.colliderB);
        const position = this.created.has(key)
          ? Number.MAX_SAFE_INTEGER
          : (row ?? overflow + 1 + (this.emptyOrder.get(key) ?? Number.MAX_SAFE_INTEGER));
        refreshed.push({ support, position, contact });
      };
      for (const p of this.pairs()) {
        const key = pairKey(p);
        const track = chains && chainSupport(world, p);
        const index = byPair.get(key);
        if (!track && !this.isRound(p)) {
          this.empty.delete(key);
          this.emptyRound.delete(key);
          continue;
        }
        // b2CreateContact mixes once before b2Collide updates the pair.
        // Segments and capsules are the primary shape for circles.
        const support = track
          ? { colliderA: track.segment, colliderB: track.visitor }
          : world.dims === 2 && colliders.byHandle.get(p.colliderB)!.shape.type === 'capsule2d'
            ? { colliderA: p.colliderB, colliderB: p.colliderA }
            : p;
        if (callback && this.created.has(key)) callback(support);
        if (!track) {
          if (held.has(key)) continue;
          const m = index === undefined ? undefined : contacts[index];
          const permission = this.permission(key);
          const old = permission ? this.emptyRound.get(key) : undefined;
          const fresh = m && (world.dims === 2 || admitSpatial(world, m));
          const pose = permission && (old || !fresh) ? currentRoundPose(world, p) : undefined;
          // A native empty clip keeps its original reference across
          // small approaches, including a move into actual overlap.
          const reused = !!old && withinRoundTolerance(old, pose!, limit);
          if (reused || !fresh) {
            if (index !== undefined) omitted.push(index);
            next.delete(key);
            this.materials.delete(key);
            if (reused) continue;
            if (pose) this.emptyRound.set(key, pose);
            schedule(support, p);
          } else {
            this.emptyRound.delete(key);
            schedule(support, p, index);
          }
          continue;
        }
        if (!this.permission(key)) {
          this.empty.delete(key);
          schedule(support, p, index);
          continue;
        }
        const contact = next.get(key)?.manifold;
        const old = this.empty.get(key);
        const pose = old || !contact ? currentChainPose(world, track) : undefined;
        if (old && withinEmptyTolerance(old, pose!, limit)) {
          if (!contact) continue;
          // Only defer an incoming support when the prior segment
          // actually survived. Never suppress the sole contact.
          if (index !== undefined && hasNeighborSupport(track, contact, held)) {
            omitted.push(index);
            next.delete(key);
            continue;
          }
        }
        schedule(support, p, index);
        if (contact) this.empty.delete(key);
        else {
          this.materials.delete(key);
          this.empty.set(key, pose!);
        }
      }
      // b2Collide visits active rows by ascending color, then empty
      // solver-set entries. Preserve stable order within a color.
      if (callback)
        for (const entry of refreshed.sort((a, b) => a.position - b.position)) {
          const mix = callback(entry.support, entry.contact);
          if (mix && entry.contact) this.sampled.set(entry.contact, mix);
        }
      for (const i of omitted.sort((a, b) => b - a)) contacts.splice(i, 1);
    }
    if (added) contacts.sort((a, b) => a.colliderA - b.colliderA || a.colliderB - b.colliderB);
    return added;
  }
}
