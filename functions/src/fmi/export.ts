import { applyForceAtPoint } from '../dynamics/actions';
import { applyTorque } from '../dynamics/loads';
import { createScenario, type Scenario } from '../scenario';
import { getBodyType, isBodyEnabled } from '../world/bodies';
import { checksum, restore, snapshot } from '../world/snapshot';
import { step } from '../world/step';
import type { Fmi3Description, Fmi3Variable } from './description';
import { fmiBodyFrame, chronoFmiFrameValues, chronoFmiVector, type FmiMarker } from './frames';
import type { Fmi3Instance } from './instance';

/** A named, body-fixed observation frame with an optional applied wrench. */
export interface Fmi3ExportPort extends FmiMarker {
  readonly name: string;
  readonly body: string;
  readonly loads?: boolean;
}

export interface Fmi3ExportOptions {
  readonly modelIdentifier: string;
  readonly ports: readonly Fmi3ExportPort[];
}

const units = {
  time: ['s', 's="1"'],
  pos: ['m', 'm="1"'],
  rot: ['1', ''],
  pos_dt: ['m/s', 'm="1" s="-1"'],
  rot_dt: ['1/s', 's="-1"'],
  force: ['N', 'kg="1" m="1" s="-2"'],
  torque: ['N.m', 'kg="1" m="2" s="-2"'],
} as const;

function variable(
  name: string,
  reference: number,
  causality: 'input' | 'output' | 'independent'
): Fmi3Variable {
  return Object.freeze({
    name,
    reference,
    causality,
    type: 'Float64',
    unit: units[(name.split('.')[1] ?? 'time') as keyof typeof units][0],
    initial: causality === 'output' ? 'calculated' : null,
    variability: 'continuous',
    array: false,
  });
}

/** All names and the token below are formed entirely from validated ASCII identifiers. */
function xml(model: Fmi3Description) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<fmiModelDescription fmiVersion="3.0" modelName="${model.modelName}" instantiationToken="${model.instantiationToken}" generationTool="PhysJS" variableNamingConvention="structured">`,
    `  <CoSimulation modelIdentifier="${model.modelIdentifier}" canHandleVariableCommunicationStepSize="true" canGetAndSetFMUState="true" canSerializeFMUState="true"/>`,
    '  <UnitDefinitions>',
    ...Object.values(units).map(
      ([unit, dimensions]) => `    <Unit name="${unit}"><BaseUnit ${dimensions}/></Unit>`
    ),
    '  </UnitDefinitions>',
    '  <ModelVariables>',
  ];
  for (const v of model.variables) {
    const init =
      v.causality === 'input'
        ? ' start="0"'
        : v.causality === 'output'
          ? ' initial="calculated"'
          : '';
    lines.push(
      `    <Float64 name="${v.name}" valueReference="${v.reference}" causality="${v.causality}" unit="${v.unit}" variability="continuous"${init}/>`
    );
  }
  lines.push('  </ModelVariables>', '  <ModelStructure>');
  for (const kind of ['Output', 'InitialUnknown'])
    for (const v of model.variables)
      if (v.causality === 'output')
        lines.push(`    <${kind} valueReference="${v.reference}" dependencies=""/>`);
  lines.push('  </ModelStructure>', '</fmiModelDescription>', '');
  return lines.join('\n');
}

/**
 * Compile a rigid scenario to a reusable FMI 3 co-simulation model.
 * Each instance owns a world and supports serialized rollback between steps.
 */
export function exportFmi3Scenario(scenario: Scenario, options: Fmi3ExportOptions) {
  const modelIdentifier = options.modelIdentifier;
  const valid = (name: string) => typeof name === 'string' && /^[a-zA-Z_]\w*$/.test(name);
  if (!valid(modelIdentifier) || !options.ports.length)
    throw new TypeError('expected a valid FMI model identifier and at least one port');
  const scene = createScenario(scenario);
  if (
    ('reduced' in scene && scene.reduced) ||
    scene.controllers.size ||
    scene.hydraulics.size ||
    scene.hydraulicRail ||
    scene.shellTires.size ||
    scene.softBodies.size ||
    scene.softClusters.size ||
    scene.soils.size ||
    scene.fluid
  )
    throw new TypeError('FMI export requires a standalone rigid scenario');
  const { world: base } = scene;
  const dims = base.dims,
    names = new Set<string>();
  const variables = [variable('time', 0, 'independent')];
  const ports = options.ports.map((o) => {
    const { name, body: id, loads = false } = o;
    if (!valid(name) || name === 'time' || names.has(name) || typeof loads !== 'boolean')
      throw new TypeError('invalid or repeated FMI port name or load flag');
    names.add(name);
    const body = scene.bodies.get(id);
    if (body === undefined || !isBodyEnabled(base, body))
      throw new RangeError('missing or disabled FMI body ' + id);
    if (loads && getBodyType(base, body) !== 'dynamic')
      throw new TypeError('FMI loads require a dynamic body');
    const marker = {
      ...(o.position === undefined ? {} : { position: Array.from(o.position) }),
      ...(o.rotation === undefined ? {} : { rotation: Array.from(o.rotation) }),
    };
    const initial = chronoFmiFrameValues(name, fmiBodyFrame(base, body, marker));
    const outputs = Object.keys(initial).map((key) => {
      const v = variable(key, variables.length, 'output');
      variables.push(v);
      return v;
    });
    const force = variables.length;
    if (loads) {
      const keys = chronoFmiVector(name + '.force').slice(0, dims);
      keys.push(...chronoFmiVector(name + '.torque').slice(dims === 2 ? 2 : 0));
      for (const key of keys) variables.push(variable(key, variables.length, 'input'));
    }
    return { name, body, marker, outputs, force, loads };
  });
  // Bind state bytes to both the scenario and the exposed names and marker transforms.
  const signature = JSON.stringify([
    modelIdentifier,
    checksum(base),
    ports.map((p) => [p.name, p.body, p.marker.position, p.marker.rotation, p.loads]),
  ]);
  const header = new TextEncoder().encode('PhysJS-FMI3-1:' + signature + '\n');
  let tag = 0;
  for (const byte of header) tag = (Math.imul(tag, 31) + byte) >>> 0;
  const description: Fmi3Description = Object.freeze({
    modelIdentifier,
    modelName: modelIdentifier,
    instantiationToken: modelIdentifier + '-' + tag.toString(16),
    variableStep: true,
    serializedState: true,
    state: true,
    variables: Object.freeze(variables),
  });
  function instantiate(advance: typeof step = step): Fmi3Instance {
    let world = structuredClone(base),
      inputs = new Float64Array(variables.length);
    const phases = ['new', 'initializing', 'running', 'ended'] as const;
    let phase: (typeof phases)[number] = 'new';
    let sampled: Float64Array | undefined;
    function requireActive() {
      if (phase === 'ended') throw new Error('terminated FMI instance');
    }
    function running() {
      if (phase !== 'running') throw new Error('expected FMI step mode');
    }
    function checkValues(values: Float64Array) {
      if (!values.every(Number.isFinite)) throw new RangeError('non-finite exported FMI value');
    }
    function sample() {
      const data = inputs.slice();
      data[0] = world.time;
      for (const { name, body, marker, outputs } of ports) {
        const pose = chronoFmiFrameValues(name, fmiBodyFrame(world, body, marker));
        for (const v of outputs) data[v.reference] = pose[v.name]!;
      }
      return data;
    }
    return {
      enterInitializationMode(tolerance, startTime, stopTime) {
        if (
          phase !== 'new' ||
          !Number.isFinite(startTime) ||
          (stopTime !== undefined && !(Number.isFinite(stopTime) && stopTime > startTime)) ||
          (tolerance !== undefined && !(Number.isFinite(tolerance) && tolerance > 0))
        )
          throw new Error('invalid FMI initialization');
        sampled = undefined;
        world.time = startTime;
        phase = 'initializing';
        return 'ok';
      },
      exitInitializationMode() {
        if (phase !== 'initializing') throw new Error('expected FMI initialization mode');
        phase = 'running';
        return 'ok';
      },
      getFloat64(refs, count = refs.length) {
        requireActive();
        if (refs.length !== count || refs.some((ref) => ref >= variables.length))
          throw new RangeError('invalid FMI read');
        const data = (sampled ??= sample());
        return Float64Array.from(refs, (r) => data[r]!);
      },
      setFloat64(refs, data) {
        requireActive();
        if (
          data.length !== refs.length ||
          refs.some((r) => variables[r]?.causality !== 'input') ||
          new Set(refs).size !== refs.length
        )
          throw new RangeError('invalid FMI assignment');
        checkValues(data);
        sampled = undefined;
        for (let j = 0; j < refs.length; j++) inputs[refs[j]!] = data[j]!;
        return 'ok';
      },
      doStep(time, dt) {
        running();
        const end = time + dt;
        if (
          !Number.isFinite(end) ||
          !(end > time) ||
          Math.abs(time - world.time) > 8 * Number.EPSILON * Math.max(1, Math.abs(time))
        )
          throw new RangeError('invalid FMI communication point');
        const trial = structuredClone(world);
        trial.time = time;
        for (const { body, marker, force, loads } of ports)
          if (loads) {
            const f = inputs.subarray(force, force + dims);
            const torque = inputs.subarray(force + dims, force + (dims === 2 ? 3 : 6));
            // Applying a zero load wakes sleeping bodies.
            if (f.some(Boolean)) {
              const point = fmiBodyFrame(trial, body, marker).position.slice(0, dims);
              applyForceAtPoint(trial, body, f, point);
            }
            if (torque.some(Boolean)) applyTorque(trial, body, torque);
          }
        advance(trial, dt);
        if (trial.time !== end || trial.steps !== world.steps + 1)
          throw new Error('expected one exported rigid step');
        for (const p of ports) fmiBodyFrame(trial, p.body, p.marker);
        sampled = undefined;
        world = trial;
        return {
          lastSuccessfulTime: end,
          earlyReturn: false,
          eventHandlingNeeded: false,
          terminateSimulation: false,
        };
      },
      getFmuState() {
        const state = new Uint8Array(snapshot(world));
        const bytes = new Uint8Array(header.length + 1 + inputs.byteLength + state.length);
        bytes.set(header);
        bytes[header.length] = phases.indexOf(phase);
        const view = new DataView(bytes.buffer);
        inputs.forEach((x, i) => view.setFloat64(header.length + 1 + 8 * i, x, true));
        bytes.set(state, header.length + 1 + inputs.byteLength);
        return bytes;
      },
      setFmuState(bytes) {
        const offset = header.length + 1 + inputs.byteLength;
        if (bytes.length <= offset || header.some((x, i) => bytes[i] !== x))
          throw new RangeError('incompatible exported FMI state');
        const nextPhase = phases[bytes[header.length]!];
        if (!nextPhase) throw new RangeError('invalid exported FMI mode');
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const data = inputs.map((_, i) => view.getFloat64(header.length + 1 + 8 * i, true));
        checkValues(data);
        const trial = structuredClone(base);
        restore(trial, bytes.subarray(offset));
        for (const p of ports) fmiBodyFrame(trial, p.body, p.marker);
        sampled = undefined;
        world = trial;
        phase = nextPhase;
        inputs = data;
        return 'ok';
      },
      terminate() {
        running();
        phase = 'ended';
        return 'ok';
      },
      reset() {
        sampled = undefined;
        world = structuredClone(base);
        inputs.fill(0);
        phase = 'new';
        return 'ok';
      },
    };
  }
  return { description, modelDescriptionXml: xml(description), instantiate };
}
