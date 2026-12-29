/** One-step coupling between an articulated system and a PhysJS world. */
import {
  BODY_TYPES,
  SOLVER_DEFAULTS,
  type World,
  type BodyHandle,
  type ColliderDescriptor,
  type NumericInput,
  type ContactManifold,
} from '@danielsimonjr/physjs-core';
import { fields, scalar } from '../continuum/common';
import { INTEGRATORS, positionModel } from '../dynamics/integrators';
import { SAMPLE_LAYOUT, loadSample } from '../dynamics/sample';
import { addBody, getBodyType, setPosition, setRotation } from '../world/bodies';
import { addColliders } from '../world/colliders';
import { snapshot, restore } from '../world/snapshot';
import { stepWithPhases } from '../world/step';
import {
  solveLinkContacts,
  wakeLinkContacts,
  type MultibodyContact,
  type ContactLink,
} from './contact';
import { forwardKinematics, jointValues } from './dynamics';
import { linkPoses, validateMapping } from './integration';
import type { Multibody } from './model';
import { prepareCommit, trialState } from './step';
import { sceneGroups, type MultibodySceneJoint } from './scene-joints';

export interface MultibodyScene {
  readonly world: World;
  readonly multibody: Multibody;
  /** A kinematic-position collision proxy for each participating link ID. */
  readonly bodies: ReadonlyMap<string, BodyHandle>;
  /** URDF base handle. A static base participates in self-contact filtering. */
  readonly root?: BodyHandle;
}

export interface MultibodySceneOptions {
  /** External generalized forces and torques, ordered like multibody.velocity. */
  readonly efforts?: NumericInput;
  /** Contact sweeps. Defaults to the world solver iteration count. */
  readonly iterations?: number;
  /** By default skip direct parent-child and loop-connected pairs. */
  readonly selfCollision?: 'none' | 'nonAdjacent' | 'all';
}

function sync(scene: MultibodyScene, frames: ReturnType<typeof forwardKinematics>) {
  for (const { handle, position, rotation } of linkPoses(scene.world, frames, scene.bodies)) {
    setPosition(scene.world, handle, position);
    setRotation(scene.world, handle, rotation);
  }
}

/** Attach body-local collider lists to selected link COM frames in an existing world. */
export function createMultibodyScene(
  world: World,
  multibody: Multibody,
  colliders: ReadonlyMap<string, readonly ColliderDescriptor[]>
): MultibodyScene {
  const frames = forwardKinematics(multibody);
  const ids = new Set(frames.map((f) => f.id));
  const saved = snapshot(world);
  try {
    const bodies = new Map<string, BodyHandle>();
    for (const [id, list] of colliders) {
      if (!ids.has(id)) throw new RangeError('unknown link ' + id);
      if (!Array.isArray(list)) throw new TypeError('expected collider list');
      const handle = addBody(world, { type: 'kinematic-position' });
      addColliders(world, handle, list);
      bodies.set(id, handle);
    }
    const scene = { world, multibody, bodies };
    sync(scene, frames);
    return scene;
  } catch (error) {
    restore(world, saved);
    throw error;
  }
}

/** Advance ordinary rigid bodies with the world's configured integration phases. */
function integrate(world: World, dt: number, phase: 'velocity' | 'position') {
  const store = world.bodies;
  const integrator = INTEGRATORS[world.integrator];
  const sample = new Float64Array(SAMPLE_LAYOUT.length);
  for (let slot = 0; slot < store.size; slot++) {
    if (!store.alive[slot] || store.fields.asleep[slot]) continue;
    const row = BODY_TYPES[store.typeIndex[slot]!]!;
    if (!row.integrates) continue;
    if (phase === 'velocity') {
      loadSample(world, slot, row, dt, sample);
      integrator.velocity(store, slot, sample, dt);
    } else INTEGRATORS[positionModel(world, slot)].position(store, slot, dt);
  }
}

/** One participant in a shared world step. Inputs apply only to this mechanism. */
export interface MultibodySceneEntry
  extends MultibodyScene, Pick<MultibodySceneOptions, 'efforts' | 'selfCollision'> {}

export interface MultibodyScenesOptions {
  /** Active point and distance joints between the submitted mechanisms. */
  readonly joints?: readonly MultibodySceneJoint[];
  /** Common contact sweeps, defaulting to the world solver iteration count. */
  readonly iterations?: number;
}

/** Scene indices disambiguate repeated link IDs. Ordinary rigid bodies have no index. */
export interface MultibodySceneContact extends MultibodyContact {
  readonly sceneA: number | undefined;
  readonly sceneB: number | undefined;
}

/** Advance one mechanism and its rigid surroundings. */
export function stepMultibodyScene(
  scene: MultibodyScene,
  dt: number,
  options: MultibodySceneOptions = {}
): MultibodyContact[] {
  fields('multibody step', options, ['efforts', 'iterations', 'selfCollision']);
  const { efforts, selfCollision, iterations } = options;
  return advance(
    [
      {
        world: scene.world,
        multibody: scene.multibody,
        bodies: scene.bodies,
        ...(scene.root !== undefined && { root: scene.root }),
        ...(efforts !== undefined && { efforts }),
        ...(selfCollision !== undefined && { selfCollision }),
      },
    ],
    dt,
    iterations
  ).contacts;
}

/** Advance all listed mechanisms and their common world once, atomically. */
export function stepMultibodyScenes(
  scenes: readonly MultibodySceneEntry[],
  dt: number,
  options: MultibodyScenesOptions = {}
): MultibodySceneContact[] {
  fields('multibody scenes step', options, ['iterations', 'joints']);
  if (!Array.isArray(scenes) || !scenes.length)
    throw new TypeError('expected at least one multibody scene');
  for (const entry of scenes)
    fields('multibody scene entry', entry, [
      'world',
      'multibody',
      'bodies',
      'root',
      'efforts',
      'selfCollision',
    ]);
  const { contacts, owners } = advance(scenes, dt, options.iterations, options.joints);
  return contacts.map((point) => ({
    ...point,
    sceneA: owners.get(point.contact.bodyA)?.scene,
    sceneB: owners.get(point.contact.bodyB)?.scene,
  }));
}

function advance(
  scenes: readonly MultibodySceneEntry[],
  dt: number,
  sweeps: number | undefined,
  joints: readonly MultibodySceneJoint[] = []
) {
  scalar('dt', dt);
  const world = scenes[0]!.world;
  const iterations =
    sweeps === undefined
      ? (world.solver.options?.iterations ?? SOLVER_DEFAULTS.iterations)
      : sweeps;
  if (!Number.isSafeInteger(iterations) || iterations < 1)
    throw new RangeError('expected positive integer iterations');
  const links = new Map<BodyHandle, ContactLink>();
  const owners = new Map<BodyHandle, { scene: number; index: number }>();
  const states = new Set<Float64Array>();
  const parts = scenes.map((scene, i) => {
    const { multibody: m, bodies, selfCollision = 'nonAdjacent' } = scene;
    if (scene.world !== world) throw new RangeError('all mechanisms must share one world');
    if (!['none', 'nonAdjacent', 'all'].includes(selfCollision))
      throw new RangeError('invalid selfCollision');
    // Distinct wrappers can still share an underlying model. Reject these
    // before computing forces, even if their collider maps are disjoint.
    for (const field of [
      m.position,
      m.velocity,
      m.motorEffort,
      m.limitImpulse,
      ...(m.loops ?? []).flatMap((l) => [l.impulse, l.force]),
    ]) {
      if (states.has(field)) throw new RangeError('expected distinct multibody states');
      states.add(field);
    }
    const effort =
      scene.efforts === undefined
        ? new Array<number>(m.velocity.length).fill(0)
        : jointValues(m, 'efforts', scene.efforts);
    const mapped = validateMapping(m, bodies);
    const model = trialState(m);
    const frames = forwardKinematics(model);
    for (const [index, link] of m.links.entries()) {
      const body = bodies.get(link.id);
      if (body === undefined) continue;
      if (owners.has(body)) throw new RangeError('body belongs to multiple mechanisms');
      if (world.targets?.has(body)) throw new RangeError('link already has a kinematic target');
      owners.set(body, { scene: i, index });
    }
    if (scene.root !== undefined && !mapped.has(scene.root)) {
      if (owners.has(scene.root)) throw new RangeError('body belongs to multiple mechanisms');
      if (getBodyType(world, scene.root) !== 'static')
        throw new RangeError('expected a static root or a mapped floating base');
      owners.set(scene.root, { scene: i, index: -1 });
    }
    return { model, frames, effort };
  });
  const groups = sceneGroups(scenes, parts, joints, dt);
  for (const [body, owner] of owners) if (owner.index >= 0) links.set(body, groups.link(owner));
  for (const joint of world.joints.byHandle.values())
    if (links.has(joint.bodyA) || links.has(joint.bodyB))
      throw new RangeError('cannot attach a world joint to a mapped link');

  const saved = snapshot(world);
  try {
    parts.forEach(({ frames }, i) => sync(scenes[i]!, frames));
    const coupled: ContactManifold[] = [];
    let contacts: MultibodyContact[] = [];
    stepWithPhases(
      world,
      dt,
      () => {
        wakeLinkContacts(world, links, coupled, dt);
        integrate(world, dt, 'velocity');
      },
      () => {
        contacts = solveLinkContacts(world, groups.mechanisms, links, coupled, dt, iterations);
        integrate(world, dt, 'position');
      },
      {
        filter(contact) {
          const a = owners.get(contact.bodyA),
            b = owners.get(contact.bodyB);
          if (!a || !b) return true;
          if (a.scene !== b.scene) return !groups.excludes(a, b);
          const { selfCollision, multibody: m } = scenes[a.scene]!;
          if (selfCollision === 'all') return true;
          return (
            selfCollision !== 'none' &&
            m.links[a.index]?.parent !== b.index &&
            m.links[b.index]?.parent !== a.index &&
            !m.loops?.some(
              (loop) =>
                loop.b >= 0 &&
                ((loop.a === a.index && loop.b === b.index) ||
                  (loop.a === b.index && loop.b === a.index))
            )
          );
        },
        preSolve(contact) {
          if (!links.has(contact.bodyA) && !links.has(contact.bodyB)) return;
          // Keep the ordinary event queue, with exactly one finite-mass response.
          coupled.push(contact);
          return false;
        },
      },
      new Set(links.keys())
    );
    const publishJoints = groups.prepareCommit();
    const publish = parts.map(({ model }, i) => {
      const scene = scenes[i]!;
      sync(scene, forwardKinematics(model));
      return prepareCommit(scene.multibody, model, dt);
    });
    for (const commit of publish) commit();
    publishJoints();
    return { contacts, owners };
  } catch (error) {
    restore(world, saved);
    throw error;
  }
}
