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
import { INTEGRATORS } from '../dynamics/integrators';
import { SAMPLE_LAYOUT, loadSample } from '../dynamics/sample';
import { wakeSlot } from '../dynamics/sleep';
import { addBody, getBodyType, setPosition, setRotation } from '../world/bodies';
import { addColliders } from '../world/colliders';
import { requireSlot } from '../world/handles';
import { snapshot, restore } from '../world/snapshot';
import { stepWithPhases } from '../world/step';
import { solveLinkContacts, type MultibodyContact } from './contact';
import { forwardKinematics, jointValues } from './dynamics';
import { linkPoses, validateMapping } from './integration';
import type { Multibody } from './model';
import { commitStep, prepareMotion, trialState } from './step';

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
  /** By default skip direct parent-child pairs. */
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
    } else integrator.position(store, slot, dt);
  }
}

/** Step both state records once. Return the impulses at solved link contact points.
 * Any failed solve or invalid final pose rolls back both records. */
export function stepMultibodyScene(
  scene: MultibodyScene,
  dt: number,
  options: MultibodySceneOptions = {}
): MultibodyContact[] {
  const { world, multibody: m, bodies } = scene;
  scalar('dt', dt);
  fields('multibody step', options, ['efforts', 'iterations', 'selfCollision']);
  const {
    selfCollision = 'nonAdjacent',
    iterations = world.solver.options?.iterations ?? SOLVER_DEFAULTS.iterations,
  } = options;
  if (!['none', 'nonAdjacent', 'all'].includes(selfCollision))
    throw new RangeError('invalid selfCollision');
  if (!Number.isSafeInteger(iterations) || iterations < 1)
    throw new RangeError('expected positive integer iterations');
  const effort =
    options.efforts === undefined
      ? new Array<number>(m.velocity.length).fill(0)
      : jointValues(m, 'efforts', options.efforts);
  validateMapping(m, bodies);
  const indices = new Map<BodyHandle, number>();
  for (const [i, link] of m.links.entries()) {
    const body = bodies.get(link.id);
    if (body === undefined) continue;
    if (world.targets?.has(body)) throw new RangeError('link already has a kinematic target');
    indices.set(body, i);
  }
  const fixedRoot = scene.root !== undefined && !indices.has(scene.root) ? scene.root : undefined;
  if (fixedRoot !== undefined && getBodyType(world, fixedRoot) !== 'static')
    throw new RangeError('expected a static root or a mapped floating base');
  const owner = (body: BodyHandle) => (body === fixedRoot ? -1 : indices.get(body));
  for (const joint of world.joints.byHandle.values()) {
    if (indices.has(joint.bodyA) || indices.has(joint.bodyB))
      throw new RangeError('cannot attach a world joint to a mapped link');
  }
  const trial = trialState(m);
  const frames = forwardKinematics(trial);
  const motion = prepareMotion(trial, dt, effort, frames);
  const saved = snapshot(world);
  try {
    sync(scene, frames);
    // Include proxy/static and proxy/proxy pairs in broadphase. Only the
    // detection pass sees dynamic type flags. Keep inverse mass zero and
    // restore the original type before integrating any rigid body.
    const types = world.bodies.typeIndex;
    const slots = Array.from(indices.keys(), (body) => requireSlot(world.bodies, body));
    const dynamic = BODY_TYPES.findIndex((t) => t.dynamic);
    const prescribed = BODY_TYPES.findIndex((t) => t.name === 'kinematic-position');
    for (const slot of slots) types[slot] = dynamic;
    const coupled: ContactManifold[] = [];
    let results: MultibodyContact[] = [];
    stepWithPhases(
      world,
      dt,
      () => {
        for (const slot of slots) types[slot] = prescribed;
        for (const contact of coupled)
          for (const handle of [contact.bodyA, contact.bodyB]) {
            const slot = requireSlot(world.bodies, handle);
            if (world.bodies.fields.asleep[slot]) wakeSlot(world, slot);
          }
        integrate(world, dt, 'velocity');
      },
      () => {
        results = solveLinkContacts(world, trial, indices, frames, motion, coupled, dt, iterations);
        integrate(world, dt, 'position');
      },
      {
        filter(contact) {
          const a = owner(contact.bodyA),
            b = owner(contact.bodyB);
          if (a === undefined || b === undefined || selfCollision === 'all') return true;
          return selfCollision !== 'none' && m.links[a]?.parent !== b && m.links[b]?.parent !== a;
        },
        preSolve(contact) {
          if (!indices.has(contact.bodyA) && !indices.has(contact.bodyB)) return;
          // Retain normal contact events but avoid a second, infinite-mass response.
          coupled.push(contact);
          return false;
        },
      }
    );
    sync(scene, forwardKinematics(trial));
    commitStep(m, trial, dt);
    return results;
  } catch (error) {
    restore(world, saved);
    throw error;
  }
}
