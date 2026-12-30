/** Constraints spanning independently constructed reduced-coordinate trees. */
import type {
  PlanetaryRecord,
  ClutchRecord,
  TorqueConverterRecord,
  ShaftEngineRecord,
  ShaftGearboxRecord,
} from '@danielsimonjr/physjs-core';
import { cross } from '../collision/vector';
import { fields, finite } from '../continuum/common';
import type { ContactMechanism } from './contact';
import { forwardKinematics } from './dynamics';
import {
  compileRule,
  sceneDrive,
  sceneRows,
  sceneState,
  type SceneRule,
  type MultibodySceneJointState,
  type MultibodySceneJointDescriptor,
} from './scene-rows';
import type {
  MultibodyDrive,
  Multibody,
  MultibodyNode,
  MultibodyMimic,
  MultibodyClosure,
} from './model';
import { shaftTrial, type MultibodyShaftNetwork } from './scene-shafts';
import type { MultibodyScene } from './scene';
import { bindCable, trialCable, checkCableStep } from './scene-cable';
import { prepareGroupMotion, type MotionPart, type MotionPhase } from './step';

export type { MultibodySceneJointDescriptor, MultibodySceneJointState } from './scene-rows';

const binding = Symbol('scene joint');

/** Reuse this handle on each shared step. Its endpoints are bound by model identity. */
export interface MultibodySceneJoint {
  readonly id: string;
  readonly type: MultibodySceneJointDescriptor['type'];
  readonly linkA: string;
  readonly linkB: string;
  readonly collideConnected: boolean;
  readonly [binding]: {
    world: MultibodyScene['world'];
    modelA: Multibody;
    modelB: Multibody;
    closure: SceneRule;
  };
}

/** Connect multibody scene participants with a joint. */
export function createMultibodySceneJoint(
  a: MultibodyScene,
  b: MultibodyScene,
  descriptor: MultibodySceneJointDescriptor
): MultibodySceneJoint {
  if (a.world !== b.world) throw new RangeError('expected mechanisms in one world');
  fields('scene joint', descriptor, [
    'id',
    'type',
    'linkA',
    'linkB',
    'anchorA',
    'anchorB',
    'length',
    'maxLength',
    'stiffness',
    'damping',
    'guides',
    'radiusA',
    'radiusB',
    'ratio',
    'stabilization',
    'collideConnected',
    'referenceRotation',
    'axis',
    'limits',
    'drive',
  ]);
  const { id, type, linkA, linkB, collideConnected = false } = descriptor;
  if (typeof id !== 'string' || !id.trim())
    throw new TypeError('expected a nonempty scene joint id');
  if (typeof collideConnected !== 'boolean')
    throw new TypeError('expected boolean collideConnected');
  if ((type === 'gear' || type === 'pulley') && a.world.dims === 2 && descriptor.axis !== undefined)
    throw new RangeError('planar shafts use the fixed +Z axis');
  if (a.multibody === b.multibody && descriptor.guides === undefined)
    throw new RangeError('expected distinct mechanisms in one world');
  const modelA = a.multibody,
    modelB = b.multibody;
  const i = modelA.links.findIndex((link) => link.id === linkA),
    j = modelB.links.findIndex((link) => link.id === linkB);
  if (i < 0 || j < 0) throw new RangeError('unknown scene joint link');
  const closure = compileRule(
    descriptor,
    i,
    j,
    forwardKinematics(modelA)[i]!,
    forwardKinematics(modelB)[j]!
  );
  if (descriptor.guides !== undefined) closure.cable = bindCable(a, b, closure, descriptor.guides);
  return Object.freeze({
    id,
    type,
    linkA,
    linkB,
    collideConnected,
    [binding]: { world: a.world, modelA, modelB, closure },
  });
}

/** Reaction storage for aggregating or rolling back adaptive substeps. */
export function sceneBinding(joint: MultibodySceneJoint) {
  if (!joint?.[binding]) throw new TypeError('expected a multibody scene joint');
  return joint[binding];
}

export function sceneRule(joint: MultibodySceneJoint) {
  return sceneBinding(joint).closure;
}

/** Read the state of a joint in the scene. */
export function multibodySceneJointState(joint: MultibodySceneJoint): MultibodySceneJointState {
  const { closure, modelA, modelB } = joint[binding];
  return sceneState(
    closure,
    forwardKinematics(modelA)[closure.a]!,
    forwardKinematics(modelB)[closure.b]!
  );
}

/** Replace a hinge or rail drive between steps. Omit to disconnect the actuator. */
export function setMultibodySceneJointDrive(joint: MultibodySceneJoint, drive?: MultibodyDrive) {
  joint[binding].closure.drive = sceneDrive(joint.type, drive);
}

type Owner = { scene: number; index: number };
type Edge = { a: Owner; b: Owner; closure: SceneRule; collideConnected: boolean };

/**
 * Assign disjoint coordinate ranges to the trees in one connected component.
 * Only the velocity solver uses this view. Kinematics, gravity and inertia
 * always come from the individual models. No extra rigid bodies are created.
 */
function assemble(
  parts: MotionPart[],
  offsets: number[],
  byModel: Map<Multibody, number>,
  edges: Edge[],
  reactions: { target: SceneRule; trial: SceneRule }[],
  shafts?: ReturnType<typeof shaftTrial>
) {
  const rules: SceneRule[] = [];
  if (parts.length === 1 && !edges.length && !shafts)
    return { rules, model: parts[0]!.model, frames: parts[0]!.frames, split() {} };
  const links: MultibodyNode[] = [],
    loops: MultibodyClosure[] = [],
    mimics: MultibodyMimic[] = [],
    clutches: ClutchRecord<number>[] = [],
    torqueConverters: TorqueConverterRecord<number>[] = [],
    shaftEngines: ShaftEngineRecord<number>[] = [],
    shaftGearboxes: ShaftGearboxRecord<number>[] = [],
    planetaries: PlanetaryRecord<number>[] = [];
  const size = parts.reduce((sum, p) => sum + p.model.velocity.length, 0);
  const model: Multibody = {
    links,
    loops,
    mimics,
    planetaries,
    clutches,
    torqueConverters,
    shaftEngines,
    shaftGearboxes,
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
    for (const l of part.mimics ?? []) mimics.push({ ...l, a: l.a + first, b: l.b + first });
    for (const p of part.shaftGearboxes ?? [])
      shaftGearboxes.push({ ...p, ports: p.ports.map((i) => (i === false ? false : i + first)) });
    for (const p of part.shaftEngines ?? [])
      shaftEngines.push({ ...p, ports: p.ports.map((i) => (i === false ? false : i + first)) });
    for (const p of part.torqueConverters ?? [])
      torqueConverters.push({ ...p, ports: p.ports.map((i) => (i === false ? false : i + first)) });
    for (const p of part.clutches ?? [])
      clutches.push({ ...p, ports: p.ports.map((i) => (i === false ? false : i + first)) });
    for (const p of part.planetaries ?? [])
      planetaries.push({ ...p, ports: p.ports.map((i) => (i === false ? false : i + first)) });
    model.position.set(part.position, q);
    model.velocity.set(part.velocity, v);
    q += part.position.length;
    v += part.velocity.length;
  }
  if (shafts) {
    const extra = shafts.assemble(offsets);
    planetaries.push(...extra.planetaries);
    clutches.push(...extra.clutches);
    torqueConverters.push(...extra.torqueConverters);
    shaftEngines.push(...extra.shaftEngines);
    shaftGearboxes.push(...extra.shaftGearboxes);
  }
  for (const { a, b, closure } of edges) {
    const trial = {
      ...closure,
      ...(closure.cable && {
        cable: trialCable(closure.cable, (model) => offsets[byModel.get(model)!]!),
      }),
      a: offsets[a.scene]! + a.index,
      b: offsets[b.scene]! + b.index,
      impulse: new Float64Array(3),
      force: new Float64Array(3),
      angularImpulse: new Float64Array(3),
      torque: new Float64Array(3),
      driveEffort: 0,
      limitImpulse: 0,
    };
    rules.push(trial);
    reactions.push({ target: closure, trial });
  }
  return {
    model,
    rules,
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

/** Form one contact block per connected component. Every contact trial
 * includes both the bilateral projection and the bounded controls. */
export function sceneGroups(
  scenes: readonly MultibodyScene[],
  parts: MotionPart[],
  joints: readonly MultibodySceneJoint[],
  dt: number,
  phase: MotionPhase,
  shaftNetwork?: MultibodyShaftNetwork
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
    for (const { model } of closure.cable?.nodes ?? []) {
      if (!model) continue;
      const guide = byModel.get(model);
      if (guide === undefined) throw new RangeError('missing cable guide participant');
      parent[root(a)] = root(guide);
    }
    edges.push({
      a: { scene: a, index: closure.a },
      b: { scene: b, index: closure.b },
      closure,
      collideConnected: joint.collideConnected,
    });
  }
  const shafts =
    shaftNetwork === undefined ? undefined : shaftTrial(shaftNetwork, scenes[0]!.world, byModel);
  if (shafts) for (const i of shafts.scenes) parent[root(i)] = root(shafts.scenes[0]!);
  const groups = new Map<number, number[]>();
  for (const index of scenes.keys()) {
    const key = root(index);
    const group = groups.get(key);
    if (group) group.push(index);
    else groups.set(key, [index]);
  }
  const byScene: ContactMechanism[] = [],
    offsets: number[] = [];
  const reactions: { target: SceneRule; trial: SceneRule }[] = [];
  const split: (() => void)[] = [];
  const checks: (() => void)[] = [];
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
      byModel,
      edges.filter((e) => root(e.a.scene) === key),
      reactions,
      shafts && root(shafts.scenes[0]!) === key ? shafts : undefined
    );
    const { model, frames } = block;
    const motion = prepareGroupMotion(
      model,
      dt,
      frames,
      members,
      sceneRows(model, frames, block.rules, dt, phase === 'impact'),
      phase
    );
    const mechanism = { model, frames, motion, state: motion.project(motion.free) };
    for (const i of indices) byScene[i] = mechanism;
    split.push(block.split);
    const pulleys = block.rules.flatMap(({ cable }) => (cable?.hasPulleys ? [cable] : []));
    if (pulleys.length)
      checks.push(() => {
        const end = members.flatMap(({ model }) => forwardKinematics(model));
        for (const route of pulleys) checkCableStep(route, frames, end);
      });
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
    validateGuides() {
      for (const check of checks) check();
    },
    prepareCommit() {
      for (const apply of split) apply();
      for (const { trial } of reactions) {
        // Pitch-line force acts at the contact point. Report its moment
        // about the shaft centre at the beginning of this solve.
        if (trial.pitchArm)
          trial.angularImpulse.set(cross(trial.pitchArm, Array.from(trial.impulse)));
        trial.force.set(finite(trial.impulse.map((x) => x / dt)));
        trial.torque.set(finite(trial.angularImpulse.map((x) => x / dt)));
      }
      const commitShafts = shafts?.prepareCommit(dt);
      return () => {
        commitShafts?.();
        for (const { target, trial } of reactions) {
          if (target.cable && trial.cable) {
            target.cable.impulses.set(trial.cable.impulses);
            target.cable.means.set(trial.cable.means);
          }
          target.impulse.set(trial.impulse);
          target.force.set(trial.force);
          target.angularImpulse.set(trial.angularImpulse);
          target.torque.set(trial.torque);
          target.driveEffort = trial.driveEffort;
          target.limitImpulse = trial.limitImpulse;
        }
      };
    },
  };
}
