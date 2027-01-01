import { snapshotMultibodyScenes, restoreMultibodyScenes } from '../multibody/checkpoint';
import { stepScenarioReduced } from '../multibody/scenario';
import { snapshotScenario, restoreScenario } from '../scenario-snapshot';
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
import {
  buildSubsystemPlan,
  FMI3_UNITS,
  hasSubsystems,
  isSubsystemPort,
  requiresNonNegativeClock,
  sampleSubsystems,
  stepExportSubsystems,
  syncSubsystemClocks,
  validateSubsystemCompatibility,
  type Fmi3SubsystemPort,
  type SubsystemPlan,
} from './export-subsystems';
export type {
  Fmi3ControllerPort,
  Fmi3FluidPort,
  Fmi3HydraulicPort,
  Fmi3HydraulicRailPort,
  Fmi3SoftBodyPort,
  Fmi3SoilPort,
  Fmi3SoilProbe,
  Fmi3SubsystemPort,
} from './export-subsystems';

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
  readonly ports: readonly (Fmi3ExportPort | Fmi3LinkPort | Fmi3SubsystemPort)[];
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
export function xml(
  model: Fmi3Description,
  states?: {
    start: Float64Array;
    offset: number;
    indicatorOffset?: number;
    needsCompletedStep?: boolean;
  },
  starts?: ReadonlyMap<number, number | boolean>
) {
  const derivative = states ? states.offset + states.start.length : Infinity;
  const indicatorOffset = states?.indicatorOffset ?? Infinity;
  const unitNames = new Set<string>(Object.values(units).map(([name]) => name));
  if (states) {
    unitNames.add('m/s2');
    unitNames.add('1/s2');
    unitNames.add('rad');
  }
  for (const v of model.variables) if (v.unit) unitNames.add(v.unit);

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<fmiModelDescription fmiVersion="3.0" modelName="${model.modelName}" instantiationToken="${model.instantiationToken}" generationTool="PhysJS" variableNamingConvention="structured">`,
    states
      ? `  <ModelExchange modelIdentifier="${model.modelIdentifier}" canGetAndSetFMUState="true" canSerializeFMUState="true"${states.needsCompletedStep ? ' needsCompletedIntegratorStep="true"' : ''}/>`
      : `  <CoSimulation modelIdentifier="${model.modelIdentifier}" canHandleVariableCommunicationStepSize="true" canGetAndSetFMUState="true" canSerializeFMUState="true"/>`,
    '  <UnitDefinitions>',
    ...[...unitNames].map(
      (unit) => `    <Unit name="${unit}"><BaseUnit ${FMI3_UNITS[unit] ?? ''}/></Unit>`
    ),
    '  </UnitDefinitions>',
    '  <ModelVariables>',
  ];
  for (const v of model.variables) {
    const startVal = starts?.get(v.reference);
    const defaultStart = v.type === 'Boolean' ? 'false' : '0';
    const startAttr = startVal !== undefined ? String(startVal) : defaultStart;
    const init =
      states && v.reference >= states.offset
        ? v.reference < derivative
          ? ` initial="exact" start="${states.start[v.reference - states.offset]}"`
          : v.reference < indicatorOffset
            ? ` initial="calculated" derivative="${v.reference - states.start.length}"`
            : ' initial="calculated"'
        : v.causality === 'input'
          ? ` start="${startAttr}"`
          : v.causality === 'output'
            ? ' initial="calculated"'
            : '';
    const unitAttr = v.unit ? ` unit="${v.unit}"` : '';
    lines.push(
      `    <${v.type} name="${v.name}" valueReference="${v.reference}" causality="${v.causality}"${unitAttr} variability="${v.variability}"${init}/>`
    );
  }
  lines.push('  </ModelVariables>', '  <ModelStructure>');
  for (const kind of ['Output', 'ContinuousStateDerivative', 'InitialUnknown', 'EventIndicator']) {
    for (const v of model.variables) {
      const rate = v.reference >= derivative && v.reference < indicatorOffset;
      const indicator = v.reference >= indicatorOffset;
      if (
        (kind === 'Output' && v.causality === 'output') ||
        (kind === 'ContinuousStateDerivative' && rate) ||
        (kind === 'InitialUnknown' && (v.causality === 'output' || rate)) ||
        (kind === 'EventIndicator' && indicator)
      )
        lines.push(
          `    <${kind} valueReference="${v.reference}"${states ? '' : ' dependencies=""'}/>`
        );
    }
  }
  lines.push('  </ModelStructure>', '</fmiModelDescription>', '');
  return lines.join('\n');
}

export function prepareFmi3Export(
  scenario: Scenario,
  options: Fmi3ExportOptions,
  allowSubsystems = false
) {
  const modelIdentifier = options.modelIdentifier;
  const valid = (name: string) => typeof name === 'string' && /^[a-zA-Z_]\w*$/.test(name);
  if (!valid(modelIdentifier) || !options.ports.length)
    throw new TypeError('expected a valid FMI model identifier and at least one port');
  const scene = createScenario(scenario);
  const subsystems = hasSubsystems(scene);
  const rawFramePorts: (Fmi3ExportPort | Fmi3LinkPort)[] = [];
  const rawSubsystemPorts: Fmi3SubsystemPort[] = [];
  for (const p of options.ports) {
    if (isSubsystemPort(p)) rawSubsystemPorts.push(p);
    else rawFramePorts.push(p);
  }
  if (!allowSubsystems && (subsystems || rawSubsystemPorts.length))
    throw new TypeError('FMI export requires a standalone rigid or reduced scenario');
  if (subsystems) validateSubsystemCompatibility(scene);
  const { world: base } = scene;
  const dims = base.dims,
    names = new Set<string>();
  const variables = [variable('time', 0, 'independent')];
  const links = linkMarkers(scene);
  const ports = rawFramePorts.map((o) => {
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
  const subsystemPlan: SubsystemPlan | undefined =
    subsystems || rawSubsystemPorts.length
      ? buildSubsystemPlan(scene, rawSubsystemPorts, variables, names, valid)
      : undefined;
  // Bind state bytes to both the scenario and the exposed names and marker transforms.
  const signature = JSON.stringify([
    modelIdentifier,
    checksum(base),
    ports.map((p) => [p.name, p.target ?? p.body, p.marker.position, p.marker.rotation, p.loads]),
    ...(scene.reduced ? [scene.scenario.reduced] : []),
    ...(subsystemPlan ? [subsystemPlan.signature] : []),
  ]);
  const prefix = subsystemPlan ? 'PhysJS-FMI3-2:' : 'PhysJS-FMI3-1:';
  const header = new TextEncoder().encode(prefix + signature + '\n');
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
  return { scene, base, dims, variables, ports, subsystemPlan, description, header };
}

/**
 * Compile a rigid, reduced or subsystem (vehicle, hydraulic, soil, fluid, soft-body)
 * scenario to a reusable FMI 3 co-simulation model.
 * Each instance owns a world and supports serialized rollback between steps.
 */
export function exportFmi3Scenario(scenario: Scenario, options: Fmi3ExportOptions) {
  const { scene, base, dims, variables, ports, subsystemPlan, description, header } =
    prepareFmi3Export(scenario, options, true);
  const useScenarioSnapshot = subsystemPlan !== undefined;
  const nonNegativeClock = requiresNonNegativeClock(scene);
  function fresh(): LoadedScenario {
    return useScenarioSnapshot || scene.reduced
      ? createScenario(scene.scenario)
      : { ...scene, world: structuredClone(base) };
  }
  function save(unit: LoadedScenario) {
    if (useScenarioSnapshot) return snapshotScenario(unit);
    if (!unit.reduced) return snapshot(unit.world);
    const { mechanisms, ...opts } = unit.reduced;
    return snapshotMultibodyScenes([...mechanisms.values()], opts);
  }
  function recover(bytes: ArrayBuffer | Uint8Array) {
    if (useScenarioSnapshot) return restoreScenario(bytes);
    const trial = fresh();
    if (trial.reduced) {
      const { mechanisms, ...opts } = trial.reduced;
      restoreMultibodyScenes([...mechanisms.values()], bytes, opts);
    } else restore(trial.world, bytes);
    return trial;
  }
  function setTime(unit: LoadedScenario, t: number) {
    unit.world.time = t;
    if (unit.reduced) for (const tree of unit.reduced.mechanisms.values()) tree.multibody.time = t;
    if (useScenarioSnapshot) syncSubsystemClocks(unit, t);
  }
  function initialInputs() {
    const data = new Float64Array(variables.length);
    if (subsystemPlan) {
      for (const [ref, start] of subsystemPlan.starts)
        data[ref] = typeof start === 'boolean' ? (start ? 1 : 0) : start;
    }
    return data;
  }
  function instantiate(advance: typeof step = step): Fmi3Instance {
    let unit = fresh(),
      inputs = initialInputs();
    let cachedOutputs = new Float64Array(variables.length);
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
    function checkRead(refs: Uint32Array, count: number, expected: Fmi3Variable['type']) {
      requireActive();
      if (
        refs.length !== count ||
        refs.some((ref) => ref >= variables.length || variables[ref]!.type !== expected)
      )
        throw new RangeError('invalid FMI read');
    }
    function checkWrite(refs: Uint32Array, length: number, expected: Fmi3Variable['type']) {
      requireActive();
      if (
        length !== refs.length ||
        refs.some((r) => variables[r]?.causality !== 'input' || variables[r]?.type !== expected) ||
        new Set(refs).size !== refs.length
      )
        throw new RangeError('invalid FMI assignment');
    }
    function sample(
      state = unit,
      reports?: Parameters<typeof sampleSubsystems>[3],
      baseOutputs = cachedOutputs
    ) {
      const data = baseOutputs.slice();
      for (let i = 0; i < variables.length; i++)
        if (variables[i]!.causality === 'input') data[i] = inputs[i]!;
      data[0] = state.world.time;
      const read = linkMarkers(state);
      for (const { name, body, target, marker, outputs } of ports) {
        const pose = chronoFmiFrameValues(
          name,
          target ? read(target, marker).frame : fmiBodyFrame(state.world, body!, marker)
        );
        for (const v of outputs) data[v.reference] = pose[v.name]!;
      }
      if (subsystemPlan) sampleSubsystems(state, subsystemPlan, data, reports);
      return data;
    }
    return {
      enterInitializationMode(tolerance, startTime, stopTime) {
        if (
          phase !== 'new' ||
          !Number.isFinite(startTime) ||
          (nonNegativeClock && startTime < 0) ||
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
        checkRead(refs, count, 'Float64');
        const data = (sampled ??= sample());
        return Float64Array.from(refs, (r) => data[r]!);
      },
      getInt32(refs, count = refs.length) {
        checkRead(refs, count, 'Int32');
        const data = (sampled ??= sample());
        return Int32Array.from(refs, (r) => Math.trunc(data[r]!));
      },
      getBoolean(refs, count = refs.length) {
        checkRead(refs, count, 'Boolean');
        const data = (sampled ??= sample());
        return Array.from(refs, (r) => data[r]! !== 0);
      },
      setFloat64(refs, data) {
        checkWrite(refs, data.length, 'Float64');
        checkValues(data);
        sampled = undefined;
        for (let j = 0; j < refs.length; j++) inputs[refs[j]!] = data[j]!;
        return 'ok';
      },
      setInt32(refs, data) {
        checkWrite(refs, data.length, 'Int32');
        sampled = undefined;
        for (let j = 0; j < refs.length; j++) inputs[refs[j]!] = data[j]!;
        return 'ok';
      },
      setBoolean(refs, data) {
        checkWrite(refs, data.length, 'Boolean');
        if (data.some((v) => typeof v !== 'boolean'))
          throw new TypeError('expected boolean FMI values');
        sampled = undefined;
        for (let j = 0; j < refs.length; j++) inputs[refs[j]!] = data[j]! ? 1 : 0;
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
        const trial =
          useScenarioSnapshot || unit.reduced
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
        let reports: Parameters<typeof sampleSubsystems>[3];
        if (subsystemPlan) {
          reports = stepExportSubsystems(trial, dt, inputs, subsystemPlan, advance, efforts);
        } else if (trial.reduced)
          stepScenarioReduced(trial, dt, {
            efforts: Object.fromEntries(efforts),
            rigidStepper: advance,
            coupleRigidBodies: true,
          });
        else advance(trial.world, dt);
        if (
          Math.abs(trial.world.time - end) > 8 * Number.EPSILON * Math.max(1, Math.abs(end)) ||
          trial.world.steps !== unit.world.steps + 1
        )
          throw new Error('expected one exported rigid step');
        const nextSample = sample(trial, reports, cachedOutputs);
        cachedOutputs = nextSample;
        sampled = nextSample;
        unit = trial;
        return {
          lastSuccessfulTime: trial.world.time,
          earlyReturn: false,
          eventHandlingNeeded: false,
          terminateSimulation: false,
        };
      },
      getFmuState() {
        const state = new Uint8Array(save(unit));
        const extraOutputs = useScenarioSnapshot ? cachedOutputs.byteLength : 0;
        const bytes = new Uint8Array(
          header.length + 1 + inputs.byteLength + extraOutputs + state.length
        );
        bytes.set(header);
        bytes[header.length] = phases.indexOf(phase);
        const view = new DataView(bytes.buffer);
        inputs.forEach((x, i) => view.setFloat64(header.length + 1 + 8 * i, x, true));
        if (useScenarioSnapshot) {
          const outOffset = header.length + 1 + inputs.byteLength;
          cachedOutputs.forEach((x, i) => view.setFloat64(outOffset + 8 * i, x, true));
        }
        bytes.set(state, header.length + 1 + inputs.byteLength + extraOutputs);
        return bytes;
      },
      setFmuState(bytes) {
        const extraOutputs = useScenarioSnapshot ? cachedOutputs.byteLength : 0;
        const offset = header.length + 1 + inputs.byteLength + extraOutputs;
        if (bytes.length <= offset || header.some((x, i) => bytes[i] !== x))
          throw new RangeError('incompatible exported FMI state');
        const nextPhase = phases[bytes[header.length]!];
        if (!nextPhase) throw new RangeError('invalid exported FMI mode');
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const data = inputs.map((_, i) => view.getFloat64(header.length + 1 + 8 * i, true));
        checkValues(data);
        let restoredOutputs = new Float64Array(variables.length);
        if (useScenarioSnapshot) {
          const outOffset = header.length + 1 + inputs.byteLength;
          restoredOutputs = cachedOutputs.map((_, i) => view.getFloat64(outOffset + 8 * i, true));
          checkValues(restoredOutputs);
        }
        const trial = recover(bytes.subarray(offset));
        const prevInputs = inputs;
        inputs = data;
        try {
          sample(trial, undefined, restoredOutputs);
        } catch (err) {
          inputs = prevInputs;
          throw err;
        }
        sampled = undefined;
        unit = trial;
        cachedOutputs = restoredOutputs;
        phase = nextPhase;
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
        inputs = initialInputs();
        cachedOutputs = new Float64Array(variables.length);
        phase = 'new';
        return 'ok';
      },
    };
  }
  return {
    description,
    modelDescriptionXml: xml(description, undefined, subsystemPlan?.starts),
    instantiate,
  };
}
