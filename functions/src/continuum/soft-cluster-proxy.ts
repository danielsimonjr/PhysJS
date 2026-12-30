/** Massless handles in the world. Constraint response comes from the particles. */
import type { BodyHandle } from '@danielsimonjr/physjs-core';
import { add, cross, dot, scale, sub } from '../collision/vector';
import type { SolverBody, ProxyInertia } from '../dynamics/solver';
import {
  addBody,
  removeBody,
  getBodyType,
  setPosition,
  setRotation,
  setLinearVelocity,
  setAngularVelocity,
} from '../world/bodies';
import { getColliderPose, setColliderPoses } from '../world/colliders';
import { requireSlot } from '../world/handles';
import type { SoftBody } from './soft-body';
import type { SoftCluster } from './soft-cluster';
import { softClusterFrame } from './soft-cluster-frame';
import { mobileCluster } from './soft-cluster-load';

import { records, borrowed, getSoftClusterProxy } from './soft-proxy-store';
export { getSoftClusterProxy, removeSoftClusterProxy } from './soft-proxy-store';

type Motion = ReturnType<typeof mobileCluster>;
type BodyOf = (handle: BodyHandle) => SolverBody;

function setVelocity(cluster: SoftCluster, h: BodyHandle, state: Motion) {
  const { world } = cluster.body;
  setLinearVelocity(world, h, state.velocity.slice(0, world.dims));
  setAngularVelocity(world, h, state.spin.slice(world.dims === 2 ? 2 : 0));
}
function sync(cluster: SoftCluster, h: BodyHandle, state: Motion) {
  const { world } = cluster.body;
  const fit = softClusterFrame(cluster);
  setPosition(world, h, state.mass ? state.center.slice(0, world.dims) : fit.position);
  if (fit.rotation) setRotation(world, h, fit.rotation);
  if (world.bodies.disabled?.has(cluster.body.particles[0]!)) {
    setLinearVelocity(world, h, Array(world.dims).fill(0));
    setAngularVelocity(world, h, world.dims === 2 ? [0] : [0, 0, 0]);
  } else if (state.mass) setVelocity(cluster, h, state);
  else {
    setLinearVelocity(world, h, fit.velocity);
    setAngularVelocity(world, h, fit.angularVelocity ?? (world.dims === 2 ? [0] : [0, 0, 0]));
  }
}

// Scenario proxies borrow an authored instance so its shape and joint
// names continue to resolve on restart. A borrowed instance outlives its binding.
export function bindScenarioProxy(cluster: SoftCluster, h: BodyHandle) {
  checkProxy(cluster, h);
  sync(cluster, h, mobileCluster(cluster));
  register(cluster, h);
  borrowed.add(cluster);
}

function checkProxy(cluster: SoftCluster, h: BodyHandle) {
  const { body } = cluster;
  if (
    getBodyType(body.world, h) !== 'kinematic-velocity' ||
    body.world.bodies.disabled?.has(h) ||
    body.world.locks?.has(h)
  )
    throw new RangeError('expected enabled kinematic velocity proxy');
}

function register(cluster: SoftCluster, h: BodyHandle) {
  const { body } = cluster;
  const entries = records.get(body) ?? new Map<SoftCluster, BodyHandle>();
  entries.set(cluster, h);
  records.set(body, entries);
}

// The rigid world has already been restored. Register only, leaving all
// poses, velocities, event buffers and cached impulses as restored.
export function restoreGeneratedProxy(cluster: SoftCluster, h: BodyHandle) {
  checkProxy(cluster, h);
  register(cluster, h);
}

export function canTransferProxy(cluster: SoftCluster) {
  const h = getSoftClusterProxy(cluster);
  if (h === undefined) return !records.get(cluster.body)?.has(cluster);
  const { world } = cluster.body;
  // An ordinary joint needs an endpoint transfer. A chain or a packed
  // voxel collider requires an edit of its parent, not an individual child.
  for (const j of world.joints.byHandle.values()) if (j.bodyA === h || j.bodyB === h) return false;
  for (const c of world.colliders.chains?.byHandle.values() ?? []) if (c.body === h) return false;
  for (const c of world.colliders.byHandle.values()) if (c.body === h && c.voxel) return false;
  return true;
}

/** Preserve the old world poses and the original handle even if the
 * heaviest selection moves to a different body. Fragments start empty. */
export function prepareProxyTransfer(old: SoftCluster, restoring: boolean) {
  const h = getSoftClusterProxy(old);
  if (h === undefined) return;
  const { world } = old.body;
  const poses = restoring
    ? []
    : [...world.colliders.byHandle].flatMap(([handle, c]) => {
        if (c.body !== h) return [];
        const { position, rotation } = getColliderPose(world, handle);
        return [{ handle, position, rotation }];
      });
  return (next: SoftCluster) => {
    records.get(old.body)!.delete(old);
    if (borrowed.delete(old)) borrowed.add(next);
    register(next, h);
    if (!restoring) {
      syncSoftClusterProxy(next);
      if (poses.length) setColliderPoses(world, poses);
    }
  };
}

/** Add a massless world handle for the cluster. Advance its lattice with the soft stepper. */
export function addSoftClusterProxy(cluster: SoftCluster) {
  const { body } = cluster;
  if (getSoftClusterProxy(cluster) !== undefined)
    throw new RangeError('duplicate soft cluster proxy');
  const state = mobileCluster(cluster);
  const h = addBody(body.world, { type: 'kinematic-velocity' });
  try {
    sync(cluster, h, state);
  } catch (error) {
    removeBody(body.world, h);
    throw error;
  }
  register(cluster, h);
  return h;
}

/** Refresh the query pose after editing particles between steps. */
export function syncSoftClusterProxy(cluster: SoftCluster) {
  const h = getSoftClusterProxy(cluster);
  if (h === undefined) throw new RangeError('missing soft cluster proxy');
  sync(cluster, h, mobileCluster(cluster));
}

function couple(state: Motion, h: BodyHandle, bodyOf: BodyOf) {
  const proxy = bodyOf(h);
  const members = state.members.map((a) => ({ ...a, v: bodyOf(a.h).v }));
  let v = state.velocity,
    w = state.spin;
  function transfer() {
    // Only transfer the increment generated by the rigid solve. The base
    // velocity already includes gravity, internal forces and deformation.
    const dv = sub(proxy.v, v),
      dw = sub(proxy.w, w);
    for (const a of members) {
      const inc = add(dv, cross(dw, a.r));
      for (let i = 0; i < 3; i++) a.v[i]! += inc[i]!;
    }
  }
  function gather() {
    v = [0, 0, 0];
    let angular = [0, 0, 0];
    for (const a of members) {
      const p = scale(a.v, a.m);
      v = add(v, scale(p, 1 / state.mass));
      angular = add(angular, cross(a.r, p));
    }
    w = state.inverse.map((row) => dot(row, angular));
    for (let i = 0; i < 3; i++) {
      proxy.v[i] = v[i]!;
      proxy.w[i] = w[i]!;
    }
  }
  return { transfer, gather };
}

export function prepareClusterProxies(bodies: readonly SoftBody[]) {
  const entries = bodies.flatMap((body) =>
    [...(records.get(body) ?? [])].map(([cluster, h]) => {
      const { world } = body;
      const slot = requireSlot(world.bodies, h);
      if (
        world.bodies.disabled?.has(h) ||
        getBodyType(world, h) !== 'kinematic-velocity' ||
        world.locks?.has(h)
      )
        throw new RangeError('invalid soft cluster proxy');
      const state = mobileCluster(cluster);
      return { cluster, h, slot, state };
    })
  );
  if (!entries.length) return;
  const owners = new Map(entries.map((e) => [e.h, e.cluster.body]));
  const inertia = new Map<BodyHandle, ProxyInertia>();
  const initiators = new Set<BodyHandle>();
  for (const { cluster, h, state } of entries) {
    sync(cluster, h, state);
    if (!state.mass || cluster.body.world.bodies.disabled?.has(cluster.body.particles[0]!))
      continue;
    inertia.set(h, { inverseMass: 1 / state.mass, worldTensor: state.inverse.flat() });
    initiators.add(h);
  }
  function before() {
    // Velocity integration has just advanced the particles. Keep a copy
    // of the unconstrained velocity for extracting the warm start.
    for (const e of entries)
      if (inertia.has(e.h)) {
        e.state = mobileCluster(e.cluster);
        setVelocity(e.cluster, e.h, e.state);
      }
  }
  function bind(bodyOf: BodyOf) {
    const constraints = entries.flatMap((e) =>
      inertia.has(e.h) ? [couple(e.state, e.h, bodyOf)] : []
    );
    const transfer = () => {
      for (const c of constraints) c.transfer();
    };
    const gather = () => {
      for (const c of constraints) c.gather();
    };
    transfer();
    return { transfer, gather };
  }
  function finish() {
    for (const { cluster, h } of entries) sync(cluster, h, mobileCluster(cluster));
  }
  return { owners, inertia, initiators, before, bind, finish, entries };
}
