import { BODY_TYPES, type World } from '@danielsimonjr/physjs-core';
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import { directionToLocal, directionToWorld, bodyPose } from '../collision/pose';
import { cross, scale } from '../collision/vector';
import { applyForceAtPoint } from '../dynamics/actions';
import { applyTorque } from '../dynamics/loads';
import { loadSample, SAMPLE_LAYOUT, worldInverseInertia } from '../dynamics/sample';
import type { Scenario } from '../scenario';
import {
  getBodyType,
  isBodyEnabled,
  getPosition,
  getRotation,
  getAngularVelocity,
  getLinearVelocity,
  setPosition,
  setRotation,
  setAngularVelocity,
  setLinearVelocity,
} from '../world/bodies';
import { requireSlot } from '../world/handles';
import type { Fmi3ExchangeDescription, Fmi3Variable } from './description';
import type { Fmi3ModelExchange } from './exchange';
import { prepareFmi3Export, xml, type Fmi3ExportOptions } from './export';
import { fmiBodyFrame, chronoFmiFrameValues } from './frames';
import { prepareRigidEvents, type RigidBodyEntry, type RigidEventModes } from './exchange-events';
import { exchangeTrees } from './exchange-trees';

const phases = ['new', 'initializing', 'event', 'continuous', 'ended'] as const;
type Phase = (typeof phases)[number];
function finite(data: Float64Array) {
  if (!data.every(Number.isFinite)) throw new RangeError('non-finite model exchange value');
  return data;
}

/**
 * Export rigid bodies (including axis locks, contacts with restitution/friction,
 * bilateral joints, limits/stops, and ropes) and reduced mechanisms (including
 * scalar link stops) for a host-owned FMI 3.0 Model Exchange integrator.
 */
export function exportFmi3ModelExchange(scenario: Scenario, options: Fmi3ExportOptions) {
  const {
    scene,
    base,
    dims,
    ports,
    description: common,
    header,
  } = prepareFmi3Export(scenario, options);
  const flat = dims === 2;
  const initial: number[] = [];
  const entries: RigidBodyEntry[] = [];
  const states: Fmi3Variable[] = [];
  const rates: Fmi3Variable[] = [];
  const indicators: Fmi3Variable[] = [];
  const offset = common.variables.length;
  const names = flat
    ? ['x', 'y', 'angle', 'vx', 'vy', 'wz']
    : ['x', 'y', 'z', 'qw', 'qx', 'qy', 'qz', 'vx', 'vy', 'vz', 'wx', 'wy', 'wz'];
  const units = flat
    ? ['m', 'm', 'rad', 'm/s', 'm/s', '1/s']
    : ['m', 'm', 'm', '1', '1', '1', '1', 'm/s', 'm/s', 'm/s', '1/s', '1/s', '1/s'];
  const derivativeUnits = flat
    ? ['m/s', 'm/s', '1/s', 'm/s2', 'm/s2', '1/s2']
    : [
        'm/s',
        'm/s',
        'm/s',
        '1/s',
        '1/s',
        '1/s',
        '1/s',
        'm/s2',
        'm/s2',
        'm/s2',
        '1/s2',
        '1/s2',
        '1/s2',
      ];
  const quaternions: number[] = [];
  function variable(name: string, unit: string, rateUnit: string) {
    const item: Fmi3Variable = Object.freeze({
      name: 'state' + name,
      reference: offset + states.length,
      causality: 'local',
      type: 'Float64',
      initial: 'exact',
      unit,
      variability: 'continuous',
      array: false,
    });
    states.push(item);
    rates.push({
      ...item,
      name: 'rate' + name,
      initial: 'calculated',
      unit: rateUnit,
    });
  }
  function addIndicator(name: string): number {
    const idx = indicators.length;
    indicators.push(
      Object.freeze({
        name,
        reference: idx,
        causality: 'local',
        type: 'Float64',
        initial: 'calculated',
        unit: null,
        variability: 'continuous',
        array: false,
      })
    );
    return idx;
  }

  for (const body of scene.bodies.values()) {
    const type = getBodyType(base, body);
    if (type === 'static') continue;
    if (!isBodyEnabled(base, body) || type === 'kinematic-position')
      throw new TypeError('model exchange requires enabled dynamic or velocity-driven bodies');
    const slot = requireSlot(base.bodies, body);
    const moments = base.bodies.fields.inertia.subarray(slot * 3, slot * 3 + 3);
    if (
      type === 'dynamic' &&
      !moments.subarray(flat ? 2 : 0).every((x) => Number.isFinite(x) && x > 0)
    )
      throw new RangeError('expected positive principal moments');
    if (!flat) quaternions.push(initial.length + 3);
    entries.push({
      body,
      slot,
      offset: initial.length,
      dynamic: type === 'dynamic',
      lock: base.locks?.get(body),
    });
    initial.push(
      ...getPosition(base, body),
      ...getRotation(base, body),
      ...getLinearVelocity(base, body),
      ...getAngularVelocity(base, body)
    );
    names.forEach((name, j) =>
      variable(entries.length + '.' + name, units[j]!, derivativeUnits[j]!)
    );
  }
  const rigidEvents = prepareRigidEvents(scene, base, entries, addIndicator);
  const trees = exchangeTrees(scene, initial, quaternions, variable, addIndicator);
  if (!initial.length) throw new TypeError('expected at least one moving body or link');

  function validateState(x: Float64Array) {
    finite(x);
    for (const i of quaternions) {
      const norm = Math.hypot(...x.subarray(i, i + 4));
      if (!Number.isFinite(norm) || !norm) throw new RangeError('invalid state quaternion');
    }
  }
  const start = new Float64Array(initial),
    n = start.length;
  const nz = indicators.length;
  const rateOffset = offset + n;
  const indicatorOffset = rateOffset + n;
  const variables = Object.freeze([
    ...common.variables,
    ...states,
    ...rates.map((v, i) => Object.freeze({ ...v, reference: rateOffset + i })),
    ...indicators.map((v, i) => Object.freeze({ ...v, reference: indicatorOffset + i })),
  ]);
  const description: Fmi3ExchangeDescription = Object.freeze({
    ...common,
    mode: 'ModelExchange',
    variableStep: true,
    instantiationToken: common.instantiationToken + '-ME',
    continuousStates: Object.freeze(states.map((s) => s.name)),
    continuousStateCount: n,
    eventIndicators: nz,
    ...(nz > 0 && { indicatorVariables: Object.freeze(indicators.map((v) => v.name)) }),
    needsCompletedStep: rigidEvents.needsCompletedStep,
    variables,
  });
  const inputRefs = variables.filter((v) => v.causality === 'input').map((v) => v.reference);
  const rigidModeBytes = rigidEvents.modeByteLength;
  const treeModeBytes = trees?.modeByteLength ?? 0;
  const totalModeBytes = rigidModeBytes + treeModeBytes;
  const hasEventsOrConstraints = totalModeBytes > 0 || rigidEvents.hasConstraints;
  const prefix = new Uint8Array([
    ...new TextEncoder().encode(hasEventsOrConstraints ? 'ME2:' : 'ME1:'),
    ...header,
  ]);
  const poseWidth = flat ? 3 : 7;

  function computeRigidFreeDerivatives(world: World, x: Float64Array, outRates: Float64Array) {
    const { fields } = world.bodies;
    const sample = new Float64Array(SAMPLE_LAYOUT.length);
    for (const { body, slot, offset: i, lock } of entries) {
      const row = BODY_TYPES[world.bodies.typeIndex[slot]!]!;
      const rotationLocked = (axis: number) =>
        lock?.rotation === true || (Array.isArray(lock?.rotation) && !!lock.rotation[axis]);
      // A host can set a velocity on a locked axis. It must not move the body.
      const linear = Array.from(x.subarray(i + poseWidth, i + poseWidth + dims), (v, k) =>
        lock?.translation?.[k] ? 0 : v
      );
      const omega = Array.from(x.subarray(i + poseWidth + dims, i + names.length), (w, k) =>
        rotationLocked(flat ? 2 : k) ? 0 : w
      );
      outRates.set(linear, i);
      if (flat) outRates[i + dims] = omega[0]!;
      else {
        const q = Array.from(x.subarray(i + 3, i + 7));
        outRates.set(scale(quaternionMultiply([0, ...omega], q), 0.5), i + 3);
      }
      if (!row.dynamic) continue;
      loadSample(world, slot, row, 0, sample);
      for (let k = 0; k < dims; k++) {
        outRates[i + poseWidth + k] = lock?.translation?.[k]
          ? 0
          : sample[SAMPLE_LAYOUT.linear + k]! - fields.linearDamping[slot]! * linear[k]!;
      }
      let gyro = [0, 0, 0];
      if (!flat && world.integrator !== 'semi-implicit-euler') {
        const pose = bodyPose(world, body);
        const local = directionToLocal(pose, omega);
        const momentum = local.map((w, k) => w * fields.inertia[slot * 3 + k]!);
        const invI = Array.from(fields.inverseInertia.subarray(slot * 3, slot * 3 + 3));
        gyro = worldInverseInertia(
          pose.rotation,
          invI,
          directionToWorld(pose, cross(momentum, local)),
          lock?.rotation
        );
      }
      for (const [k, w] of omega.entries()) {
        const axis = flat ? 2 : k;
        outRates[i + poseWidth + dims + k] = rotationLocked(axis)
          ? 0
          : sample[SAMPLE_LAYOUT.angular + axis]! + gyro[axis]! - fields.angularDamping[slot]! * w;
      }
    }
  }

  function applyPortLoads(
    world: World,
    data: Float64Array,
    stage: ReturnType<NonNullable<typeof trees>['stage']> | undefined
  ) {
    for (const { body, target, marker, name, outputs, loads, force } of ports) {
      // A rigid-only trial has no tree stage, and link loads cannot reach its free bodies.
      if (target && !stage) continue;
      const link = target ? stage!.read(target, marker) : undefined;
      const frame = link?.frame ?? fmiBodyFrame(world, body!, marker);
      const values = chronoFmiFrameValues(name, frame);
      for (const output of outputs) data[output.reference] = values[output.name]!;
      if (loads) {
        const f = data.subarray(force, force + dims);
        const torque = data.subarray(force + dims, force + (flat ? 3 : 6));
        if (link) link.apply(stage!.efforts, f, torque);
        else {
          applyForceAtPoint(world, body!, f, frame.position.slice(0, dims));
          applyTorque(world, body!, torque);
        }
      }
    }
  }

  // A host may probe an arbitrary Runge-Kutta stage, repeat it or reject it.
  // Only the state supplied by the host, its current inputs, and discrete modes determine a sample.
  function evaluate(
    time: number,
    x: Float64Array,
    inputs: Float64Array,
    rigidModes: RigidEventModes,
    treeModes: Uint8Array
  ) {
    const world = entries.length ? structuredClone(base) : base;
    if (entries.length) world.time = time;
    const data = new Float64Array(variables.length);
    data[0] = time;
    data.set(x, offset);
    // A velocity that the host sets on a locked axis acts on nothing: no marker, joint or contact.
    x = x.slice();
    rigidEvents.projectLockedVelocities(x);
    inputRefs.forEach((ref, i) => (data[ref] = inputs[i]!));
    for (const { body, offset: i } of entries) {
      setPosition(world, body, x.subarray(i, i + dims));
      setRotation(world, body, x.subarray(i + dims, i + poseWidth));
      setLinearVelocity(world, body, x.subarray(i + poseWidth, i + poseWidth + dims));
      setAngularVelocity(world, body, x.subarray(i + poseWidth + dims, i + names.length));
    }
    const indicatorsOut = data.subarray(indicatorOffset);
    const stage = trees?.stage(time, x, treeModes, indicatorsOut);
    applyPortLoads(world, data, stage);
    stage?.write(data.subarray(rateOffset, indicatorOffset));
    if (entries.length) {
      if (rigidEvents.hasConstraints) rigidEvents.applySmoothJointLoads(world);
      const rigidRates = data.subarray(rateOffset, indicatorOffset);
      computeRigidFreeDerivatives(world, x, rigidRates);
      if (rigidEvents.hasConstraints) {
        rigidEvents.solveContinuous(world, x, rigidRates, rigidModes, indicatorsOut);
      }
    }
    return finite(data);
  }

  function instantiate(): Fmi3ModelExchange {
    let time = 0,
      phase: Phase = 'new',
      x = start.slice(),
      inputs = new Float64Array(inputRefs.length),
      rigidModes = rigidEvents.createModes(),
      treeModes = trees ? trees.createModes() : new Uint8Array(0);
    let cache: Float64Array | undefined;
    const sampled = () => (cache ??= evaluate(time, x, inputs, rigidModes, treeModes));
    function requireMode(...allowed: Phase[]) {
      if (!allowed.includes(phase)) throw new Error('invalid FMI model exchange mode ' + phase);
    }
    function count(actual: number | undefined, expected = n) {
      if (actual !== undefined && actual !== expected)
        throw new RangeError('invalid model exchange vector width');
    }
    return {
      enterInitializationMode(tolerance, t, stop) {
        requireMode('new');
        if (
          !Number.isFinite(t) ||
          (stop !== undefined && !(Number.isFinite(stop) && stop > t)) ||
          (tolerance !== undefined && !(Number.isFinite(tolerance) && tolerance > 0))
        )
          throw new RangeError('invalid FMI initialization');
        time = t;
        phase = 'initializing';
        cache = undefined;
        return 'ok';
      },
      exitInitializationMode() {
        requireMode('initializing');
        phase = 'event';
        return 'ok';
      },
      enterEventMode() {
        requireMode('continuous');
        phase = 'event';
        return 'ok';
      },
      updateDiscreteStates() {
        requireMode('event');
        let changed = false;
        if (rigidEvents.hasConstraints && entries.length) {
          const world = structuredClone(base);
          world.time = time;
          const computeFreeAccel = (w: World, state: Float64Array) => {
            const trial = structuredClone(base);
            trial.time = time;
            for (const { body, offset: i } of entries) {
              setPosition(trial, body, state.subarray(i, i + dims));
              setRotation(trial, body, state.subarray(i + dims, i + poseWidth));
              setLinearVelocity(trial, body, state.subarray(i + poseWidth, i + poseWidth + dims));
              setAngularVelocity(
                trial,
                body,
                state.subarray(i + poseWidth + dims, i + names.length)
              );
            }
            const tmp = new Float64Array(variables.length);
            inputRefs.forEach((ref, i) => (tmp[ref] = inputs[i]!));
            applyPortLoads(trial, tmp, undefined);
            rigidEvents.applySmoothJointLoads(trial);
            const ratesOut = new Float64Array(n);
            computeRigidFreeDerivatives(trial, state, ratesOut);
            void w;
            return ratesOut;
          };
          if (rigidEvents.updateDiscreteStates(world, x, inputs, rigidModes, computeFreeAccel))
            changed = true;
        }
        if (trees && treeModeBytes > 0) {
          const tmp = new Float64Array(variables.length);
          inputRefs.forEach((ref, i) => (tmp[ref] = inputs[i]!));
          // Body ports accumulate force on the world they receive, so never pass the template.
          const scratch = structuredClone(base);
          if (
            trees.updateDiscreteStates(time, x, treeModes, (st) => {
              applyPortLoads(scratch, tmp, st);
            })
          )
            changed = true;
        }
        cache = undefined;
        return {
          newDiscreteStatesNeeded: false,
          terminateSimulation: false,
          nominalsOfContinuousStatesChanged: false,
          valuesOfContinuousStatesChanged: changed,
          nextEventTimeDefined: false,
        };
      },
      enterContinuousTimeMode() {
        requireMode('event');
        phase = 'continuous';
        return 'ok';
      },
      completedIntegratorStep() {
        requireMode('continuous');
        if (!rigidEvents.needsCompletedStep)
          return { enterEventMode: false, terminateSimulation: false };
        const world = structuredClone(base);
        world.time = time;
        const trial = x.slice();
        rigidEvents.projectLockedVelocities(trial);
        const hit = rigidEvents.needsSecondaryEvent(world, trial, rigidModes);
        return { enterEventMode: hit, terminateSimulation: false };
      },
      setTime(t) {
        requireMode('continuous', 'event');
        if (!Number.isFinite(t)) throw new RangeError('invalid FMI time');
        time = t;
        cache = undefined;
        return 'ok';
      },
      getContinuousStates(width) {
        requireMode('event', 'continuous');
        count(width);
        return x.slice();
      },
      setContinuousStates(values) {
        requireMode('continuous');
        count(values.length);
        validateState(values);
        x = values.slice();
        cache = undefined;
        return 'ok';
      },
      getContinuousStateDerivatives(width) {
        requireMode('continuous', 'event');
        count(width);
        return sampled().slice(rateOffset, indicatorOffset);
      },
      getEventIndicators(width) {
        requireMode('continuous', 'event');
        count(width, nz);
        return nz ? sampled().slice(indicatorOffset) : new Float64Array(0);
      },
      getFloat64(refs, width) {
        requireMode('new', 'initializing', 'event', 'continuous');
        count(width, refs.length);
        if (refs.some((ref) => ref >= variables.length)) throw new RangeError('invalid FMI read');
        const values = sampled();
        return Float64Array.from(refs, (ref) => values[ref]!);
      },
      setFloat64(refs, values) {
        requireMode('new', 'initializing', 'event', 'continuous');
        count(values.length, refs.length);
        finite(values);
        if (
          refs.some((ref) => variables[ref]?.causality !== 'input') ||
          new Set(refs).size !== refs.length
        )
          throw new RangeError('invalid FMI assignment');
        for (const [i, ref] of refs.entries()) inputs[inputRefs.indexOf(ref)] = values[i]!;
        cache = undefined;
        return 'ok';
      },
      getFmuState() {
        const floatLen = 8 * (1 + inputs.length + n);
        const bytes = new Uint8Array(prefix.length + 1 + floatLen + totalModeBytes);
        bytes.set(prefix);
        bytes[prefix.length] = phases.indexOf(phase);
        const v = new DataView(bytes.buffer, prefix.length + 1);
        v.setFloat64(0, time, true);
        inputs.forEach((a, i) => v.setFloat64((1 + i) * 8, a, true));
        x.forEach((a, i) => v.setFloat64((1 + inputs.length + i) * 8, a, true));
        if (rigidModeBytes > 0) {
          bytes.set(rigidEvents.serializeModes(rigidModes), prefix.length + 1 + floatLen);
        }
        if (treeModeBytes > 0) {
          bytes.set(treeModes, prefix.length + 1 + floatLen + rigidModeBytes);
        }
        return bytes;
      },
      setFmuState(bytes) {
        const floatLen = 8 * (1 + inputs.length + n);
        const expectedLen = prefix.length + 1 + floatLen + totalModeBytes;
        const next = phases[bytes[prefix.length]!];
        if (!next || bytes.length !== expectedLen || prefix.some((b, i) => bytes[i] !== b))
          throw new RangeError('incompatible model exchange state');
        const v = new DataView(bytes.buffer, bytes.byteOffset + prefix.length + 1);
        const t = v.getFloat64(0, true);
        const nextInputs = inputs.map((_, i) => v.getFloat64((i + 1) * 8, true));
        const nextX = x.map((_, i) => v.getFloat64((i + 1 + inputs.length) * 8, true));
        validateState(nextX);
        const modeStart = prefix.length + 1 + floatLen;
        const nextRigidModes =
          rigidModeBytes > 0
            ? rigidEvents.deserializeModes(bytes.subarray(modeStart, modeStart + rigidModeBytes))
            : rigidEvents.createModes();
        const nextTreeModes =
          trees && treeModeBytes > 0
            ? trees.validateModes(bytes.subarray(modeStart + rigidModeBytes))
            : new Uint8Array(0);
        const sample = evaluate(t, nextX, nextInputs, nextRigidModes, nextTreeModes);
        phase = next;
        time = t;
        x = nextX;
        inputs = nextInputs;
        rigidModes = nextRigidModes;
        treeModes = nextTreeModes;
        cache = sample;
        return 'ok';
      },
      terminate() {
        requireMode('event', 'continuous');
        phase = 'ended';
        return 'ok';
      },
      reset() {
        time = 0;
        phase = 'new';
        inputs.fill(0);
        x = start.slice();
        rigidEvents.resetModes(rigidModes);
        trees?.resetModes(treeModes);
        cache = undefined;
        return 'ok';
      },
    };
  }
  return {
    description,
    modelDescriptionXml: xml(description, {
      start,
      offset,
      ...(nz > 0 && { indicatorOffset }),
      ...(rigidEvents.needsCompletedStep && { needsCompletedStep: true }),
    }),
    instantiate,
  };
}
