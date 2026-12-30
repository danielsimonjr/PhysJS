/** Overlapping groups of existing particles, with their own collision meshes. */
import { quaternionNormalize, quaternionRotate } from '@danielsimonjr/mathts-functions';
import type { InteractionGroups, NumericInput } from '@danielsimonjr/physjs-core';
import { getBodyType, getPosition, getLinearVelocity, hasBody } from '../world/bodies';
import { groups } from '../world/colliders';
import { readWorldRotation, readWorldVector } from '../world/planar';
import { readValue } from '../world/validate';
import { getJoint } from '../joints/joints';
import { registerCluster, setMatching, matchingOf } from './soft-match-set';
import type { SoftSpring } from './soft-mesh';
import { removeSoftClusterProxy } from './soft-proxy-store';
import { fields, scalar } from './common';
import { setSoftPinned, setSoftTarget, type SoftBody } from './soft-body';
import {
  bindSelectedSkin,
  type DirectSkinOptions,
  type SoftSkin,
  type SoftSkinOptions,
} from './soft-binding';
import type { SoftStepReport } from './soft-step';
import type { SoftSurfaceLocation } from './soft-surface';

/** Selection of particles from one soft body. */
export interface SoftCluster {
  readonly body: SoftBody;
  /** Use the corotated cell frame for exact simplex selections. Defaults to a mass-weighted fit. */
  readonly frame?: 'fit' | 'cell';
  /** Unique particle indices on the parent lattice, in selection order. */
  readonly particles: readonly number[];
  /** Rest center of mass, including pins. Origin of mesh coordinates. */
  readonly origin: readonly number[];
  readonly mass: number;
}

/** Controls for collision and self contact on a cluster mesh. */
export interface SoftClusterMeshOptions {
  readonly enabled?: boolean;
  /** Override the owning lattice's self-contact setting for this mesh. */
  readonly selfContacts?: boolean;
  /** Per-side stand-off, defaults to the step radius. */
  readonly radius?: number;
  readonly friction?: number;
  readonly restitution?: number;
  readonly collisionGroups?: InteractionGroups;
  readonly solverGroups?: InteractionGroups;
}

/** Collision mesh in a slot of a soft cluster. */
export interface SoftClusterMesh extends SoftClusterMeshOptions {
  readonly cluster: SoftCluster;
  /** Slot within this cluster. Removed slots are never reused. */
  readonly index: number;
  readonly skin: SoftSkin;
  readonly enabled: boolean;
}

type Slot = SoftClusterMesh | null;
const storage = new WeakMap<SoftCluster, Slot[]>();
const enabled = new WeakSet<SoftClusterMesh>();

/** Check that the cluster and its particle selection remain valid. */
export function isSoftClusterLive(cluster: SoftCluster) {
  return (
    storage.has(cluster) &&
    cluster.particles.every((i) => hasBody(cluster.body.world, cluster.body.particles[i]!))
  );
}
function slots(cluster: SoftCluster) {
  if (!isSoftClusterLive(cluster)) throw new RangeError('expected live soft cluster');
  return storage.get(cluster)!;
}

function mean(
  body: SoftBody,
  particles: readonly number[],
  mass: number,
  read: (i: number) => ArrayLike<number>
) {
  const result = new Array<number>(body.world.dims).fill(0);
  for (const i of particles) {
    const v = read(i),
      weight = body.masses[i]! / mass;
    for (let k = 0; k < result.length; k++) result[k]! += v[k]! * weight;
  }
  return result;
}

/** A cluster adds no mass. Shape matching is optional. Different clusters can share particles. */
export function addSoftCluster(
  body: SoftBody,
  selection: NumericInput,
  frame: 'fit' | 'cell' = 'fit'
): SoftCluster {
  if (frame !== 'fit' && frame !== 'cell') throw new RangeError('unknown soft cluster frame');
  const ids = readValue('cluster particles', selection, {
    components: selection.length,
    rule: 'finite',
  });
  if (
    !ids.length ||
    ids.some(
      (i) =>
        !Number.isInteger(i) ||
        i < 0 ||
        i >= body.particles.length ||
        !hasBody(body.world, body.particles[i]!)
    )
  )
    throw new RangeError('invalid cluster particles');
  const particles = Object.freeze([...new Set(ids)]);
  const mass = particles.reduce((sum, i) => sum + body.masses[i]!, 0);
  const origin = Object.freeze(mean(body, particles, mass, (i) => body.rest[i]!));
  const cluster = Object.freeze({
    body,
    particles,
    mass,
    origin,
    ...(frame === 'cell' && { frame }),
  });
  storage.set(cluster, []);
  registerCluster(cluster);
  return cluster;
}

/** Membership is a view. Removing it leaves motion, pins and attachments intact. */
export function removeSoftCluster(cluster: SoftCluster): boolean {
  const list = storage.get(cluster);
  if (!list) return false;
  removeSoftClusterProxy(cluster);
  for (const mesh of list) if (mesh) enabled.delete(mesh);
  setMatching(cluster, false);
  return storage.delete(cluster);
}

/** Regional material edits affect only elements wholly inside the selection. */
export interface SoftClusterMaterial {
  /** Multiplier for the Young modulus of implicit cells. Zero removes their elastic response. */
  readonly stiffnessScale?: number;
  /** Relative threshold for tensile loading of edges and cells. */
  readonly tearResistance?: number;
  /** Override spring parameters. False restores the body defaults. */
  readonly edgeSoftness?: SoftSpring | false;
}

/** Apply a persistent edit to the included cells and edges. Later patches
 * replace only the supplied properties. Removing the cluster keeps the edits. */
export function setSoftClusterMaterial(cluster: SoftCluster, patch: SoftClusterMaterial) {
  slots(cluster);
  fields('cluster material', patch, ['stiffnessScale', 'tearResistance', 'edgeSoftness']);
  const { stiffnessScale, tearResistance, edgeSoftness } = patch;
  if (stiffnessScale !== undefined) scalar('stiffnessScale', stiffnessScale, 'nonNegative');
  if (tearResistance !== undefined) scalar('tearResistance', tearResistance);
  if (edgeSoftness !== undefined && edgeSoftness !== false) {
    fields('edge softness', edgeSoftness, ['hertz', 'dampingRatio']);
    scalar('hertz', edgeSoftness.hertz, 'nonNegative');
    scalar('dampingRatio', edgeSoftness.dampingRatio, 'nonNegative');
  }
  const ids = new Set(cluster.particles);
  const { edges, cells } = cluster.body;
  for (const c of cells) {
    if (!c.active || !c.nodes.every((i) => ids.has(i))) continue;
    if (stiffnessScale !== undefined) c.stiffnessScale = stiffnessScale;
    if (tearResistance !== undefined) c.tearResistance = tearResistance;
  }
  for (const e of edges) {
    if (!e.active || !ids.has(e.a) || !ids.has(e.b)) continue;
    if (tearResistance !== undefined) e.tearResistance = tearResistance;
    if (edgeSoftness !== undefined) {
      e.hertz = edgeSoftness ? edgeSoftness.hertz : null;
      e.dampingRatio = edgeSoftness ? edgeSoftness.dampingRatio : null;
    }
  }
}

/** Enable a local shape target, or remove that constraint with false. */
export function setSoftClusterShapeMatching(cluster: SoftCluster, spring: SoftSpring | false) {
  slots(cluster);
  setMatching(cluster, spring);
}

/** Read the coefficients of the local shape target. */
export function getSoftClusterShapeMatching(cluster: SoftCluster) {
  slots(cluster);
  return matchingOf(cluster);
}

/** Read the current mass and motion of a particle cluster. */
export function softClusterState(cluster: SoftCluster) {
  slots(cluster);
  const { body, particles, mass } = cluster;
  const position = mean(body, particles, mass, (i) => getPosition(body.world, body.particles[i]!));
  const velocity = mean(body, particles, mass, (i) =>
    getLinearVelocity(body.world, body.particles[i]!)
  );
  const pinned = particles.filter(
    (i) => getBodyType(body.world, body.particles[i]!) === 'kinematic-position'
  );
  return { position, velocity, mass, pinned };
}

/** Pin or release the particles in the cluster. */
export function setSoftClusterPinned(cluster: SoftCluster, pinned: boolean) {
  slots(cluster);
  if (typeof pinned !== 'boolean') throw new TypeError('expected boolean pinned');
  const { body, particles } = cluster;
  for (const i of particles) {
    const h = body.attachments.get(i);
    if (pinned && h !== undefined && getJoint(body.world, h))
      throw new RangeError('detach the particle before pinning it');
  }
  for (const i of particles) setSoftPinned(body, i, pinned);
}

/** Target a pinned group in one step, rotating its rest shape about its center of mass. */
export function setSoftClusterTarget(
  cluster: SoftCluster,
  position: NumericInput,
  rotation?: NumericInput
) {
  slots(cluster);
  const { body, particles, origin } = cluster;
  const w = body.world;
  const center = readWorldVector(w, 'cluster position', position);
  const r =
    rotation === undefined ? [1, 0, 0, 0] : readWorldRotation(w, 'cluster rotation', rotation);
  const magnitude = scalar('cluster rotation magnitude', Math.hypot(...r));
  const q = quaternionNormalize(r.map((v) => v / magnitude));
  const targets = particles.map((i) => {
    if (getBodyType(w, body.particles[i]!) !== 'kinematic-position')
      throw new RangeError('expected a pinned cluster');
    const offset = center.map((_, k) => (k < w.dims ? body.rest[i]![k]! - origin[k]! : 0));
    const x = quaternionRotate(q, offset)
      .slice(0, w.dims)
      .map((v, k) => center[k]! + v);
    if (!x.every(Number.isFinite)) throw new RangeError('cluster target overflow');
    return x;
  });
  for (const [k, i] of particles.entries()) setSoftTarget(body, i, targets[k]!);
}

/** Bind in cluster-local rest coordinates. Direct bindings use parent particle IDs. */
export function addSoftClusterMesh(
  cluster: SoftCluster,
  binding: SoftSkinOptions | DirectSkinOptions,
  options: SoftClusterMeshOptions = {}
): SoftClusterMesh {
  const list = slots(cluster);
  fields('cluster mesh', options, [
    'enabled',
    'selfContacts',
    'friction',
    'restitution',
    'radius',
    'collisionGroups',
    'solverGroups',
  ]);
  for (const key of ['enabled', 'selfContacts'] as const)
    if (options[key] !== undefined && typeof options[key] !== 'boolean')
      throw new TypeError('expected boolean ' + key);
  if (options.friction !== undefined) scalar('friction', options.friction, 'nonNegative');
  if (options.restitution !== undefined) scalar('restitution', options.restitution, 'unitInterval');
  if (options.radius !== undefined) {
    scalar('radius', options.radius, 'nonNegative');
    if (!Number.isFinite(2 * options.radius))
      throw new RangeError('invalid combined surface radius');
  }
  const collisionGroups =
    options.collisionGroups === undefined
      ? undefined
      : Object.freeze(groups('collisionGroups', options.collisionGroups));
  const solverGroups =
    options.solverGroups === undefined
      ? undefined
      : Object.freeze(groups('solverGroups', options.solverGroups));
  const skin = bindSelectedSkin(cluster.body, binding, {
    members: new Set(cluster.particles),
    origin: cluster.origin,
  });
  return appendMesh(cluster, list, skin, {
    ...options,
    ...(collisionGroups && { collisionGroups }),
    ...(solverGroups && { solverGroups }),
  });
}

// Only used by the fracture planner with a validated parent mesh. The
// retained cluster must preserve holes in its sequence of mesh slots.
export function inheritMesh(
  cluster: SoftCluster,
  source: SoftClusterMesh | null,
  skin: SoftSkin | null,
  active: boolean
) {
  const list = slots(cluster);
  if (!source || !skin) list.push(null);
  else appendMesh(cluster, list, skin, { ...source, enabled: active });
}

function appendMesh(
  cluster: SoftCluster,
  list: Slot[],
  skin: SoftSkin,
  options: SoftClusterMeshOptions
) {
  const mesh: SoftClusterMesh = Object.freeze({
    ...options,
    cluster,
    index: list.length,
    skin,
    get enabled(): boolean {
      return enabled.has(mesh);
    },
  });
  list.push(mesh);
  if (options.enabled !== false) enabled.add(mesh);
  return mesh;
}

/** Meshes in stable slot order, including disabled and removed (null) slots. */
export function softClusterMeshes(cluster: SoftCluster): readonly Slot[] {
  return [...slots(cluster)];
}

/** Enable or disable a live cluster mesh. */
export function setSoftClusterMeshEnabled(mesh: SoftClusterMesh, value: boolean) {
  if (slots(mesh.cluster)[mesh.index] !== mesh) throw new RangeError('expected live cluster mesh');
  if (typeof value !== 'boolean') throw new TypeError('expected boolean enabled');
  if (value) enabled.add(mesh);
  else enabled.delete(mesh);
}

/** Release a mesh slot and report whether the mesh was present. */
export function removeSoftClusterMesh(mesh: SoftClusterMesh): boolean {
  const list = storage.get(mesh.cluster);
  if (!list || list[mesh.index] !== mesh) return false;
  enabled.delete(mesh);
  list[mesh.index] = null;
  return true;
}

/** Resultant collision impulse and moment about a world point, including support reactions. */
export function softClusterReaction(report: SoftStepReport, cluster: number, about: NumericInput) {
  if (!Number.isSafeInteger(cluster) || cluster < 0) throw new RangeError('invalid cluster index');
  const origin = readValue('moment center', about, { components: about.length, rule: 'finite' });
  const d = origin.length;
  if (d !== 2 && d !== 3) throw new RangeError('expected a 2D or 3D moment center');
  const impulse = new Array<number>(d).fill(0),
    moment = [0, 0, 0];
  function collect(
    side: Pick<SoftSurfaceLocation, 'point' | 'cluster'>,
    j: readonly number[],
    sign: number
  ) {
    if (side.cluster !== cluster) return;
    if (j.length !== d) throw new RangeError('moment center dimension mismatch');
    for (let k = 0; k < d; k++) {
      const value = j[k]! * sign;
      impulse[k]! += value;
      const i = (k + 1) % 3,
        l = (k + 2) % 3;
      if (l < d) moment[i]! += (side.point[l]! - origin[l]!) * value;
      if (i < d) moment[l]! -= (side.point[i]! - origin[i]!) * value;
    }
  }
  for (const hit of report.surfaceContacts ?? []) collect(hit, hit.impulse, -1);
  for (const hit of report.deformableContacts ?? []) {
    collect(hit.a, hit.impulse, -1);
    collect(hit.b, hit.impulse, 1);
  }
  for (const hit of report.recovery?.rigidOverlaps ?? [])
    collect({ ...hit.a, point: hit.point }, hit.impulse, -1);
  for (const hit of report.recovery?.overlaps ?? []) {
    collect({ ...hit.a, point: hit.point }, hit.impulse, -1);
    collect({ ...hit.b, point: hit.point }, hit.impulse, 1);
  }
  return { impulse, angularImpulse: d === 2 ? [moment[2]!] : moment };
}
