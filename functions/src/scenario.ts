import { setKinematicOriginTarget, type KinematicOriginTarget } from './world/targets';
/** Portable, declarative initial conditions. Runtime state uses snapshot/restore. */
import { buildReduced, type LoadedReduced, type ScenarioReduced } from './multibody/scenario';
import { createShellTire, type ShellTire, type ShellTireOptions } from './shell-tire';
import { createFluid, type FluidOptions } from './continuum/fluid';
import {
  createFluidCoupling,
  type FluidBoundary,
  type FluidCoupling,
} from './continuum/fluid-boundary';
import type {
  BodyDescriptor,
  BodyHandle,
  BodySolverOptions,
  ChainHandle,
  VoxelGridHandle,
  ColliderDescriptor,
  ColliderMassProperties,
  JointDescriptor,
  JointHandle,
  NumericInput,
  World,
  WorldOptions,
} from '@danielsimonjr/physjs-core';
import { parseDocument, stringify } from 'yaml';
import {
  applyHydraulicActuator,
  getHydraulicMotion,
  hydraulicResponse,
  type HydraulicAttachment,
  type HydraulicOptions,
  type HydraulicState,
  type HydraulicLink,
  type HydraulicRail,
  type HydraulicRailState,
} from './hydraulics';
import { resolveMachines, bindMachine, type ScenarioHydraulicMachine } from './hydraulic-machine';
import { checkLinkedCavitation, checkRail } from './hydraulic-rail';
import { linkEdges, resolveHydraulicLinks } from './hydraulic-links';
import { bindScenarioProxy } from './continuum/soft-cluster-proxy';
import { registerSkin } from './soft-skin-scenario';
import { instantiateSoftBody, type ScenarioSoftBody } from './soft-scenario';
import {
  bindSoftSkin,
  refineSoftSurface,
  type DirectSkinOptions,
  type SoftSkin,
  type SoftSkinOptions,
} from './continuum/soft-binding';
import type { SoftBody } from './continuum/soft-body';
import { setSoftClusterTarget, type SoftCluster } from './continuum/soft-cluster';
import type { SoftClusterJoint } from './continuum/soft-cluster-joint';
import {
  instantiateSoftCluster,
  instantiateSoftClusterJoint,
  type ScenarioSoftCluster,
  type ScenarioSoftClusterJoint,
} from './soft-cluster-scenario';
import { bindMimics, mimicGraph, type JointMimic } from './joints/mimic';
import { addShaftGearbox, type ShaftGearboxDescriptor } from './joints/shaft-gearbox';
import { addShaftEngine, type ShaftEngineDescriptor } from './joints/shaft-engine';
import { addTorqueConverter, type TorqueConverterDescriptor } from './joints/torque-converter';
import { addClutch, type ClutchDescriptor } from './joints/clutch';
import { addPlanetary, type PlanetaryDescriptor } from './joints/planetary';
import { addJoint } from './joints/joints';
import {
  createSoil,
  validateSoilLoads,
  type Soil,
  type SoilOptions,
  type SoilLoad,
  type SoilFootprint,
  type SoilColliderFootprint,
} from './soil';
import { createTrackedVehicle, type TrackedVehicle, type TrackedVehicleOptions } from './tracks';
import { createRayVehicle, type RayVehicle, type RayVehicleOptions } from './dynamics/ray-vehicle';
import {
  createVehicle,
  type MultiAxleVehicleOptions,
  type Vehicle,
  type VehicleOptions,
} from './vehicle';
import { setBodySolverOptions } from './world/body-solver';
import { setPersistentLoad, type PersistentLoad } from './dynamics/persistent-loads';
import { addBody, removeBody, getMass } from './world/bodies';
import {
  addVoxelGrid,
  combineVoxelStates,
  linkVoxelSurfaces,
  type VoxelOptions,
} from './world/voxels';
import { addChain, type AttachedChainOptions } from './world/chains';
import { addColliders, setAdditionalMass } from './world/colliders';
import { createWorld } from './world/create-world';
import { setAxisLocks, type AxisLocks } from './world/mobility';
import { rejectUnknownKeys, requireRecord } from './world/validate';

export type { JointMimic } from './joints/mimic';
export type { ScenarioSoftBody, ScenarioSoftMesh } from './soft-scenario';
export {
  getScenarioSoftClusterMesh,
  type ScenarioSoftCluster,
  type ScenarioSoftClusterMesh,
  type ScenarioSoftClusterJoint,
} from './soft-cluster-scenario';
/** Supported serialization format for a scenario. */
export type ScenarioFormat = 'json' | 'yaml';

/** One named, one-sided planar chain in the asset's local coordinates. */
export interface ScenarioChain extends AttachedChainOptions {
  readonly id: string;
  readonly vertices: readonly NumericInput[];
}

/** A sparse editable grid in asset-local coordinates. */
export interface ScenarioVoxelGrid extends VoxelOptions {
  readonly id: string;
  readonly cells: readonly NumericInput[];
  readonly voxelSize: NumericInput;
  /** Adjacent grids on the same instance. Coupling is bidirectional. */
  readonly neighbors?: readonly string[];
}

/** Reusable asset in a scenario description. */
export interface ScenarioAsset {
  readonly id: string;
  readonly body: BodyDescriptor;
  /** Initial constraints in world coordinates for dynamic instances. */
  readonly axisLocks?: AxisLocks;
  /** Constant force and torque. Instance values replace asset values. */
  readonly persistentLoad?: PersistentLoad;
  /** Prescribe the authored pose for the first enabled step. */
  readonly kinematicTarget?: KinematicOriginTarget;
  /** Extra mass or complete inertial properties in the authored frame. */
  readonly additionalMass?: number | ColliderMassProperties;
  readonly solver?: BodySolverOptions;
  readonly colliders?: readonly ColliderDescriptor[];
  /** Chain IDs are local to this asset. Every instance owns separate segments. */
  readonly chains?: readonly ScenarioChain[];
  readonly voxelGrids?: readonly ScenarioVoxelGrid[];
}

/** Placement of an asset in a scenario. */
export interface ScenarioInstance extends Pick<
  BodyDescriptor,
  'position' | 'rotation' | 'linearVelocity' | 'angularVelocity'
> {
  readonly id: string;
  readonly asset: string;
  /** Replace the asset's locks, or pass an empty object to clear them. */
  readonly axisLocks?: AxisLocks;
  /** Constant force and torque. Instance values replace asset values. */
  readonly persistentLoad?: PersistentLoad;
  /** Prescribe the authored pose for the first enabled step. */
  readonly kinematicTarget?: KinematicOriginTarget;
  /** Extra mass or complete inertial properties in the authored frame. */
  readonly additionalMass?: number | ColliderMassProperties;
  readonly solver?: BodySolverOptions;
}

/** A deformable tire attached to a named rim body. */
export interface ScenarioShellTire {
  readonly id: string;
  readonly rim: string;
  readonly options: ShellTireOptions;
}

/** Named actuator with body references, settings and initial state. */
export interface ScenarioHydraulic extends Omit<HydraulicAttachment, 'bodyA' | 'bodyB'> {
  readonly id: string;
  readonly bodyA: string;
  readonly bodyB: string;
  readonly options: HydraulicOptions;
  readonly state: HydraulicState;
}

/** Actuator attachment and mutable hydraulic state in a loaded scene. */
export interface LoadedHydraulic {
  readonly attachment: HydraulicAttachment;
  readonly options: HydraulicOptions;
  state: HydraulicState;
}

/** Queue one named actuator load and retain its pressure and spool state. */
export function applyScenarioHydraulic(
  scene: LoadedScenario,
  id: string,
  command: number,
  dt: number
) {
  const binding = resolve(scene.hydraulics, id, 'hydraulic actuator');
  if (scene.hydraulicRail)
    throw new RangeError('rail-fed actuators require stepScenarioHydraulics');
  if (scene.scenario.hydraulicLinks?.some((l) => l.driveA === id || l.driveB === id))
    throw new RangeError('linked actuators require stepScenarioHydraulics');
  const result = applyHydraulicActuator(
    scene.world,
    binding.attachment,
    binding.options,
    binding.state,
    command,
    dt
  );
  binding.state = result.next;
  return result;
}

/** Connection between scenario bodies. */
export interface ScenarioJoint extends Omit<JointDescriptor, 'bodyA' | 'bodyB'> {
  /** Initial displacement for a continuous-angle hinge in the authored pose. */
  readonly initialAngle?: number;
  /** Follower displacement = multiplier * source displacement + offset. */
  readonly mimic?: JointMimic;
  readonly id: string;
  readonly bodyA: string;
  readonly bodyB: string;
}

interface ChassisBinding {
  readonly id: string;
  /** Instance ID of the dynamic 3D chassis. */
  readonly chassis: string;
}

/** Controller configuration stored in a scenario. */
export type ScenarioController = ChassisBinding &
  (
    | { readonly type: 'rayVehicle'; readonly options: RayVehicleOptions }
    | { readonly type: 'wheeled'; readonly options: VehicleOptions | MultiAxleVehicleOptions }
    | {
        readonly type: 'tracked';
        readonly options: TrackedVehicleOptions;
        readonly soil?: SoilOptions;
      }
  );

/** Runtime state is separate from the initial document. Advance explicitly before stepping the world. */
export type LoadedController =
  | { readonly type: 'rayVehicle'; readonly vehicle: RayVehicle }
  | { readonly type: 'wheeled'; readonly vehicle: Vehicle }
  | { readonly type: 'tracked'; readonly vehicle: TrackedVehicle; readonly soil?: Soil };

/** Select instance-local pads or a body's complete evolving collider set. */
export type ScenarioSoilLoad = { readonly body: string } & (
  | Omit<SoilFootprint, 'body'>
  | (Omit<SoilColliderFootprint, 'body' | 'colliders'> & { readonly colliders: 'all' })
);
/** Serialized soil configuration. */
export interface ScenarioSoil {
  readonly id: string;
  readonly options: SoilOptions;
  readonly loads: readonly ScenarioSoilLoad[];
}
/** Soil instance restored from a scenario. */
export interface LoadedSoil {
  readonly soil: Soil;
  readonly loads: readonly SoilLoad[];
}

/** Surface binding saved with a soft body. */
export interface ScenarioSoftSkin {
  /** Use this skin for scenario surface contacts unless a skin list overrides it. */
  readonly collision?: boolean;
  readonly id: string;
  readonly body: string;
  readonly binding:
    | SoftSkinOptions
    | DirectSkinOptions
    | { readonly mode: 'refine'; readonly subdivisions?: number };
}

/** Join grids after their instance poses have been resolved. */
export interface ScenarioVoxelLink {
  readonly instanceA: string;
  readonly gridA: string;
  readonly instanceB: string;
  readonly gridB: string;
  /** Defaults to whole-cell lattice links. Surface links use the live poses. */
  readonly mode?: 'lattice' | 'surface';
  readonly shift?: NumericInput;
}

/** Portable description of the simulation scene. */
export interface Scenario {
  /** Independently assembled reduced mechanisms sharing the rigid world. */
  readonly reduced?: ScenarioReduced;
  readonly version: 1;
  readonly world: Omit<WorldOptions, 'initialBodyCapacity'>;
  readonly assets: readonly ScenarioAsset[];
  readonly instances: readonly ScenarioInstance[];
  readonly voxelLinks?: readonly ScenarioVoxelLink[];
  readonly joints?: readonly ScenarioJoint[];
  /** Ports refer to named rotary joints. */
  readonly planetaries?: readonly PlanetaryDescriptor[];
  readonly clutches?: readonly ClutchDescriptor[];
  readonly shaftGearboxes?: readonly ShaftGearboxDescriptor[];
  readonly shaftEngines?: readonly ShaftEngineDescriptor[];
  readonly torqueConverters?: readonly TorqueConverterDescriptor[];
  readonly controllers?: readonly ScenarioController[];
  readonly hydraulics?: readonly ScenarioHydraulic[];
  /** Bidirectional connections between named cylinder chambers. */
  readonly hydraulicLinks?: readonly HydraulicLink<string>[];
  /** One shared pressure line feeding all named actuators. */
  readonly hydraulicRail?: HydraulicRail;
  /** Positive-displacement machines between the rail and tank. */
  readonly hydraulicMachines?: readonly ScenarioHydraulicMachine[];
  readonly shellTires?: readonly ScenarioShellTire[];
  readonly softBodies?: readonly ScenarioSoftBody[];
  readonly softSkins?: readonly ScenarioSoftSkin[];
  readonly softClusters?: readonly ScenarioSoftCluster[];
  readonly softClusterJoints?: readonly ScenarioSoftClusterJoint[];
  readonly soils?: readonly ScenarioSoil[];
  /** A single SPH medium with moving or fixed surfaces identified by body name. */
  readonly fluid?: {
    readonly options: FluidOptions;
    readonly boundaries: readonly FluidBoundary<string>[];
  };
}

/** Runtime objects created from a scenario. */
export interface LoadedScenario {
  readonly reduced?: LoadedReduced;
  readonly world: World;
  readonly bodies: ReadonlyMap<string, BodyHandle>;
  /** Instance ID to local chain ID to live handle. Only populated groups appear. */
  readonly chains: ReadonlyMap<string, ReadonlyMap<string, ChainHandle>>;
  readonly voxelGrids: ReadonlyMap<string, ReadonlyMap<string, VoxelGridHandle>>;
  readonly joints: ReadonlyMap<string, JointHandle>;
  readonly controllers: ReadonlyMap<string, LoadedController>;
  readonly hydraulics: ReadonlyMap<string, LoadedHydraulic>;
  readonly hydraulicRail?: {
    readonly options: HydraulicRail['options'];
    state: HydraulicRailState;
  };
  /** Call applyShellTire for each tire before advancing the world. */
  readonly shellTires: ReadonlyMap<string, ShellTire>;
  /** Advance these together with stepSoftBodies on the same world. */
  readonly softBodies: ReadonlyMap<string, SoftBody>;
  readonly softSkins: ReadonlyMap<string, SoftSkin>;
  readonly softClusters: ReadonlyMap<string, SoftCluster>;
  /** Includes removed joints. Filter by isSoftClusterJointLive before stepping. */
  readonly softClusterJoints: ReadonlyMap<string, SoftClusterJoint>;
  readonly soils: ReadonlyMap<string, LoadedSoil>;
  /** Use stepCoupledFluid instead of a separate rigid step while coupled. */
  readonly fluid?: FluidCoupling;
  readonly scenario: Scenario;
}

const rootKeys = new Set([
  'reduced',
  'version',
  'world',
  'assets',
  'instances',
  'voxelLinks',
  'joints',
  'planetaries',
  'clutches',
  'torqueConverters',
  'shaftEngines',
  'shaftGearboxes',
  'controllers',
  'hydraulics',
  'hydraulicLinks',
  'hydraulicRail',
  'hydraulicMachines',
  'shellTires',
  'softBodies',
  'softSkins',
  'softClusters',
  'softClusterJoints',
  'soils',
  'fluid',
]);
const wheeledKeys = new Set(['id', 'type', 'chassis', 'options']);
const trackedKeys = new Set([...wheeledKeys, 'soil']);
const assetKeys = new Set([
  'id',
  'body',
  'colliders',
  'chains',
  'voxelGrids',
  'axisLocks',
  'persistentLoad',
  'kinematicTarget',
  'additionalMass',
  'solver',
]);
const instanceKeys = new Set([
  'id',
  'asset',
  'position',
  'rotation',
  'linearVelocity',
  'angularVelocity',
  'axisLocks',
  'persistentLoad',
  'kinematicTarget',
  'additionalMass',
  'solver',
]);

function rows<T extends { readonly id: string }>(
  name: string,
  values: readonly T[]
): Map<string, T> {
  if (!Array.isArray(values)) throw new TypeError(`${name} must be an array`);
  const result = new Map<string, T>();
  for (const item of values as readonly T[]) {
    requireRecord(name, item);
    const id = item.id;
    if (typeof id !== 'string' || !id.trim())
      throw new TypeError(`${name} needs a non-empty string id`);
    if (result.has(id)) throw new RangeError(`duplicate ${name} id "${id}"`);
    result.set(id, item);
  }
  return result;
}

function resolve<T>(table: ReadonlyMap<string, T>, id: string, label: string): T {
  const value = table.get(id);
  if (value === undefined) throw new RangeError(`unknown ${label} reference "${id}"`);
  return value;
}

/** Resolve an instance-local chain ID, rejecting unknown or removed bindings. */
export function getScenarioChain(scene: LoadedScenario, instance: string, id: string): ChainHandle {
  const body = resolve(scene.bodies, instance, 'instance');
  const handle = scene.chains.get(instance)?.get(id);
  if (handle === undefined) throw new RangeError(`unknown chain "${id}" on instance "${instance}"`);
  if (scene.world.colliders.chains?.byHandle.get(handle)?.body !== body)
    throw new RangeError(`stale chain "${id}" on instance "${instance}"`);
  return handle;
}

/** Resolve a named grid after cell, neighbor or material edits. */
export function getScenarioVoxelGrid(
  scene: LoadedScenario,
  instance: string,
  id: string
): VoxelGridHandle {
  const body = resolve(scene.bodies, instance, 'instance');
  const handle = scene.voxelGrids.get(instance)?.get(id);
  if (handle === undefined)
    throw new RangeError(`unknown voxel grid "${id}" on instance "${instance}"`);
  if (scene.world.colliders.voxels?.byHandle.get(handle)?.body !== body)
    throw new RangeError(`stale voxel grid "${id}" on instance "${instance}"`);
  return handle;
}

function instantiate(
  world: World,
  asset: ScenarioAsset,
  overrides: Partial<BodyDescriptor> &
    Pick<
      ScenarioInstance,
      'axisLocks' | 'solver' | 'persistentLoad' | 'kinematicTarget' | 'additionalMass'
    >
) {
  const {
    axisLocks = asset.axisLocks,
    solver,
    persistentLoad = asset.persistentLoad,
    kinematicTarget = asset.kinematicTarget,
    additionalMass = asset.additionalMass,
    ...state
  } = overrides;
  const body = addBody(world, { ...asset.body, ...state });
  if (axisLocks !== undefined) setAxisLocks(world, body, axisLocks);
  if (asset.solver !== undefined) setBodySolverOptions(world, body, asset.solver);
  if (solver !== undefined) setBodySolverOptions(world, body, solver);
  addColliders(world, body, asset.colliders ?? []);
  const voxelGrids = new Map<string, VoxelGridHandle>();
  if (asset.voxelGrids !== undefined) {
    const grids = rows('voxel grids', asset.voxelGrids);
    for (const { id, cells, voxelSize, neighbors = [], ...settings } of grids.values()) {
      if (!Array.isArray(neighbors) || new Set(neighbors).size !== neighbors.length)
        throw new TypeError('expected distinct voxel grid neighbors');
      if (!Array.isArray(cells)) throw new TypeError('expected voxel coordinate rows');
      voxelGrids.set(id, addVoxelGrid(world, body, cells, voxelSize, settings));
    }
    for (const { id, neighbors = [] } of grids.values())
      for (const other of neighbors)
        combineVoxelStates(
          world,
          voxelGrids.get(id)!,
          resolve(voxelGrids, other, 'voxel neighbor')
        );
  }
  if (additionalMass !== undefined) setAdditionalMass(world, body, additionalMass);
  if (asset.body.type === 'dynamic' && !Number.isFinite(getMass(world, body)))
    throw new TypeError('dynamic asset requires mass or mass-bearing colliders');
  if (persistentLoad !== undefined) setPersistentLoad(world, body, persistentLoad);
  const chains = new Map<string, ChainHandle>();
  if (asset.chains !== undefined) {
    for (const { id, vertices, ...options } of rows('chains', asset.chains).values())
      chains.set(id, addChain(world, body, vertices, options));
  }
  if (kinematicTarget !== undefined) setKinematicOriginTarget(world, body, kinematicTarget);
  return { body, chains, voxelGrids };
}

/** Validate and instantiate the entire document in a fresh world. */
function build(scenario: Scenario): LoadedScenario {
  requireRecord('scenario', scenario);
  rejectUnknownKeys('scenario', scenario, rootKeys);
  if (scenario.version !== 1) throw new RangeError('expected scenario version 1');
  requireRecord('world', scenario.world);
  if ('initialBodyCapacity' in scenario.world)
    throw new TypeError('initialBodyCapacity is not a scenario field');
  const world = createWorld(scenario.world);
  const assets = rows('assets', scenario.assets);
  // Check even unused templates and values that an instance might override.
  const scratch = createWorld(scenario.world);
  for (const asset of assets.values()) {
    rejectUnknownKeys('asset', asset, assetKeys);
    requireRecord('asset body', asset.body);
    if (asset.colliders !== undefined && !Array.isArray(asset.colliders))
      throw new TypeError('colliders must be an array');
    if (asset.voxelGrids !== undefined && !Array.isArray(asset.voxelGrids))
      throw new TypeError('voxelGrids must be an array');
    if (
      asset.body.type === 'dynamic' &&
      !asset.colliders?.some((c) => c.contributesMass !== false) &&
      !asset.voxelGrids?.some((g) => g.contributesMass !== false && g.cells?.length) &&
      asset.body.mass === undefined
    )
      throw new TypeError('dynamic asset requires mass or colliders');
    removeBody(scratch, instantiate(scratch, asset, {}).body);
  }
  const bodies = new Map<string, BodyHandle>();
  const chains = new Map<string, ReadonlyMap<string, ChainHandle>>();
  const voxelGrids = new Map<string, ReadonlyMap<string, VoxelGridHandle>>();
  for (const instance of rows('instances', scenario.instances).values()) {
    rejectUnknownKeys('instance', instance, instanceKeys);
    const { id, asset, ...overrides } = instance;
    const attached = instantiate(world, resolve(assets, asset, 'asset'), overrides);
    bodies.set(id, attached.body);
    if (attached.voxelGrids.size) voxelGrids.set(id, attached.voxelGrids);
    if (attached.chains.size) chains.set(id, attached.chains);
  }
  if (scenario.voxelLinks !== undefined) {
    if (!Array.isArray(scenario.voxelLinks))
      throw new TypeError('expected an array of voxel links');
    const grid = (instance: string, id: string) =>
      resolve(resolve(voxelGrids, instance, 'voxel instance'), id, 'voxel grid');
    const keys = new Set(['instanceA', 'gridA', 'instanceB', 'gridB', 'shift', 'mode']);
    for (const link of scenario.voxelLinks as readonly ScenarioVoxelLink[]) {
      requireRecord('voxel link', link);
      rejectUnknownKeys('voxel link', link, keys);
      const a = grid(link.instanceA, link.gridA),
        b = grid(link.instanceB, link.gridB);
      if (link.mode === 'surface') {
        if (link.shift !== undefined)
          throw new RangeError('a voxel surface link cannot specify a shift');
        linkVoxelSurfaces(world, a, b);
      } else if (link.mode === undefined || link.mode === 'lattice')
        combineVoxelStates(world, a, b, link.shift);
      else throw new RangeError('invalid voxel link mode');
    }
  }
  const joints = new Map<string, JointHandle>();
  const specs = rows('joints', scenario.joints ?? []);
  const graph = mimicGraph(specs);
  const planetaries = rows('planetaries', scenario.planetaries ?? []);
  const clutches = rows('clutches', scenario.clutches ?? []);
  const gearboxes = rows(
    'shaftGearboxes',
    scenario.shaftGearboxes === undefined ? [] : scenario.shaftGearboxes
  );
  const engines = rows(
    'shaftEngines',
    scenario.shaftEngines === undefined ? [] : scenario.shaftEngines
  );
  const converters = rows('torqueConverters', scenario.torqueConverters ?? []);
  const machines = rows(
    'hydraulicMachines',
    scenario.hydraulicMachines === undefined ? [] : scenario.hydraulicMachines
  );
  const shafts = new Set(
    [
      ...planetaries.values(),
      ...clutches.values(),
      ...converters.values(),
      ...engines.values(),
      ...gearboxes.values(),
    ].flatMap((p) => p.ports)
  );
  for (const spec of machines.values()) shafts.add(spec.shaft);
  for (const joint of specs.values()) {
    const { id, bodyA, bodyB, mimic: _m, initialAngle, ...descriptor } = joint;
    const winding =
      (graph.home.has(id) || shafts.has(id) || initialAngle !== undefined) &&
      (joint.type === 'hinge' || joint.type === 'revolute') &&
      joint.continuousAngle === undefined;
    joints.set(
      id,
      addJoint(world, {
        ...descriptor,
        ...(winding && { continuousAngle: true }),
        bodyA: resolve(bodies, bodyA, 'instance'),
        bodyB: resolve(bodies, bodyB, 'instance'),
      })
    );
  }
  bindMimics(world, specs, joints, graph);
  for (const spec of planetaries.values()) {
    if (!Array.isArray(spec.ports)) throw new TypeError('expected planetary ports array');
    addPlanetary(world, {
      ...spec,
      ports: spec.ports.map((name) =>
        typeof name === 'object' ? name : resolve(joints, name, 'planetary joint')
      ),
    });
  }
  for (const spec of gearboxes.values()) {
    if (!Array.isArray(spec.ports)) throw new TypeError('expected shaft gearbox ports array');
    addShaftGearbox(world, {
      ...spec,
      ports: spec.ports.map((name) =>
        typeof name === 'object' ? name : resolve(joints, name, 'shaft gearbox joint')
      ),
    });
  }
  for (const spec of engines.values()) {
    if (!Array.isArray(spec.ports)) throw new TypeError('expected shaft engine ports array');
    addShaftEngine(world, {
      ...spec,
      ports: spec.ports.map((name) =>
        typeof name === 'object' ? name : resolve(joints, name, 'shaft engine joint')
      ),
    });
  }
  for (const spec of converters.values()) {
    if (!Array.isArray(spec.ports)) throw new TypeError('expected torque converter ports array');
    addTorqueConverter(world, {
      ...spec,
      ports: spec.ports.map((name) =>
        typeof name === 'object' ? name : resolve(joints, name, 'torque converter joint')
      ),
    });
  }
  for (const spec of clutches.values()) {
    if (!Array.isArray(spec.ports)) throw new TypeError('expected clutch ports array');
    addClutch(world, {
      ...spec,
      ports: spec.ports.map((name) =>
        typeof name === 'object' ? name : resolve(joints, name, 'clutch joint')
      ),
    });
  }
  const hydraulics = new Map<string, LoadedHydraulic>();
  for (const [id, spec] of rows('hydraulics', scenario.hydraulics ?? [])) {
    const { id: _, bodyA, bodyB, state, options, ...pins } = spec;
    const attachment = {
      ...pins,
      bodyA: resolve(bodies, bodyA, 'instance'),
      bodyB: resolve(bodies, bodyB, 'instance'),
    };
    const { stroke, speed } = getHydraulicMotion(world, attachment);
    hydraulicResponse(options, state, { stroke, speed, command: 0 });
    hydraulics.set(id, { attachment, options, state: structuredClone(state) });
  }
  if (scenario.hydraulicLinks !== undefined)
    checkLinkedCavitation(
      [...hydraulics.values()],
      linkEdges(
        resolveHydraulicLinks(scenario.hydraulicLinks, [...hydraulics.keys()]),
        hydraulics.size
      )
    );
  const rail = scenario.hydraulicRail;
  let hydraulicRail: LoadedScenario['hydraulicRail'];
  if (machines.size && !rail) throw new RangeError('hydraulic machines require a rail');
  for (const m of resolveMachines(joints, scenario.hydraulicMachines)) bindMachine(world, m, false);
  if (rail !== undefined) {
    requireRecord('hydraulic rail', rail);
    rejectUnknownKeys('hydraulic rail', rail, new Set(['options', 'state']));
    const { hose, thermalState } = checkRail([...hydraulics.values()], rail, machines.size);
    // Materialize even a quiescent line and cold oil so a truncated restart cannot
    // silently reset a travelling pressure wave or the oil temperature.
    const state = {
      ...structuredClone(rail.state),
      ...(hose && { hose: { pressures: hose.p, flows: hose.q } }),
      ...(thermalState && { thermal: thermalState }),
    };
    hydraulicRail = { options: rail.options, state };
  }
  const shellTires = new Map<string, ShellTire>();
  const tireKeys = new Set(['id', 'rim', 'options']);
  for (const [id, spec] of rows('shell tires', scenario.shellTires ?? [])) {
    rejectUnknownKeys('shell tire', spec, tireKeys);
    shellTires.set(
      id,
      createShellTire(world, resolve(bodies, spec.rim, 'rim instance'), spec.options)
    );
  }
  const controllers = new Map<string, LoadedController>();
  for (const c of rows('controllers', scenario.controllers ?? []).values()) {
    if (c.type !== 'wheeled' && c.type !== 'tracked' && c.type !== 'rayVehicle')
      throw new TypeError('expected wheeled, tracked or rayVehicle controller');
    rejectUnknownKeys('controller', c, c.type === 'tracked' ? trackedKeys : wheeledKeys);
    const chassis = resolve(bodies, c.chassis, 'chassis instance');
    if (c.type === 'rayVehicle') {
      controllers.set(c.id, { type: c.type, vehicle: createRayVehicle(world, chassis, c.options) });
    } else if (c.type === 'wheeled') {
      controllers.set(c.id, { type: c.type, vehicle: createVehicle(world, chassis, c.options) });
    } else {
      controllers.set(c.id, {
        type: c.type,
        vehicle: createTrackedVehicle(world, chassis, c.options),
        ...(c.soil !== undefined && { soil: createSoil(c.soil) }),
      });
    }
  }
  const softBodies = new Map<string, SoftBody>();
  for (const spec of rows('soft bodies', scenario.softBodies ?? []).values())
    softBodies.set(spec.id, instantiateSoftBody(world, spec, bodies));
  const softSkins = new Map<string, SoftSkin>();
  for (const spec of rows('soft skins', scenario.softSkins ?? []).values()) {
    rejectUnknownKeys('soft skin', spec, new Set(['id', 'body', 'binding', 'collision']));
    const body = resolve(softBodies, spec.body, 'soft body');
    const { binding } = spec;
    requireRecord('skin binding', binding);
    if (binding.mode === 'refine') {
      rejectUnknownKeys('refined skin', binding, new Set(['mode', 'subdivisions']));
      softSkins.set(spec.id, refineSoftSurface(body, binding.subdivisions));
    } else softSkins.set(spec.id, bindSoftSkin(body, binding));
    registerSkin(softSkins, spec);
  }
  const softClusters = new Map<string, SoftCluster>();
  const clusters = rows('soft clusters', scenario.softClusters ?? []);
  for (const spec of clusters.values()) {
    const body = resolve(softBodies, spec.body, 'soft body');
    const meshes = rows('soft cluster meshes', spec.meshes ?? []);
    softClusters.set(spec.id, instantiateSoftCluster(body, spec, meshes));
  }
  // Membership can overlap. Finish every pin override before validating
  // and assigning targets so no later release silently cancels a target.
  for (const { id, target } of clusters.values())
    if (target) setSoftClusterTarget(softClusters.get(id)!, target.position, target.rotation);
  const proxies = new Set<BodyHandle>();
  for (const { id, proxy } of clusters.values())
    if (proxy !== undefined) {
      const h = resolve(bodies, proxy, 'cluster proxy');
      if (proxies.has(h)) throw new RangeError('duplicate soft cluster proxy');
      proxies.add(h);
      bindScenarioProxy(softClusters.get(id)!, h);
    }
  const softClusterJoints = new Map<string, SoftClusterJoint>();
  for (const spec of rows('soft cluster joints', scenario.softClusterJoints ?? []).values())
    softClusterJoints.set(spec.id, instantiateSoftClusterJoint(spec, softClusters, bodies));
  const soils = new Map<string, LoadedSoil>();
  for (const spec of rows('soils', scenario.soils ?? []).values()) {
    rejectUnknownKeys('soil', spec, new Set(['id', 'options', 'loads']));
    if (!Array.isArray(spec.loads)) throw new TypeError('expected soil loads');
    const loads: SoilLoad[] = spec.loads.map((load: ScenarioSoilLoad) => {
      requireRecord('soil load', load);
      if ('colliders' in load && load.colliders !== 'all')
        throw new RangeError('scenario collider selection must be all');
      return { ...structuredClone(load), body: resolve(bodies, load.body, 'soil body') };
    });
    validateSoilLoads(world, loads);
    soils.set(spec.id, { soil: createSoil(spec.options), loads });
  }
  let fluid: FluidCoupling | undefined;
  if (scenario.fluid !== undefined) {
    const spec = scenario.fluid;
    requireRecord('fluid', spec);
    rejectUnknownKeys('fluid', spec, new Set(['options', 'boundaries']));
    if (!Array.isArray(spec.boundaries)) throw new TypeError('Expected fluid boundaries');
    const patches = spec.boundaries.map((boundary: FluidBoundary<string>) => ({
      ...boundary,
      body: resolve(bodies, boundary.body, 'fluid body'),
    }));
    fluid = createFluidCoupling(world, createFluid(spec.options), patches);
  }
  return {
    world,
    ...(fluid && { fluid }),
    ...(scenario.reduced !== undefined && { reduced: buildReduced(world, scenario.reduced) }),
    bodies,
    chains,
    voxelGrids,
    joints,
    controllers,
    hydraulics,
    ...(hydraulicRail && { hydraulicRail }),
    shellTires,
    softBodies,
    softSkins,
    softClusters,
    softClusterJoints,
    soils,
    scenario,
  };
}

function parseYaml(text: string): unknown {
  const doc = parseDocument(text, { schema: 'core', resolveKnownTags: false });
  const error = doc.errors[0] ?? doc.warnings[0];
  if (error) throw error;
  return doc.toJS({ maxAliasCount: 0 });
}

function checkFormat(format: ScenarioFormat): void {
  if (format !== 'json' && format !== 'yaml') throw new RangeError('expected json or yaml');
}

/** Reject values that JSON would silently replace with null or drop. */
function portable(_key: string, value: unknown): unknown {
  if (
    value === null ||
    value === undefined ||
    (typeof value === 'number' && !Number.isFinite(value))
  )
    throw new TypeError('scenario values must be defined, non-null and finite');
  if (
    _key === 'binding' &&
    typeof value === 'object' &&
    'vertices' in value &&
    value.vertices instanceof Float32Array &&
    (!('mode' in value) || value.mode === 'cells') &&
    !('precision' in value)
  )
    return { ...value, precision: 'float32' };
  if (ArrayBuffer.isView(value) && !(value instanceof DataView))
    return Array.from(value as unknown as ArrayLike<number>);
  return value;
}

/** Parse a single document and resolve its named references. */
export function loadScenario(text: string, format: ScenarioFormat = 'json'): LoadedScenario {
  checkFormat(format);
  if (format === 'json') return build(JSON.parse(text, portable) as Scenario);
  return createScenario(parseYaml(text) as Scenario);
}

/** Normalize typed vectors and keep an independent copy of the initial conditions. */
export function createScenario(scenario: Scenario): LoadedScenario {
  return build(JSON.parse(JSON.stringify(scenario, portable)) as Scenario);
}

/** Encode validated initial conditions, including unused assets. */
export function serializeScenario(scenario: Scenario, format: ScenarioFormat = 'json'): string {
  checkFormat(format);
  const json = JSON.stringify(scenario, portable, 2);
  const data = JSON.parse(json) as Scenario;
  build(data);
  return format === 'json' ? json : stringify(data);
}
