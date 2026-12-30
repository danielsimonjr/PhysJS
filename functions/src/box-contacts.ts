/** Restore ongoing pairs and solver impulses from trusted native Box snapshots. */
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import { roundPair, emptyRoundPoseAt } from './box-round-recycling';
import { chainSupport, emptyChainPoseAt } from './box-chain-recycling';
import { seedBoxManifold, checkedContactMaterial } from './box-recycle';
import { meshRestOffset } from './box-patch';
import type { BoxContactState } from './box-contact-events';
import type { BoxBodyFrame } from './box-mass';
import type {
  BodyHandle,
  CachedImpulse,
  ColliderHandle,
  TouchingPair,
  World,
} from '@danielsimonjr/physjs-core';
import type { Image } from './box-snapshot';
import { findContacts } from './collision/contacts';
import {
  bodyPose,
  directionToLocal,
  directionToWorld,
  makePose,
  pointToWorld,
} from './collision/pose';
import { add, dot, length, scale, sub } from './collision/vector';
import { overflow } from './dynamics/box-topology';
import { pairKey, tangents } from './dynamics/solver';

interface Block {
  start: number;
  count: number;
}
interface NativeContact extends Block {
  index: number;
  base: number;
}
interface ContactData {
  contactRows: NativeContact[];
  contactColors: Block[];
  visitors: (Block & { sensor: number })[];
}
/** Each child occupies one contiguous range in shapeParts. Only height
 * fields need a native triangle lookup, as holes consume IDs. */
export type ContactParts = {
  first: number;
  count: number;
  mesh: boolean;
  heightTriangles?: readonly number[];
}[];
type ShapeTable = ReadonlyMap<number, { id: bigint; owner: number; contactParts?: ContactParts }>;

// A recycled manifold keeps its original world-axis anchor offsets. Use
// the saved rotations, rather than the final body angles, to recover local anchors.
function savedFrames(r: Image, at: number) {
  const reader = r.atOffset(at);
  function frame() {
    const q = reader.vec();
    if (!r.planar) q.unshift(reader.number());
    if (Math.abs(length(q) - 1) > 1e-4) throw new RangeError('invalid cached contact rotation');
    const half = Math.atan2(q[1]!, q[0]!) / 2;
    return makePose([0, 0, 0], r.planar ? [Math.cos(half), 0, 0, Math.sin(half)] : q);
  }
  return [frame(), frame()] as const;
}

function vector(r: Image, at: number) {
  const v = r.atOffset(at).vec();
  if (r.planar) v.push(0);
  return v;
}

/** Convert one native manifold into PhysJS's handle order and tangent basis. */
function unpack(
  r: Image,
  at: number,
  frames: ReturnType<typeof savedFrames>,
  world: World,
  pair: TouchingPair,
  reverse: boolean,
  inverseSubstep: number,
  mesh: boolean
) {
  const n = vector(r, at + (r.planar ? 0 : 224));
  const count = r.i32(at + (r.planar ? 100 : 264));
  if (count < 1 || count > (r.planar ? 2 : 4) || Math.abs(length(n) - 1) > 1e-4)
    throw new RangeError('invalid contact manifold');
  const direction = scale(n, (reverse ? -1 : 1) / length(n));
  const [u, v] = tangents(direction);
  const poseA = bodyPose(world, pair.bodyA),
    poseB = bodyPose(world, pair.bodyB);
  const points = Array.from({ length: count }, (_, i) => {
    const start = at + (r.planar ? 12 + i * 44 : i * 56);
    const a = directionToLocal(frames[0], vector(r, start));
    const b = directionToLocal(frames[1], vector(r, start + 4 * r.dims));
    const [localA, localB] = reverse ? [b, a] : [a, b];
    const position = scale(add(pointToWorld(poseA, localA), pointToWorld(poseB, localB)), 0.5) as [
      number,
      number,
      number,
    ];
    const normal = r.atOffset(start + (r.planar ? 20 : 32)).number();
    if (normal < 0) throw new RangeError('negative contact impulse');
    return { position, localA, localB, normal, start };
  });
  const load = points.reduce((sum, p) => sum + p.normal, 0);
  // Mesh friction is applied at the centroid. Equal shares at the retained
  // points recover that moment. Convex pairs and shared angular impulses
  // use load-weighted shares.
  const friction = r.planar ? undefined : vector(r, at + 240);
  const twist = r.planar ? 0 : r.atOffset(at + 236).number();
  const rolling = r.planar ? [0, 0, r.atOffset(at + 8).number()] : vector(r, at + 252);
  const rotationA = frames[reverse ? 1 : 0].rotation;
  const rotationB = frames[reverse ? 0 : 1].rotation;
  return points.map(({ start, ...point }, index): CachedImpulse => {
    const share = (reverse ? -1 : 1) * (load ? point.normal / load : 1 / count);
    const impulse = friction
      ? scale(friction, mesh ? (reverse ? -1 : 1) / count : share)
      : scale([direction[1]!, -direction[0]!, 0], r.atOffset(start + 24).number());
    const radius = scale(rolling, share);
    // Reversing the pair reverses both the normal and the applied couple.
    const spinning = scale(direction, twist * Math.abs(share));
    if (mesh) r.atOffset(start + 24).number(); // validate the current separation
    const meshAnchor = mesh
      ? {
          index,
          count,
          depth: -r.atOffset(start + 28).number() - meshRestOffset,
          rotationA,
          rotationB,
          imported: true as const,
        }
      : undefined;
    return {
      ...point,
      direction,
      tangent: [dot(u, impulse), dot(v, impulse)],
      ...(meshAnchor && { meshAnchor }),
      ...(inverseSubstep > 0 &&
        point.normal > 0 &&
        (twist || radius.some(Boolean)) && {
          angular: {
            ...(radius.some(Boolean) && { radius }),
            ...(twist && { spinning }),
            dt: 1 / inverseSubstep,
          },
        }),
    };
  });
}

// Offsets measured with sizeof and offsetof in the 64-bit single-precision
// recordings. Box3D serializes manifold arrays directly after each contact.
// Box2D stores awake constraints in graph colors and sleepers in solver sets.
function simulation(
  r: Image,
  c: NativeContact,
  sets: { contacts: Block }[],
  colors: Block[],
  a: number,
  b: number
) {
  const set = r.i32(c.base + 32),
    color = r.i32(c.base + 36),
    local = r.i32(c.base + 40);
  const awakeRow = set === 2 && !!(r.i32(c.base + 56) & 1);
  const sims = awakeRow ? colors[color] : color === -1 ? sets[set]?.contacts : undefined;
  if (!sims || local < 0 || local >= sims.count)
    throw new RangeError('invalid contact solver index');
  const sim = sims.start + 200 * local;
  if (r.i32(sim) !== c.index || r.i32(sim + 48) !== a || r.i32(sim + 52) !== b)
    throw new RangeError('inconsistent contact simulation');
  return sim;
}

function source(r: Image, c: NativeContact, sim: number | undefined) {
  if (sim !== undefined) return { frames: savedFrames(r, sim + 4), start: sim + 72 };
  if (!c.count) throw new RangeError('missing contact manifold');
  return { frames: savedFrames(r, c.base + 84), start: c.start };
}

/** Restore recorded contact data from a Box image into the world. */
export function restoreContacts(
  r: Image,
  world: World,
  shapes: ShapeTable,
  parts: Map<bigint, ColliderHandle[]>,
  sets: { contacts: Block }[],
  data: ContactData,
  inverseSubstep: number,
  shapeSlots: number,
  bodyFrames: ReadonlyMap<BodyHandle, BoxBodyFrame>,
  trackSubscriptions = false,
  graphColors?: Map<string, number>,
  meshPairs?: Map<string, readonly [ColliderHandle, ColliderHandle]>,
  serial?: string[],
  reportContactEvents = false,
  recycling = false,
  nativeCallbacks = false
) {
  const pairs: BoxContactState['pairs'][number][] = [];
  let serialCount = 0;
  const split = new Map<bigint, Set<bigint>>();
  function register(a: bigint, b: bigint, sensor: boolean) {
    const left = parts.get(a),
      right = parts.get(b);
    if (!left || !right) throw new RangeError('unbound contact shape');
    if (left.length > 1 || right.length > 1) {
      const matches = split.get(a) ?? new Set<bigint>();
      matches.add(b);
      split.set(a, matches);
      return;
    }
    const result = ordered(left[0]!, right[0]!, sensor);
    world.solver.touching.set((sensor ? 'sensor:' : '') + pairKey(result.pair), result.pair);
    return result;
  }
  function ordered(left: ColliderHandle, right: ColliderHandle, sensor: boolean) {
    const reverse = left > right;
    const [colliderA, colliderB] = reverse ? [right, left] : [left, right];
    const ca = world.colliders.byHandle.get(colliderA)!,
      cb = world.colliders.byHandle.get(colliderB)!;
    if (ca.body === cb.body || !!(ca.sensor || cb.sensor) !== sensor)
      throw new RangeError('invalid contact pair');
    const pair = { colliderA, colliderB, bodyA: ca.body, bodyB: cb.body };
    return { pair, reverse };
  }
  function axes(native: ReturnType<typeof makePose>, body: BodyHandle) {
    const f = bodyFrames.get(body);
    return f
      ? makePose(native.position, quaternionMultiply([...native.rotation], [...f.rotation]))
      : native;
  }
  for (const c of data.contactRows) {
    const id = c.base + (r.planar ? 44 : 36),
      edge = c.base + (r.planar ? 0 : 12);
    const i = r.i32(id),
      j = r.i32(id + 4),
      a = shapes.get(i),
      b = shapes.get(j);
    if (!a || !b || a.owner === b.owner || a.owner !== r.i32(edge) || b.owner !== r.i32(edge + 12))
      throw new RangeError('invalid contact ownership');
    const left = parts.get(a.id)!;
    const right = parts.get(b.id)!;
    const flags = r.i32(c.base + (r.planar ? 56 : 68));
    const mesh = !r.planar && !!(flags & 0x400000);
    const recycle = !!(flags & (r.planar ? 8 : 16));
    const child = r.planar ? 0 : r.i32(c.base + 44);
    const slots = a.contactParts?.[child];
    if (
      b.contactParts ||
      (a.contactParts && !slots) ||
      (!a.contactParts && !r.planar && child !== 0)
    )
      throw new RangeError('invalid contact child');
    if (mesh !== !!slots?.mesh) throw new RangeError('inconsistent mesh contact');
    // Box2D stores the latched switch on b2ContactSim. Box3D uses
    // b3Contact.flags. Neither follows later changes to the shape.
    const savedSim =
      r.planar && (nativeCallbacks || flags & 1)
        ? simulation(r, c, sets, data.contactColors, i, j)
        : undefined;
    if (trackSubscriptions) {
      const { colliderA, colliderB } = ordered(left[slots?.first ?? 0]!, right[0]!, false).pair;
      let emptyChainPose, emptyChainIndex, emptyRoundPose;
      if (nativeCallbacks && recycling && !(flags & 1)) {
        const pair = { colliderA, colliderB };
        const track = chainSupport(world, pair);
        const round = !slots && roundPair(world, pair);
        if (track && r.i32(c.base + 32) === 2) emptyChainIndex = r.i32(c.base + 40);
        const valid = r.planar ? r.i32(savedSim! + 44) & 0x400000 : flags & 0x800000;
        if ((track || round) && recycle && valid) {
          // Both engines store B's original body origin in A's axes.
          // Convert to relative centre of mass and the solver's body order.
          const at = r.planar ? savedSim! + 4 : c.base + 84;
          const [qa, qb] = savedFrames(r, at);
          const first = world.colliders.byHandle.get(left[0]!)!.body;
          const second = world.colliders.byHandle.get(right[0]!)!.body;
          const center = (h: BodyHandle) => bodyFrames.get(h)?.center ?? [0, 0, 0];
          const delta = add(
            directionToWorld(qa, sub(vector(r, at + (r.planar ? 16 : 32)), center(first))),
            directionToWorld(qb, center(second))
          );
          if (track)
            emptyChainPose =
              track.edge.body === first
                ? emptyChainPoseAt(delta, qa, qb)
                : emptyChainPoseAt(scale(delta, -1), qb, qa);
          else
            emptyRoundPose =
              left[0] === colliderA
                ? emptyRoundPoseAt(delta, axes(qa, first), axes(qb, second))
                : emptyRoundPoseAt(scale(delta, -1), axes(qb, second), axes(qa, first));
        }
      }
      pairs.push({
        ...(emptyRoundPose && { emptyRoundPose }),
        ...(emptyChainPose && { emptyChainPose }),
        ...(emptyChainIndex !== undefined && { emptyChainIndex }),
        colliderA,
        colliderB,
        enabled: !!(flags & 4),
        ...(nativeCallbacks && {
          preSolve: !!((savedSim === undefined ? flags : r.i32(savedSim + 44)) & 0x200000),
        }),
        ...(recycling && { recycle }),
        ...(reportContactEvents && { touching: (flags & 5) === 5 }),
      });
    }
    // Non-touching contacts have a creation-time subscription, but no
    // active transition or solver impulse to seed.
    if (!(flags & 1)) continue;
    const { frames: saved, start } = source(r, c, savedSim);
    const single = register(a.id, b.id, false);
    function target(at: number) {
      if (!slots) {
        if (!single) throw new RangeError('missing contact binding');
        return single;
      }
      const triangle = mesh ? r.i32(at + 48) : 0;
      const slot = slots.heightTriangles ? slots.heightTriangles[triangle] : triangle;
      if (slot === undefined || slot < 0 || slot >= slots.count)
        throw new RangeError('invalid contact triangle');
      return ordered(left[slots.first + slot]!, right[0]!, false);
    }
    const { pair, reverse } = target(start);
    if (graphColors) {
      const set = c.base + (r.planar ? 32 : 0);
      if (r.i32(set) === 2) {
        const color = r.i32(set + 4);
        if (color < 0 || color >= 24) throw new RangeError('invalid contact graph color');
        // Mesh patches share one graph entry across their triangle pairs.
        const key = mesh
          ? 'mesh:' + a.id + ':' + child + ':' + right[0]
          : 'c' + pair.colliderA + ',' + pair.colliderB;
        if (color === overflow && serial) {
          const local = r.i32(set + 8);
          const block = data.contactColors[color]!;
          const at = block.start + local * (r.planar ? 200 : 12);
          if (local < 0 || local >= block.count || r.i32(at) !== c.index || serial[local])
            throw new RangeError('invalid overflow contact index');
          serial[local] = key;
          serialCount++;
        }
        graphColors.set(key, color);
        if (mesh) meshPairs?.set(key, [pair.colliderA, pair.colliderB]);
      }
    }
    const frames = [
      axes(saved[0], reverse ? pair.bodyB : pair.bodyA),
      axes(saved[1], reverse ? pair.bodyA : pair.bodyB),
    ] as const;
    for (let m = 0; m < c.count; m++) {
      const offset = start + 268 * m;
      const impulses = unpack(r, offset, frames, world, pair, reverse, inverseSubstep, mesh);
      if (recycling && recycle && (mesh ? m === 0 : !slots && c.count === 1)) {
        if (!mesh)
          seedBoxManifold(
            world,
            pair,
            frames[reverse ? 1 : 0],
            frames[reverse ? 0 : 1],
            impulses,
            (index) =>
              -r.atOffset(offset + (r.planar ? 48 + index * 44 : 28 + index * 56)).number(),
            nativeCallbacks
          );
        // A mesh already has its per-triangle anchors in the impulse cache.
        // Its one effective material belongs to the parent contact.
        if (mesh || world.solver.manifolds?.has(pairKey(pair))) {
          // Effective coefficients may predate edits to either shape.
          // Box2D stores them just after the contact simulation manifold.
          // Box3D stores them on either side of the contact cache union.
          const friction = r.atOffset(r.planar ? start + 104 : c.base + 144).number();
          const cursor = r.atOffset(r.planar ? start + 108 : c.base + 192);
          const restitution = cursor.number(),
            rollingFriction = cursor.number();
          const n = impulses[0]!.direction!;
          const velocity = r.planar
            ? scale([n[1]!, -n[0]!], cursor.number())
            : scale(cursor.vec(), reverse ? -1 : 1);
          const material = checkedContactMaterial(world, {
            friction,
            restitution,
            rollingFriction,
            ...(velocity.some(Boolean) && { relativeSurfaceVelocity: velocity }),
          });
          const index = pairs.length - 1;
          pairs[index] = { ...pairs[index]!, material };
        }
      }
      for (const [index, point] of impulses.entries()) {
        const owner = target(offset + 56 * index);
        if (owner.reverse !== reverse) throw new RangeError('inconsistent contact order');
        if (world.solver.options?.warmStart === false) continue;
        const key = pairKey(owner.pair);
        const cache = world.solver.cache.get(key) ?? [];
        cache.push(point);
        world.solver.cache.set(key, cache);
      }
    }
  }
  if (graphColors && serial && serialCount !== data.contactColors[overflow]!.count)
    throw new RangeError('invalid overflow contact count');
  for (const { sensor, start, count } of data.visitors) {
    const owner = shapes.get(sensor)!;
    for (let i = 0; i < count; i++) {
      const at = start + 8 * i,
        index = r.i32(at),
        visitor = shapes.get(index);
      if (index < 0 || index >= shapeSlots || index === sensor)
        throw new RangeError('invalid sensor visitor');
      // A visitor can be destroyed and its slot reused before the next step.
      if (visitor && Number(visitor.id & 65535n) === r.u16(at + 4))
        register(owner.id, visitor.id, true);
    }
  }
  // One native mesh, terrain or compound may map to several colliders.
  // Transition history follows geometric overlap independently of the solver cache.
  if (split.size) {
    const ids = new Map<ColliderHandle, bigint>();
    for (const [id, handles] of parts) for (const h of handles) ids.set(h, id);
    for (const { colliderA, colliderB, bodyA, bodyB } of findContacts(world)) {
      const a = ids.get(colliderA)!,
        b = ids.get(colliderB)!;
      if (!split.get(a)?.has(b) && !split.get(b)?.has(a)) continue;
      const pair = { colliderA, colliderB, bodyA, bodyB };
      const sensor =
        world.colliders.byHandle.get(colliderA)!.sensor ||
        world.colliders.byHandle.get(colliderB)!.sensor;
      world.solver.touching.set((sensor ? 'sensor:' : '') + pairKey(pair), pair);
    }
  }
  return pairs;
}
