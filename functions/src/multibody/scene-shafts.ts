/** A massless transmission between scalar revolute coordinates, including
 * coordinates on different trees. All angular momentum lives in the links. */
import { fields } from '../continuum/common';
import { planetaryState } from '../joints/planetary';
import { adjustClutch, clutchState, type ClutchSettings } from '../joints/clutch';
import { adjustShaftEngine, engineState, type ShaftEngineCommand } from '../joints/shaft-engine';
import { adjustGearbox, gearboxState, type ShaftGearSelector } from '../joints/shaft-gearbox';
import { converterState } from '../joints/torque-converter';
import { compileShafts, type Multibody, type MultibodyShaftDevices } from './model';
import type { MultibodyScene } from './scene';
import { prepareReactions, trialDevices } from './step';

const binding = Symbol('shaft network');
type Port = { name: string; model: Multibody; index: number };
export interface MultibodyShaftNetwork {
  readonly [binding]: {
    world: MultibodyScene['world'];
    refs: Port[];
    devices: ReturnType<typeof compileShafts>;
  };
}

/** Bind the same named device descriptors used by scenarios to revolute links.
 * Assembly fixes the tooth phases. Reuse the result on each shared step. */
export function createMultibodyShaftNetwork(
  ports: Readonly<Record<string, { readonly scene: MultibodyScene; readonly link: string }>>,
  devices: MultibodyShaftDevices
): MultibodyShaftNetwork {
  fields('shaft network', devices, [
    'planetaries',
    'clutches',
    'torqueConverters',
    'shaftEngines',
    'shaftGearboxes',
  ]);
  const refs: Port[] = [];
  const byName = new Map<string, number>();
  let world: MultibodyScene['world'] | undefined;
  for (const [name, port] of Object.entries(ports)) {
    fields('shaft binding', port, ['scene', 'link']);
    const { scene, link } = port;
    if (!name.trim() || !scene?.world || !scene.multibody)
      throw new TypeError('expected a named multibody shaft');
    if (world && world !== scene.world) throw new RangeError('expected shafts in one world');
    world = scene.world;
    const model = scene.multibody;
    const index = model.links.findIndex((l) => l.id === link);
    const l = model.links[index];
    if (!l?.rotary || l.spherical || l.floating)
      throw new RangeError('shaft requires rotary link ports');
    if (refs.some((p) => p.model === model && p.index === index))
      throw new RangeError('duplicate shaft binding');
    byName.set(name, refs.length);
    refs.push({ name, model, index });
  }
  const compiled = compileShafts(devices, (name) => {
    const port = byName.get(name);
    if (port === undefined) throw new RangeError('unknown shaft ' + name);
    const { model, index } = refs[port]!;
    return { port, position: model.position[model.links[index]!.qIndex]! };
  });
  if (!world || !Object.values(compiled).some((group) => group.length))
    throw new RangeError('empty shaft network');
  return Object.freeze({ [binding]: { world, refs, devices: compiled } });
}

export function shaftBinding(network: MultibodyShaftNetwork) {
  if (!network?.[binding]) throw new TypeError('expected a multibody shaft network');
  return network[binding];
}

/** Change clutch limits or modulation between accepted steps. */
export function setMultibodyShaftClutch(
  network: MultibodyShaftNetwork,
  id: string,
  settings: ClutchSettings
) {
  const c = shaftBinding(network).devices.clutches.find((c) => c.id === id);
  if (!c) throw new RangeError('unknown shaft clutch ' + id);
  adjustClutch(c, settings);
}

export function setMultibodyShaftNetworkEngine(
  network: MultibodyShaftNetwork,
  id: string,
  command: ShaftEngineCommand
) {
  const e = shaftBinding(network).devices.shaftEngines.find((e) => e.id === id);
  if (!e) throw new RangeError('unknown shaft engine ' + id);
  adjustShaftEngine(e, command);
}
export function setMultibodyShaftNetworkGearbox(
  network: MultibodyShaftNetwork,
  id: string,
  selector: ShaftGearSelector
) {
  const b = shaftBinding(network).devices.shaftGearboxes.find((c) => c.id === id);
  if (!b) throw new RangeError('unknown shaft gearbox ' + id);
  adjustGearbox(b, selector);
}
/** Device states, summed network reactions on each named link, and instantaneous
 * mesh and bearing losses. Converter and clutch states report separately. */
export function multibodyShaftNetworkState(network: MultibodyShaftNetwork) {
  const { refs, devices } = shaftBinding(network);
  const torques = new Map(refs.map((p) => [p.name, 0]));
  const impulses = new Map(torques);
  function sample(i: number) {
    const { model, index } = refs[i]!;
    const l = model.links[index]!;
    return { position: model.position[l.qIndex]!, speed: model.velocity[l.dof]! };
  }
  function states<
    T extends { id: string; ports: readonly (number | false)[] },
    S extends { impulses: number[]; torques: number[] },
  >(list: readonly T[], read: (device: T, s: typeof sample) => S) {
    return new Map(
      list.map((d) => {
        const state = read(d, sample);
        d.ports.forEach((i, k) => {
          if (i === false) return;
          const { name } = refs[i]!;
          torques.set(name, torques.get(name)! + state.torques[k]!);
          impulses.set(name, impulses.get(name)! + state.impulses[k]!);
        });
        return [d.id, state] as const;
      })
    );
  }
  const planetaries = states(devices.planetaries, planetaryState<number>);
  const clutches = states(devices.clutches, clutchState<number>);
  const shaftGearboxes = states(devices.shaftGearboxes, gearboxState<number>);
  const shaftEngines = states(devices.shaftEngines, engineState<number>);
  const torqueConverters = states(devices.torqueConverters, converterState<number>);
  let elasticEnergy = 0,
    bearingPower = 0,
    meshDampingPower = 0;
  for (const p of planetaries.values()) {
    elasticEnergy += p.mesh?.elasticEnergy ?? 0;
    meshDampingPower += p.mesh?.dampingPower ?? 0;
    bearingPower += p.bearings?.power ?? 0;
  }
  return {
    torques,
    impulses,
    planetaries,
    clutches,
    torqueConverters,
    shaftEngines,
    shaftGearboxes,
    elasticEnergy,
    bearingPower,
    meshDampingPower,
  };
}
export type MultibodyShaftNetworkState = ReturnType<typeof multibodyShaftNetworkState>;

/** Reindex a trial copy into the contact block. Only accepted reactions and
 * thermal history are committed; link coordinates stay on the original trees. */
export function shaftTrial(
  network: MultibodyShaftNetwork,
  world: MultibodyScene['world'],
  byModel: Map<Multibody, number>
) {
  const { refs, devices, world: owner } = shaftBinding(network);
  if (world !== owner) throw new RangeError('shaft network belongs to another world');
  const scenes = refs.map(({ model }) => {
    const i = byModel.get(model);
    if (i === undefined) throw new RangeError('missing shaft network participant');
    return i;
  });
  const trial = trialDevices(devices);
  return {
    scenes,
    assemble(offsets: number[]) {
      const port = (i: number | false) =>
        i === false ? false : offsets[scenes[i]!]! + refs[i]!.index;
      return {
        planetaries: trial.planetaries!.map((p) => ({ ...p, ports: p.ports.map(port) })),
        clutches: trial.clutches!.map((p) => ({ ...p, ports: p.ports.map(port) })),
        shaftGearboxes: trial.shaftGearboxes!.map((p) => ({ ...p, ports: p.ports.map(port) })),
        shaftEngines: trial.shaftEngines!.map((p) => ({ ...p, ports: p.ports.map(port) })),
        torqueConverters: trial.torqueConverters!.map((p) => ({ ...p, ports: p.ports.map(port) })),
      };
    },
    prepareCommit: (dt: number) => prepareReactions(devices, trial, dt),
  };
}
