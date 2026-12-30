/** Portable initial conditions with link-mounted collision proxies. */
import type { ColliderDescriptor, NumericInput, World } from '@danielsimonjr/physjs-core';
import { fields } from '../continuum/common';
import { requireRecord } from '../world/validate';
import type { LoadedScenario } from '../scenario';
import { createMultibody, type MultibodyDescriptor, type MultibodyShaftDevices } from './model';
import {
  createMultibodyScene,
  stepMultibodyScenes,
  type MultibodySceneEntry,
  type MultibodyScenesOptions,
} from './scene';
import { createMultibodyShaftNetwork, type MultibodyShaftNetwork } from './scene-shafts';
import {
  createMultibodySceneJoint,
  type MultibodySceneJointDescriptor,
  type MultibodySceneJoint,
} from './scene-joints';
import type { PulleyOptions } from './cable-pulley';
import { encodeEnvelope } from '../world/snapshot';
import { checkTopology, reducedCheckpoint } from './checkpoint';

type Guide = PulleyOptions &
  (
    | { readonly point: NumericInput }
    | { readonly scene: string; readonly link: string; readonly anchor?: NumericInput }
  );
type Joint = Omit<MultibodySceneJointDescriptor, 'guides'> & {
  readonly sceneA: string;
  readonly sceneB: string;
  readonly guides?: readonly Guide[];
};

/** Named reduced mechanisms, their collision geometry and optional couplings. */
export interface ScenarioReduced {
  readonly mechanisms: readonly {
    readonly id: string;
    readonly model: MultibodyDescriptor;
    readonly proxies?: readonly {
      readonly link: string;
      readonly colliders: readonly ColliderDescriptor[];
    }[];
    readonly selfCollision?: MultibodySceneEntry['selfCollision'];
  }[];
  readonly shaftNetwork?: MultibodyShaftDevices & {
    readonly ports: readonly {
      readonly id: string;
      readonly scene: string;
      readonly link: string;
    }[];
  };
  readonly joints?: readonly Joint[];
}
export interface LoadedReduced {
  readonly mechanisms: ReadonlyMap<string, MultibodySceneEntry>;
  readonly shaftNetwork?: MultibodyShaftNetwork;
  readonly joints: readonly MultibodySceneJoint[];
}

function names<T extends { readonly id: string }>(label: string, rows: readonly T[]): readonly T[] {
  if (!Array.isArray(rows)) throw new TypeError('expected an array of ' + label);
  const ids = new Set<string>();
  for (const s of rows as readonly T[]) {
    if (typeof s?.id !== 'string' || !s.id.trim() || ids.has(s.id))
      throw new RangeError('expected distinct ' + label + ' IDs');
    ids.add(s.id);
  }
  return rows;
}

// Runtime edits must not produce a packet that the authored topology cannot
// recreate. Store immutable assembly bytes outside the serialized graph.
const bindings = new WeakMap<LoadedReduced, { description: Uint8Array; topology: Uint8Array }>();
export function buildReduced(world: World, spec: ScenarioReduced): LoadedReduced {
  fields('reduced', spec, ['mechanisms', 'shaftNetwork', 'joints']);
  const mechanisms = new Map<string, MultibodySceneEntry>();
  for (const item of names('mechanisms', spec.mechanisms)) {
    fields('mechanism', item, ['id', 'model', 'proxies', 'selfCollision']);
    const { id, model, selfCollision } = item;
    requireRecord('mechanism model', model);
    if (selfCollision !== undefined && !['all', 'none', 'nonAdjacent'].includes(selfCollision))
      throw new RangeError('invalid selfCollision');
    const proxies = new Map<string, readonly ColliderDescriptor[]>();
    if (item.proxies !== undefined && !Array.isArray(item.proxies))
      throw new TypeError('expected an array of link proxies');
    for (const proxy of item.proxies ?? []) {
      fields('link proxy', proxy, ['link', 'colliders']);
      if (proxies.has(proxy.link)) throw new RangeError('duplicate link proxy');
      proxies.set(proxy.link, proxy.colliders);
    }
    const m = createMultibody({ gravity: world.gravity, ...model });
    const scene = createMultibodyScene(world, m, proxies);
    mechanisms.set(id, { ...scene, ...(selfCollision !== undefined && { selfCollision }) });
  }
  if (!mechanisms.size) throw new RangeError('expected at least one mechanism');
  function scene(id: string) {
    const tree = mechanisms.get(id);
    if (!tree) throw new RangeError('unknown mechanism ' + id);
    return tree;
  }
  const joints = names('reduced joints', spec.joints ?? []).map((item) => {
    const { sceneA, sceneB, guides, ...joint } = item;
    if (guides !== undefined && !Array.isArray(guides))
      throw new TypeError('expected an array of cable guides');
    return createMultibodySceneJoint(scene(sceneA), scene(sceneB), {
      ...joint,
      ...(guides !== undefined && {
        guides: guides.map((g: Guide) => ('scene' in g ? { ...g, scene: scene(g.scene) } : g)),
      }),
    });
  });
  function finish(shaftNetwork?: MultibodyShaftNetwork): LoadedReduced {
    const options = { joints, ...(shaftNetwork && { shaftNetwork }) };
    const active = { mechanisms, ...options };
    const { state } = reducedCheckpoint([...mechanisms.values()], options);
    bindings.set(active, {
      description: new Uint8Array(encodeEnvelope(spec)),
      topology: state.topology,
    });
    return active;
  }
  const s = spec.shaftNetwork;
  if (s === undefined) return finish();
  fields('shaft network', s, [
    'ports',
    'planetaries',
    'clutches',
    'torqueConverters',
    'shaftEngines',
    'shaftGearboxes',
  ]);
  const { ports, ...devices } = s;
  const links = Object.fromEntries(
    names('shaft ports', ports).map((p) => {
      fields('shaft port', p, ['id', 'scene', 'link']);
      return [p.id, { scene: scene(p.scene), link: p.link }];
    })
  );
  return finish(createMultibodyShaftNetwork(links, devices));
}

export interface ScenarioReducedStepOptions extends Omit<
  MultibodyScenesOptions,
  'shaftNetwork' | 'joints'
> {
  /** Generalized forces by mechanism ID. Unspecified mechanisms have zero user effort. */
  readonly efforts?: Readonly<Record<string, NumericInput>>;
}
/** Advance all named mechanisms and their common world exactly once. */
export function stepScenarioReduced(
  scene: LoadedScenario,
  dt: number,
  options: ScenarioReducedStepOptions = {}
) {
  fields('reduced scene step', options, [
    'iterations',
    'rigidStepper',
    'continuous',
    'coupleRigidBodies',
    'efforts',
  ]);
  if (!scene.reduced) throw new RangeError('missing reduced scenario');
  const { mechanisms, joints, shaftNetwork } = scene.reduced;
  const { efforts, ...settings } = options;
  const loads = new Map<string, NumericInput>();
  if (efforts !== undefined) {
    requireRecord('mechanism efforts', efforts);
    for (const [name, effort] of Object.entries(efforts)) {
      if (!mechanisms.has(name) || effort === undefined)
        throw new RangeError('invalid mechanism effort ' + name);
      loads.set(name, effort);
    }
  }
  const entries = Array.from(mechanisms, ([name, s]) =>
    loads.has(name) ? { ...s, efforts: loads.get(name)! } : s
  );
  return stepMultibodyScenes(entries, dt, {
    ...settings,
    joints,
    ...(shaftNetwork && { shaftNetwork }),
  });
}

type State = {
  names: string[];
  collision: (string | undefined)[];
  state: ReturnType<typeof reducedCheckpoint>['state'];
};
export function scenarioReducedState(scene: LoadedScenario, saved?: State) {
  const spec = scene.scenario.reduced;
  const active = scene.reduced;
  if (!spec && !active && !saved) return;
  if (!spec || !active) throw new RangeError('checkpoint mechanism binding mismatch');
  const binding = bindings.get(active);
  if (!binding) throw new RangeError('checkpoint mechanism binding mismatch');
  checkTopology(binding.description, new Uint8Array(encodeEnvelope(spec)));
  const ids = Array.from(active.mechanisms.keys());
  const entries = Array.from(active.mechanisms.values());
  const collision = entries.map((s) => s.selfCollision);
  if (
    ids.length !== spec.mechanisms.length ||
    entries.some(
      (e, i) =>
        e.world !== scene.world ||
        ids[i] !== spec.mechanisms[i]!.id ||
        collision[i] !== spec.mechanisms[i]!.selfCollision
    ) ||
    (saved !== undefined &&
      (!saved?.state ||
        !Array.isArray(saved.names) ||
        saved.names.length !== ids.length ||
        !Array.isArray(saved.collision) ||
        saved.collision.length !== ids.length ||
        collision.some((mode, i) => saved.collision[i] !== mode) ||
        ids.some((id, i) => id !== saved.names[i])))
  )
    throw new RangeError('checkpoint mechanism binding mismatch');
  const { shaftNetwork, joints } = active;
  const { state, commit } = reducedCheckpoint(
    entries,
    { joints, ...(shaftNetwork && { shaftNetwork }) },
    saved?.state
  );
  checkTopology(binding.topology, state.topology);
  if (saved) commit();
  return { names: ids, collision, state };
}
