import type { SweepPass } from '../collision/contact-simplex';
/** One-step coupling between an articulated system and a PhysJS world. */
import {
  BODY_TYPES,
  COLLISION_DEFAULTS,
  SOLVER_DEFAULTS,
  type World,
  type BodyHandle,
  type ColliderDescriptor,
  type NumericInput,
  type ContactManifold,
} from '@danielsimonjr/physjs-core';
import { fields, scalar } from '../continuum/common';
import { scenePhases, type RigidPhases } from '../wasm';
import { addBody, getBodyType, setPosition, setRotation } from '../world/bodies';
import { addColliders } from '../world/colliders';
import { snapshot, restore } from '../world/snapshot';
import { beginStep, type step } from '../world/step';
import { solveRows, type Row, type SolverBatch } from '../dynamics/solver';
import { requireSlot } from '../world/handles';
import { wakeSlot } from '../dynamics/sleep';
import { jointLinks } from '../joints/rows';
import { updateHingeAngles } from '../joints/joints';
import {
  solveLinkContacts,
  wakeLinkContacts,
  type MultibodyContact,
  type ContactLink,
  type ContactMechanism,
} from './contact';
import { collectBridgeJoints, wakeLinkJoints } from './scene-world-joints';
import { continuousSceneStep, linkImpact, type MultibodyContinuousOptions } from './continuous';
import { forwardKinematics, jointValues } from './dynamics';
import { linkPoses, validateMapping } from './integration';
import type { Multibody } from './model';
import { prepareCommit, trialState } from './step';
import type { MultibodyShaftNetwork } from './scene-shafts';
import { sceneGroups, type MultibodySceneJoint } from './scene-joints';
import { contactFraction, limitProbe } from './acceleration';

/** Multibody model and its connection to the scene. */
export interface MultibodyScene {
  readonly world: World;
  readonly multibody: Multibody;
  /** A kinematic-position collision proxy for each participating link ID. */
  readonly bodies: ReadonlyMap<string, BodyHandle>;
  /** URDF base handle. A static base participates in self-contact filtering. */
  readonly root?: BodyHandle;
}

/** Settings for a single multibody scene. */
export interface MultibodySceneOptions {
  /** Use step (default) or createWasmStepper() for the rigid phases and independent constraint pairs. */
  readonly rigidStepper?: typeof step;
  /** Split at swept link impacts. Defaults to discrete detection. */
  readonly continuous?: boolean | MultibodyContinuousOptions;
  /** Alternate link sweeps with the rigid contact and joint islands they touch. Defaults to false. */
  readonly coupleRigidBodies?: boolean;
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

/** Collect the rigid bodies connected to any mechanism before assembling
 * the rigid rows. Carry a wake along this path before integrating gravity.
 * Static and prescribed supports cannot join separate stacks.
 * Unrelated islands retain the ordinary world's wake timing. */
function collectStacks(
  world: World,
  links: ReadonlyMap<BodyHandle, ContactLink>,
  coupled: ContactManifold[],
  ordinary: ContactManifold[],
  slots: Set<number>
) {
  const { fields, typeIndex } = world.bodies;
  type Node = number | ContactMechanism;
  const graph = new Map<Node, Node[]>();
  const driven = new Set<Node>();
  const node = (handle: BodyHandle) => {
    const link = links.get(handle);
    if (link) return link.mechanism;
    const slot = requireSlot(world.bodies, handle);
    return BODY_TYPES[typeIndex[slot]!]!.dynamic ? slot : undefined;
  };
  const connect = (a: Node, b: Node) => {
    const neighbours = graph.get(a);
    if (neighbours) neighbours.push(b);
    else graph.set(a, [b]);
  };
  const pushes = (handle: BodyHandle) => {
    const at = 3 * requireSlot(world.bodies, handle);
    return [0, 1, 2].some(
      (i) => fields.linearVelocity[at + i] !== 0 || fields.angularVelocity[at + i] !== 0
    );
  };
  for (const { bodyA, bodyB } of [...coupled, ...ordinary, ...jointLinks(world)]) {
    const a = node(bodyA),
      b = node(bodyB);
    if (a !== undefined && b !== undefined) {
      connect(a, b);
      connect(b, a);
      // Another moving mechanism can drive this one even when the
      // local contact with a sleeper has no initial relative speed.
      if (
        typeof a !== 'number' &&
        typeof b !== 'number' &&
        a !== b &&
        (a.state.velocity.some(Boolean) || b.state.velocity.some(Boolean))
      )
        driven.add(a);
    } else if (a !== undefined && pushes(bodyB)) driven.add(a);
    else if (b !== undefined && pushes(bodyA)) driven.add(b);
  }
  const seen = new Set<Node>();
  for (const root of graph.keys()) {
    if (typeof root === 'number' || seen.has(root)) continue;
    const queue: Node[] = [root];
    seen.add(root);
    let awake = false;
    for (const item of queue) {
      if (typeof item === 'number') slots.add(item);
      if (
        driven.has(item) ||
        (typeof item === 'number' && !fields.asleep[item] && !fields.sleepTimer[item])
      )
        awake = true;
      for (const adjacent of graph.get(item) ?? [])
        if (!seen.has(adjacent)) {
          seen.add(adjacent);
          queue.push(adjacent);
        }
    }
    if (awake)
      for (const item of queue)
        if (typeof item === 'number' && fields.asleep[item]) wakeSlot(world, item);
  }
}

/** One participant in a shared world step. Inputs apply only to this mechanism. */
export interface MultibodySceneEntry
  extends MultibodyScene, Pick<MultibodySceneOptions, 'efforts' | 'selfCollision'> {}

/** Settings shared by a set of multibody scenes. */
export interface MultibodyScenesOptions {
  /** Use step (default) or createWasmStepper() for the rigid phases and independent constraint pairs. */
  readonly rigidStepper?: typeof step;
  /** Split at swept link impacts. Defaults to discrete detection. */
  readonly continuous?: boolean | MultibodyContinuousOptions;
  /** Alternate link sweeps with the rigid contact and joint islands they touch. Defaults to false. */
  readonly coupleRigidBodies?: boolean;
  /** Coupled shaft devices sharing rotary links across trees. */
  readonly shaftNetwork?: MultibodyShaftNetwork;
  /** Active joints between the submitted mechanisms. */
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
  fields('multibody step', options, [
    'efforts',
    'iterations',
    'rigidStepper',
    'selfCollision',
    'coupleRigidBodies',
    'continuous',
  ]);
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
    iterations,
    options.coupleRigidBodies,
    [],
    options.continuous,
    scenePhases(options.rigidStepper)
  ).contacts;
}

/** Advance all listed mechanisms and their common world once, atomically. */
export function stepMultibodyScenes(
  scenes: readonly MultibodySceneEntry[],
  dt: number,
  options: MultibodyScenesOptions = {}
): MultibodySceneContact[] {
  fields('multibody scenes step', options, [
    'iterations',
    'rigidStepper',
    'joints',
    'shaftNetwork',
    'coupleRigidBodies',
    'continuous',
  ]);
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
  const { contacts, owners } = advance(
    scenes,
    dt,
    options.iterations,
    options.coupleRigidBodies,
    options.joints,
    options.continuous,
    scenePhases(options.rigidStepper),
    options.shaftNetwork
  );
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
  coupleRigidBodies = false,
  joints: readonly MultibodySceneJoint[] = [],
  continuous: boolean | MultibodyContinuousOptions = false,
  phases: RigidPhases,
  shaftNetwork?: MultibodyShaftNetwork
) {
  if (continuous === false)
    return advanceOnce(scenes, dt, sweeps, coupleRigidBodies, joints, false, phases, shaftNetwork);
  // Even effort arrays aliasing a model's live state are held for the full call.
  const entries = scenes.map((s) =>
    s.efforts === undefined ? s : { ...s, efforts: jointValues(s.multibody, 'efforts', s.efforts) }
  );
  return continuousSceneStep(
    entries,
    dt,
    continuous,
    joints,
    (h, impulseDuration, hints) =>
      advanceOnce(
        entries,
        h,
        sweeps,
        coupleRigidBodies,
        joints,
        true,
        phases,
        shaftNetwork,
        impulseDuration,
        hints
      ),
    shaftNetwork
  );
}

function advanceOnce(
  scenes: readonly MultibodySceneEntry[],
  dt: number,
  sweeps: number | undefined,
  coupleRigidBodies: boolean,
  joints: readonly MultibodySceneJoint[],
  probe: boolean,
  phases: RigidPhases,
  shaftNetwork?: MultibodyShaftNetwork,
  impulseDuration?: number,
  hints?: SweepPass
) {
  scalar('dt', dt);
  if (typeof coupleRigidBodies !== 'boolean')
    throw new TypeError('expected boolean coupleRigidBodies');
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
      ...(m.loops ?? []).flatMap((l) => [l.impulse, l.force, l.angularImpulse, l.torque]),
      ...(m.mimics ?? []).flatMap((l) => [l.impulse, l.force]),
      ...(m.clutches ?? []).flatMap((l) => [
        l.impulse,
        l.force,
        ...(l.thermal ? [l.thermal.state] : []),
      ]),
      ...(m.shaftGearboxes ?? []).flatMap((p) => [p.impulse, p.force, p.state]),
      ...(m.shaftEngines ?? []).flatMap((e) => [
        e.impulse,
        e.force,
        e.loads.impulse,
        e.loads.force,
        e.state,
      ]),
      ...(m.torqueConverters ?? []).flatMap((l) => [
        l.impulse,
        l.force,
        ...(l.thermal ? [l.thermal.state] : []),
      ]),
      ...(m.planetaries ?? []).flatMap((l) => [
        l.impulse,
        l.force,
        ...(l.bearings ? [l.bearings.impulse, l.bearings.force] : []),
      ]),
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
      if (world.bodies.disabled?.has(body)) throw new RangeError('disabled multibody proxy');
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
  const phase =
    impulseDuration === undefined
      ? 'linear'
      : dt > impulseDuration * (1 + 1e-8)
        ? 'smooth'
        : 'impact';
  const accelerated = phase === 'smooth';
  const groups = sceneGroups(scenes, parts, joints, dt, phase, shaftNetwork);
  const checkStops = accelerated ? limitProbe(groups.mechanisms, dt, impulseDuration!) : undefined;
  let retry = 1;
  for (const [body, owner] of owners) if (owner.index >= 0) links.set(body, groups.link(owner));
  const bridgeJoints = collectBridgeJoints(world, links);
  const skipJoints = bridgeJoints.size ? new Set(bridgeJoints.keys()) : undefined;

  const saved = snapshot(world);
  try {
    parts.forEach(({ frames }, i) => sync(scenes[i]!, frames));
    const before =
      probe && links.size && world.colliders.byHandle.size > 1 ? structuredClone(world) : undefined;
    function accepts(bodyA: BodyHandle, bodyB: BodyHandle) {
      const a = owners.get(bodyA),
        b = owners.get(bodyB);
      if (!a || !b) return true;
      if (groups.excludes(a, b)) return false;
      if (a.scene !== b.scene) return true;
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
    }
    const coupled: ContactManifold[] = [];
    const ordinary: ContactManifold[] = [];
    let contacts: MultibodyContact[] = [];
    // In staggered mode the ordinary solver has already replaced its cache
    // by the time the position callback assembles the link constraints.
    const previous = world.solver.cache;
    let reportLinks: (() => MultibodyContact[]) | undefined;
    const sharedSlots = coupleRigidBodies ? new Set<number>() : undefined;
    const pending = beginStep(
      world,
      dt,
      () => {
        if (accelerated) retry = contactFraction(world, links, coupled, dt, impulseDuration!);
        wakeLinkContacts(world, links, coupled, dt);
        wakeLinkJoints(world, links, bridgeJoints);
        if (sharedSlots && (coupled.length || bridgeJoints.size))
          collectStacks(world, links, coupled, ordinary, sharedSlots);
        phases.velocity(world, dt);
      },
      () => {
        reportLinks ??= solveLinkContacts(
          world,
          groups.mechanisms,
          links,
          coupled,
          dt,
          iterations,
          previous,
          undefined,
          phase,
          bridgeJoints
        );
        contacts = reportLinks();
        phases.position(world, dt);
      },
      {
        filter: ({ bodyA, bodyB }) => accepts(bodyA, bodyB),
        preSolve(contact) {
          if (!links.has(contact.bodyA) && !links.has(contact.bodyB)) {
            if (coupleRigidBodies) ordinary.push(contact);
            return;
          }
          // Speculative rows would slow the links before the swept impact
          // and erase the incoming speed used for restitution.
          if (probe && contact.points.every((p) => p.depth < -COLLISION_DEFAULTS.tolerance))
            return false;
          // Keep the ordinary event queue, with exactly one finite-mass response.
          coupled.push(contact);
          return false;
        },
      },
      new Set(links.keys()),
      undefined,
      sharedSlots,
      undefined,
      phase === 'impact',
      undefined,
      undefined,
      skipJoints
    );
    if (retry < 1) {
      restore(world, saved);
      return { contacts: [], owners, fraction: retry };
    }
    if (sharedSlots?.size) {
      // Keep the original order for each solver, joint readback and cache.
      const shared: SolverBatch = { iterations, joints: [], points: [] };
      const ordinaryRows: SolverBatch = {
        iterations: pending.batch.iterations,
        joints: [],
        points: [],
      };
      const rows = (r: Row) => {
        for (let pair: Row | undefined = r; pair; pair = pair.coupled)
          if (sharedSlots.has(pair.a.slot) || sharedSlots.has(pair.b.slot)) return shared;
        return ordinaryRows;
      };
      for (const joint of pending.batch.joints) rows(joint).joints.push(joint);
      for (const point of pending.batch.points) rows(point.normal).points.push(point);
      solveRows(ordinaryRows, phases.pair);
      // The coupled solve advances all participating links in a single block.
      let extra = 0;
      if (world.solver.bodyOptions)
        for (const [body, settings] of world.solver.bodyOptions)
          if (sharedSlots.has(requireSlot(world.bodies, body)))
            extra = Math.max(extra, settings.additionalPgsIterations);
      reportLinks = solveLinkContacts(
        world,
        groups.mechanisms,
        links,
        coupled,
        dt,
        iterations + extra,
        previous,
        {
          batch: shared,
          ...(phases.pair && { pair: phases.pair }),
          bodies: pending.bodies,
        },
        phase,
        bridgeJoints
      );
    } else solveRows(pending.batch, phases.pair);
    const report = pending.finish();
    report();
    const limit = checkStops?.() ?? 1;
    if (limit < 1) {
      restore(world, saved);
      return { contacts: [], owners, fraction: limit };
    }
    const publishJoints = groups.prepareCommit();
    const publish = parts.map(({ model }, i) => {
      const scene = scenes[i]!;
      sync(scene, forwardKinematics(model));
      return prepareCommit(scene.multibody, model, dt);
    });
    if (skipJoints) updateHingeAngles(world, undefined, skipJoints);
    if (before) {
      const fraction = linkImpact(
        before,
        world,
        dt,
        scenes,
        parts.map((p) => p.model),
        accepts,
        accelerated,
        hints
      );
      if (fraction < 1) {
        restore(world, saved);
        return { contacts: [], owners, fraction };
      }
    }
    // A rejected CCD probe may have overshot a pulley. Check only the
    // accepted trajectory, before any mechanism publishes its new pose.
    groups.validateGuides();
    for (const commit of publish) commit();
    publishJoints();
    return { contacts, owners, fraction: 1 };
  } catch (error) {
    restore(world, saved);
    throw error;
  }
}
