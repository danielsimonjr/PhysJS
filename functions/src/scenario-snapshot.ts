/** Exact restart of a named scenario and its coupled vehicle and soil state. */
import {
  createScenario,
  type LoadedController,
  type LoadedScenario,
  type Scenario,
} from './scenario';
import { getVehicleState, setVehicleState, type VehicleState } from './vehicle';
import type { TrackState } from './tracks';
import type { Soil } from './soil';
import { getBodyType } from './world/bodies';
import { decodeEnvelope, encodeEnvelope, restore, snapshot } from './world/snapshot';

type Grid = Pick<Soil, 'time' | 'rest' | 'sinkage' | 'rut' | 'pressure' | 'shear'> & {
  active: number[];
};
type State =
  | { type: 'wheeled'; wheels?: VehicleState }
  | { type: 'tracked'; time: number; left: TrackState; right: TrackState; soil?: Grid };

interface Checkpoint {
  magic: 'PHYSJS-SCENARIO';
  version: 1;
  scenario: Scenario;
  world: Uint8Array;
  controllers: Map<string, State>;
}

function pack(c: LoadedController): State {
  if (c.type === 'wheeled')
    return { type: c.type, ...(c.vehicle.state && { wheels: getVehicleState(c.vehicle) }) };
  const { left, right, time } = c.vehicle;
  const s = c.soil;
  if (!s) return { type: c.type, left, right, time };
  const { rest, sinkage, rut, pressure, shear } = s;
  return {
    type: c.type,
    left,
    right,
    time,
    soil: { time: s.time, rest, sinkage, rut, pressure, shear, active: [...s.active] },
  };
}

function clock(t: number) {
  if (!Number.isFinite(t) || t < 0) throw new RangeError('invalid checkpoint clock');
  return t;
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
}

function unpack(c: LoadedController, s: State) {
  if (c.type === 'wheeled' && s.type === 'wheeled' && !!c.vehicle.state === !!s.wheels) {
    if (s.wheels) setVehicleState(c.vehicle, s.wheels);
  } else if (c.type === 'tracked' && s.type === 'tracked' && !!c.soil === !!s.soil) {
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

function checkBindings(scene: LoadedScenario) {
  for (const h of scene.bodies.values()) getBodyType(scene.world, h);
  for (const c of scene.controllers.values())
    if (getBodyType(scene.world, c.vehicle.chassis) !== 'dynamic')
      throw new RangeError('checkpoint requires a dynamic chassis');
}

/** Record the initial document, world and every named controller in one binary envelope.
 * The initial document and named body bindings must remain intact. */
export function snapshotScenario(scene: LoadedScenario): ArrayBuffer {
  checkBindings(scene);
  const controllers = new Map<string, State>();
  for (const [name, c] of scene.controllers) controllers.set(name, pack(c));
  return encodeEnvelope({
    magic: 'PHYSJS-SCENARIO',
    version: 1,
    scenario: scene.scenario,
    world: new Uint8Array(snapshot(scene.world)),
    controllers,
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
  restore(scene.world, saved.world);
  checkBindings(scene);
  if (saved.controllers.size !== scene.controllers.size)
    throw new RangeError('checkpoint controller count mismatch');
  for (const [name, c] of scene.controllers) {
    const state = saved.controllers.get(name);
    if (!state) throw new RangeError('missing controller ' + name);
    unpack(c, state);
  }
  return scene;
}
