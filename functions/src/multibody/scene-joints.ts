/** Bilateral constraints spanning independently constructed reduced-coordinate trees. */
import { fields, finite } from '../continuum/common';
import type { ContactMechanism } from './contact';
import { closureState, type MultibodyLoopState } from './loops';
import {
  compileClosure,
  type Multibody,
  type MultibodyNode,
  type MultibodyClosure,
  type MultibodyLoop,
} from './model';
import type { MultibodyScene } from './scene';
import { prepareGroupMotion, type MotionPart } from './step';

export interface MultibodySceneJointDescriptor extends MultibodyLoop {
  readonly linkB: string;
  /** Include collisions between these two links. Defaults to false. */
  readonly collideConnected?: boolean;
}

const binding = Symbol('scene joint');

/** Reuse this handle on each shared step. Its endpoints are bound by model identity. */
export interface MultibodySceneJoint {
  readonly id: string;
  readonly type: MultibodyLoop['type'];
  readonly linkA: string;
  readonly linkB: string;
  readonly collideConnected: boolean;
  readonly [binding]: {
    world: MultibodyScene['world'];
    modelA: Multibody;
    modelB: Multibody;
    closure: MultibodyClosure;
  };
}

export function createMultibodySceneJoint(
  a: MultibodyScene,
  b: MultibodyScene,
  descriptor: MultibodySceneJointDescriptor
): MultibodySceneJoint {
  if (a.world !== b.world || a.multibody === b.multibody)
    throw new RangeError('expected distinct mechanisms in one world');
  fields('scene joint', descriptor, [
    'id',
    'type',
    'linkA',
    'linkB',
    'anchorA',
    'anchorB',
    'length',
    'stabilization',
    'collideConnected',
  ]);
  const { id, type, linkA, linkB, collideConnected = false } = descriptor;
  if (typeof id !== 'string' || !id.trim())
    throw new TypeError('expected a nonempty scene joint id');
  if (typeof collideConnected !== 'boolean')
    throw new TypeError('expected boolean collideConnected');
  const modelA = a.multibody,
    modelB = b.multibody;
  const i = modelA.links.findIndex((link) => link.id === linkA),
    j = modelB.links.findIndex((link) => link.id === linkB);
  if (i < 0 || j < 0) throw new RangeError('unknown scene joint link');
  const closure = compileClosure(descriptor, i, j);
  closureState(closure, modelA, modelB);
  return Object.freeze({
    id,
    type,
    linkA,
    linkB,
    collideConnected,
    [binding]: { world: a.world, modelA, modelB, closure },
  });
}

export function multibodySceneJointState(joint: MultibodySceneJoint): MultibodyLoopState {
  const { closure, modelA, modelB } = joint[binding];
  return closureState(closure, modelA, modelB);
}

type Owner = { scene: number; index: number };
type Edge = { a: Owner; b: Owner; closure: MultibodyClosure; collideConnected: boolean };

/**
 * Assign disjoint coordinate ranges to the trees in one connected component.
 * Only the velocity solver uses this view. Kinematics, gravity and inertia
 * always come from the individual models. No extra rigid bodies are created.
 */
function assemble(
  parts: MotionPart[],
  offsets: number[],
  edges: Edge[],
  reactions: { target: MultibodyClosure; trial: MultibodyClosure }[]
) {
  if (parts.length === 1) return { model: parts[0]!.model, frames: parts[0]!.frames, split() {} };
  const links: MultibodyNode[] = [],
    loops: MultibodyClosure[] = [];
  const size = parts.reduce((sum, p) => sum + p.model.velocity.length, 0);
  const model: Multibody = {
    links,
    loops,
    gravity: [0, 0, 0],
    time: 0,
    position: new Float64Array(parts.reduce((sum, p) => sum + p.model.position.length, 0)),
    velocity: new Float64Array(size),
    motorEffort: new Float64Array(size),
    limitImpulse: new Float64Array(size),
  };
  let q = 0,
    v = 0;
  for (const { model: part } of parts) {
    const first = links.length;
    for (const l of part.links)
      links.push({
        ...l,
        parent: l.parent < 0 ? -1 : l.parent + first,
        qIndex: l.qIndex < 0 ? -1 : l.qIndex + q,
        dof: l.dof < 0 ? -1 : l.dof + v,
      });
    // The local loops already point at trial reaction arrays.
    for (const l of part.loops ?? [])
      loops.push({ ...l, a: l.a + first, b: l.b < 0 ? -1 : l.b + first });
    model.position.set(part.position, q);
    model.velocity.set(part.velocity, v);
    q += part.position.length;
    v += part.velocity.length;
  }
  for (const { a, b, closure } of edges) {
    const trial = {
      ...closure,
      a: offsets[a.scene]! + a.index,
      b: offsets[b.scene]! + b.index,
      impulse: new Float64Array(3),
      force: new Float64Array(3),
    };
    loops.push(trial);
    reactions.push({ target: closure, trial });
  }
  return {
    model,
    frames: parts.flatMap((p) => p.frames),
    split() {
      let q = 0,
        v = 0;
      for (const { model: part } of parts) {
        part.position.set(model.position.subarray(q, q + part.position.length));
        for (const key of ['velocity', 'limitImpulse', 'motorEffort'] as const)
          part[key].set(model[key].subarray(v, v + part.velocity.length));
        q += part.position.length;
        v += part.velocity.length;
      }
    },
  };
}

/** Form one contact block per connected component. Each added edge contributes
 * exact signed loop rows to the mass projection used by every contact trial. */
export function sceneGroups(
  scenes: readonly MultibodyScene[],
  parts: MotionPart[],
  joints: readonly MultibodySceneJoint[],
  dt: number
) {
  if (!Array.isArray(joints)) throw new TypeError('expected an array of scene joints');
  const ids = new Set<string>();
  const byModel = new Map(scenes.map((s, i) => [s.multibody, i]));
  const parent = scenes.map((_, i) => i);
  const root = (i: number) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  };
  const edges: Edge[] = [];
  for (const joint of joints as readonly MultibodySceneJoint[]) {
    if (!joint?.[binding]) throw new TypeError('expected a multibody scene joint');
    if (ids.has(joint.id)) throw new RangeError('duplicate scene joint id');
    ids.add(joint.id);
    const { world, modelA, modelB, closure } = joint[binding];
    if (world !== scenes[0]!.world) throw new RangeError('scene joint belongs to another world');
    const a = byModel.get(modelA),
      b = byModel.get(modelB);
    if (a === undefined || b === undefined) throw new RangeError('missing scene joint participant');
    parent[root(a)] = root(b);
    edges.push({
      a: { scene: a, index: closure.a },
      b: { scene: b, index: closure.b },
      closure,
      collideConnected: joint.collideConnected,
    });
  }
  const groups = new Map<number, number[]>();
  for (const index of scenes.keys()) {
    const key = root(index);
    const group = groups.get(key);
    if (group) group.push(index);
    else groups.set(key, [index]);
  }
  const byScene: ContactMechanism[] = [],
    offsets: number[] = [];
  const reactions: { target: MultibodyClosure; trial: MultibodyClosure }[] = [];
  const split: (() => void)[] = [];
  const mechanisms = Array.from(groups, ([key, indices]) => {
    let first = 0;
    const members = indices.map((i) => {
      offsets[i] = first;
      first += parts[i]!.model.links.length;
      return parts[i]!;
    });
    const block = assemble(
      members,
      offsets,
      edges.filter((e) => root(e.a.scene) === key),
      reactions
    );
    const { model, frames } = block;
    const motion = prepareGroupMotion(model, dt, frames, members);
    const mechanism = { model, frames, motion, state: motion.project(motion.free) };
    for (const i of indices) byScene[i] = mechanism;
    split.push(block.split);
    return mechanism;
  });
  const same = (a: Owner, b: Owner) => a.scene === b.scene && a.index === b.index;
  return {
    mechanisms,
    link({ scene, index }: Owner) {
      return { mechanism: byScene[scene]!, index: offsets[scene]! + index };
    },
    excludes(a: Owner, b: Owner) {
      return edges.some(
        (e) =>
          !e.collideConnected && ((same(e.a, a) && same(e.b, b)) || (same(e.a, b) && same(e.b, a)))
      );
    },
    prepareCommit() {
      for (const apply of split) apply();
      for (const { trial } of reactions) trial.force.set(finite(trial.impulse.map((x) => x / dt)));
      return () => {
        for (const { target, trial } of reactions) {
          target.impulse.set(trial.impulse);
          target.force.set(trial.force);
        }
      };
    },
  };
}
