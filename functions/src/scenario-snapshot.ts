/** Exact restart of a named scenario and its coupled vehicles, soil and soft bodies. */
import {
  createScenario,
  getScenarioChain,
  getScenarioVoxelGrid,
  type LoadedController,
  type LoadedScenario,
  type Scenario,
} from './scenario';
import { scenarioReducedState } from './multibody/scenario';
import { packSeparations, restoreSeparations } from './soft-separation';
export * from './soft-scenario-step';
export {
  separateScenarioSoftBody,
  scenarioSoftOrigin,
  scenarioSoftPieces,
} from './soft-separation';
import { checkSkinBindings } from './soft-skin-scenario';
import { packSoftBodies, unpackSoftBodies } from './soft-scenario';
import {
  packSoftClusters,
  unpackSoftClusters,
  packSoftClusterJoints,
  unpackSoftClusterJoints,
} from './soft-cluster-scenario';
import {
  getRayVehicleState,
  setRayVehicleState,
  type RayVehicleState,
} from './dynamics/ray-vehicle';
import { getVehicleState, setVehicleState, type VehicleState } from './vehicle';
import { setPowertrainState, type PowertrainState } from './vehicle-powertrain';
import type { TrackState } from './tracks';
import { checkStruts } from './vehicle-suspension';
import { validateSoilLoads, type Soil } from './soil';
import { getBodyType } from './world/bodies';
import { decodeEnvelope, encodeEnvelope, restore, snapshot } from './world/snapshot';
import { getShellTireState, setShellTireState, type ShellTireState } from './shell-tire';
import { resolveMachines, bindMachine } from './hydraulic-machine';
import { checkRail } from './hydraulic-rail';
import {
  hydraulicResponse,
  type HydraulicState,
  type HydraulicRailOptions,
  type HydraulicRailState,
} from './hydraulics';

type Grid = Pick<Soil, 'time' | 'rest' | 'sinkage' | 'rut' | 'pressure' | 'shear'> & {
  active: number[];
  mixDepth?: Float64Array;
  composition?: Float64Array;
};
type State =
  | { type: 'rayVehicle'; state: RayVehicleState }
  | { type: 'wheeled'; wheels?: VehicleState }
  | {
      type: 'tracked';
      time: number;
      left: TrackState;
      right: TrackState;
      powertrain?: { feedbackSpeed: number; state: PowertrainState };
      soil?: Grid;
    };

interface FluidState {
  time: number;
  position: Float64Array;
  velocity: Float64Array;
  density: Float64Array;
  pressure: Float64Array;
  acceleration: Float64Array;
}

interface Checkpoint {
  reduced?: ReturnType<typeof scenarioReducedState>;
  fluid?: FluidState;
  magic: 'PHYSJS-SCENARIO';
  version: 1;
  scenario: Scenario;
  world: Uint8Array;
  controllers: Map<string, State>;
  hydraulics?: Map<string, HydraulicState>;
  hydraulicRail?: HydraulicRailState;
  shellTires?: Map<string, ShellTireState>;
  /** Omitted for documents without named chains, as in original v1 checkpoints. */
  chains?: LoadedScenario['chains'];
  voxelGrids?: LoadedScenario['voxelGrids'];
  softBodies?: ReturnType<typeof packSoftBodies>;
  separations?: NonNullable<ReturnType<typeof packSeparations>>;
  softClusters?: ReturnType<typeof packSoftClusters>;
  softClusterJoints?: ReturnType<typeof packSoftClusterJoints>;
  soils?: Map<string, Grid>;
}

function packGrid(s: Soil): Grid {
  const { time, rest, sinkage, rut, pressure, shear, mixDepth, composition } = s;
  return {
    time,
    rest,
    sinkage,
    rut,
    pressure,
    shear,
    active: [...s.active],
    ...(mixDepth && { mixDepth }),
    ...(composition && { composition }),
  };
}

function pack(c: LoadedController): State {
  if (c.type === 'rayVehicle') return { type: c.type, state: getRayVehicleState(c.vehicle) };
  if (c.type === 'wheeled')
    return { type: c.type, ...(c.vehicle.state && { wheels: getVehicleState(c.vehicle) }) };
  const { left, right, time, powertrain } = c.vehicle;
  return {
    type: c.type,
    left,
    right,
    time,
    ...(powertrain && {
      powertrain: { feedbackSpeed: powertrain.feedbackSpeed, state: powertrain.state },
    }),
    ...(c.soil && { soil: packGrid(c.soil) }),
  };
}

function clock(t: number) {
  if (!Number.isFinite(t) || t < 0) throw new RangeError('invalid checkpoint clock');
  return t;
}

function fluidState(scene: LoadedScenario, saved?: FluidState): FluidState | undefined {
  const source = scene.scenario.fluid;
  const model = scene.fluid;
  if (!source && !model && !saved) return;
  if (
    !source ||
    !model ||
    model.world !== scene.world ||
    model.boundaries.length !== source.boundaries.length ||
    model.boundaries.some((b, i) => b.body !== scene.bodies.get(source.boundaries[i]!.body))
  )
    throw new RangeError('checkpoint fluid binding mismatch');
  const { fluid, acceleration } = model;
  const state = saved ?? {
    time: fluid.time,
    position: fluid.position,
    velocity: fluid.velocity,
    density: fluid.density,
    pressure: fluid.pressure,
    acceleration,
  };
  const n = source.options.positions.length;
  const time = clock(state.time);
  for (const k of ['position', 'velocity', 'density', 'pressure', 'acceleration'] as const) {
    const a = state[k];
    const expected =
      k === 'acceleration'
        ? 6 * model.boundaries.length
        : k === 'density' || k === 'pressure'
          ? n
          : 3 * n;
    if (
      !(a instanceof Float64Array) ||
      a.length !== expected ||
      !a.every(
        (x) => Number.isFinite(x) && (k !== 'density' || x > 0) && (k !== 'pressure' || x >= 0)
      )
    )
      throw new RangeError('invalid checkpoint fluid ' + k);
    if (saved) (k === 'acceleration' ? acceleration : fluid[k]).set(a);
  }
  if (saved) fluid.time = time;
  return state;
}

function restoreGrid(soil: Soil, grid: Grid) {
  soil.time = clock(grid.time);
  for (const key of ['rest', 'sinkage', 'rut', 'pressure', 'shear'] as const) {
    const values = grid[key];
    const signed = key === 'rest' || key === 'shear';
    if (
      !(values instanceof Float64Array) ||
      values.length !== soil[key].length ||
      !values.every((v) => Number.isFinite(v) && (signed || v >= 0))
    )
      throw new RangeError('invalid soil checkpoint field ' + key);
    soil[key].set(values);
  }
  if (!Array.isArray(grid.active)) throw new TypeError('invalid active cells');
  for (const k of grid.active) {
    if (!Number.isInteger(k) || k < 0 || k >= soil.rest.length || soil.active.has(k))
      throw new RangeError('invalid active cell');
    soil.active.add(k);
  }
  if ((soil.mixDepth !== undefined) !== (grid.mixDepth !== undefined))
    throw new RangeError('soil checkpoint mixing mismatch');
  if ((soil.composition !== undefined) !== (grid.composition !== undefined))
    throw new RangeError('soil checkpoint composition mismatch');
  if (soil.mixDepth && grid.mixDepth) {
    if (
      !(grid.mixDepth instanceof Float64Array) ||
      grid.mixDepth.length !== soil.mixDepth.length ||
      !grid.mixDepth.every((v) => Number.isFinite(v) && v >= 0)
    )
      throw new RangeError('invalid soil checkpoint field mixDepth');
    soil.mixDepth.set(grid.mixDepth);
  }
  if (soil.composition && grid.composition) {
    if (
      !(grid.composition instanceof Float64Array) ||
      grid.composition.length !== soil.composition.length ||
      !grid.composition.every((v) => Number.isFinite(v) && v >= 0 && v <= 1)
    )
      throw new RangeError('invalid soil checkpoint field composition');
    soil.composition.set(grid.composition);
  }
}

function unpack(c: LoadedController, s: State) {
  if (c.type === 'wheeled' && s.type === 'wheeled' && !!c.vehicle.state === !!s.wheels) {
    if (s.wheels) setVehicleState(c.vehicle, s.wheels);
  } else if (c.type === 'rayVehicle' && s.type === 'rayVehicle') {
    setRayVehicleState(c.vehicle, s.state);
  } else if (c.type === 'tracked' && s.type === 'tracked' && !!c.soil === !!s.soil) {
    const p = c.vehicle.powertrain;
    if (p) {
      if (!s.powertrain || !Number.isFinite(s.powertrain.feedbackSpeed))
        throw new RangeError('invalid tracked powertrain history');
      setPowertrainState(p, s.powertrain.state);
      p.feedbackSpeed = s.powertrain.feedbackSpeed;
    } else if (s.powertrain !== undefined) throw new RangeError('unexpected tracked powertrain');
    c.vehicle.time = clock(s.time);
    for (const side of ['left', 'right'] as const) {
      const { angularVelocity, distance } = s[side];
      if (!Number.isFinite(angularVelocity) || !Number.isFinite(distance))
        throw new RangeError('invalid belt state');
      Object.assign(c.vehicle[side], { angularVelocity, distance });
    }
    if (c.soil && s.soil) restoreGrid(c.soil, s.soil);
  } else throw new RangeError('checkpoint controller mismatch');
}

function checkChains(scene: LoadedScenario, bindings: LoadedScenario['chains'] | undefined) {
  if (bindings !== undefined && !(bindings instanceof Map))
    throw new TypeError('invalid chain bindings');
  if ((bindings?.size ?? 0) !== scene.chains.size)
    throw new RangeError('checkpoint chain group mismatch');
  if (!scene.chains.size && !scene.scenario.assets.some((a) => a.chains?.length)) return;
  const { colliders } = scene.world;
  const assets = new Map(scene.scenario.assets.map((asset) => [asset.id, asset.chains]));
  let groups = 0;
  // Named handles are allocated in instance and declaration order. Runtime
  // additions may follow them, but never replace a removed named binding.
  const order = colliders.chains?.byHandle.keys();
  for (const instance of scene.scenario.instances) {
    const declared = assets.get(instance.asset);
    if (!declared?.length) continue;
    groups++;
    const saved = bindings?.get(instance.id);
    if (!(saved instanceof Map) || saved.size !== declared.length)
      throw new RangeError('checkpoint chain count mismatch');
    for (const { id } of declared) {
      const handle = getScenarioChain(scene, instance.id, id);
      if (saved.get(id) !== handle || order?.next().value !== handle)
        throw new RangeError('checkpoint chain binding mismatch');
      const record = colliders.chains!.byHandle.get(handle)!;
      // An edit can change the number of segments and every collider handle.
      // Validate the live path independently of the initial point count.
      const { body, closed, vertices, handles } = record;
      if (
        typeof closed !== 'boolean' ||
        (record.cornerPolicy !== undefined &&
          record.cornerPolicy !== 'unique' &&
          record.cornerPolicy !== 'box2d') ||
        !Array.isArray(vertices) ||
        vertices.some((v) => !Array.isArray(v) || v.length !== 2 || !v.every(Number.isFinite)) ||
        !Array.isArray(handles) ||
        vertices.length < (closed ? 3 : 2) ||
        handles.length !== vertices.length - (closed ? 0 : 1) ||
        new Set(handles).size !== handles.length
      )
        throw new RangeError('invalid checkpoint chain topology');
      for (const h of handles) {
        const c = colliders.byHandle.get(h);
        if (
          c?.parentChain !== handle ||
          c.cornerPolicy !== record.cornerPolicy ||
          c.body !== body ||
          c.shape.type !== 'segment2d' ||
          !c.oneSided
        )
          throw new RangeError('invalid checkpoint chain segment');
      }
    }
  }
  if (groups !== scene.chains.size) throw new RangeError('checkpoint chain group mismatch');
}

function checkVoxelGrids(
  scene: LoadedScenario,
  bindings: LoadedScenario['voxelGrids'] | undefined
) {
  if (
    (bindings !== undefined && !(bindings instanceof Map)) ||
    (bindings?.size ?? 0) !== scene.voxelGrids.size
  )
    throw new RangeError('invalid voxel grid bindings');
  const assets = new Map(scene.scenario.assets.map((a) => [a.id, a.voxelGrids]));
  const { colliders } = scene.world,
    grids = colliders.voxels?.byHandle;
  let groupCount = 0;
  for (const instance of scene.scenario.instances) {
    const specs = assets.get(instance.asset);
    if (!specs?.length) continue;
    groupCount++;
    const saved = bindings?.get(instance.id);
    if (!(saved instanceof Map) || saved.size !== specs.length)
      throw new RangeError('checkpoint voxel grid count mismatch');
    for (const { id } of specs) {
      const h = getScenarioVoxelGrid(scene, instance.id, id);
      const record = grids!.get(h)!;
      if (saved.get(id) !== h || new Set(record.handles).size !== record.handles.length)
        throw new RangeError('checkpoint voxel grid mismatch');
      for (const child of record.handles) {
        const shape = colliders.byHandle.get(child);
        if (shape?.voxel?.grid !== h || shape.body !== record.body)
          throw new RangeError('invalid checkpoint voxel child');
        for (const link of shape.voxel.adjacent ?? []) {
          const target = colliders.byHandle.get(link.collider);
          const id = target?.voxel?.grid;
          if (
            id === undefined ||
            target?.body !== link.body ||
            !record.neighborShifts?.has(id) ||
            grids!.get(id)?.body !== link.body ||
            !target.voxel!.adjacent?.some(
              (other) => other.collider === child && other.body === record.body
            )
          )
            throw new RangeError('invalid checkpoint voxel face');
        }
      }
      if (record.surfaceNeighbors !== undefined) {
        const surfaces = record.surfaceNeighbors;
        if (
          !Array.isArray(surfaces) ||
          !surfaces.length ||
          new Set(surfaces).size !== surfaces.length ||
          surfaces.some(
            (id) =>
              h === id ||
              !record.neighbors.includes(id) ||
              record.neighborShifts?.has(id) ||
              !grids!.get(id)?.surfaceNeighbors?.includes(h)
          )
        )
          throw new RangeError('invalid checkpoint voxel surface link');
      }
      for (const id of record.neighborShifts?.keys() ?? [])
        if (!record.neighbors.includes(id) || grids!.get(id)?.body === record.body)
          throw new RangeError('invalid checkpoint voxel link');
      for (const neighbor of record.neighbors) {
        const other = grids!.get(neighbor);
        if (!other || !other.neighbors.includes(h))
          throw new RangeError('invalid checkpoint voxel neighbor');
        if (other.body !== record.body && !record.surfaceNeighbors?.includes(neighbor)) {
          const shift = record.neighborShifts?.get(neighbor);
          const inverse = other.neighborShifts?.get(h);
          if (
            !shift ||
            !inverse ||
            shift.length !== scene.world.dims ||
            inverse.length !== shift.length ||
            !shift.every((x, i) => Number.isSafeInteger(x) && x === -inverse[i]!)
          )
            throw new RangeError('invalid checkpoint voxel shift');
        }
      }
    }
  }
  if (groupCount !== scene.voxelGrids.size)
    throw new RangeError('checkpoint voxel binding mismatch');
}

function checkBindings(scene: LoadedScenario, chains: LoadedScenario['chains'] | undefined) {
  checkChains(scene, chains);
  if (scene.soils.size !== (scene.scenario.soils?.length ?? 0))
    throw new RangeError('soil binding count mismatch');
  for (const spec of scene.scenario.soils ?? []) {
    const binding = scene.soils.get(spec.id);
    if (
      !binding ||
      binding.loads.length !== spec.loads.length ||
      binding.loads.some((load, i) => load.body !== scene.bodies.get(spec.loads[i]!.body))
    )
      throw new RangeError('soil binding mismatch');
    validateSoilLoads(scene.world, binding.loads);
  }
  for (const h of scene.bodies.values()) getBodyType(scene.world, h);
  for (const c of scene.controllers.values()) {
    if (c.type === 'wheeled') checkStruts(scene.world, c.vehicle);
    if (getBodyType(scene.world, c.vehicle.chassis) !== 'dynamic')
      throw new RangeError('checkpoint requires a dynamic chassis');
  }
}

function tireStates(scene: LoadedScenario, saved?: Map<string, ShellTireState>) {
  const specs = scene.scenario.shellTires ?? [];
  if (
    scene.shellTires.size !== specs.length ||
    (saved !== undefined && (!(saved instanceof Map) || saved.size !== specs.length))
  )
    throw new RangeError('checkpoint shell tire count mismatch');
  const states = new Map<string, ShellTireState>();
  for (const { id, rim } of specs) {
    const tire = scene.shellTires.get(id);
    if (!tire || tire.rim !== scene.bodies.get(rim))
      throw new RangeError('checkpoint shell tire binding changed');
    if (saved) {
      const state = saved.get(id);
      if (!state) throw new RangeError('missing shell tire state');
      setShellTireState(tire, state);
    } else states.set(id, getShellTireState(tire));
  }
  return states;
}

function hydraulicStates(scene: LoadedScenario, saved?: Map<string, HydraulicState>) {
  const specs = scene.scenario.hydraulics ?? [];
  const states = new Map<string, HydraulicState>();
  if (
    scene.hydraulics.size !== specs.length ||
    (saved !== undefined && (!(saved instanceof Map) || saved.size !== specs.length))
  )
    throw new RangeError('checkpoint hydraulic count mismatch');
  for (const spec of specs) {
    const binding = scene.hydraulics.get(spec.id);
    if (
      !binding ||
      binding.attachment.bodyA !== scene.bodies.get(spec.bodyA) ||
      binding.attachment.bodyB !== scene.bodies.get(spec.bodyB)
    )
      throw new RangeError('checkpoint hydraulic bindings changed');
    const state = saved ? saved.get(spec.id) : binding.state;
    if (!state) throw new RangeError('missing hydraulic state ' + spec.id);
    hydraulicResponse(binding.options, state, { stroke: 0, speed: 0, command: 0 });
    if (saved) binding.state = state;
    states.set(spec.id, state);
  }
  return states;
}

/** A checkpoint must hold the optional parts of the rail state that the options need. */
function checkRailState(options: HydraulicRailOptions, state: HydraulicRailState) {
  if (options.hose && !state.hose) throw new RangeError('missing hydraulic hose state');
  if (options.thermal && !state.thermal) throw new RangeError('missing hydraulic thermal state');
}

/** Record the initial document, world and every named controller in one binary envelope.
 * The initial document and named body and chain bindings must remain intact. */
export function snapshotScenario(scene: LoadedScenario): ArrayBuffer {
  checkBindings(scene, scene.chains);
  checkVoxelGrids(scene, scene.voxelGrids);
  const separations = packSeparations(scene);
  checkSkinBindings(scene, true);
  const softClusters = packSoftClusters(scene);
  const softClusterJoints = packSoftClusterJoints(scene);
  const hydraulics = hydraulicStates(scene);
  const rail = scene.hydraulicRail;
  if (rail?.options !== scene.scenario.hydraulicRail?.options)
    throw new RangeError('checkpoint hydraulic rail changed');
  const machines = resolveMachines(scene.joints, scene.scenario.hydraulicMachines);
  for (const m of machines) bindMachine(scene.world, m, false);
  if (rail) checkRailState(rail.options, rail.state);
  if (rail) checkRail([...scene.hydraulics.values()], rail, machines.length);
  const reduced = scenarioReducedState(scene);
  const shellTires = tireStates(scene);
  const fluid = fluidState(scene);
  const controllers = new Map<string, State>();
  for (const [name, c] of scene.controllers) controllers.set(name, pack(c));
  return encodeEnvelope({
    magic: 'PHYSJS-SCENARIO',
    version: 1,
    scenario: scene.scenario,
    world: new Uint8Array(snapshot(scene.world)),
    controllers,
    ...(hydraulics.size && { hydraulics }),
    ...(rail && { hydraulicRail: rail.state }),
    ...(reduced && { reduced }),
    ...(shellTires.size && { shellTires }),
    ...(fluid && { fluid }),
    ...(scene.soils.size && {
      soils: new Map([...scene.soils].map(([name, binding]) => [name, packGrid(binding.soil)])),
    }),
    ...(scene.chains.size && { chains: scene.chains }),
    ...(scene.voxelGrids.size && { voxelGrids: scene.voxelGrids }),
    ...(separations && { separations }),
    ...(scene.softBodies.size && { softBodies: packSoftBodies(scene.world, scene.softBodies) }),
    ...(softClusters.size && { softClusters }),
    ...(softClusterJoints.size && { softClusterJoints }),
  } satisfies Checkpoint);
}

/** Resume a trusted checkpoint into a fresh world and independent controller buffers. */
export function restoreScenario(data: ArrayBuffer | Uint8Array): LoadedScenario {
  const saved = decodeEnvelope(data) as Checkpoint;
  if (
    saved?.magic !== 'PHYSJS-SCENARIO' ||
    saved.version !== 1 ||
    !(saved.world instanceof Uint8Array) ||
    !(saved.controllers instanceof Map)
  )
    throw new RangeError('invalid scenario checkpoint');
  const scene = createScenario(saved.scenario);
  if ((saved.reduced !== undefined) !== !!scene.reduced)
    throw new RangeError('checkpoint mechanism count mismatch');
  restore(scene.world, saved.world);
  // Compare the authored proxies against their restored rigid handles and geometry.
  if (scene.reduced) scenarioReducedState(scene, saved.reduced);
  checkBindings(scene, saved.chains);
  if (saved.hydraulics === undefined && scene.hydraulics.size)
    throw new RangeError('missing hydraulic states');
  hydraulicStates(scene, saved.hydraulics);
  if ((scene.hydraulicRail !== undefined) !== (saved.hydraulicRail !== undefined))
    throw new RangeError('checkpoint hydraulic rail mismatch');
  if (scene.hydraulicRail) {
    const rail = scene.hydraulicRail;
    checkRailState(rail.options, saved.hydraulicRail!);
    const machines = resolveMachines(scene.joints, scene.scenario.hydraulicMachines);
    for (const m of machines) bindMachine(scene.world, m, false);
    checkRail(
      [...scene.hydraulics.values()],
      {
        options: rail.options,
        state: saved.hydraulicRail!,
      },
      machines.length
    );
    rail.state = saved.hydraulicRail!;
  }
  if (saved.shellTires === undefined && scene.shellTires.size)
    throw new RangeError('missing shell tire states');
  tireStates(scene, saved.shellTires);
  if (!!saved.fluid !== !!scene.fluid) throw new RangeError('checkpoint fluid state mismatch');
  fluidState(scene, saved.fluid);
  checkVoxelGrids(scene, saved.voxelGrids);
  if (saved.separations !== undefined) restoreSeparations(scene, saved.separations);
  unpackSoftBodies(scene.world, scene.softBodies, saved.softBodies);
  unpackSoftClusters(scene, saved.softClusters);
  unpackSoftClusterJoints(scene, saved.softClusterJoints);
  if (
    (saved.soils !== undefined && !(saved.soils instanceof Map)) ||
    (saved.soils?.size ?? 0) !== scene.soils.size
  )
    throw new RangeError('checkpoint soil count mismatch');
  for (const [name, binding] of scene.soils) {
    const grid = saved.soils?.get(name);
    if (!grid) throw new RangeError('missing soil ' + name);
    restoreGrid(binding.soil, grid);
  }
  if (saved.controllers.size !== scene.controllers.size)
    throw new RangeError('checkpoint controller count mismatch');
  for (const [name, c] of scene.controllers) {
    const state = saved.controllers.get(name);
    if (!state) throw new RangeError('missing controller ' + name);
    unpack(c, state);
  }
  return scene;
}
