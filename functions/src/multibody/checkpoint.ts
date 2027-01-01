/** Exact checkpoints for a shared world and its live reduced-coordinate bindings. */
import type { BodyHandle, ClutchRecord, World } from '@danielsimonjr/physjs-core';
import { fields, scalar, finite } from '../continuum/common';
import { checkOilHistory } from '../joints/torque-converter';
import { checkGearboxHistory } from '../joints/shaft-gearbox';
import { engineCommand } from '../joints/shaft-engine';
import { adjustClutch } from '../joints/clutch';
import { getBodyType } from '../world/bodies';
import { createWorld } from '../world/create-world';
import { encodeEnvelope, decodeEnvelope, snapshot, restore } from '../world/snapshot';
import {
  driveParameters,
  sphereDrive,
  type Multibody,
  type MultibodyDrive,
  type MultibodySphericalDrive,
} from './model';
import { validateMapping } from './integration';
import { sceneBinding, type MultibodySceneJoint } from './scene-joints';
import { sceneDrive } from './scene-rows';
import { shaftBinding, type MultibodyShaftNetwork } from './scene-shafts';
import type { MultibodyScene } from './scene';

export interface MultibodyCheckpointOptions {
  readonly shaftNetwork?: MultibodyShaftNetwork;
  readonly joints?: readonly MultibodySceneJoint[];
}

type State = { version: 1; topology: Uint8Array; values: unknown[] };
type Restoration = { magic: 'PHYSJS-MULTIBODY'; world: Uint8Array; reduced: State };

export function checkTopology(a: Uint8Array, b: Uint8Array) {
  if (!(b instanceof Uint8Array) || a.length !== b.length || a.some((v, i) => v !== b[i]))
    throw new RangeError('multibody checkpoint topology mismatch');
}

/** Body and collider identities must still resolve to the same objects. Poses,
 * actuator settings, impulses and contact caches belong to the saved world. */
function rigidTopology({ dims, integrator, bodies, colliders, joints }: World) {
  const devices = (list?: ReadonlyMap<string, { ports: readonly unknown[] }>) =>
    list && [...list].map(([id, p]) => [id, p.ports]);
  return new Uint8Array(
    encodeEnvelope({
      dims,
      integrator,
      live: bodies.alive.slice(0, bodies.size),
      generation: bodies.generation.slice(0, bodies.size),
      types: bodies.typeIndex.slice(0, bodies.size),
      shapes: [...colliders.byHandle].map(([h, c]) => [
        h,
        c.body,
        c.shape,
        c.offset,
        c.rotation,
        c.parentChain,
      ]),
      joints: [...joints.byHandle].map(([h, j]) => [
        h,
        j.type,
        j.bodyA,
        j.bodyB,
        j.localAxisA,
        j.localAxisB,
        j.localAnchorA,
        j.localAnchorB,
        j.mimic,
        j.transmission,
      ]),
      planetaries: devices(joints.planetaries),
      clutches: devices(joints.clutches),
      converters: devices(joints.torqueConverters),
      ...(joints.shaftGearboxes?.size && { gearboxes: devices(joints.shaftGearboxes) }),
      ...(joints.shaftEngines?.size && { engines: devices(joints.shaftEngines) }),
    })
  );
}

function quaternion(q: ArrayLike<number>, i: number) {
  if (Math.abs(Math.hypot(q[i]!, q[i + 1]!, q[i + 2]!, q[i + 3]!) - 1) > 1e-8)
    throw new RangeError('invalid checkpoint orientation');
}

/** Enumerate the static and dynamic parts in the same order on capture and
 * restore. No live buffer is modified until the very last value is checked.
 *
 * Older checkpoints store no angular reactions for loops. Only point and distance
 * loops existed then, and their angular reactions are zero. */
export function reducedCheckpoint(
  scenes: readonly MultibodyScene[],
  options: MultibodyCheckpointOptions,
  saved?: State
) {
  try {
    return enumerate(scenes, options, saved);
  } catch (error) {
    if (!saved) throw error;
    try {
      const loops = scenes.flatMap((s) => s.multibody.loops ?? []);
      if (loops.length && loops.every((l) => l.type === 'point' || l.type === 'distance'))
        return enumerate(scenes, options, saved, true);
    } catch {
      // The first error describes the current format.
    }
    throw error;
  }
}

function enumerate(
  scenes: readonly MultibodyScene[],
  options: MultibodyCheckpointOptions,
  saved?: State,
  linearLoops = false
) {
  fields('checkpoint options', options, ['shaftNetwork', 'joints']);
  if (!Array.isArray(scenes) || !scenes.length) throw new RangeError('expected multibody scenes');
  if (saved !== undefined && (saved?.version !== 1 || !Array.isArray(saved.values)))
    throw new RangeError('invalid reduced checkpoint');
  const world: World = scenes[0]!.world;
  const values: unknown[] = [],
    writes: (() => void)[] = [];
  const buffers = new Set<ArrayBufferLike>();
  let next = 0;
  function value<T>(current: T): T {
    values.push(current);
    if (!saved) return current;
    if (next >= saved.values.length) throw new RangeError('missing reduced checkpoint field');
    return saved.values[next++] as T;
  }
  function array(target: Float64Array) {
    const source = value(target);
    if (!(source instanceof Float64Array) || source.length !== target.length)
      throw new RangeError('invalid checkpoint state array');
    if (buffers.has(target.buffer)) throw new RangeError('shared multibody checkpoint buffer');
    buffers.add(target.buffer);
    finite(source);
    if (saved) writes.push(() => target.set(source));
    return source;
  }
  function angularReaction(target: Float64Array) {
    if (!linearLoops) {
      array(target);
      return;
    }
    values.push(target);
    writes.push(() => target.fill(0));
  }
  function reaction<T extends { impulse: Float64Array; force: Float64Array }>(p: T) {
    const { impulse, force, ...definition } = p;
    array(impulse);
    array(force);
    return definition;
  }
  function pack(c: ClutchRecord<number>) {
    const { limits, modulation, thermal, ...definition } = reaction(c);
    const settings = value({ torqueLimit: limits, modulation });
    if (
      !Array.isArray(settings?.torqueLimit) ||
      !Number.isFinite(settings.modulation) ||
      settings.modulation < 0 ||
      settings.modulation > 1
    )
      throw new RangeError('invalid checkpoint clutch');
    // Validate on independent buffers. An adjustment normally clears reactions.
    const trial = { ...c, impulse: new Float64Array(2), force: new Float64Array(2) };
    adjustClutch(trial, settings);
    if (saved)
      writes.push(() => {
        c.limits = trial.limits;
        c.modulation = trial.modulation;
      });
    if (!thermal) return definition;
    const { state, ...properties } = thermal;
    const [energy, generated] = array(state);
    const temperature = properties.ambientTemperature + energy! / properties.heatCapacity;
    if (generated! < 0 || !Number.isFinite(temperature) || temperature < -273.15 - 1e-10)
      throw new RangeError('invalid checkpoint thermal state');
    return { ...definition, thermal: properties };
  }
  function devices(
    d: Pick<
      Multibody,
      'planetaries' | 'clutches' | 'torqueConverters' | 'shaftEngines' | 'shaftGearboxes'
    >
  ) {
    return {
      planetaries: d.planetaries?.map((p) => {
        const { bearings, ...def } = reaction(p);
        return { ...def, bearings: bearings && reaction(bearings) };
      }),
      clutches: d.clutches?.map(pack),
      torqueConverters: d.torqueConverters?.map((c) => {
        const { thermal, ...def } = reaction(c);
        if (!thermal) return def;
        const { state, ...properties } = thermal;
        checkOilHistory(thermal, array(state));
        return { ...def, thermal: properties };
      }),
      ...(d.shaftGearboxes?.length && {
        shaftGearboxes: d.shaftGearboxes.map((b) => {
          const { selector, state, ...definition } = reaction(b);
          const current = value(selector);
          checkGearboxHistory(b, current, array(state));
          if (saved)
            writes.push(() => {
              b.selector = current;
            });
          return definition;
        }),
      }),
      ...(d.shaftEngines?.length && {
        shaftEngines: d.shaftEngines.map((e) => {
          const { command, state, loads, ...definition } = reaction(e);
          const current = engineCommand(value(command), !!e.governor);
          const [running, opening] = array(state);
          if ((running !== 0 && running !== 1) || opening! < 0 || opening! > 1)
            throw new RangeError('invalid checkpoint engine state');
          if (saved)
            writes.push(() => {
              e.command = current;
            });
          return { ...definition, loads: reaction(loads) };
        }),
      }),
    };
  }
  const participants = new Map<Multibody, number>();
  const handles = new Set<BodyHandle>();
  const models = (scenes as readonly MultibodyScene[]).map((scene, i) => {
    const { multibody: m, bodies, root } = scene;
    if (scene.world !== world || participants.has(m))
      throw new RangeError('expected distinct models in one world');
    participants.set(m, i);
    const mapped = validateMapping(m, bodies);
    for (const handle of mapped.keys()) {
      if (handles.has(handle) || getBodyType(world, handle) !== 'kinematic-position')
        throw new RangeError('invalid checkpoint link binding');
      handles.add(handle);
    }
    if (root !== undefined && !mapped.has(root)) {
      if (handles.has(root) || getBodyType(world, root) !== 'static')
        throw new RangeError('invalid checkpoint root');
      handles.add(root);
    }
    const time = scalar('checkpoint time', value(m.time), 'nonNegative');
    if (saved)
      writes.push(() => {
        m.time = time;
      });
    const q = array(m.position);
    array(m.velocity);
    array(m.motorEffort);
    array(m.limitImpulse);
    const links = m.links.map((l) => {
      const { drive, spherical, ...geometry } = l;
      if (l.floating || spherical) quaternion(q, l.qIndex + (l.floating ? 3 : 0));
      if (spherical) {
        const { drive: servo, ...limits } = spherical;
        const d = value<MultibodySphericalDrive | undefined>(servo);
        if (d !== undefined) {
          sphereDrive(d);
          quaternion(d.target, 0);
        }
        if (saved)
          writes.push(() => {
            spherical.drive = d;
          });
        return { ...geometry, spherical: limits };
      }
      if (!l.floating && l.dof >= 0) {
        const d = value<MultibodyDrive | undefined>(drive);
        if (d !== undefined) driveParameters(d);
        if (saved)
          writes.push(() => {
            l.drive = d;
          });
      }
      return geometry;
    });
    return {
      links,
      bodies,
      root,
      gravity: m.gravity,
      loops: m.loops?.map((l) => {
        const { angularImpulse, torque, ...spec } = reaction(l);
        angularReaction(angularImpulse);
        angularReaction(torque);
        return spec;
      }),
      mimics: m.mimics?.map(reaction),
      ...devices(m),
    };
  });
  function owner(model: Multibody) {
    const i = participants.get(model);
    if (i === undefined) throw new RangeError('missing checkpoint participant');
    return i;
  }
  const ids = new Set<string>();
  const joints = (options.joints ?? []).map((j) => {
    const { world: bound, modelA, modelB, closure } = sceneBinding(j);
    if (ids.has(j.id) || bound !== world) throw new RangeError('invalid checkpoint joint binding');
    ids.add(j.id);
    const { drive, driveEffort, limitImpulse, cable, angularImpulse, torque, ...spec } =
      reaction(closure);
    const d = value(drive);
    if (d !== undefined) sceneDrive(closure.kind, d);
    const effort = scalar('drive effort', value(driveEffort), 'finite');
    const limit = scalar('limit impulse', value(limitImpulse), 'finite');
    if (saved)
      writes.push(() => {
        closure.drive = d;
        closure.driveEffort = effort;
        closure.limitImpulse = limit;
      });
    array(angularImpulse);
    array(torque);
    if (cable) {
      array(cable.impulses);
      array(cable.means);
    }
    return {
      a: owner(modelA),
      b: owner(modelB),
      collide: j.collideConnected,
      spec,
      guides: cable?.nodes.map(({ model, ...node }) => ({ ...node, owner: model && owner(model) })),
    };
  });
  let shafts;
  if (options.shaftNetwork !== undefined) {
    const s = shaftBinding(options.shaftNetwork);
    if (s.world !== world) throw new RangeError('checkpoint network belongs to another world');
    shafts = {
      ports: s.refs.map(({ name, model, index }) => [name, owner(model), index]),
      ...devices(s.devices),
    };
  }
  const proxies = [...world.colliders.byHandle]
    .filter(([, c]) => handles.has(c.body))
    .map(([h, c]) => [h, c.body, c.shape, c.rotation, c.offset]);
  const topology = new Uint8Array(encodeEnvelope({ models, joints, shafts, proxies }));
  if (saved) {
    if (next !== saved.values.length) throw new RangeError('unexpected checkpoint field count');
    checkTopology(topology, saved.topology);
  }
  const state: State = { version: 1, topology, values };
  return {
    state,
    commit() {
      for (const apply of writes) apply();
    },
  };
}

/** Store the complete rigid world with a coordinated reduced state. Pass all
 * mechanisms in stable order and the same active joints and shaft network. */
export function snapshotMultibodyScenes(
  scenes: readonly MultibodyScene[],
  options: MultibodyCheckpointOptions = {}
): ArrayBuffer {
  const { state } = reducedCheckpoint(scenes, options);
  return encodeEnvelope({
    magic: 'PHYSJS-MULTIBODY',
    world: new Uint8Array(snapshot(scenes[0]!.world)),
    reduced: state,
  } satisfies Restoration);
}

/** Restore trusted bytes into matching preassembled objects. Rejects topology
 * changes before updating the world, any mechanism or shared reactions. */
export function restoreMultibodyScenes(
  scenes: readonly MultibodyScene[],
  data: ArrayBuffer | Uint8Array,
  options: MultibodyCheckpointOptions = {}
): void {
  const packet = decodeEnvelope(data) as Restoration;
  if (
    packet?.magic !== 'PHYSJS-MULTIBODY' ||
    !(packet.world instanceof Uint8Array) ||
    !packet.reduced
  )
    throw new RangeError('invalid multibody checkpoint');
  const { commit } = reducedCheckpoint(scenes, options, packet.reduced);
  const world = scenes[0]!.world;
  const copy = createWorld({ dims: world.dims, integrator: world.integrator });
  restore(copy, packet.world);
  checkTopology(rigidTopology(world), rigidTopology(copy));
  scalar('world time', copy.time, 'nonNegative');
  if (!Number.isSafeInteger(copy.steps) || copy.steps < 0)
    throw new RangeError('invalid checkpoint step count');
  restore(world, packet.world);
  commit();
}
