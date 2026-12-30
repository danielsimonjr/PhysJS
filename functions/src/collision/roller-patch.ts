/** Rolling supports for the optional rounded box/cylinder NSC pair. */
import type {
  CachedManifold,
  ContactManifold,
  ContactPoint,
  World,
} from '@danielsimonjr/physjs-core';
import { boxCylinderPair, rollerSeedValid } from './box-cylinder';
import type { ContactPair } from './contacts';
import { pointToLocal, pointToWorld } from './pose';
import { pairSkin } from './skin';
import { add, cross, dot, length, scale, sub, type Vec } from './vector';

type Settings = NonNullable<CachedManifold['rollerPatch']>;
type Anchor = NonNullable<ContactPoint['roller']>;
type Support = ContactPoint & { roller: Anchor };
const triple = (v: Vec): ContactPoint['position'] => [v[0]!, v[1]!, v[2]!];

function threshold([a, b]: ContactPair, { range, inward }: Settings) {
  const first = a.record.shape.type === 'roundedCylinder';
  const wheel = (first ? a : b).record.shape;
  const box = (first ? b : a).record.shape;
  if (wheel.type !== 'roundedCylinder' || box.type !== 'roundedBox') return 0;
  // Measured relative breaking distance on inflated shapes. Cap extra
  // reach to one broadphase padding and the smallest core dimension.
  return Math.min(
    0.3 * (range / 2 + inward),
    range,
    wheel.radius,
    wheel.halfHeight,
    ...Array.from(box.halfExtents)
  );
}

/** Retain the deepest support and favour the widest local quadrilateral.
 * Matching on the cylinder makes admission independent of handle order. */
function insert(points: Support[], fresh: Support, tol: number, wheel: 'localA' | 'localB') {
  const p = fresh.roller[wheel];
  let nearest = -1;
  let distance = tol;
  for (const [i, old] of points.entries()) {
    const d = length(sub(p, old.roller[wheel]));
    if (d < distance) {
      distance = d;
      nearest = i;
    }
  }
  if (nearest >= 0) points[nearest] = fresh;
  else if (points.length < 4) points.push(fresh);
  else {
    const deepest = points.reduce(
      (best, other) => (other.depth > best.depth ? other : best),
      fresh
    );
    let best = -1;
    let replace = 0;
    for (let i = 0; i < 4; i++) {
      if (points[i] === deepest) continue;
      const kept = points.filter((_, j) => i !== j).map((x) => x.roller[wheel]);
      const area = length(cross(sub(p, kept[0]!), sub(kept[1]!, kept[2]!)));
      if (area > best) {
        best = area;
        replace = i;
      }
    }
    points[replace] = fresh;
  }
}

/** Transport before admitting the next witness. Leave the previous frame's
 * points immutable for worker validation, read-only queries and rollback. */
export function rollerPatch(
  pair: ContactPair,
  settings: Settings,
  fresh: ContactManifold | undefined,
  old?: CachedManifold
): ContactManifold | undefined {
  const [a, b] = pair;
  const { range, inward, search } = settings;
  const skin = pairSkin(a.record, b.record);
  const offset = (range - skin) / 2;
  const tol = threshold(pair, settings);
  const previous = old?.rollerPatch;
  const saved =
    previous &&
    previous.range === range &&
    previous.inward === inward &&
    previous.search === search &&
    (previous.seed
      ? previous.seed.every((x, i) => x === settings.seed?.[i])
      : settings.seed === undefined)
      ? old?.manifold.points
      : undefined;
  const supports: Support[] = [];
  const removed: number[] = [];
  for (const point of saved ?? []) {
    const { localA, localB, normal, age } = point.roller!;
    const pa = pointToWorld(a.pose, localA);
    const pb = pointToWorld(b.pose, localB);
    const delta = sub(pb, pa);
    const gap = dot(delta, normal);
    const depth = skin - range - gap;
    // Also avoid stale compressive impulses after crossing to another
    // face or losing the pair entirely, e.g. after a large pose edit.
    if (
      gap > skin + tol ||
      length(sub(delta, scale(normal, gap))) > tol ||
      (fresh
        ? dot(fresh.normal, normal) <= 0 || depth > fresh.points[0]!.depth + range
        : depth > -range)
    )
      removed.push(supports.length);
    const shrink = scale(normal, offset);
    supports.push({
      position: triple(scale(add(pa, pb), 0.5)),
      depth,
      roller: {
        localA: triple(localA),
        localB: triple(localB),
        normal: triple(normal),
        pointA: triple(sub(pa, shrink)),
        pointB: triple(add(pb, shrink)),
        age: age + 1,
      },
    });
  }
  // Swapping from the end in descending index order preserves the same
  // slot traversal for projected solves when several anchors expire.
  for (const index of removed.reverse()) {
    supports[index] = supports[supports.length - 1]!;
    supports.pop();
  }
  if (fresh) {
    const { normal } = fresh;
    const { position, depth } = fresh.points[0]!;
    const effective = scale(normal, depth / 2);
    const surface = scale(normal, depth / 2 + offset);
    insert(
      supports,
      {
        position,
        depth,
        roller: {
          normal,
          pointA: triple(add(position, effective)),
          pointB: triple(sub(position, effective)),
          localA: triple(pointToLocal(a.pose, add(position, surface))),
          localB: triple(pointToLocal(b.pose, sub(position, surface))),
          age: 0,
        },
      },
      tol,
      a.record.shape.type === 'roundedCylinder' ? 'localA' : 'localB'
    );
  }
  if (supports.length)
    return {
      colliderA: a.handle,
      colliderB: b.handle,
      bodyA: a.record.body,
      bodyB: b.record.body,
      normal: supports[0]!.roller.normal,
      points: supports,
    };
  return undefined;
}

/** Reject inconsistent optional records before a decoded world is installed. */
export function validateRollerPatches(world: World) {
  const vector = (v: Vec) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  for (const [key, entry] of world.solver?.manifolds ?? []) {
    const { rollerPatch: settings, manifold: m } = entry;
    if (!settings && !m.points.some((p) => p.roller !== undefined)) continue;
    const a = world.colliders.byHandle.get(m.colliderA);
    const b = world.colliders.byHandle.get(m.colliderB);
    if (
      !settings ||
      !a ||
      !b ||
      !boxCylinderPair(a, b) ||
      world.dims !== 3 ||
      a.body !== m.bodyA ||
      b.body !== m.bodyB ||
      key !== m.colliderA + ':' + m.colliderB ||
      !Number.isFinite(settings.inward) ||
      !(settings.inward > 0) ||
      !Number.isFinite(settings.range) ||
      !(settings.range > 0) ||
      !Number.isFinite(entry.margin) ||
      entry.margin < settings.range ||
      (settings.search !== 'closest' && settings.search !== 'chrono10') ||
      (settings.seed !== undefined &&
        (settings.search !== 'chrono10' || !rollerSeedValid(settings.seed))) ||
      !m.points.length ||
      m.points.length > 4 ||
      !vector(m.normal) ||
      m.points.some((p) => {
        const r = p.roller;
        return (
          !r ||
          !Number.isSafeInteger(r.age) ||
          r.age < 0 ||
          !Number.isFinite(p.depth) ||
          !vector(p.position) ||
          ![r.normal, r.localA, r.localB, r.pointA, r.pointB].every(vector) ||
          Math.abs(length(r.normal) - 1) > 1e-6
        );
      })
    )
      throw new RangeError('invalid roller contact history');
  }
}
