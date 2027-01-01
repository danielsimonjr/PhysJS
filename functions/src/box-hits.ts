/** End-of-frame hit reports for ordered Box replay. The regular PhysJS
 * queue remains in collider order at the detection position. */
import type { BodyHandle, ColliderHandle, ColliderRecord, World } from '@danielsimonjr/physjs-core';
import type { BoxContactEvents } from './box-contact-events';
import type { BoxShapeFilter } from './box-filters';
import type { BoxSurface } from './box-material';
import { add, scale, sub, type Vec } from './collision/vector';
import { pairKey, type SolverBatch } from './dynamics/solver';
import { getBodyType } from './world/bodies';

export interface BoxContactEndpoints {
  readonly colliderA: ColliderHandle;
  readonly colliderB: ColliderHandle;
  readonly bodyA: BodyHandle;
  readonly bodyB: BodyHandle;
  readonly shapeIdA?: bigint;
  readonly shapeIdB?: bigint;
}

/** A subscribed impact in Box endpoint order. A contact slot can be reused. */
export interface BoxHitEvent extends BoxContactEndpoints {
  readonly frame: number;
  /** Zero-based broadphase slot when allocated. This is not a durable contact ID. */
  readonly contactSlot?: number;
  /** Box3D material IDs at the selected manifold point. */
  readonly userMaterialIdA?: bigint;
  readonly userMaterialIdB?: bigint;
  /** World position reconstructed from the final centers and the original anchors. */
  readonly point: readonly [number, number, number];
  /** Direction from A to B at detection. */
  readonly normal: readonly [number, number, number];
  /** Initial approach along the normal in m/s. */
  readonly approachSpeed: number;
}

// Shape registration determines which endpoint supplies the reference geometry.
function priority(c: ColliderRecord, filter?: BoxShapeFilter) {
  if (filter?.compound) return 5;
  switch (c.shape.type) {
    case 'segment':
    case 'segment2d':
    case 'triangle':
      return 4;
    case 'capsule':
    case 'capsule2d':
      return 2;
    case 'circle':
    case 'sphere':
      return 1;
    default:
      return 3;
  }
}

export function boxContactEndpoints(
  world: World,
  filters: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
  x: ColliderHandle,
  y: ColliderHandle,
  reversed: boolean
): BoxContactEndpoints {
  const spatial = world.dims === 3;
  const a = world.colliders.byHandle.get(x)!,
    b = world.colliders.byHandle.get(y)!;
  const f = filters.get(x),
    g = filters.get(y);
  const rank = priority(a, f) - priority(b, g);
  // Planar candidate pairs are sorted by native shape index. Equal
  // spatial types retain the target chosen when the proxy pair formed.
  const swap =
    rank !== 0
      ? rank < 0
      : spatial
        ? reversed
        : f?.shapeId !== undefined && g?.shapeId !== undefined && f.shapeId > g.shapeId;
  const [colliderA, colliderB] = swap ? [y, x] : [x, y];
  const bodyA = swap ? b.body : a.body,
    bodyB = swap ? a.body : b.body;
  const shapeIdA = filters.get(colliderA)?.shapeId,
    shapeIdB = filters.get(colliderB)?.shapeId;
  return {
    colliderA,
    colliderB,
    bodyA,
    bodyB,
    ...(shapeIdA !== undefined && { shapeIdA }),
    ...(shapeIdB !== undefined && { shapeIdB }),
  };
}

type Sample = SolverBatch['points'][number];
const triple = (v: Vec): [number, number, number] => [v[0]!, v[1]!, v[2]!];

export class BoxHits {
  readonly events: BoxHitEvent[] = [];
  contacts?: BoxContactEvents;
  private readonly candidates = new Map<Vec, Sample>();
  private readonly confirmed = new Set<Vec>();
  private first = true;
  constructor(
    private readonly world: World,
    private readonly filters: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
    private readonly surfaces: ReadonlyMap<ColliderHandle, BoxSurface>
  ) {}

  // Retain first-pass coordinates even for points initially separated by a
  // small gap. A later impulse in any pass confirms the proposed impact.
  record(points: SolverBatch['points']) {
    const byHandle = this.world.colliders.byHandle;
    for (const p of points) {
      if (this.first) {
        const a = byHandle.get(p.contact.colliderA)!,
          b = byHandle.get(p.contact.colliderB)!;
        const threshold = Math.min(
          a.hitSpeedThreshold ?? Infinity,
          b.hitSpeedThreshold ?? Infinity
        );
        if (p.approachSpeed > threshold) this.candidates.set(p.position, p);
      }
      if (p.normal.impulse > 0 && this.candidates.has(p.position)) this.confirmed.add(p.position);
    }
    this.first = false;
  }

  finish(frame: number) {
    const { world } = this;
    const spatial = world.dims === 3;
    const graph = world.solver.box3D ?? world.solver.box2D;
    const best = new Map<string, Sample>();
    for (const p of this.candidates.values()) {
      if (!this.confirmed.has(p.position)) continue;
      const key = this.contacts?.key(p.contact) ?? pairKey(p.contact);
      const prior = best.get(key);
      if (!prior || p.approachSpeed > prior.approachSpeed) best.set(key, p);
    }
    if (best.size) {
      const slots = new Map(graph?.allocated?.pairs.map((p) => [pairKey(p), p]));
      const hits: BoxHitEvent[] = [];
      for (const [key, p] of best) {
        const pair = slots.get(key);
        const { colliderA: x, colliderB: y } = p.contact;
        const endpoints = boxContactEndpoints(world, this.filters, x, y, !!pair?.reversed);
        const { colliderA, colliderB, bodyA, bodyB } = endpoints;
        const swap = x !== colliderA;
        const userMaterialIdA = spatial ? this.surfaces.get(colliderA)?.userMaterialId : undefined;
        const userMaterialIdB = spatial ? this.surfaces.get(colliderB)?.userMaterialId : undefined;
        const anchor = (side: 'a' | 'b') => {
          const { slot, position } = p.normal[side];
          const centers = world.bodies.fields.position;
          const center = Array.from(centers.subarray(3 * slot, 3 * slot + 3));
          return add(center, p.arms?.[side] ?? sub(p.position, position));
        };
        // In 2D prefer the static anchor. Otherwise the point follows native
        // A, even when both bodies translate. 3D averages both moved anchors.
        const useB =
          !spatial &&
          getBodyType(world, bodyA) !== 'static' &&
          getBodyType(world, bodyB) === 'static';
        const reference = useB !== swap ? 'b' : 'a';
        const point = spatial ? scale(add(anchor('a'), anchor('b')), 0.5) : anchor(reference);
        hits.push({
          frame,
          ...(pair?.slot !== undefined && { contactSlot: pair.slot }),
          ...endpoints,
          ...(userMaterialIdA !== undefined && { userMaterialIdA }),
          ...(userMaterialIdB !== undefined && { userMaterialIdB }),
          point: triple(point),
          normal: triple(scale(p.normal.linear, swap ? -1 : 1)),
          approachSpeed: p.approachSpeed,
        });
      }
      hits.sort((a, b) => (a.contactSlot ?? Infinity) - (b.contactSlot ?? Infinity));
      for (const hit of hits) this.events.push(hit);
    }
    this.first = true;
    this.confirmed.clear();
    this.candidates.clear();
  }
}
