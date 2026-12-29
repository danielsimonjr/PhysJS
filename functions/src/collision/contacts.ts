/** `findContacts`: broadphase pairs through the narrowphase into manifolds. */

import {
  COLLISION_DEFAULTS,
  type ColliderRecord,
  type BodyHandle,
  type CachedManifold,
  type ContactManifold,
  type ContactPoint,
  type World,
} from '@danielsimonjr/physjs-core';
import { readValue, rejectUnknownKeys, requireRecord } from '../world/validate';
import { requireSlot } from '../world/handles';
import { isPlanar } from '../world/planar';
import { acceptChainContact } from './chain';
import { sweepAndPrune, treePairs } from './broadphase';
import { manifoldPoints, proximity } from './narrowphase';
import { colliderPose } from './pose';
import { shapeProxy, type Proxy } from './proxy';

/** What `findContacts` takes. */
export interface ContactOptions {
  /** Report pairs whose surfaces are at most this far apart, metres, >= 0. */
  readonly margin?: number;
}

const OPTION_KEYS: ReadonlySet<string> = new Set(['margin']);

/** The proxy of a collider in its body's current pose. */
export const colliderProxy = (world: World, collider: ColliderRecord): Proxy =>
  shapeProxy(collider.shape, colliderPose(world, collider));

/** Reads the contact margin from options, defaulting to `COLLISION_DEFAULTS.margin`. */
function readMargin(options: ContactOptions | undefined): number {
  if (options === undefined) return COLLISION_DEFAULTS.margin;
  requireRecord('contact options', options);
  rejectUnknownKeys('contact options', options, OPTION_KEYS);
  if (options.margin === undefined) return COLLISION_DEFAULTS.margin;
  return readValue('margin', options.margin, {
    components: 1,
    scalar: true,
    rule: 'nonNegative',
  })[0]!;
}

/**
 * Every contact in the world, one manifold per touching collider pair, sorted
 * by collider handles.
 *
 * ```ts
 * const ground = addBody(world, { type: 'static' });
 * addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
 * const ball = addBody(world, { type: 'dynamic', position: [0, 1.4, 0] });
 * addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1000 });
 * findContacts(world); // one manifold, normal [0, 1, 0], depth 0.1
 * ```
 *
 * Pairs come from the configured broadphase; pairs on one body and non-sensor pairs of two
 * non-dynamic bodies are skipped. Normals point from `colliderA` to `colliderB`.
 */
export function findContacts(world: World, options?: ContactOptions): ContactManifold[] {
  return detectContacts(world, readMargin(options), false).manifolds;
}

function transform(world: World, c: ColliderRecord) {
  const slot = requireSlot(world.bodies, c.body);
  const { position, rotation } = world.bodies.fields;
  return [
    ...position.subarray(3 * slot, 3 * slot + 3),
    ...rotation.subarray(4 * slot, 4 * slot + 4),
  ];
}

const unchanged = (pose: readonly number[], now: number[]) =>
  pose.every((x, k) => Object.is(x, now[k]));

/** Only the stepping pipeline writes the optional geometry cache. Query calls are independent. */
export function detectContacts(
  world: World,
  margin: number,
  recycle: boolean,
  initiators?: ReadonlySet<BodyHandle>
) {
  const next = recycle ? new Map<string, CachedManifold>() : undefined;
  let recycled = 0;
  const { byHandle } = world.colliders;
  const manifolds: ContactManifold[] = [];
  const candidates =
    world.solver.options?.broadphase === 'tree'
      ? treePairs(world, margin, initiators)
      : sweepAndPrune(world, margin, initiators);
  for (const [ha, hb] of candidates) {
    const a = byHandle.get(ha)!;
    const b = byHandle.get(hb)!;
    // Shape and local transform are fixed over a collider handle's lifetime.
    // Masks and disabled pairs have already been rejected by the broadphase.
    const key = next ? ha + ':' + hb : '';
    const old = next && world.solver.manifolds?.get(key);
    if (
      old &&
      old.margin === margin &&
      unchanged(old.poseA, transform(world, a)) &&
      unchanged(old.poseB, transform(world, b))
    ) {
      manifolds.push(structuredClone(old.manifold));
      next!.set(key, old);
      recycled++;
      continue;
    }
    const A = colliderProxy(world, a);
    const B = colliderProxy(world, b);
    const near = proximity(A, B);
    if (
      near.separation > margin ||
      !acceptChainContact(a, A, near, true) ||
      !acceptChainContact(b, B, near, false)
    )
      continue;
    const planar = isPlanar(world);
    const points = manifoldPoints(A, B, near, margin);
    const [nx, ny, nz] = near.normal;
    manifolds.push({
      colliderA: ha,
      colliderB: hb,
      bodyA: a.body,
      bodyB: b.body,
      normal: [nx!, ny!, planar ? 0 : nz!],
      points: planar ? planarPoints(points) : points,
    });
    if (next)
      next.set(key, {
        manifold: structuredClone(manifolds.at(-1)!),
        poseA: transform(world, a),
        poseB: transform(world, b),
        margin,
      });
  }
  return { manifolds, next, recycled, pairs: candidates.length };
}

/** Points closer than this in the plane are one 2-D contact, metres. */
const PLANAR_MERGE = 1e-6;

/** Merge coincident points when clipping yields a single endpoint. */
function planarPoints(points: readonly ContactPoint[]): ContactPoint[] {
  const out: ContactPoint[] = [];
  for (const point of points) {
    const [x, y] = point.position;
    const twin = out.findIndex(
      (p) => Math.hypot(p.position[0] - x, p.position[1] - y) <= PLANAR_MERGE
    );
    const flat: ContactPoint = { position: [x, y, 0], depth: point.depth };
    if (twin < 0) out.push(flat);
    else if (point.depth > out[twin]!.depth) out[twin] = flat;
  }
  return out;
}
