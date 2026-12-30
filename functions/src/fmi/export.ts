import { snapshotMultibodyScenes, restoreMultibodyScenes } from '../multibody/checkpoint';
import { stepScenarioReduced } from '../multibody/scenario';
import { linkMarkers, type LinkTarget } from './mechanisms';
import { applyForceAtPoint } from '../dynamics/actions';
import { applyTorque } from '../dynamics/loads';
import { createScenario, type LoadedScenario, type Scenario } from '../scenario';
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

/** A marker relative to the principal frame at a reduced link's centre of mass. */
export interface Fmi3LinkPort extends FmiMarker, LinkTarget {
  readonly name: string;
  readonly loads?: boolean;
}

export interface Fmi3ExportOptions {
  readonly modelIdentifier: string;
  readonly ports: readonly (Fmi3ExportPort | Fmi3LinkPort)[];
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
export function xml(model: Fmi3Description, states?: { start: Float64Array; offset: number }) {
  const derivative = states ? states.offset + states.start.length : Infinity;
  const extra = states
    ? [
        ['m/s2', 'm="1" s="-2"'],
        ['1/s2', 's="-2"'],
        ['rad', 'rad="1"'],
      ]
    : [];

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<fmiModelDescription fmiVersion="3.0" modelName="${model.modelName}" instantiationToken="${model.instantiationToken}" generationTool="PhysJS" variableNamingConvention="structured">`,
    states
      ? `  <ModelExchange modelIdentifier="${model.modelIdentifier}" canGetAndSetFMUState="true" canSerializeFMUState="true"/>`
      : `  <CoSimulation modelIdentifier="${model.modelIdentifier}" canHandleVariableCommunicationStepSize="true" canGetAndSetFMUState="true" canSerializeFMUState="true"/>`,
    '  <UnitDefinitions>',
    ...[...Object.values(units), ...extra].map(
      ([unit, dimensions]) => `    <Unit name="${unit}"><BaseUnit ${dimensions}/></Unit>`
    ),
    '  </UnitDefinitions>',
    '  <ModelVariables>',
  ];
  for (const v of model.variables) {
    const init =
      states && v.reference >= states.offset
        ? v.reference < derivative
          ? ` initial="exact" start="${states.start[v.reference - states.offset]}"`
          : ` initial="calculated" derivative="${v.reference - states.start.length}"`
        : v.causality === 'input'
          ? ' start="0"'
          : v.causality === 'output'
            ? ' initial="calculated"'
            : '';
    lines.push(
      `    <Float64 name="${v.name}" valueReference="${v.reference}" causality="${v.causality}" unit="${v.unit}" variability="continuous"${init}/>`
    );
  }
  lines.push('  </ModelVariables>', '  <ModelStructure>');
  for (const kind of ['Output', 'ContinuousStateDerivative', 'InitialUnknown']) {
    for (const v of model.variables) {
      const rate = v.reference >= derivative;
      if (
        (kind !== 'ContinuousStateDerivative' && v.causality === 'output') ||
        (kind !== 'Output' && rate)
      )
        lines.push(
          `    <${kind} valueReference="${v.reference}"${states ? '' : ' dependencies=""'}/>`
        );
    }
  }
  lines.push('  </ModelStructure>', '</fmiModelDescription>', '');
  return lines.join('\n');
}

export function prepareFmi3Export(scenario: Scenario, options: Fmi3ExportOptions) {
  const modelIdentifier = options.modelIdentifier;
  const valid = (name: string) => typeof name === 'string' && /^[a-zA-Z_]\w*$/.test(name);
  if (!valid(modelIdentifier) || !options.ports.length)
    throw new TypeError('expected a valid FMI model identifier and at least one port');
  const scene = createScenario(scenario);
  if (
    scene.controllers.size ||
    scene.hydraulics.size ||
    scene.hydraulicRail ||
    scene.shellTires.size ||
    scene.softBodies.size ||
    scene.softClusters.size ||
    scene.soils.size ||
    scene.fluid
  )
    throw new TypeError('FMI export requires a standalone rigid or reduced scenario');
  const { world: base } = scene;
  const dims = base.dims,
    names = new Set<string>();
  const variables = [variable('time', 0, 'independent')];
  const links = linkMarkers(scene);
  const ports = options.ports.map((o) => {
    const { name, loads = false } = o;
    if (!valid(name) || name === 'time' || names.has(name) || typeof loads !== 'boolean')
      throw new TypeError('invalid or repeated FMI port name or load flag');
    names.add(name);
    if ('body' in o && ('mechanism' in o || 'link' in o))
      throw new TypeError('ambiguous FMI marker');
    const body = 'body' in o ? scene.bodies.get(o.body) : undefined;
    if ('body' in o && (body === undefined || !isBodyEnabled(base, body)))
      throw new RangeError('missing or disabled FMI body ' + o.body);
    if (loads && body !== undefined && getBodyType(base, body) !== 'dynamic')
      throw new TypeError('FMI loads require a dynamic body');
    const target = 'body' in o ? undefined : { mechanism: o.mechanism, link: o.link };
    const marker = {
      ...(o.position === undefined ? {} : { position: Array.from(o.position) }),
      ...(o.rotation === undefined ? {} : { rotation: Array.from(o.rotation) }),
    };
    const initial = chronoFmiFrameValues(
      name,
      target ? links(target, marker).frame : fmiBodyFrame(base, body!, marker)
    );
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
    return { name, body, target, marker, outputs, force, loads };
  });
  // Bind state bytes to both the scenario and the exposed names and marker transforms.
  const signature = JSON.stringify([
    modelIdentifier,
    checksum(base),
    ports.map((p) => [p.name, p.target ?? p.body, p.marker.position, p.marker.rotation, p.loads]),
    ...(scene.reduced ? [scene.scenario.reduced] : []),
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
  return { scene, base, dims, variables, ports, description, header };
}

/**
 * Compile a rigid or reduced scenario to a reusable FMI 3 co-simulation model.
 * Each instance owns a world and supports serialized rollback between steps.
 */
export function exportFmi3Scenario(scenario: Scenario, options: Fmi3ExportOptions) {
  const { scene, base, dims, variables, ports, description, header } = prepareFmi3Export(
    scenario,
    options
  );
  function fresh(): LoadedScenario {
    return scene.reduced
      ? createScenario(scene.scenario)
      : { ...scene, world: structuredClone(base) };
  }
  function save(unit: LoadedScenario) {
    if (!unit.reduced) return snapshot(unit.world);
    const { mechanisms, ...options } = unit.reduced;
    return snapshotMultibodyScenes([...mechanisms.values()], options);
  }
  function recover(bytes: ArrayBuffer | Uint8Array) {
    const trial = fresh();
    if (trial.reduced) {
      const { mechanisms, ...options } = trial.reduced;
      restoreMultibodyScenes([...mechanisms.values()], bytes, options);
    } else restore(trial.world, bytes);
    return trial;
  }
  function setTime(unit: LoadedScenario, t: number) {
    unit.world.time = t;
    if (unit.reduced) for (const tree of unit.reduced.mechanisms.values()) tree.multibody.time = t;
  }
  function instantiate(advance: typeof step = step): Fmi3Instance {
    let unit = fresh(),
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
    function sample(state = unit) {
      const data = inputs.slice();
      data[0] = state.world.time;
      const read = linkMarkers(state);
      for (const { name, body, target, marker, outputs } of ports) {
        const pose = chronoFmiFrameValues(
          name,
          target ? read(target, marker).frame : fmiBodyFrame(state.world, body!, marker)
        );
        for (const v of outputs) data[v.reference] = pose[v.name]!;
      }
      return data;
    }
    return {
      enterInitializationMode(tolerance, startTime, stopTime) {
        if (
          phase !== 'new' ||
          !Number.isFinite(startTime) ||
          (scene.reduced && startTime < 0) ||
          (stopTime !== undefined && !(Number.isFinite(stopTime) && stopTime > startTime)) ||
          (tolerance !== undefined && !(Number.isFinite(tolerance) && tolerance > 0))
        )
          throw new Error('invalid FMI initialization');
        sampled = undefined;
        setTime(unit, startTime);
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
          Math.abs(time - unit.world.time) > 8 * Number.EPSILON * Math.max(1, Math.abs(time))
        )
          throw new RangeError('invalid FMI communication point');
        const trial = unit.reduced
          ? recover(save(unit))
          : { ...unit, world: structuredClone(unit.world) };
        setTime(trial, time);
        const read = linkMarkers(trial),
          efforts = new Map<string, Float64Array>();
        for (const { body, target, marker, force, loads } of ports)
          if (loads) {
            const f = inputs.subarray(force, force + dims);
            const torque = inputs.subarray(force + dims, force + (dims === 2 ? 3 : 6));
            if (target) {
              read(target, marker).apply(efforts, f, torque);
              continue;
            }
            // Applying a zero load wakes sleeping bodies.
            if (f.some(Boolean)) {
              const point = fmiBodyFrame(trial.world, body!, marker).position.slice(0, dims);
              applyForceAtPoint(trial.world, body!, f, point);
            }
            if (torque.some(Boolean)) applyTorque(trial.world, body!, torque);
          }
        if (trial.reduced)
          stepScenarioReduced(trial, dt, {
            efforts: Object.fromEntries(efforts),
            rigidStepper: advance,
            coupleRigidBodies: true,
          });
        else advance(trial.world, dt);
        if (trial.world.time !== end || trial.world.steps !== unit.world.steps + 1)
          throw new Error('expected one exported rigid step');
        sampled = sample(trial);
        unit = trial;
        return {
          lastSuccessfulTime: end,
          earlyReturn: false,
          eventHandlingNeeded: false,
          terminateSimulation: false,
        };
      },
      getFmuState() {
        const state = new Uint8Array(save(unit));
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
        const trial = recover(bytes.subarray(offset));
        sample(trial);
        sampled = undefined;
        unit = trial;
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
        unit = fresh();
        inputs.fill(0);
        phase = 'new';
        return 'ok';
      },
    };
  }
  return { description, modelDescriptionXml: xml(description), instantiate };
}
