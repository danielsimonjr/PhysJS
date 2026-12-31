/** Frame-end continuous motion for recordings. Finish ordinary integration first,
 * then clip fast bodies. Their velocity is available to the next contact solve. */
import {
  quaternionLog,
  quaternionMultiply,
  quaternionNormalize,
  quaternionSlerp,
} from '@danielsimonjr/mathts-functions';
import { SOLVER_DEFAULTS } from '@danielsimonjr/physjs-core';
import type {
  Aabb,
  BodyHandle,
  ColliderHandle,
  ColliderRecord,
  World,
} from '@danielsimonjr/physjs-core';
import { refineBoxImpact } from './box-toi';
import { compoundEventBounds } from './box-contact-events';
import { union } from './box-proxy-tree';
import type { SpatialDiscovery } from './box-discovery';
import type { BoxEvents } from './box-events';
import { boxExtents, type BoxExtent } from './box-safety';
import type { boxContactFilter, BoxShapeFilter } from './box-filters';
import { continuousImpact, type ContinuousOptions } from './world/continuous';
import { activeCollider, requireSlot } from './world/handles';
import { getAngularVelocity, getBodyType, getLinearVelocity } from './world/bodies';
import { writeColumn } from './world/storage';
import { markQueryBodyDirty } from './collision/query-bvh';
import type { SweepPass } from './collision/contact-simplex';
import type { SimplexWork } from './collision/simplex-cache';
import { createDynamicTree } from './collision/dynamic-tree';
import { eligiblePair, colliderAabb, groupsMatch } from './collision/broadphase';
import { bodyPose, colliderPose, pointToLocal, pointToWorld, type Pose } from './collision/pose';
import { isHalfSpace } from './collision/half-space';
import { add, length, sub, scale, neg, cross, unit, dot } from './collision/vector';
import { BOX_LINEAR_SLOP as slop, sweepTarget } from './collision/sweep-target';
import { rotationCurve, type RotationCurve } from './collision/rotation-curve';
import {
  blendMotion,
  rigidMotion,
  motionBounds,
  rigidSweep,
  type Motion,
} from './collision/rigid-sweep';
import { contactFaces, acceptSurfaceContact } from './collision/surface-contact';
import type { TriangleEdgePass } from './collision/triangle-edges';

// The native TOI routines target max(slop, rA + rB - slop) between
// the two cores. PhysJS sweeps measure the surface gap. Cap positive
// clearance at the host detection margin for ordinary contacts only.
function sweep(
  a: Motion,
  b: Motion,
  limit: number,
  margin: number,
  refine: boolean,
  work?: SimplexWork
) {
  const target = sweepTarget(a.shape, b.shape, slop);
  const skin = Math.min(margin, target);
  const hit = rigidSweep(a, b, skin, limit, false, target - skin + slop * 0.25, work);
  if (!refine || skin !== target) return hit;
  const refined = refineBoxImpact(a, b, hit, limit, target);
  return refined && refined.near.separation > margin ? hit : refined;
}

interface MovingShape {
  mover: Motion;
  extent: BoxExtent;
  endCenter: readonly number[];
  planar: boolean;
  chainDistance: number;
  margin: number;
  refine: boolean;
}

function boxImpact(
  moving: MovingShape,
  other: Motion,
  target: ColliderRecord,
  limit: number,
  compound: boolean,
  work?: SimplexWork
) {
  const { mover, extent, endCenter, planar, margin, chainDistance, refine } = moving;
  const mesh = other.shape.type === 'triangle';
  const sensor = target.sensor;
  const fallback = planar
    ? 0.25 * extent.min
    : compound
      ? Math.max(0.75 * extent.min, 4 * slop)
      : Math.max(0.5 * extent.min, slop);
  if (other.shape.type === 'triangle') {
    // Box3D uses the wound face for the initial side and parallel-motion
    // tests, including when the projectile has an off-axis centroid.
    const [a, b, c] = other.shape.vertices.map((v) => pointToWorld(other.pose, Array.from(v)));
    const n = unit(cross(sub(b!, a!), sub(c!, a!)));
    if (!n) return;
    const start = dot(n, sub(extent.center, a!));
    const end = dot(n, sub(endCenter, a!));
    if (start < 0 || ((!sensor || compound) && start - end < fallback && end > fallback)) return;
  } else if (target.oneSided && other.shape.type === 'segment2d') {
    // Box2D chain culling uses the minimum extent of the entire body.
    // The retry below always uses the extent of the individual shape.
    const [p, q] = other.shape.vertices;
    const a = pointToWorld(other.pose, [p[0]!, p[1]!, 0]);
    const edge = sub(pointToWorld(other.pose, [q[0]!, q[1]!, 0]), a);
    if (length(edge) > slop) {
      const n = unit([edge[1]!, -edge[0]!, 0])!;
      const start = dot(n, sub(extent.center, a));
      const end = dot(n, sub(endCenter, a));
      if (start < 0 || (start - end < chainDistance && end > chainDistance)) return;
    }
  }
  const first = sweep(mover, other, limit, margin, refine, work);
  if (!first || first.fraction >= limit) return;
  if (first.fraction > 0 || (sensor && !mesh && !compound)) return { hit: first };
  // Box3D explicitly omits this retry for convex pairs. Mesh triangles
  // retry even for sensors. Box2D instead keeps a sensor's original hit.
  if (!planar && !mesh) return;
  const recoveryRadius = planar ? fallback : fallback + slop;
  const reduced = rigidMotion(
    { type: planar ? 'circle' : 'sphere', radius: recoveryRadius },
    { ...mover.pose, position: extent.center },
    mover.move,
    mover.spin,
    mover.pivot
  );
  const retry = mover.curve?.rotation ? blendMotion(reduced, mover.curve.rotation) : reduced;
  const hit = sweep(retry, other, limit, Infinity, refine);
  if (hit && hit.fraction > 0 && hit.fraction < limit) return { hit, recoveryRadius };
  return;
}

// A Box mesh, height field or compound is one target. PhysJS stores
// separate colliders for its pieces. Only the earliest hit can be vetoed,
// and a sensor visitor consumes at most one slot per native target.
function targetShapes(
  candidates: ColliderHandle[],
  bindings?: ReadonlyMap<ColliderHandle, BoxShapeFilter>
) {
  if (!bindings) return candidates.map((h) => [h]);
  const groups = new Map<bigint, ColliderHandle[]>();
  const result: ColliderHandle[][] = [];
  for (const h of candidates) {
    const id = bindings.get(h)?.shapeId;
    const group = id !== undefined ? groups.get(id) : undefined;
    if (group) group.push(h);
    else {
      const first = [h];
      if (id !== undefined) groups.set(id, first);
      result.push(first);
    }
  }
  return result;
}

export interface SweepCallbacks {
  readonly filter: boolean;
  readonly sensorSlots: boolean;
  /** Box3D 0.1.0 returns zero for a missed nonconvex parent. These visits
   * belong only to the historical event stream, never to physical pairs. */
  readonly misses: Map<ColliderHandle, ColliderHandle[]> | undefined;
}

/** Prepare continuous collision checks that clip fast bodies after ordinary integration. */
export function deferredSweeps(
  world: World,
  seconds: number,
  factors: ReadonlyMap<BodyHandle, number>,
  accepts: ReturnType<typeof boxContactFilter>,
  preContinuous?: ContinuousOptions['preContinuous'],
  sensors?: Pick<BoxEvents, 'wantsSensor'>,
  bindings?: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
  hints?: SweepPass,
  sweepTree?: SpatialDiscovery,
  refine = false,
  callbacks?: SweepCallbacks,
  onlyEnabled = false
) {
  const parts = new Map<ColliderHandle, BoxExtent>();
  const extents = boxExtents(world, parts);
  const margin = world.solver.options?.contactMargin ?? SOLVER_DEFAULTS.contactMargin;
  const initial = new Map<BodyHandle, Pose>();
  const starts = new Map<ColliderHandle, Pose>();
  const filterBounds =
    callbacks?.filter || callbacks?.sensorSlots ? new Map<ColliderHandle, Aabb>() : undefined;
  for (const [h, c] of world.colliders.byHandle) {
    if (!activeCollider(world, c) || c.sensor || !extents.has(c.body)) continue;
    if (!initial.has(c.body)) initial.set(c.body, bodyPose(world, c.body));
    starts.set(h, colliderPose(world, c));
    filterBounds?.set(h, sweepTree?.sourceBox(h, false) ?? compoundEventBounds(world, [h]));
  }
  const bullet = (body: BodyHandle) => world.solver.bodyOptions?.get(body)?.ccdEnabled;

  return () => {
    const fast = new Map<
      BodyHandle,
      {
        start: Pose;
        end: Pose;
        move: number[];
        spin: number[];
        rotation: RotationCurve | undefined;
        fraction: number;
      }
    >();
    for (const [body, start] of initial) {
      if (onlyEnabled && !bullet(body)) continue;
      const end = bodyPose(world, body);
      const move = sub(end.position, start.position);
      const q = quaternionMultiply([...end.rotation], [...start.inverse]);
      const spin = scale(quaternionLog(q[0]! < 0 ? neg(q) : q).slice(1), 2);
      const extent = extents.get(body)!;
      const travel = length(move) + length(spin) * extent.max;
      const speed =
        Math.hypot(...getLinearVelocity(world, body)) +
        Math.hypot(...getAngularVelocity(world, body)) * extent.max;
      if (travel && Math.max(travel, seconds * speed) > (factors.get(body) ?? 0.5) * extent.min) {
        // The native blend is singular at opposing planar orientations.
        // Keep the constant-rate path for that ambiguous half-turn.
        const rotation =
          length(spin) && (world.dims === 3 || Math.abs(q[0]!) > 1e-10)
            ? rotationCurve(start, end.rotation, world.dims === 2)
            : undefined;
        fast.set(body, { start, end, move, spin, rotation, fraction: 1 });
      }
    }
    const crossings: [ColliderHandle, ColliderHandle][] = [];
    if (!fast.size) return crossings;
    const rank = sweepTree?.sweepOrder();
    const shapeOrder = sweepTree?.movingShapes(starts.keys());
    // Keep the native budget per target shape, even when one compound
    // crossing contains several child pairs in the PhysJS visitor stream.
    type Crossing = { a: ColliderHandle; b: ColliderHandle; fraction: number; historical?: true };
    const hits = new Map<BodyHandle, Crossing[][]>();
    // The two native passes finalize non-bullets first. A bullet can then
    // collide with their corrected poses, never with another bullet.
    const tree = createDynamicTree<ColliderHandle>();
    function targetBounds(h: ColliderHandle, c: ColliderRecord) {
      // Compound and mesh queries cull disjoint child bounds before TOI.
      // Use conservative world bounds here to cover intermediate rotation.
      // Standalone convex shapes can stop in the entire tolerance band.
      if (refine && world.dims === 3 && !c.sensor) {
        const f = bindings?.get(h);
        if (f?.meshFace || f?.compound) return colliderAabb(world, c);
        if (c.shape.type !== 'triangle') return colliderAabb(world, c, 1.25 * slop);
      }
      return colliderAabb(world, c, slop);
    }
    const planes: ColliderHandle[] = [];
    const movingTargets: ColliderHandle[] = [];
    const edgePass: TriangleEdgePass = new Set();
    for (const [h, c] of world.colliders.byHandle) {
      if (!activeCollider(world, c) || (c.sensor && !sensors) || bullet(c.body)) continue;
      if (isHalfSpace(c.shape)) planes.push(h);
      else {
        tree.upsert(h, targetBounds(h, c));
        // Attached sensors are targets too, even though they never initiate a sweep.
        if (fast.has(c.body)) movingTargets.push(h);
      }
    }
    for (const bullets of [false, true]) {
      const outer = filterBounds && sweepTree?.sweepFilterIndex(bullets);
      for (const a of shapeOrder ?? starts.keys()) {
        const pose = starts.get(a)!;
        const ca = world.colliders.byHandle.get(a)!;
        const track = fast.get(ca.body);
        if (!track || !!bullet(ca.body) !== bullets) continue;
        const base = rigidMotion(ca.shape, pose, track.move, track.spin, track.start.position);
        const mover = track.rotation ? blendMotion(base, track.rotation) : base;
        // A planar projectile can enter the native tolerance band without
        // approaching the segment's expanded box as closely as the target.
        const band = refine && world.dims === 2 ? slop / 4 : 0;
        const candidates = tree.query(motionBounds(mover, band));
        // Proxy-only visits can invoke the callback and reserve a sensor
        // slot. Keep them out of the physical sweep and contact response.
        const physical = outer && new Set([...candidates, ...planes]);
        let visited: Set<ColliderHandle> | undefined;
        if (physical && filterBounds) {
          const end = sweepTree?.sourceBox(a, true) ?? compoundEventBounds(world, [a], 0);
          const targets = outer.query(union(filterBounds.get(a)!, end));
          visited = new Set(targets);
          for (const target of targets) {
            if (!physical.has(target)) candidates.push(target);
          }
        }
        // The sweep buffer keeps the first eight visitors in traversal order.
        if (rank) candidates.sort((a, b) => rank(a) - rank(b));
        const extent = parts.get(a)!;
        const endCenter = pointToWorld(track.end, pointToLocal(track.start, extent.center));
        const moving = {
          mover,
          extent,
          endCenter,
          margin,
          refine,
          planar: world.dims === 2,
          chainDistance: extents.get(ca.body)!.min * 0.25,
        };
        for (const group of targetShapes(
          [...candidates, ...planes],
          moving.planar ? undefined : bindings
        )) {
          // Native compound trees visit children independently of the
          // geometry array. Within a mesh or a height field the stored
          // triangles already follow query order. Keep older bindings
          // without tree ranks in their original compound traversal.
          if (refine && bindings && group.length > 1) {
            const first = bindings.get(group[0]!);
            if (!first?.compound || first.childOrder !== undefined)
              group.sort((a, b) => {
                const fa = bindings.get(a),
                  fb = bindings.get(b);
                return (
                  (fa?.childOrder ?? 0) - (fb?.childOrder ?? 0) ||
                  (fa?.triangleIndex ?? Number.MAX_SAFE_INTEGER) -
                    (fb?.triangleIndex ?? Number.MAX_SAFE_INTEGER)
                );
              });
          }
          let closest:
            (NonNullable<ReturnType<typeof boxImpact>> & { b: ColliderHandle }) | undefined;
          let sensor: ColliderHandle | undefined;
          let children: Crossing[] | undefined;
          let decision: boolean | undefined;
          for (const b of group) {
            const cb = world.colliders.byHandle.get(b)!;
            if (
              (cb.sensor && !sensors?.wantsSensor(a, b)) ||
              (!bullets && getBodyType(world, cb.body) !== 'static') ||
              !eligiblePair(world, ca, cb) ||
              (!cb.sensor && !groupsMatch(ca.solverGroups, cb.solverGroups))
            )
              continue;
            const parent = callbacks ? (sweepTree?.sweepOwner(b) ?? b) : b;
            if (callbacks) {
              // The conservative physical search can reach well outside
              // the two native endpoint boxes, especially for rotating bodies.
              if (!visited || visited.has(parent))
                decision ??= accepts({ colliderA: parent, colliderB: a });
              if (decision === false) continue;
              if (physical && !physical.has(b)) {
                // A padded-only miss returns the current sweep limit. It
                // reserves a slot before the final strict-fraction test.
                if (cb.sensor && callbacks.sensorSlots && decision) sensor = b;
                continue;
              }
            } else if (!accepts({ colliderA: a, colliderB: b })) continue;
            if (cb.sensor) {
              sensor = b;
              if (rank && group.length > 1 && bindings?.get(b)?.compound) children ??= [];
            }
            const other = rigidMotion(cb.shape, colliderPose(world, cb), [0, 0, 0]);
            const impact = boxImpact(
              moving,
              other,
              cb,
              children ? track.fraction : (closest?.hit.fraction ?? track.fraction),
              !!bindings?.get(b)?.compound,
              hints?.search(a, b, mover.shape, other.shape)
            );
            if (!impact) continue;
            const { hit } = impact;
            // Native chain CCD tests the launch side and approach above.
            // A ghost neighbour need not exist as a target in this world.
            // Reserve angular ownership for ordinary sweeps and manifolds.
            const chain = refine && cb.oneSided && cb.shape.type === 'segment2d';
            // Only a target can be a sensor here. It makes the mover skip internal-edge filtering.
            const sensorTarget = cb.sensor ? cb : undefined;
            if (
              !acceptSurfaceContact(
                contactFaces(world, ca, sensorTarget, undefined, undefined, edgePass),
                hit.proxyA,
                hit.near,
                true,
                sensorTarget,
                hit.proxyB
              ) ||
              (!chain &&
                !acceptSurfaceContact(
                  contactFaces(world, cb, undefined, undefined, undefined, edgePass),
                  hit.proxyB,
                  hit.near,
                  false,
                  undefined,
                  hit.proxyA
                ))
            )
              continue;
            // Keep true intermediate rotational impacts safe, including a
            // host veto, even if native endpoint culling would miss them.
            if (callbacks && decision === undefined)
              decision = accepts({ colliderA: parent, colliderB: a });
            if (decision === false) continue;
            if (children) {
              children.push({ a, b, fraction: hit.fraction });
              continue;
            }
            closest = { ...impact, b };
            if (hit.fraction === 0) break;
          }
          if (sensor !== undefined && (!callbacks || decision) && (closest || rank)) {
            // An ordered sensor TOI miss returns the search limit. It still
            // occupies one of eight slots until clipping after all sweeps.
            const list = hits.get(ca.body) ?? [];
            if (list.length < 8) {
              const miss =
                !closest &&
                !children?.length &&
                callbacks?.misses &&
                (bindings?.get(sensor)?.compound ||
                  world.colliders.byHandle.get(sensor)!.shape.type === 'triangle');
              if (miss) list.push([{ a, b: sensor, fraction: 0, historical: true }]);
              else
                list.push(
                  children ?? [
                    {
                      a,
                      b: closest?.b ?? sensor,
                      fraction: closest?.hit.fraction ?? track.fraction,
                    },
                  ]
                );
            }
            hits.set(ca.body, list);
            continue;
          }
          if (!closest) continue;
          const { hit, recoveryRadius, b } = closest;
          // The first accepted shape owns a tie at native float precision.
          if (rank && Math.fround(hit.fraction) >= Math.fround(track.fraction)) continue;
          if (preContinuous) {
            const witness = continuousImpact(world, a, b, hit, seconds, 0);
            const report =
              callbacks && witness.colliderA !== b
                ? {
                    ...witness,
                    colliderA: b,
                    colliderB: a,
                    bodyA: witness.bodyB,
                    bodyB: witness.bodyA,
                    normal: [-witness.normal[0], -witness.normal[1], -witness.normal[2]] as const,
                  }
                : witness;
            const candidate = recoveryRadius === undefined ? report : { ...report, recoveryRadius };
            if (!preContinuous(candidate)) continue;
          }
          track.fraction = hit.fraction;
        }
      }
      for (const [body, { start, end, move, fraction, rotation }] of fast) {
        if (!!bullet(body) !== bullets) continue;
        if (fraction === 1) {
          if (callbacks) sweepTree?.freeArrival(body);
          continue;
        }
        const slot = requireSlot(world.bodies, body);
        if (refine && world.dims === 2) {
          // Box2D 3.2.0 removes gravity for the unused frame time once,
          // after selecting the earliest accepted stop across all tips.
          // Forces, torques, damping and the integrated chord are unchanged.
          const { gravityScale, linearVelocity } = world.bodies.fields;
          const lost = (1 - fraction) * seconds * gravityScale[slot]!;
          const locks = world.locks?.get(body)?.translation;
          for (let k = 0; k < 2; k++) {
            if (locks?.[k] || !lost || !world.gravity[k]) continue;
            const i = slot * 3 + k;
            linearVelocity[i] = linearVelocity[i]! - lost * world.gravity[k]!;
          }
        }
        writeColumn(world.bodies, 'position', slot, add(start.position, scale(move, fraction)));
        writeColumn(
          world.bodies,
          'rotation',
          slot,
          rotation
            ? quaternionNormalize(quaternionMultiply(rotation.turn(fraction), [...start.rotation]))
            : quaternionSlerp([...start.rotation], [...end.rotation], fraction)
        );
        markQueryBodyDirty(world, body);
      }
      if (!bullets)
        for (const h of movingTargets) {
          const c = world.colliders.byHandle.get(h)!;
          if (fast.get(c.body)!.fraction < 1) tree.upsert(h, targetBounds(h, c));
        }
    }
    for (const [body, list] of hits) {
      const stop = fast.get(body)!.fraction;
      for (const group of list)
        for (const { a, b, fraction, historical } of group) {
          if (rank ? Math.fround(fraction) >= Math.fround(stop) : fraction >= stop) continue;
          if (historical) {
            const misses = callbacks!.misses!;
            const entries = misses.get(b) ?? [];
            entries.push(a);
            misses.set(b, entries);
          } else crossings.push([a, b]);
        }
    }
    return crossings;
  };
}
