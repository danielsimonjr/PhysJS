/** Restore ongoing pairs and solver impulses from trusted native Box snapshots. */
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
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
import { bodyPose, directionToLocal, makePose, pointToWorld } from './collision/pose';
import { add, dot, length, scale } from './collision/vector';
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
type ShapeTable = Map<number, { id: bigint; owner: number }>;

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
  inverseSubstep: number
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
  // Box3D stores one tangential impulse at the manifold centre. Distribute
  // that vector and the shared rolling couple in proportion to normal load.
  const friction = r.planar ? undefined : vector(r, at + 240);
  const rolling = r.planar ? [0, 0, r.atOffset(at + 8).number()] : vector(r, at + 252);
  return points.map(({ start, ...point }): CachedImpulse => {
    const share = (reverse ? -1 : 1) * (load ? point.normal / load : 1 / count);
    const impulse = friction
      ? scale(friction, share)
      : scale([direction[1]!, -direction[0]!, 0], r.atOffset(start + 24).number());
    const radius = scale(rolling, share);
    return {
      ...point,
      direction,
      tangent: [dot(u, impulse), dot(v, impulse)],
      ...(inverseSubstep > 0 &&
        point.normal > 0 &&
        radius.some(Boolean) && { angular: { radius, dt: 1 / inverseSubstep } }),
    };
  });
}

// Offsets measured with sizeof and offsetof in the 64-bit single-precision
// recordings. Box3D serializes manifold arrays directly after each contact.
// Box2D stores awake constraints in graph colors and sleepers in solver sets.
function source(
  r: Image,
  c: NativeContact,
  sets: { contacts: Block }[],
  colors: Block[],
  a: number,
  b: number
) {
  if (!r.planar) {
    if (!c.count) throw new RangeError('missing contact manifold');
    return { frames: savedFrames(r, c.base + 84), start: c.start };
  }
  const set = r.i32(c.base + 32),
    color = r.i32(c.base + 36),
    local = r.i32(c.base + 40);
  const sims = set === 2 ? colors[color] : color === -1 ? sets[set]?.contacts : undefined;
  if (!sims || local < 0 || local >= sims.count)
    throw new RangeError('invalid contact solver index');
  const sim = sims.start + 200 * local;
  if (r.i32(sim) !== c.index || r.i32(sim + 48) !== a || r.i32(sim + 52) !== b)
    throw new RangeError('inconsistent contact simulation');
  return { frames: savedFrames(r, sim + 4), start: sim + 72 };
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
  bodyFrames: ReadonlyMap<BodyHandle, BoxBodyFrame>
) {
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
    const reverse = left[0]! > right[0]!;
    const [colliderA, colliderB] = reverse ? [right[0]!, left[0]!] : [left[0]!, right[0]!];
    const ca = world.colliders.byHandle.get(colliderA)!,
      cb = world.colliders.byHandle.get(colliderB)!;
    if (ca.body === cb.body || !!(ca.sensor || cb.sensor) !== sensor)
      throw new RangeError('invalid contact pair');
    const pair = { colliderA, colliderB, bodyA: ca.body, bodyB: cb.body };
    world.solver.touching.set((sensor ? 'sensor:' : '') + pairKey(pair), pair);
    return { pair, reverse };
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
    const target = register(a.id, b.id, false);
    if (!target) continue;
    const { pair, reverse } = target;
    const { frames: saved, start } = source(r, c, sets, data.contactColors, i, j);
    const axes = (index: 0 | 1, body: BodyHandle) => {
      const f = bodyFrames.get(body);
      const native = saved[index];
      return f
        ? makePose(native.position, quaternionMultiply([...native.rotation], [...f.rotation]))
        : native;
    };
    const frames = [
      axes(0, reverse ? pair.bodyB : pair.bodyA),
      axes(1, reverse ? pair.bodyA : pair.bodyB),
    ] as const;
    const cache: CachedImpulse[] = [];
    for (let m = 0; m < c.count; m++)
      cache.push(...unpack(r, start + 268 * m, frames, world, pair, reverse, inverseSubstep));
    if (world.solver.options?.warmStart !== false) world.solver.cache.set(pairKey(pair), cache);
  }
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
  // Resolve only geometrically confirmed parts, without guessing impulse ownership.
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
}
