/** Named cluster definitions and the part of their live state outside the world. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { fields } from './continuum/common';
import type { SoftBody } from './continuum/soft-body';
import type { DirectSkinOptions, SoftSkinOptions } from './continuum/soft-binding';
import {
  addSoftCluster,
  addSoftClusterMesh,
  removeSoftClusterMesh,
  setSoftClusterMeshEnabled,
  setSoftClusterPinned,
  softClusterMeshes,
  type SoftCluster,
  type SoftClusterMesh,
  type SoftClusterMeshOptions,
} from './continuum/soft-cluster';
import type { LoadedScenario } from './scenario';
import { requireRecord } from './world/validate';

export interface ScenarioSoftClusterMesh extends SoftClusterMeshOptions {
  /** Unique within this cluster. */
  readonly id: string;
  /** Vertices in the cluster's rest frame, or particle indices on the parent body. */
  readonly binding: DirectSkinOptions | SoftSkinOptions;
}

export interface ScenarioSoftCluster {
  readonly id: string;
  /** Name in softBodies. */
  readonly body: string;
  readonly particles: NumericInput;
  /** Optional group pin override, applied in declaration order. */
  readonly pinned?: boolean;
  /** Initial one-step target of an entirely pinned selection. */
  readonly target?: { readonly position: NumericInput; readonly rotation?: NumericInput };
  readonly meshes?: readonly ScenarioSoftClusterMesh[];
}

interface Binding {
  id: string;
  owner: string;
  definition: string;
  indices: Map<string, number>;
}

// A body can own several selections and a selection can own multiple
// indistinguishable meshes. Check identity independently of the slot count.
const bindings = new WeakMap<SoftCluster, Binding>();

export function instantiateSoftCluster(
  body: SoftBody,
  spec: ScenarioSoftCluster,
  meshes: ReadonlyMap<string, ScenarioSoftClusterMesh>
) {
  fields('soft cluster', spec, ['id', 'body', 'particles', 'meshes', 'pinned', 'target']);
  const cluster = addSoftCluster(body, spec.particles);
  const indices = new Map<string, number>();
  for (const { id, binding, ...options } of meshes.values()) {
    requireRecord('cluster mesh binding', binding);
    const mesh = addSoftClusterMesh(cluster, binding, options);
    indices.set(id, mesh.index);
  }
  if (spec.pinned !== undefined) setSoftClusterPinned(cluster, spec.pinned);
  if (spec.target !== undefined) fields('cluster target', spec.target, ['position', 'rotation']);
  bindings.set(cluster, {
    id: spec.id,
    owner: spec.body,
    definition: JSON.stringify(spec),
    indices,
  });
  return cluster;
}

function named(scene: LoadedScenario, id: string) {
  const cluster = scene.softClusters.get(id);
  const binding = cluster && bindings.get(cluster);
  if (
    !cluster ||
    !binding ||
    binding.id !== id ||
    scene.softBodies.get(binding.owner) !== cluster.body ||
    cluster.body.world !== scene.world
  )
    throw new RangeError('unknown or stale soft cluster ' + id);
  return { binding, slots: softClusterMeshes(cluster) };
}

/** Resolve a live mesh, including a disabled one. Removed slots are rejected. */
export function getScenarioSoftClusterMesh(
  scene: LoadedScenario,
  cluster: string,
  id: string
): SoftClusterMesh {
  const { binding, slots } = named(scene, cluster);
  const index = binding.indices.get(id);
  const mesh = index === undefined ? undefined : slots[index];
  if (!mesh) throw new RangeError('unknown or removed cluster mesh ' + id);
  return mesh;
}

type MeshState = 'enabled' | 'disabled' | 'removed';
interface History {
  readonly body: string;
  readonly particles: readonly number[];
  readonly meshes: readonly { id: string; state: MeshState }[];
}

export function packSoftClusters(scene: LoadedScenario) {
  const specs = scene.scenario.softClusters ?? [];
  if (specs.length !== scene.softClusters.size)
    throw new RangeError('checkpoint soft cluster count mismatch');
  const states = new Map<string, History>();
  for (const [id, cluster] of scene.softClusters) {
    const { binding, slots } = named(scene, id);
    // Stable order matters for the contact report's cluster and mesh indices.
    if (
      binding.definition !== JSON.stringify(specs[states.size]) ||
      slots.length !== binding.indices.size
    )
      throw new RangeError('checkpoint soft cluster bindings changed');
    const meshes: History['meshes'][number][] = [];
    for (const [name, index] of binding.indices) {
      const mesh = slots[index];
      meshes.push({ id: name, state: !mesh ? 'removed' : mesh.enabled ? 'enabled' : 'disabled' });
    }
    states.set(id, { body: binding.owner, particles: cluster.particles, meshes });
  }
  return states;
}

export function unpackSoftClusters(scene: LoadedScenario, states?: Map<string, History>) {
  if (states === undefined && !scene.softClusters.size) return;
  if (!(states instanceof Map) || states.size !== scene.softClusters.size)
    throw new RangeError('invalid soft cluster count');
  const order = states.keys();
  for (const [id, cluster] of scene.softClusters) {
    if (order.next().value !== id) throw new RangeError('invalid soft cluster order');
    const { binding, slots } = named(scene, id);
    const data = states.get(id);
    if (
      !data ||
      data.body !== binding.owner ||
      !Array.isArray(data.particles) ||
      data.particles.length !== cluster.particles.length ||
      cluster.particles.some((v, i) => v !== data.particles[i]) ||
      !Array.isArray(data.meshes) ||
      data.meshes.length !== slots.length
    )
      throw new RangeError('invalid soft cluster binding');
    fields('checkpoint cluster', data, ['body', 'particles', 'meshes']);
    for (const [name, index] of binding.indices) {
      const entry = data.meshes[index];
      const mesh = slots[index];
      if (!mesh || !entry || entry.id !== name)
        throw new RangeError('invalid cluster mesh binding');
      fields('checkpoint cluster mesh', entry, ['id', 'state']);
      if (entry.state === 'removed') removeSoftClusterMesh(mesh);
      else if (entry.state === 'enabled' || entry.state === 'disabled')
        setSoftClusterMeshEnabled(mesh, entry.state === 'enabled');
      else throw new RangeError('invalid cluster mesh state');
    }
  }
}
