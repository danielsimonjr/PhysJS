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
import { contactFaces, acceptSurfaceContact } from '../collision/surface-contact';
import type { TriangleEdgePass } from '../collision/triangle-edges';
import { add, cross, dot, length, scale, sub, unit } from '../collision/vector';
import { wakeBody } from '../dynamics/sleep';
import { jointExcludes } from '../joints/joints';
import { groups } from '../world/colliders';
import { requireSlot, activeCollider } from '../world/handles';
import { fields, scalar } from './common';
import type { SoftBody } from './soft-body';
import { softClusterMeshes, type SoftCluster, type SoftClusterMesh } from './soft-cluster';
import { boundSkin, type SoftSkin } from './soft-binding';
import { facetNormal, interpolate, liveSkinElements, skinWeights } from './soft-skin';
import { nearest } from './soft-skin-query';

/** Controls for overlap correction and self contact during recovery. */
export interface SoftRecoveryOptions {
  /** Use coupled pressure on closed surfaces. Disable to keep only
   * feature contacts and self-contact filtering. Default true. */
  readonly overlapConstraints?: boolean;
  /** Allow two disconnected regions of the same soft body to recover.
   * Requires selfContacts and nonadjacent supports. Default true. */
  readonly overlapSelfRegions?: boolean;
  /** Include both surface radii or a surface radius and rigid contact skin in patch pressure. Default false. */
  readonly overlapSkinVolume?: boolean;
  /** Fraction of the summed radii left at rest. Default 0. */
  readonly overlapKeptDepth?: number;
  /** Extra sampling distance in metres for a skin patch. Default 0.02. */
  readonly overlapPredictionDistance?: number;
  /** Split the pressure on a closed soft pair into local constraints. */
  readonly overlapMultiVolume?: boolean;
  /** Number of bins along each tangent axis. Default 3. */
  readonly overlapSplit?: number;
  /** Closed soft pairs only. Rapier modes distribute a clipped patch to its
   * vertices and can impart a net impulse. Default balanced. */
  readonly pairResponse?: 'balanced' | 'rapier-normal' | 'rapier-gradient';
  /** Patch response for half-spaces, balls, capsules, cylinders, cones and convex polytopes. Default balanced. */
  readonly rigidResponse?: 'balanced' | 'rapier-normal' | 'rapier-gradient';
  /** Handle local contact rows that oppose a rigid pressure patch. The
   * default suppresses those rows. Balanced recovery is unaffected. */
  readonly patchConstraints?: 'keep' | 'stand-down' | 'along-normal';
  /** Scale pace for the pressure bias in keep mode. Default 1. */
  readonly overlapConstraintPace?: number;
  /** Override the patch bias cap in m/s. Defaults to pace times
   * overlapConstraintPace in keep mode and 3 in the other modes. */
  readonly maxPatchSpeed?: number;
  /** Also recover against supported solid rigid colliders. Default true. */
  readonly rigid?: boolean;
  /** Maximum target separation speed (m/s) for an overlap. Default 0.5. */
  readonly pace?: number;
  /** Fraction of linearized intrusion to correct per step in (0, 1]. Default 0.2. */
  readonly correction?: number;
  /** Suppress self contact on crossed facets and inverted cells. Default true. */
  readonly selfStandDown?: boolean;
}

function recoveryOptions(value?: boolean | SoftRecoveryOptions) {
  if (value === false || value === undefined) return;
  const options = value === true ? {} : value;
  fields('soft recovery', options, [
    'pace',
    'correction',
    'selfStandDown',
    'rigid',
    'overlapConstraints',
    'overlapSelfRegions',
    'overlapSkinVolume',
    'overlapKeptDepth',
    'overlapPredictionDistance',
    'overlapMultiVolume',
    'overlapSplit',
    'pairResponse',
    'rigidResponse',
    'maxPatchSpeed',
    'patchConstraints',
    'overlapConstraintPace',
  ]);
  const { pace = 0.5, correction = 0.2, selfStandDown = true, rigid = true } = options;
  const {
    overlapConstraints = true,
    overlapSelfRegions = true,
    overlapSkinVolume = false,
    overlapKeptDepth = 0,
    overlapPredictionDistance = 0.02,
  } = options;
  if (typeof overlapConstraints !== 'boolean')
    throw new TypeError('expected boolean overlapConstraints');
  if (typeof overlapSelfRegions !== 'boolean')
    throw new TypeError('expected boolean overlapSelfRegions');
  if (typeof overlapSkinVolume !== 'boolean')
    throw new TypeError('expected boolean overlapSkinVolume');
  scalar('overlapKeptDepth', overlapKeptDepth, 'nonNegative');
  if (overlapKeptDepth > 1) throw new RangeError('overlapKeptDepth cannot exceed one');
  scalar('overlapPredictionDistance', overlapPredictionDistance, 'nonNegative');
  const { overlapMultiVolume = false, overlapSplit = 3 } = options;
  if (typeof overlapMultiVolume !== 'boolean')
    throw new TypeError('expected boolean overlapMultiVolume');
  if (!Number.isSafeInteger(overlapSplit) || overlapSplit < 1 || overlapSplit > 65535)
    throw new RangeError('overlapSplit must be an integer from 1 to 65535');
  const { patchConstraints = 'stand-down', overlapConstraintPace = 1 } = options;
  if (
    patchConstraints !== 'keep' &&
    patchConstraints !== 'stand-down' &&
    patchConstraints !== 'along-normal'
  )
    throw new RangeError('unknown patch constraint policy');
  scalar('overlapConstraintPace', overlapConstraintPace, 'nonNegative');
  scalar('pace', pace);
  const {
    pairResponse = 'balanced',
    rigidResponse = 'balanced',
    maxPatchSpeed = patchConstraints === 'keep' ? pace * overlapConstraintPace : 3,
  } = options;
  if (
    pairResponse !== 'balanced' &&
    pairResponse !== 'rapier-normal' &&
    pairResponse !== 'rapier-gradient'
  )
    throw new RangeError('unknown soft pair response');
  if (
    rigidResponse !== 'balanced' &&
    rigidResponse !== 'rapier-normal' &&
    rigidResponse !== 'rapier-gradient'
  )
    throw new RangeError('unknown rigid patch response');
  scalar('maxPatchSpeed', maxPatchSpeed, 'nonNegative');
  scalar('correction', correction);
  if (correction > 1) throw new RangeError('correction cannot exceed one');
  if (typeof selfStandDown !== 'boolean') throw new TypeError('expected boolean selfStandDown');
  if (typeof rigid !== 'boolean') throw new TypeError('expected boolean rigid');
  return {
    pace,
    correction,
    selfStandDown,
    rigid,
    pairResponse,
    overlapConstraints,
    overlapSelfRegions,
    overlapSkinVolume,
    overlapKeptDepth,
    overlapPredictionDistance,
    overlapMultiVolume,
    overlapSplit,
    rigidResponse,
    maxPatchSpeed,
    patchConstraints,
    overlapConstraintPace,
  };
}

/** Input controls for contact with a soft surface. */
export interface SoftSurfaceContactOptions {
  /** Activate automatic recovery of overlapping convex shells. Implies deformable. */
  readonly recovery?: boolean | SoftRecoveryOptions;
  /** Also couple pairs of deformable faces. Within one lattice requires selfContacts. */
  readonly deformable?: boolean;
  /** Substitute an embedded collision mesh for the owning body's boundary. At most one per body. */
  readonly skins?: readonly SoftSkin[];
  /** Use the enabled collision meshes of these clusters on their respective bodies. */
  readonly clusters?: readonly SoftCluster[];
  /** Keep each clustered body's lattice boundary alongside the cluster meshes. Default false. */
  readonly includeBoundary?: boolean;
  /** Stand-off on either side of the particle surface, in metres. Default 0. */
  readonly radius?: number;
  /** Search ahead along the free motion during this step. Default true. */
  readonly sweep?: boolean;
  /** Override the material on each deformable side before combining the two materials. */
  readonly friction?: number;
  readonly restitution?: number;
  /** Override the corresponding particle masks for the boundary. */
  readonly collisionGroups?: InteractionGroups;
  readonly solverGroups?: InteractionGroups;
}

/** Body, face and particle coordinates of a point on a soft surface. */
export interface SoftSurfaceLocation {
  /** Soft body index in the call, face index and particle indices before any end-of-step tears. */
  readonly body: number;
  /** Stable skin element ID, or index in the lattice surface or structural edges. */
  readonly face: number;
  /** When present, index into options.skins and coordinates on that element before host interpolation. */
  readonly skin?: number;
  /** Index in options.clusters and stable mesh slot, for a cluster contact. */
  readonly cluster?: number;
  readonly mesh?: number;
  readonly barycentric?: readonly number[];
  readonly nodes: readonly number[];
  readonly weights: readonly number[];
  /** World point on the particle surface. */
  readonly point: readonly number[];
}

/** Point on a deformable surface. */
export interface SurfacePoint extends SoftSurfaceLocation {
  readonly collider: ColliderHandle;
  readonly rigidBody: BodyHandle;
  /** Direction toward the rigid shape. */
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

interface SurfaceMesh {
  skin: SoftSkin;
  index?: number;
  cluster?: number;
  collider?: SoftClusterMesh;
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
    'clusters',
    'includeBoundary',
    'deformable',
    'recovery',
    'radius',
    'sweep',
    'friction',
    'restitution',
    'collisionGroups',
    'solverGroups',
  ]);
  const recovery = recoveryOptions(options.recovery);
  const {
    deformable = recovery !== undefined,
    radius = 0,
    sweep = true,
    friction,
    restitution,
    collisionGroups,
    solverGroups,
  } = options;
  scalar('radius', radius, 'nonNegative');
  if (typeof deformable !== 'boolean') throw new TypeError('expected boolean deformable');
  if (recovery && !deformable) throw new RangeError('recovery requires deformable contacts');
  if (deformable && !Number.isFinite(2 * radius))
    throw new RangeError('invalid combined surface radius');
  if (typeof sweep !== 'boolean') throw new TypeError('expected boolean sweep');
  if (friction !== undefined) scalar('friction', friction, 'nonNegative');
  if (restitution !== undefined) scalar('restitution', restitution, 'unitInterval');
  if (collisionGroups !== undefined) groups('collisionGroups', collisionGroups);
  if (solverGroups !== undefined) groups('solverGroups', solverGroups);
  if (options.includeBoundary !== undefined && typeof options.includeBoundary !== 'boolean')
    throw new TypeError('expected boolean includeBoundary');
  const meshes = new Map<SoftBody, (SurfaceMesh | undefined)[]>();
  if (options.skins !== undefined) {
    if (!Array.isArray(options.skins)) throw new TypeError('expected an array of collision skins');
    for (const [index, skin] of options.skins.entries()) {
      if (!boundSkin(skin) || !bodies.includes(skin.body))
        throw new RangeError('collision skin must belong to a stepped soft body');
      if (meshes.has(skin.body)) throw new RangeError('duplicate collision skin for soft body');
      meshes.set(skin.body, [{ skin, index }]);
    }
  }
  const clusterSets: (readonly (SoftClusterMesh | null)[])[] = [];
  const selfBodies = new Set(bodies.filter((s) => s.selfContacts));
  if (options.clusters !== undefined) {
    if (!Array.isArray(options.clusters)) throw new TypeError('expected collision clusters');
    const seen = new Set<SoftCluster>();
    for (const [index, cluster] of options.clusters.entries()) {
      const list = softClusterMeshes(cluster);
      if (!bodies.includes(cluster.body))
        throw new RangeError('cluster must belong to a stepped soft body');
      if (seen.has(cluster)) throw new RangeError('duplicate collision cluster');
      seen.add(cluster);
      clusterSets.push(list);
      // The optional ordinary skin already stands in for the lattice.
      const selected = meshes.get(cluster.body) ?? (options.includeBoundary ? [undefined] : []);
      for (const collider of list)
        if (collider?.enabled) {
          if (selected.some((m) => m?.skin === collider.skin))
            throw new RangeError('duplicate cluster collision skin');
          selected.push({ cluster: index, collider, skin: collider.skin });
          if (collider.selfContacts) selfBodies.add(cluster.body);
        }
      meshes.set(cluster.body, selected);
    }
  }
  return { ...options, recovery, deformable, radius, sweep, meshes, clusterSets, selfBodies };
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

/** Check the support particles of a facet against a rigid collider. */
export function eligibleSurface(f: MovingFacet, c: ColliderRecord) {
  const { s, support } = f;
  return support.every((i) => {
    const h = s.colliders[i];
    const p = h === undefined ? undefined : s.world.colliders.byHandle.get(h);
    const material = p ?? s.surfaceMaterial;
    return (
      !material?.sensor &&
      p?.enabled !== false &&
      groupsMatch(f.collisionGroups ?? material?.collisionGroups, c.collisionGroups) &&
      groupsMatch(f.solverGroups ?? material?.solverGroups, c.solverGroups) &&
      !jointExcludes(s.world, s.particles[i]!, c.body)
    );
  });
}

/** Query hit on a deformable surface. */
export interface SurfaceHit extends SurfacePoint {
  /** Only constrain approach after the patch corrects penetration. */
  readonly velocityOnly?: boolean;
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
  planar: boolean,
  approach?: number[],
  policy?: SoftRecoveryOptions['patchConstraints']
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
    if (approach && (fraction || near.separation > skin + tolerance)) continue;
    // The witness is measured along the collision normal. The velocity
    // constraint can have its own direction at that same material point.
    const projection = approach ? dot(near.normal, approach) : 1;
    const opposed = projection < -tolerance;
    if (opposed && policy === 'stand-down') continue;
    if (planar && Math.abs(projection) <= tolerance) continue;
    const normal = approach && opposed && policy === 'along-normal' ? approach : near.normal;
    const limit = skin + (fraction ? tolerance : margin);
    for (const p of manifoldPoints(a, b, near, limit)) {
      // A disk touching the interior of a planar segment constrains
      // both ends against the supporting line of its tangent.
      if (approach && motion.shape.type === 'circle' && !fraction && p.depth > 0) {
        const edge = unit(sub(start[1]!, start[0]!));
        if (!edge || Math.abs(dot(edge, normal)) > tolerance) continue;
        for (const [j, point] of start.entries()) {
          yield {
            hit,
            point,
            normal,
            fraction,
            weights: j === 0 ? [1, 0] : [0, 1],
            lever: sub(point, center),
            travel: 0,
            depth: p.depth + skin,
          };
        }
        continue;
      }
      const witness = add(p.position, scale(near.normal, p.depth / 2));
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

/** One active lattice or embedded element in the free motion of this step. */
export function* movingFacets(
  world: World,
  bodies: readonly SoftBody[],
  dt: number,
  options: SurfaceOptions
): Generator<MovingFacet> {
  const margin = Math.max(
    tolerance,
    world.solver.options?.contactMargin ?? SOLVER_DEFAULTS.contactMargin
  );
  const step = options.sweep ? dt : 0;
  const { position, linearVelocity } = world.bodies.fields;
  const read = (data: Float64Array, i: number) => Array.from(data.subarray(3 * i, 3 * i + 3));
  for (const [body, s] of bodies.entries()) {
    if (world.bodies.disabled?.has(s.particles[0]!)) continue;
    const selected = options.meshes.get(s);
    if (!selected && !s.edgeSurface && !s.surface.length) continue;
    const slots = s.particles.map((h) => requireSlot(world.bodies, h));
    // Sample after the world has staged external loads and target velocities.
    // Interpolate at solver precision, including the world-space Z padding in 2D.
    const positions = slots.map((i) => read(position, i));
    const motion = slots.map((i) => scale(read(linearVelocity, i), step));
    for (const mesh of selected ?? [undefined]) {
      const radius = mesh?.collider?.radius ?? options.radius;
      const selfContacts = mesh?.collider?.selfContacts ?? s.selfContacts;
      const collisionGroups = options.collisionGroups ?? mesh?.collider?.collisionGroups;
      const solverGroups = options.solverGroups ?? mesh?.collider?.solverGroups;
      const bind = (data: number[][]) =>
        mesh
          ? mesh.skin.vertices.map((v) => interpolate(data, v.particles, v.weights, [0, 0, 0]))
          : data;
      const x = bind(positions);
      const move = bind(motion);
      const end = x.map((p, i) => add(p, move[i]!));
      const facets = mesh ? liveSkinElements(mesh.skin) : boundary(s);
      for (const [face, vertices] of facets) {
        const start = vertices.map((i) => x[i]!);
        const moves = vertices.map((i) => move[i]!);
        const box = bounds(
          start,
          vertices.map((i) => end[i]!),
          radius + margin
        );
        const support = mesh
          ? [...new Set(vertices.flatMap((i) => mesh.skin.vertices[i]!.particles))]
          : vertices;
        yield {
          s,
          body,
          mesh,
          face,
          vertices,
          support,
          start,
          moves,
          box,
          radius,
          selfContacts,
          collisionGroups,
          solverGroups,
        };
      }
    }
  }
}

/** Surface element and its motion during the free part of a step. */
export interface MovingFacet {
  s: SoftBody;
  body: number;
  mesh: SurfaceMesh | undefined;
  radius: number;
  selfContacts: boolean;
  collisionGroups: InteractionGroups | undefined;
  solverGroups: InteractionGroups | undefined;
  face: number;
  vertices: readonly number[];
  support: readonly number[];
  start: number[][];
  moves: number[][];
  box: Aabb;
}

/** Map facet weights to a location on the soft body. */
export function location(
  facet: MovingFacet,
  weights: number[],
  point: number[]
): SoftSurfaceLocation {
  const { body, face, mesh, vertices } = facet;
  const binding = mesh && skinWeights(mesh.skin, vertices, weights);
  return {
    body,
    face,
    ...(mesh && { barycentric: weights }),
    ...(mesh?.index !== undefined && { skin: mesh.index }),
    ...(mesh?.collider && { cluster: mesh.cluster!, mesh: mesh.collider.index }),
    nodes: binding?.particles ?? [...vertices],
    weights: binding?.weights ?? weights,
    point,
  };
}

/** Run after gravity and kinematic targets, before rigid warm starting. */
export function surfaceHits(
  world: World,
  bodies: readonly SoftBody[],
  particles: ReadonlySet<number>,
  dt: number,
  options: SurfaceOptions,
  facets: Iterable<MovingFacet> = movingFacets(world, bodies, dt, options),
  recovery?: {
    visit(h: ColliderHandle, c: ColliderRecord, motion: Motion, box?: Aabb): void;
    ghost(f: MovingFacet, weights: readonly number[], center: readonly number[]): boolean;
    response(f: MovingFacet, h: ColliderHandle): 'skip' | 'skin' | number[] | undefined;
  }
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
    if (isHalfSpace(c.shape)) {
      planes.push(h);
      recovery?.visit(h, c, motion);
    } else {
      const box = motionBounds(motion, c.contactSkin ?? 0);
      tree.upsert(h, box);
      recovery?.visit(h, c, motion, box);
    }
  }
  if (!motions.size) return hits;
  const shared = new Map<string, SurfaceHit[]>();
  const sphereSites = new Map<string, Map<number, number>>();
  const edgePass: TriangleEdgePass = new Set();
  for (const f of facets) {
    const { vertices, start, moves, box } = f;
    const candidates = tree.query(box);
    if (planes.length) candidates.push(...planes);
    if (!candidates.length) continue;
    for (const collider of candidates) {
      const c = world.colliders.byHandle.get(collider)!;
      const treatment = recovery?.response(f, collider);
      if (treatment === 'skip' || !eligibleSurface(f, c)) continue;
      const response = treatment === 'skin' ? undefined : treatment;
      const skin = f.radius + (c.contactSkin ?? 0);
      for (const sample of samples(
        start,
        moves,
        motions.get(collider)!,
        skin,
        margin,
        world.dims === 2,
        response,
        options.recovery?.patchConstraints
      )) {
        const { hit, point, normal, weights, travel } = sample;
        const faces = contactFaces(world, c, undefined, undefined, undefined, edgePass);
        if (!acceptSurfaceContact(faces, hit.b, hit.near, false)) continue;
        if (
          response &&
          c.shape.type === 'sphere' &&
          !f.mesh &&
          c.shape.radius < length(sub(start[0]!, start[1]!)) &&
          recovery?.ghost(f, weights, motions.get(collider)!.pose.position)
        )
          continue;
        const record = {
          ...location(f, weights, point),
          // A pressure row owns penetration correction for closed
          // shells. Contacts in a stand-off layer only resist approach.
          ...((response || (treatment === 'skin' && sample.depth <= skin + tolerance)) && {
            velocityOnly: true,
          }),
          collider,
          rigidBody: c.body,
          normal,
          fraction: sample.fraction,
          depth: sample.depth,
          lever: sample.lever,
          speed: travel / dt,
        };
        // An edge or vertex shared by several faces has only one reaction.
        const active = vertices.filter((_, i) => weights[i]! > tolerance);
        if (response && c.shape.type === 'sphere' && !f.mesh) {
          // A sphere has a single smooth feature. Keep the deepest
          // contact per dominant support. A replaced site retains its
          // place in the sweep, just like a retained manifold.
          let leader = 0;
          for (const [i, w] of weights.entries())
            if (Math.fround(w) >= Math.fround(weights[leader]!)) leader = i;
          const pair = collider + ':' + f.body;
          let sites = sphereSites.get(pair);
          if (!sites) {
            sites = new Map();
            sphereSites.set(pair, sites);
          }
          const node = vertices[leader]!;
          const key = weights[leader]! > 0.999 ? node : ~node;
          const slot = sites.get(key);
          if (slot !== undefined) {
            if (Math.fround(record.depth) > Math.fround(hits[slot]!.depth)) hits[slot] = record;
            continue;
          }
          sites.set(key, hits.length);
        } else if (active.length < vertices.length) {
          // Display seams can duplicate mesh vertices while representing
          // the same physical point. Match on positive particle supports.
          const ids = record.nodes.filter((_, i) => record.weights[i]! > tolerance);
          const key = [
            f.body,
            record.cluster,
            record.mesh,
            collider,
            ...ids.sort((i, j) => i - j),
          ].join(':');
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
  // Sweep deeper sphere contacts first. Sort only within each pair so
  // unrelated contacts retain their insertion order and report indices.
  for (const sites of sphereSites.values()) {
    if (sites.size < 2) continue;
    const slots = Array.from(sites.values());
    const sorted = slots
      .map((i) => hits[i]!)
      .sort((a, b) => Math.fround(b.depth) - Math.fround(a.depth) || b.face - a.face);
    for (const [i, j] of slots.entries()) hits[j] = sorted[i]!;
  }
  return hits;
}
