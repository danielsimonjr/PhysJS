/** Impulse persistence for contacts that bypass the ordinary rigid solver. */
import {
  SOLVER_DEFAULTS,
  type CachedImpulse,
  type ContactManifold,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, pointToLocal } from '../collision/pose';
import { add, dot, scale, type Vec } from '../collision/vector';
import { cachedFor, pairKey, tangents } from '../dynamics/solver';
import { cacheResistance, type RollingBlock } from '../dynamics/rolling';
import { requireSlot } from '../world/handles';

/** Compute tangent directions for a contact. */
export function contactTangents(dims: number, n: Vec) {
  return dims === 2 ? [[-n[1]!, n[0]!, 0]] : tangents(n);
}

type Endpoint = NonNullable<CachedImpulse['articulation']>;
type Entry = { key: string; current: CachedImpulse; prior: CachedImpulse | undefined };
/** Identify the contact patch used for a link. */
export function linkPatch(
  world: World,
  previous: ReadonlyMap<string, CachedImpulse[]>,
  contact: ContactManifold,
  articulation: Endpoint
) {
  if (world.solver.options?.warmStart === false) return;
  // A cached support force alone must not wake a sleeping neighbour. The
  // link wake pass has already considered closure, motors and penetration.
  if (
    [contact.bodyA, contact.bodyB].some(
      (body) => world.bodies.fields.asleep[requireSlot(world.bodies, body)]
    )
  )
    return;
  const key = pairKey(contact);
  const prior = [...(previous.get(key) ?? [])];
  const radius = world.solver.options?.warmStartRadius ?? SOLVER_DEFAULTS.warmStartRadius;
  const a = bodyPose(world, contact.bodyA),
    b = bodyPose(world, contact.bodyB);
  return (position: CachedImpulse['position']): Entry => {
    const current: CachedImpulse = {
      position,
      localA: pointToLocal(a, position),
      localB: pointToLocal(b, position),
      direction: contact.normal,
      articulation,
      normal: 0,
      tangent: [0, 0],
    };
    return { key, current, prior: cachedFor(prior, current, radius) };
  };
}

interface Direction {
  direction: Vec;
  impulse: number;
  inverse: number;
}

interface Point {
  entry: Entry | undefined;
  normal: Direction;
  frictionRows: Direction[];
  friction: number;
  resistance: RollingBlock<Direction>[];
  rolling: RollingBlock<Direction> | undefined;
}

/** Carry forces across step-size changes. Reconstruct the old world tangent
 * before projecting onto the new axes, including when the 3D basis flips. */
export function linkSeed(p: Point, dims: number) {
  const old = p.entry?.prior;
  const current = p.entry?.current.articulation;
  if (!current || !old?.articulation || !old.direction || !old.normal) return;
  const ratio = current.dt / old.articulation.dt;
  const normal = ratio * old.normal;
  if (!(normal > 0 && Number.isFinite(normal))) return;
  const axes = contactTangents(dims, old.direction);
  const tangent = axes.reduce((sum, t, i) => add(sum, scale(t, old.tangent[i]!)), [0, 0, 0]);
  const components = p.frictionRows.map((r) =>
    r.inverse > 1e-15 ? ratio * dot(r.direction, tangent) : 0
  );
  const norm = Math.hypot(...components);
  if (!Number.isFinite(norm)) return;
  const factor = norm === 0 ? 0 : Math.min(1, (p.friction * normal) / norm);
  return { normal, tangents: components.map((x) => factor * x) };
}

/** Called after the ordinary solver has replaced the previous cache. */
export function cacheLinkPoints(world: World, points: Point[]) {
  const cache = world.solver.cache;
  for (const p of points) {
    const { entry, normal, frictionRows } = p;
    if (!entry) continue;
    const angular = cacheResistance(p, entry.current.articulation!.dt);
    const next: CachedImpulse = {
      ...entry.current,
      ...(angular && { angular }),
      normal: normal.impulse,
      tangent: [frictionRows[0]?.impulse ?? 0, frictionRows[1]?.impulse ?? 0],
    };
    const entries = cache.get(entry.key);
    if (entries) entries.push(next);
    else cache.set(entry.key, [next]);
  }
}
