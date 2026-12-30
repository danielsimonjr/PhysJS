/** Recorded world controls, including shape-dependent explosion impulses. */
import { convexHull3D, quaternionRotate } from '@danielsimonjr/mathts-functions';
import type { ColliderHandle, ColliderRecord, World } from '@danielsimonjr/physjs-core';
import { getBoxBodyPose, type BoxMass } from './box-mass';
import { ordinary, type BoxShapeFilter } from './box-filters';
import type { Payload } from './box-recording';
import { resetBroadphaseTree } from './collision/broadphase';
import { colliderProxy } from './collision/contacts';
import { proximity } from './collision/narrowphase';
import { bodyPose, directionToLocal, directionToWorld } from './collision/pose';
import { pointProxy, type Proxy } from './collision/proxy';
import { cross, dot, length, neg, scale, sub } from './collision/vector';
import { lateLocks, ordered, pendingTorque, spatial } from './dynamics/box-settings';
import type { StepHooks } from './dynamics/solver';
import { getBodyType } from './world/bodies';
import { activeCollider } from './world/handles';

/** Speed limits and solver controls for a Box world. */
export interface BoxWorldSettings {
  maxLinearSpeed: number;
  contactHertz: number;
  contactDampingRatio: number;
  contactSpeed: number;
  restitutionIterations?: number | undefined;
  restitutionPropagation?: boolean | undefined;
  speculative?: boolean | undefined;
}

function projected(world: World, c: ColliderRecord, p: Proxy, n: number[]) {
  if (world.dims === 2) {
    const transverse = [-n[1]!, n[0]!, 0];
    const span = sub(p.support(transverse), p.support(neg(transverse)));
    return dot(span, transverse) + 2 * p.radius;
  }
  if (p.ends) {
    const axis = sub(p.ends[0], p.ends[1]);
    return Math.PI * p.radius ** 2 + 2 * p.radius * length(cross(axis, n));
  }
  if (c.shape.type === 'convexPolyhedron') {
    const points = c.shape.vertices.map((v) => Array.from(v));
    const d = directionToLocal(p.pose!, n);
    // Integrating absolute projected face area counts both sides of a closed hull.
    let area = 0;
    for (const [i, j, k] of convexHull3D(points))
      area += Math.abs(dot(d, cross(sub(points[j]!, points[i]!), sub(points[k]!, points[i]!)))) / 4;
    return area;
  }
  return 0;
}

function explode(
  world: World,
  r: Payload,
  scales: ReadonlyMap<bigint, number>,
  parts: ReadonlyMap<bigint, ColliderHandle[]>,
  masses: BoxMass,
  filters: ReadonlyMap<ColliderHandle, BoxShapeFilter>
) {
  const maskBits = r.id();
  const origin = r.vec();
  if (world.dims === 2) origin.push(0);
  const radius = r.number(),
    falloff = r.number(),
    intensity = r.number();
  if (radius < 0 || falloff < 0) throw new RangeError('invalid explosion radii');
  const target = pointProxy(origin);
  const weights = new Map<ColliderHandle, number>();
  for (const [id, weight] of scales) for (const h of parts.get(id) ?? []) weights.set(h, weight);
  for (const [handle, c] of world.colliders.byHandle) {
    const weight = weights.get(handle) ?? 1;
    if (
      !weight ||
      !(maskBits & (filters.get(handle)?.categoryBits ?? ordinary(c).categoryBits)) ||
      !activeCollider(world, c) ||
      getBodyType(world, c.body) !== 'dynamic'
    )
      continue;
    const p = colliderProxy(world, c);
    const hit = proximity(p, target);
    if (hit.separation > radius + falloff) continue;
    const contact = hit.separation > 0 ? hit.pointA : p.center;
    const offset = sub(contact, origin);
    const distance = length(offset);
    const direction =
      distance > 10 * 2 ** -23
        ? scale(offset, 1 / distance)
        : world.dims === 3
          ? quaternionRotate(getBoxBodyPose(world, c.body, masses.frames).rotation, [1, 0, 0])
          : directionToWorld(bodyPose(world, c.body), [1, 0, 0]);
    const attenuation =
      hit.separation <= radius ? 1 : (radius + falloff - hit.separation) / falloff;
    const magnitude = intensity * projected(world, c, p, direction) * attenuation * weight;
    masses.inertia.impulse(
      c.body,
      scale(direction, magnitude).slice(0, world.dims),
      contact.slice(0, world.dims)
    );
  }
}

/** Manage world settings and body scales during replay. */
export class BoxWorldControl {
  readonly settings: BoxWorldSettings;
  readonly scales: Map<bigint, number>;
  private tuned: boolean;

  constructor(
    private readonly world: World,
    private readonly parts: Map<bigint, ColliderHandle[]>,
    private readonly masses: BoxMass,
    private readonly filters: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
    config?: Readonly<BoxWorldSettings>,
    scales?: ReadonlyMap<bigint, number>
  ) {
    this.scales = new Map(scales);
    for (const [id, scale] of this.scales)
      if (!parts.has(id) || world.dims !== 3 || !Number.isFinite(scale))
        throw new RangeError('invalid explosion scale binding');
    const planar = world.dims === 2;
    const settings: BoxWorldSettings = (this.settings = {
      maxLinearSpeed: config?.maxLinearSpeed ?? 400,
      contactSpeed: config?.contactSpeed ?? 3,
      contactHertz: config?.contactHertz ?? 30,
      contactDampingRatio: config?.contactDampingRatio ?? 10,
      ...(planar
        ? {
            restitutionIterations: config?.restitutionIterations ?? 2,
            restitutionPropagation: config?.restitutionPropagation ?? false,
          }
        : { speculative: config?.speculative ?? true }),
    });
    // Retain conventional PhysJS response for legacy recordings with no tuning request.
    this.tuned =
      settings.contactSpeed !== 3 ||
      settings.contactHertz !== 30 ||
      settings.contactDampingRatio !== 10 ||
      (planar && (settings.restitutionIterations !== 2 || !!settings.restitutionPropagation));
  }

  hooks(applyDefaults = false, passes?: number, deferLocks = false): StepHooks {
    const s = this.settings;
    return {
      maxLinearSpeed: s.maxLinearSpeed,
      ...((this.tuned || applyDefaults || passes !== undefined) && {
        contactResponse: {
          ...(passes !== undefined && {
            [ordered]: passes,
            ...(deferLocks && { [lateLocks]: true as const }),
            ...(passes > 1 &&
              this.masses.inertia.pending.size && {
                [pendingTorque]: (world: World, h: number) =>
                  this.masses.inertia.beforeSubstep(world, h, true),
              }),
            ...(this.world.dims === 3 && { [spatial]: passes }),
          }),
          frictionAfterMotion: true,
          hertz: s.contactHertz,
          dampingRatio: s.contactDampingRatio,
          maxSpeed: s.contactSpeed,
          restitutionIterations: s.restitutionIterations ?? 1,
          propagate: s.restitutionPropagation ?? false,
        },
      }),
    };
  }

  command(op: number, r: Payload) {
    const s = this.settings;
    if (op === 0x07) explode(this.world, r, this.scales, this.parts, this.masses, this.filters);
    else if (op === 0x08) {
      s.contactHertz = Math.max(0, r.number());
      s.contactDampingRatio = Math.max(0, r.number());
      s.contactSpeed = Math.max(0, r.number());
      this.tuned = true;
    } else if (op === 0x0a) {
      s.maxLinearSpeed = r.number();
      if (!(s.maxLinearSpeed > 0)) throw new RangeError('invalid maximum linear speed');
    } else if (op === 0x0c) resetBroadphaseTree(this.world);
    else if (op === 0x0d && this.world.dims === 3) {
      // Box3D 0.1.0 stores this switch but never consults it during contact generation.
      s.speculative = r.flag();
    } else if (op === 0x0d && this.world.dims === 2) {
      s.restitutionIterations = Math.min(63, Math.max(0, r.int()));
      this.tuned = true;
    } else if (op === 0x0e && this.world.dims === 2) {
      s.restitutionPropagation = r.flag();
      this.tuned = true;
    } else throw new RangeError('unsupported world command');
  }
}
