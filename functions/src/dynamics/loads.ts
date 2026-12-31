/**
 * Applied loads. Each accumulator column of `BODY_FIELDS` gets one adder; the
 * sums act on dynamic bodies at the next `step` and are then reset to zero.
 * Adding a load wakes a sleeping body.
 */

import {
  BODY_FIELDS,
  type BodyFieldName,
  type BodyHandle,
  type NumericInput,
  type World,
} from '@danielsimonjr/physjs-core';
import { requireSlot } from '../world/handles';
import { wakeSlot } from './sleep';
import { isPlanar, PLANAR_VIEWS, readWorldValue } from '../world/planar';
import { readColumn } from '../world/storage';

/** Adds a load to a body's accumulator for the next step. */
export type LoadAdder = (world: World, handle: BodyHandle, load: NumericInput) => void;

function loadAdder(name: BodyFieldName): LoadAdder {
  const field = BODY_FIELDS[name];
  return (world, handle, load) => {
    const slot = requireSlot(world.bodies, handle);
    const values = readWorldValue(world, name, load, field, field.planar);
    const column = world.bodies.fields[name];
    const offset = slot * field.components;
    for (let k = 0; k < field.components; k++)
      column[offset + k] = column[offset + k]! + values[k]!;
    wakeSlot(world, slot);
  };
}

function loadGetter(name: BodyFieldName) {
  const field = BODY_FIELDS[name];
  const view = PLANAR_VIEWS[field.planar];
  return (world: World, handle: BodyHandle): number[] => {
    const slot = requireSlot(world.bodies, handle);
    const values = readColumn(world.bodies, name, slot, new Array<number>(field.components));
    return isPlanar(world) && field.planar !== 'same' ? view.project(values) : values;
  };
}

function loadResetter(name: BodyFieldName) {
  const width = BODY_FIELDS[name].components;
  return (world: World, handle: BodyHandle): void => {
    const slot = requireSlot(world.bodies, handle);
    world.bodies.fields[name].fill(0, slot * width, (slot + 1) * width);
  };
}

/** Adds a world-frame force, N (`[fx, fy]` in 2-D), through the centre of mass. Only dynamic bodies respond. */
export const applyForce: LoadAdder = loadAdder('force');
/** Adds a world-frame torque, N m (`[tz]` about +z in 2-D). Only dynamic bodies respond. */
export const applyTorque: LoadAdder = loadAdder('torque');
/** Reads the pending one-step force accumulator, N (`[fx, fy]` in 2-D). */
export const getForce = loadGetter('force');
/** Reads the pending one-step torque accumulator, N m (`[tz]` in 2-D). */
export const getTorque = loadGetter('torque');
/** Clears the pending one-step force accumulator on `body`. */
export const resetForces = loadResetter('force');
/** Clears the pending one-step torque accumulator on `body`. */
export const resetTorques = loadResetter('torque');
