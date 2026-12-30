/** Named cluster definitions and the part of their live state outside the world. */
import type { BodyHandle, JointAxisControl, NumericInput } from '@danielsimonjr/physjs-core';
import {
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import { readWorldRotation, readWorldVector, PLANAR_VIEWS } from './world/planar';
import { transferMeshes } from './continuum/soft-mesh-transfer';
import type { SoftPiece } from './continuum/soft-pieces';
import { fields } from './continuum/common';
import type { SoftSpring } from './continuum/soft-mesh';
import { clusterFragments, type Copy } from './continuum/soft-cluster-pieces';
import {
  transferAnchor,
  type SelectionPiece,
  type AnchorTransfer,
} from './continuum/soft-anchor-transfer';
import type { SoftBody } from './continuum/soft-body';
import type { DirectSkinOptions, SoftSkinOptions } from './continuum/soft-binding';
import {
  addSoftCluster,
  removeSoftCluster,
  addSoftClusterMesh,
  removeSoftClusterMesh,
  setSoftClusterMeshEnabled,
  setSoftClusterPinned,
  setSoftClusterMaterial,
  type SoftClusterMaterial,
  setSoftClusterShapeMatching,
  getSoftClusterShapeMatching,
  softClusterMeshes,
  type SoftCluster,
  type SoftClusterMesh,
  type SoftClusterMeshOptions,
} from './continuum/soft-cluster';
import {
  addSoftClusterJoint,
  getSoftClusterJointControl,
  restoreClusterControl,
  getSoftClusterJointState,
  restoreSoftClusterJointState,
  type SoftClusterJointState,
  isSoftClusterJointLive,
  removeSoftClusterJoint,
  type SoftClusterJoint,
  type SoftClusterJointOptions,
} from './continuum/soft-cluster-joint';
import {
  addSoftClusterProxy,
  canTransferProxy,
  getSoftClusterProxy,
  prepareProxyTransfer,
  restoreGeneratedProxy,
} from './continuum/soft-cluster-proxy';
import type { LoadedScenario } from './scenario';
import { requireRecord } from './world/validate';

/** Named mesh definition within a scenario cluster. */
export interface ScenarioSoftClusterMesh extends SoftClusterMeshOptions {
  /** Unique within this cluster. */
  readonly id: string;
  /** Vertices in the cluster's rest frame, or particle indices on the parent body. */
  readonly binding: DirectSkinOptions | SoftSkinOptions;
}

/** Particle selection and meshes for a named soft body cluster. */
export interface ScenarioSoftCluster {
  /** Name of an enabled kinematic-velocity instance whose colliders and joints follow this selection. */
  readonly proxy?: string;
  readonly id: string;
  /** Name in softBodies. */
  readonly body: string;
  readonly particles: NumericInput;
  /** Select a cell's corotated axes when the selection exactly matches one simplex. */
  readonly frame?: 'fit' | 'cell';
  /** Optional group pin override, applied in declaration order. */
  readonly pinned?: boolean;
  readonly material?: SoftClusterMaterial;
  readonly shapeMatching?: SoftSpring | false;
  /** Initial one-step target of an entirely pinned selection. */
  readonly target?: { readonly position: NumericInput; readonly rotation?: NumericInput };
  readonly meshes?: readonly ScenarioSoftClusterMesh[];
}

interface Binding {
  proxy?: boolean;
  generated?: boolean;
  id: string;
  owner: string;
  definition: string;
  indices: Map<string, number>;
}

// A body can own several selections and a selection can own multiple
// indistinguishable meshes. Check identity independently of the slot count.
const bindings = new WeakMap<SoftCluster, Binding>();
const children = new WeakMap<LoadedScenario, string[]>();

export interface ScenarioClusterPiece {
  readonly source: string;
  readonly id: string;
  readonly owner: string;
  readonly particles: readonly number[];
}

export function mayTransferClusters(
  scene: LoadedScenario,
  body: SoftBody,
  jointFrames = false,
  restoring = false
) {
  for (const cluster of scene.softClusters.values()) {
    if (cluster.body !== body) continue;
    if (
      (!restoring && !canTransferProxy(cluster)) ||
      (getSoftClusterProxy(cluster) !== undefined && !bindings.get(cluster)?.proxy)
    )
      return false;
    if (softClusterMeshes(cluster).length !== bindings.get(cluster)?.indices.size) return false;
    for (const joint of scene.softClusterJoints.values())
      if (joint.cluster === cluster || joint.target === cluster) {
        if (!isSoftClusterJointLive(joint)) return false;
        if (jointFrames) continue;
        const { type } = joint.options;
        if (type === 'fixed' || type === 'hinge' || type === 'prismatic') return false;
        if (type === 'revolute') {
          const controls = getSoftClusterJointControl(joint);
          if (
            joint.options.continuousAngle ||
            controls.motor ||
            controls.limits ||
            joint.options.motor ||
            joint.options.limits
          )
            return false;
        }
      }
  }
  return true;
}

export interface JointTransfer {
  readonly id: string;
  readonly a?: AnchorTransfer;
  readonly b?: AnchorTransfer;
}

function planJointTransfers(
  scene: LoadedScenario,
  pieces: Map<SoftCluster, SelectionPiece[]>,
  saved?: readonly JointTransfer[],
  jointFrames = false
) {
  if (saved !== undefined && !Array.isArray(saved)) throw new RangeError('invalid joint transfers');
  const moves: JointTransfer[] = [];
  for (const [id, joint] of scene.softClusterJoints) {
    const from = pieces.get(joint.cluster);
    const to = typeof joint.target === 'number' ? undefined : pieces.get(joint.target);
    if (!from && !to) continue;
    const recorded = saved?.[moves.length];
    if (saved !== undefined) {
      if (!recorded || recorded.id !== id || !!from !== !!recorded.a || !!to !== !!recorded.b)
        throw new RangeError('invalid transferred joint');
      fields('joint transfer', recorded, ['id', 'a', 'b']);
    }
    const basis =
      jointFrames && ['fixed', 'prismatic', 'hinge', 'revolute'].includes(joint.options.type);
    const a =
      from && transferAnchor(joint.cluster, joint.options.anchorA, from, recorded?.a, basis);
    const b =
      to && typeof joint.target !== 'number'
        ? transferAnchor(joint.target, joint.options.anchorB, to, recorded?.b, basis)
        : undefined;
    if (a === null || b === null) return null;
    moves.push({ id, ...(a && { a }), ...(b && { b }) });
  }
  if (saved && saved.length !== moves.length)
    throw new RangeError('wrong number of joint transfers');
  return moves;
}

// Each local orientation is composed with the change of material basis.
// A slider additionally stores a travel direction in the first body's
// local coordinates, independent of the two orientation frames.
function transferredOptions(
  joint: SoftClusterJoint,
  a?: AnchorTransfer,
  b?: AnchorTransfer
): SoftClusterJointOptions {
  const w = joint.cluster.body.world;
  const o = joint.options;
  const rotate = (basis: readonly number[], frame?: NumericInput) => {
    const q =
      frame === undefined
        ? basis
        : quaternionNormalize(
            quaternionMultiply(
              [...basis],
              quaternionNormalize(readWorldRotation(w, 'frame', frame))
            )
          );
    return w.dims === 2 ? PLANAR_VIEWS.angle.project(q) : q;
  };
  return {
    ...o,
    ...(a && { anchorA: a.anchor }),
    ...(b && { anchorB: b.anchor }),
    ...(a?.basis && { frameA: rotate(a.basis, 'frameA' in o ? o.frameA : undefined) }),
    ...(b?.basis && { frameB: rotate(b.basis, 'frameB' in o ? o.frameB : undefined) }),
    ...(o.type === 'prismatic' &&
      a?.basis && {
        axis: quaternionRotate([...a.basis], readWorldVector(w, 'axis', o.axis)).slice(0, w.dims),
      }),
  };
}

function prepareJointTransfers(scene: LoadedScenario, moves: readonly JointTransfer[]) {
  // Sample mutable settings while the old clusters are live. The final
  // checkpoint history separately restores any edits made after transfer.
  const inputs = moves.map(({ id, a, b }) => {
    const joint = scene.softClusterJoints.get(id)!;
    return {
      id,
      a,
      b,
      control: getSoftClusterJointControl(joint),
      angle: getSoftClusterJointState(joint).angle,
      options: transferredOptions(joint, a, b),
    };
  });
  return () => {
    for (const { id, a, b, control, angle, options } of inputs) {
      const old = scene.softClusterJoints.get(id)!;
      const binding = jointBindings.get(old)!;
      const cluster = a ? scene.softClusters.get(a.id)! : old.cluster;
      const target = b ? scene.softClusters.get(b.id)! : old.target;
      // A cached impulse belongs to the old set of particles and Jacobian.
      const joint = addSoftClusterJoint(cluster, target, options);
      restoreClusterControl(joint, control);
      if (angle !== undefined) restoreSoftClusterJointState(joint, { angle });
      removeSoftClusterJoint(old);
      jointBindings.set(joint, {
        ...binding,
        ...(a && { cluster: a.id }),
        ...(b && { targetCluster: b.id }),
      });
      if (scene.softClusterJoints instanceof Map) scene.softClusterJoints.set(id, joint);
    }
  };
}

export function planClusterTransfer(
  scene: LoadedScenario,
  body: SoftBody,
  owners: string[],
  groups: number[][],
  copies: readonly Copy[],
  saved?: readonly JointTransfer[],
  removed?: readonly (readonly [string, string])[],
  jointFrames = false
) {
  if (
    !Array.isArray(copies) ||
    !copies.length ||
    copies.length >= body.particles.length ||
    copies.some(
      (pair, i) =>
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        !Number.isSafeInteger(pair[0]) ||
        pair[0] < 0 ||
        pair[0] >= pair[1] ||
        pair[1] !== body.particles.length - copies.length + i
    )
  )
    throw new RangeError('invalid cluster copy history');
  if (removed !== undefined && !Array.isArray(removed))
    throw new RangeError('invalid removed meshes');
  const dropped: [string, string][] = [];
  const reserved = new Set(scene.softClusters.keys());
  const fragments: ScenarioClusterPiece[] = [];
  const selection = new Map<SoftCluster, SelectionPiece[]>();
  const assignments = [...scene.softClusters].flatMap(([source, old]) => {
    if (old.body !== body) return [];
    const { binding, slots } = named(scene, source);
    const inputs = [...slots];
    for (const [name, index] of binding.indices) {
      const pair = removed?.[dropped.length];
      if (
        pair !== undefined &&
        Array.isArray(pair) &&
        pair.length === 2 &&
        pair[0] === source &&
        pair[1] === name
      )
        inputs[index] = null;
      if (!inputs[index]) dropped.push([source, name]);
    }
    const spring = getSoftClusterShapeMatching(old);
    let n = 1;
    const descendants: SelectionPiece[] = [];
    selection.set(old, descendants);
    const pieces = clusterFragments(body, old.particles, copies, groups).map(
      ({ owner, particles }, k) => {
        let id = source;
        if (k) {
          while (reserved.has(source + '#' + n)) n++;
          id = source + '#' + n++;
          reserved.add(id);
        }
        const row = { source, id, owner: owners[owner]!, particles };
        descendants.push({ id, members: particles.map((i) => groups[owner]![i]!) });
        fragments.push(row);
        return row;
      }
    );
    return [
      {
        old,
        binding,
        spring,
        pieces,
        inputs,
        transfer: prepareProxyTransfer(old, saved !== undefined),
      } as const,
    ];
  });
  if (removed !== undefined && JSON.stringify(removed) !== JSON.stringify(dropped))
    throw new RangeError('invalid removed mesh binding');
  const moves = planJointTransfers(scene, selection, saved, jointFrames);
  if (!moves) return null;
  const applyJoints = prepareJointTransfers(scene, moves);
  return {
    moving: new Set(assignments.filter((a) => a.transfer).map((a) => a.old)),
    moves,
    dropped,
    rebind(parts: SoftPiece[]) {
      const list = children.get(scene) ?? [];
      const byName = new Map(owners.map((id, i) => [id, parts[i]!]));
      for (const { old, binding, spring, pieces, inputs, transfer } of assignments) {
        const destinations = pieces.map(({ owner, particles }) => {
          const piece = byName.get(owner)!;
          const cluster = addSoftCluster(piece.body, particles, old.frame);
          if (spring) setSoftClusterShapeMatching(cluster, spring);
          return { cluster, piece };
        });
        const meshes = transferMeshes(inputs, binding.indices, destinations, copies);
        transfer?.(destinations[0]!.cluster);
        removeSoftCluster(old);
        for (const [k, { source, id, owner }] of pieces.entries()) {
          const { cluster } = destinations[k]!;
          const definition = source === id ? binding.definition : JSON.stringify(id);
          const generated = !!binding.proxy && (source !== id || !!binding.generated);
          if (generated && source !== id && saved === undefined) addSoftClusterProxy(cluster);
          bindings.set(cluster, {
            id,
            owner,
            definition,
            indices: meshes[k]!,
            ...(binding.proxy && { proxy: true, generated }),
          });
          if (id !== source) list.push(id);
          if (scene.softClusters instanceof Map) scene.softClusters.set(id, cluster);
        }
      }
      children.set(scene, list);
      applyJoints();
      return fragments;
    },
  };
}

/** Create the cluster and its meshes on the specified soft body. */
export function instantiateSoftCluster(
  body: SoftBody,
  spec: ScenarioSoftCluster,
  meshes: ReadonlyMap<string, ScenarioSoftClusterMesh>
) {
  fields('soft cluster', spec, [
    'proxy',
    'id',
    'body',
    'particles',
    'frame',
    'shapeMatching',
    'meshes',
    'pinned',
    'material',
    'target',
  ]);
  const cluster = addSoftCluster(body, spec.particles, spec.frame);
  const indices = new Map<string, number>();
  for (const { id, binding, ...options } of meshes.values()) {
    requireRecord('cluster mesh binding', binding);
    const mesh = addSoftClusterMesh(cluster, binding, options);
    indices.set(id, mesh.index);
  }
  if (spec.shapeMatching !== undefined) setSoftClusterShapeMatching(cluster, spec.shapeMatching);
  if (spec.material !== undefined) setSoftClusterMaterial(cluster, spec.material);
  if (spec.pinned !== undefined) setSoftClusterPinned(cluster, spec.pinned);
  if (spec.target !== undefined) fields('cluster target', spec.target, ['position', 'rotation']);
  bindings.set(cluster, {
    ...(spec.proxy !== undefined && { proxy: true }),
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
  readonly generatedProxy?: BodyHandle;
  readonly shapeMatching?: SoftSpring | false;
  readonly body: string;
  readonly particles: readonly number[];
  readonly meshes: readonly { id: string; state: MeshState }[];
}

/** Collect cluster state for a scenario checkpoint. */
export function packSoftClusters(scene: LoadedScenario) {
  const specs = scene.scenario.softClusters ?? [];
  const generated = children.get(scene) ?? [];
  if (specs.length + generated.length !== scene.softClusters.size)
    throw new RangeError('checkpoint soft cluster count mismatch');
  const states = new Map<string, History>();
  for (const [id, cluster] of scene.softClusters) {
    const { binding, slots } = named(scene, id);
    const proxy = specs[states.size]?.proxy;
    const handle = getSoftClusterProxy(cluster);
    if (
      binding.generated
        ? handle === undefined
        : handle !== (proxy === undefined ? undefined : scene.bodies.get(proxy))
    )
      throw new RangeError('checkpoint soft cluster proxy changed');
    // Stable order matters for the contact report's cluster and mesh indices.
    if (
      binding.definition !==
        JSON.stringify(
          states.size < specs.length ? specs[states.size] : generated[states.size - specs.length]
        ) ||
      slots.length !== binding.indices.size
    )
      throw new RangeError('checkpoint soft cluster bindings changed');
    const meshes: History['meshes'][number][] = [];
    for (const [name, index] of binding.indices) {
      const mesh = slots[index];
      meshes.push({ id: name, state: !mesh ? 'removed' : mesh.enabled ? 'enabled' : 'disabled' });
    }
    states.set(id, {
      ...(binding.generated && handle !== undefined && { generatedProxy: handle }),
      body: binding.owner,
      particles: cluster.particles,
      shapeMatching: getSoftClusterShapeMatching(cluster),
      meshes,
    });
  }
  return states;
}

/** Restore cluster state from a scenario checkpoint. */
export function unpackSoftClusters(scene: LoadedScenario, states?: Map<string, History>) {
  if (states === undefined && !scene.softClusters.size) return;
  if (!(states instanceof Map) || states.size !== scene.softClusters.size)
    throw new RangeError('invalid soft cluster count');
  const order = states.keys();
  const claimed = new Set(scene.bodies.values());
  for (const body of scene.softBodies.values()) for (const h of body.particles) claimed.add(h);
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
    fields('checkpoint cluster', data, [
      'body',
      'particles',
      'meshes',
      'shapeMatching',
      'generatedProxy',
    ]);
    if (binding.generated) {
      const h = data.generatedProxy;
      if (h === undefined || claimed.has(h)) throw new RangeError('invalid generated proxy');
      restoreGeneratedProxy(cluster, h);
      claimed.add(h);
    } else if (data.generatedProxy !== undefined)
      throw new RangeError('unexpected generated proxy');
    if (data.shapeMatching !== undefined) setSoftClusterShapeMatching(cluster, data.shapeMatching);
    for (const [name, index] of binding.indices) {
      const entry = data.meshes[index];
      const mesh = slots[index];
      if (!entry || entry.id !== name || (!mesh && entry.state !== 'removed'))
        throw new RangeError('invalid cluster mesh binding');
      fields('checkpoint cluster mesh', entry, ['id', 'state']);
      if (!mesh) continue;
      if (entry.state === 'removed') removeSoftClusterMesh(mesh);
      else if (entry.state === 'enabled' || entry.state === 'disabled')
        setSoftClusterMeshEnabled(mesh, entry.state === 'enabled');
      else throw new RangeError('invalid cluster mesh state');
    }
  }
}

/** One end is a particle selection. The second is either a rigid instance or a selection. */
export type ScenarioSoftClusterJoint = {
  readonly id: string;
  readonly cluster: string;
} & (
  | { readonly body: string; readonly targetCluster?: never }
  | { readonly targetCluster: string; readonly body?: never }
) &
  SoftClusterJointOptions;

const jointBindings = new WeakMap<
  SoftClusterJoint,
  { definition: string; cluster: string; targetCluster?: string }
>();

/** Resolve named endpoints and create a cluster joint. */
export function instantiateSoftClusterJoint(
  spec: ScenarioSoftClusterJoint,
  clusters: ReadonlyMap<string, SoftCluster>,
  bodies: ReadonlyMap<string, BodyHandle>
) {
  const { id: _, cluster, body, targetCluster, ...options } = spec;
  const source = clusters.get(cluster);
  if (!source) throw new RangeError('unknown source cluster');
  if ((body === undefined) === (targetCluster === undefined))
    throw new TypeError('expected exactly one of body and targetCluster');
  const target = body === undefined ? clusters.get(targetCluster!) : bodies.get(body);
  if (target === undefined) throw new RangeError('unknown cluster joint endpoint');
  const joint = addSoftClusterJoint(source, target, options);
  jointBindings.set(joint, {
    definition: JSON.stringify(spec),
    cluster,
    ...(targetCluster !== undefined && { targetCluster }),
  });
  return joint;
}

// The world stores poses and velocities. Preserve removals and mutable
// axis controls here, retaining the ordered binding to reject mismatched replays.
interface JointHistory {
  readonly definition: string;
  readonly active: boolean;
  readonly control?: JointAxisControl;
  readonly state?: SoftClusterJointState;
}

function tracksState(joint: SoftClusterJoint) {
  return (
    joint.options.warmStart || ('continuousAngle' in joint.options && joint.options.continuousAngle)
  );
}

/** Collect the joint history for a scenario checkpoint. */
export function packSoftClusterJoints(scene: LoadedScenario) {
  const specs = scene.scenario.softClusterJoints ?? [];
  const states = new Map<string, JointHistory>();
  if (scene.softClusterJoints.size !== specs.length)
    throw new RangeError('checkpoint cluster joint count mismatch');
  for (const [id, joint] of scene.softClusterJoints) {
    const spec = specs[states.size]!;
    const binding = jointBindings.get(joint);
    const definition = binding?.definition;
    if (
      !definition ||
      spec.id !== id ||
      JSON.stringify(spec) !== definition ||
      scene.softClusters.get(binding.cluster) !== joint.cluster ||
      (spec.body === undefined
        ? scene.softClusters.get(binding.targetCluster!)
        : scene.bodies.get(spec.body)) !== joint.target
    )
      throw new RangeError('checkpoint cluster joint bindings changed');
    const active = isSoftClusterJointLive(joint);
    const control = active && getSoftClusterJointControl(joint);
    // An empty object explicitly releases authored controls. Keep earlier
    // version 1 checkpoints free of new fields for uncontrolled joints.
    const state = {
      definition,
      active,
      ...(active && tracksState(joint) && { state: getSoftClusterJointState(joint) }),
    };
    if (control && (control.motor || control.limits || 'motor' in spec || 'limits' in spec))
      states.set(id, { ...state, control });
    else states.set(id, state);
  }
  return states;
}

/** Restore cluster joint history from a scenario checkpoint. */
export function unpackSoftClusterJoints(scene: LoadedScenario, states?: Map<string, JointHistory>) {
  if (states === undefined && !scene.softClusterJoints.size) return;
  if (!(states instanceof Map) || states.size !== scene.softClusterJoints.size)
    throw new RangeError('invalid cluster joint count');
  const order = states.keys();
  for (const [id, joint] of scene.softClusterJoints) {
    const state = states.get(id);
    if (
      order.next().value !== id ||
      !state ||
      state.definition !== jointBindings.get(joint)?.definition ||
      typeof state.active !== 'boolean' ||
      !isSoftClusterJointLive(joint)
    )
      throw new RangeError('invalid cluster joint binding');
    fields('checkpoint cluster joint', state, ['definition', 'active', 'control', 'state']);
    if (!!(state.active && tracksState(joint)) !== (state.state !== undefined))
      throw new RangeError('invalid cluster joint history');
    if (!state.active) {
      if (state.control !== undefined) throw new RangeError('unexpected control on removed joint');
      removeSoftClusterJoint(joint);
    } else if (state.control !== undefined) {
      if (!['revolute', 'hinge', 'prismatic'].includes(joint.options.type))
        throw new RangeError('unexpected cluster joint control');
      restoreClusterControl(joint, state.control);
    } else if ('motor' in joint.options || 'limits' in joint.options)
      throw new RangeError('missing cluster joint control');
    if (state.state !== undefined) restoreSoftClusterJointState(joint, state.state);
  }
}
