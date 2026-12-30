/** Contact generation on the surviving boundary of a particle lattice. */
import {
  COLLISION_DEFAULTS,
  SOLVER_DEFAULTS,
  type Aabb,
  type BodyHandle,
  type ColliderHandle,
  type ColliderRecord,
  type InteractionGroups,
  type World,
} from '@danielsimonjr/physjs-core';
import { groupsMatch } from '../collision/broadphase';
import { createDynamicTree } from '../collision/dynamic-tree';
import { isHalfSpace } from '../collision/half-space';
import { manifoldPoints, proximity } from '../collision/narrowphase';
import { colliderPose } from '../collision/pose';
import { pointProxy, type Proxy } from '../collision/proxy';
import { motionBounds, rigidMotion, sample } from '../collision/rigid-sweep';
import { acceptSurfaceContact } from '../collision/surface-contact';
import { add, cross, dot, length, scale, sub, unit } from '../collision/vector';
import { wakeBody } from '../dynamics/sleep';
import { jointExcludes } from '../joints/joints';
import { groups } from '../world/colliders';
import { requireSlot, activeCollider } from '../world/handles';
import { fields, scalar } from './common';
import type { SoftBody } from './soft-body';
import { boundSkin, type SoftSkin } from './soft-binding';
import { facetNormal, interpolate, liveSkinElements, skinWeights } from './soft-skin';
import { nearest } from './soft-skin-query';

/** Input controls for contact with a soft surface. */
export interface SoftSurfaceContactOptions {
  /** Substitute an embedded collision mesh for the owning body's boundary. At most one per body. */
  readonly skins?: readonly SoftSkin[];
  /** Stand-off on either side of the particle surface, in metres. Default 0. */
  readonly radius?: number;
  /** Search ahead along the free motion during this step. Default true. */
  readonly sweep?: boolean;
  /** Soft-side material values, combined with the rigid collider's values. */
  readonly friction?: number;
  readonly restitution?: number;
  /** Override the corresponding particle masks for the boundary. */
  readonly collisionGroups?: InteractionGroups;
  readonly solverGroups?: InteractionGroups;
}

/** Point on a deformable surface. */
export interface SurfacePoint {
  /** Soft body index in the call, face index and particle indices before any end-of-step tears. */
  readonly body: number;
  /** Stable skin element ID, or index in the lattice surface or structural edges. */
  readonly face: number;
  /** When present, index into options.skins and coordinates on that element before host interpolation. */
  readonly skin?: number;
  readonly barycentric?: readonly number[];
  readonly nodes: readonly number[];
  readonly weights: readonly number[];
  readonly collider: ColliderHandle;
  readonly rigidBody: BodyHandle;
  /** World point on the particle surface and direction toward the rigid shape. */
  readonly point: readonly number[];
  readonly normal: readonly number[];
  /** Predicted time of impact divided by dt. Zero for initial contacts. */
  readonly fraction: number;
  /** Signed effective penetration at the sample, including both stand-offs. */
  readonly depth: number;
}

/** Surface point with contact information. */
export interface SoftSurfaceContact extends SurfacePoint {
  /** Applied to the rigid body, in N s. Each particle receives -weight times this impulse. */
  readonly impulse: readonly number[];
  readonly normalImpulse: number;
}

/** Validate and resolve the surface contact controls. */
export function surfaceOptions(
  bodies: readonly SoftBody[],
  value?: boolean | SoftSurfaceContactOptions
) {
  if (value === false || value === undefined) return;
  const options = value === true ? {} : value;
  fields('soft surface contacts', options, [
    'skins',
    'radius',
    'sweep',
    'friction',
    'restitution',
    'collisionGroups',
    'solverGroups',
  ]);
  const {
    radius = 0,
    sweep = true,
    friction,
    restitution,
    collisionGroups,
    solverGroups,
  } = options;
  scalar('radius', radius, 'nonNegative');
  if (typeof sweep !== 'boolean') throw new TypeError('expected boolean sweep');
  if (friction !== undefined) scalar('friction', friction, 'nonNegative');
  if (restitution !== undefined) scalar('restitution', restitution, 'unitInterval');
  if (collisionGroups !== undefined) groups('collisionGroups', collisionGroups);
  if (solverGroups !== undefined) groups('solverGroups', solverGroups);
  const meshes = new Map<SoftBody, { skin: SoftSkin; index: number }>();
  if (options.skins !== undefined) {
    if (!Array.isArray(options.skins)) throw new TypeError('expected an array of collision skins');
    for (const [index, skin] of options.skins.entries()) {
      if (!boundSkin(skin) || !bodies.includes(skin.body))
        throw new RangeError('collision skin must belong to a stepped soft body');
      if (meshes.has(skin.body)) throw new RangeError('duplicate collision skin for soft body');
      meshes.set(skin.body, { skin, index });
    }
  }
  return { ...options, radius, sweep, meshes };
}
/** Resolved controls when surface contact is active. */
export type SurfaceOptions = NonNullable<ReturnType<typeof surfaceOptions>>;

const { tolerance, maxIterations } = COLLISION_DEFAULTS;
type Motion = ReturnType<typeof rigidMotion>;

function facet(x: number[][], n: number[], planar: boolean): Proxy {
  if (x.length === 1) return pointProxy(x[0]!);
  const segment = x.length === 2;
  const support = (d: readonly number[]) => x.reduce((a, b) => (dot(a, d) >= dot(b, d) ? a : b));
  return {
    core: segment ? 'segment' : 'polytope',
    ends: segment ? [x[0]!, x[1]!] : undefined,
    radius: 0,
    center: scale(x.reduce(add), 1 / x.length),
    planar: planar ? x : undefined,
    planeNormal: segment ? undefined : n,
    support,
    feature(d) {
      const high = dot(support(d), d);
      return x.filter((p) => high - dot(p, d) <= tolerance);
    },
  };
}

function bounds(x: number[][], end: number[][], margin: number): Aabb {
  const all = [...x, ...end];
  const limit = (upper: boolean) =>
    [0, 1, 2].map((k) => {
      const coords = all.map((p) => p[k]!);
      return upper ? Math.max(...coords) + margin : Math.min(...coords) - margin;
    }) as [number, number, number];
  return { min: limit(false), max: limit(true) };
}

/** Advance by at most the time for any vertex and any support point of
 * the rotating shape to close the current separating plane. Each vertex
 * can move independently. A rotating plane uses the relative vertex
 * distance to its pivot instead of an unbounded shape radius. */
function crossing(
  x: number[][],
  moves: number[][],
  motion: Motion,
  skin: number,
  margin: number,
  planar: boolean
) {
  const relative = moves.map((v) => sub(v, motion.move));
  let arc = motion.angle * motion.radius;
  if (motion.angle && isHalfSpace(motion.shape)) {
    arc =
      motion.angle *
      Math.max(
        ...x.map((p, i) => {
          const r = sub(p, motion.pivot);
          return Math.max(length(r), length(add(r, relative[i]!)));
        })
      );
  }
  let fraction = 0;
  for (let i = 0; i < 2 * maxIterations; i++) {
    const vertices = fraction ? x.map((p, j) => add(p, scale(moves[j]!, fraction))) : x;
    const n =
      vertices.length === 1
        ? []
        : unit(vertices.length === 2 ? sub(vertices[1]!, vertices[0]!) : facetNormal(vertices, []));
    if (!n) return;
    const a = facet(vertices, n, planar);
    const { proxy: b, center } = sample(motion, fraction);
    const near = proximity(a, b);
    const gap = near.separation - skin;
    if (gap <= (fraction ? tolerance : Math.max(margin, tolerance)))
      return { fraction, vertices, n, a, b, near, center };
    const speed = arc + Math.max(...relative.map((v) => dot(v, near.normal)));
    if (speed <= 0 || gap > speed * (1 - fraction) + tolerance) return;
    const t = Math.min(1, fraction + gap / speed);
    if (t <= fraction) return;
    fraction = t;
  }
  return;
}

function eligible(
  s: SoftBody,
  nodes: readonly number[],
  c: ColliderRecord,
  options: SurfaceOptions
) {
  return nodes.every((i) => {
    const h = s.colliders[i];
    const p = h === undefined ? undefined : s.world.colliders.byHandle.get(h);
    const material = p ?? s.surfaceMaterial;
    return (
      !material?.sensor &&
      p?.enabled !== false &&
      groupsMatch(options.collisionGroups ?? material?.collisionGroups, c.collisionGroups) &&
      groupsMatch(options.solverGroups ?? material?.solverGroups, c.solverGroups) &&
      !jointExcludes(s.world, s.particles[i]!, c.body)
    );
  });
}

/** Query hit on a deformable surface. */
export interface SurfaceHit extends SurfacePoint {
  /** Moment arm in the predicted contact configuration. */
  readonly lever: number[];
  readonly speed: number;
}

function* boundary(s: SoftBody): Generator<[number, number[]]> {
  if (!s.edgeSurface) yield* s.surface.entries();
  else for (const [i, e] of s.edges.entries()) if (e.active && !e.bend) yield [i, [e.a, e.b]];
}

/** A half-space can stop different vertices at different times in a
 * deforming face. Its signed distance is affine over the entire facet. */
function* samples(
  start: number[][],
  moves: number[][],
  motion: Motion,
  skin: number,
  margin: number,
  planar: boolean
) {
  const plane = isHalfSpace(motion.shape);
  for (let i = 0; i < (plane ? start.length : 1); i++) {
    const hit = crossing(
      plane ? [start[i]!] : start,
      plane ? [moves[i]!] : moves,
      motion,
      skin,
      margin,
      planar
    );
    if (!hit) continue;
    const { a, b, near, n, vertices, center, fraction } = hit;
    // Plane tests sweep one vertex at a time, but a collapsed parent
    // element still has no contact surface at the sampled time.
    if (plane) {
      const x = fraction ? start.map((p, j) => add(p, scale(moves[j]!, fraction))) : start;
      if (!unit(x.length === 2 ? sub(x[1]!, x[0]!) : facetNormal(x, []))) continue;
    }
    const normal = near.normal;
    const limit = skin + (fraction ? tolerance : margin);
    for (const p of manifoldPoints(a, b, near, limit)) {
      const witness = add(p.position, scale(normal, p.depth / 2));
      const weights = plane
        ? start.map((_, j) => (j === i ? 1 : 0))
        : nearest(vertices, witness, n).b;
      const sum = weights.reduce((a, b) => a + b, 0);
      const point = [0, 0, 0];
      for (let k = 0; k < weights.length; k++) {
        weights[k] = weights[k]! / sum;
        const vertex = vertices[plane ? 0 : k]!;
        for (let j = 0; j < 3; j++) point[j] = point[j]! + weights[k]! * vertex[j]!;
      }
      const depth = p.depth + skin;
      const lever = sub(point, center);
      const travel = fraction
        ? dot(normal, add(motion.move, cross(motion.spin, lever))) -
          moves.reduce((value, v, i) => value + weights[i]! * dot(normal, v), 0)
        : 0;
      yield {
        hit,
        point,
        normal,
        fraction,
        weights,
        lever,
        travel,
        depth: Math.abs(depth) <= tolerance ? 0 : depth,
      };
    }
  }
}

/** Run after gravity and kinematic targets, before rigid warm starting. */
export function surfaceHits(
  world: World,
  bodies: readonly SoftBody[],
  particles: ReadonlySet<number>,
  dt: number,
  options: SurfaceOptions
): SurfaceHit[] {
  const hits: SurfaceHit[] = [];
  const tree = createDynamicTree<ColliderHandle>();
  const planes: ColliderHandle[] = [];
  const motions = new Map<ColliderHandle, Motion>();
  const margin = Math.max(
    tolerance,
    world.solver.options?.contactMargin ?? SOLVER_DEFAULTS.contactMargin
  );
  const step = options.sweep ? dt : 0;
  const { position, linearVelocity, angularVelocity } = world.bodies.fields;
  const read = (data: Float64Array, i: number) => Array.from(data.subarray(3 * i, 3 * i + 3));
  for (const [h, c] of world.colliders.byHandle) {
    const slot = requireSlot(world.bodies, c.body);
    if (particles.has(slot) || c.sensor || !activeCollider(world, c)) continue;
    const motion = rigidMotion(
      c.shape,
      colliderPose(world, c),
      scale(read(linearVelocity, slot), step),
      scale(read(angularVelocity, slot), step),
      read(position, slot)
    );
    motions.set(h, motion);
    if (isHalfSpace(c.shape)) planes.push(h);
    else tree.upsert(h, motionBounds(motion, c.contactSkin ?? 0));
  }
  if (!motions.size) return hits;
  for (const [body, s] of bodies.entries()) {
    const mesh = options.meshes.get(s);
    if (!mesh && !s.edgeSurface && !s.surface.length) continue;
    const shared = new Map<string, SurfaceHit[]>();
    const slots = s.particles.map((h) => requireSlot(world.bodies, h));
    // Sample after the world has staged external loads and target velocities.
    // Interpolate at solver precision, including the world-space Z padding in 2D.
    const bind = (data: number[][]) =>
      mesh
        ? mesh.skin.vertices.map((v) => interpolate(data, v.particles, v.weights, [0, 0, 0]))
        : data;
    const x = bind(slots.map((i) => read(position, i)));
    const move = bind(slots.map((i) => scale(read(linearVelocity, i), step)));
    const end = x.map((p, i) => add(p, move[i]!));
    const facets = mesh ? liveSkinElements(mesh.skin) : boundary(s);
    for (const [face, vertices] of facets) {
      const start = vertices.map((i) => x[i]!);
      const moves = vertices.map((i) => move[i]!);
      const box = bounds(
        start,
        vertices.map((i) => end[i]!),
        options.radius + margin
      );
      const candidates = tree.query(box);
      if (planes.length) candidates.push(...planes);
      if (!candidates.length) continue;
      const support = mesh
        ? [...new Set(vertices.flatMap((i) => mesh.skin.vertices[i]!.particles))]
        : vertices;
      for (const collider of candidates) {
        const c = world.colliders.byHandle.get(collider)!;
        if (!eligible(s, support, c, options)) continue;
        const skin = options.radius + (c.contactSkin ?? 0);
        for (const sample of samples(
          start,
          moves,
          motions.get(collider)!,
          skin,
          margin,
          world.dims === 2
        )) {
          const { hit, point, normal, weights, travel } = sample;
          if (!acceptSurfaceContact(c, hit.b, hit.near, false)) continue;
          const binding = mesh ? skinWeights(mesh.skin, vertices, weights) : undefined;
          const record = {
            body,
            face,
            ...(mesh && { skin: mesh.index, barycentric: weights }),
            nodes: binding?.particles ?? [...vertices],
            weights: binding?.weights ?? weights,
            collider,
            rigidBody: c.body,
            point,
            normal,
            fraction: sample.fraction,
            depth: sample.depth,
            lever: sample.lever,
            speed: travel / dt,
          };
          // An edge or vertex shared by several faces has only one reaction.
          const active = vertices.filter((_, i) => weights[i]! > tolerance);
          if (active.length < vertices.length) {
            // Display seams can duplicate mesh vertices while representing
            // the same physical point. Match on positive particle supports.
            const support = binding
              ? binding.particles.filter((_, i) => binding.weights[i]! > tolerance)
              : active;
            const key = collider + ':' + support.sort((i, j) => i - j).join(',');
            const prior = shared.get(key) ?? [];
            if (
              prior.some(
                (p) =>
                  length(sub(p.point, point)) <= tolerance && dot(p.normal, normal) > 1 - tolerance
              )
            )
              continue;
            prior.push(record);
            shared.set(key, prior);
          }
          hits.push(record);
          wakeBody(world, c.body);
        }
      }
    }
  }
  return hits;
}
