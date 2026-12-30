import {
  children,
  outputOrder,
  element,
  field,
  flag,
  type Fmi3Description,
  type FmiXmlNode,
} from './description';
import { status, type Fmi3Component, type Fmi3Status, type FmiDerivative } from './instance';
import { createSession, type Fmi3Experiment } from './session';

const types = {
  Real: 'Float64',
  Integer: 'Int32',
  Enumeration: 'Int32',
  Boolean: 'Boolean',
  String: 'String',
} as const;

export type Fmi2Mode = 'CoSimulation' | 'ModelExchange';
export interface Fmi2Description extends Fmi3Description {
  readonly mode: Fmi2Mode;
  readonly guid: string;
  /** In the order used by getContinuousStates. */
  readonly continuousStates: readonly string[];
  readonly eventIndicators: number;
  readonly needsCompletedStep: boolean;
}

function count(text: string) {
  const n = Number(text);
  if (!/^\d+$/.test(text) || n > 0xffffffff) throw new RangeError('invalid FMI index or count');
  return n;
}

/** Normalize FMI 2 scalar declarations for the shared session and port API. */
export function parseFmi2Description(
  root: FmiXmlNode,
  mode: Fmi2Mode = 'CoSimulation'
): Fmi2Description {
  if (root.nodeName !== 'fmiModelDescription' || field(root, 'fmiVersion') !== '2.0')
    throw new TypeError('expected an FMI 2.0 model description element');
  if (mode !== 'CoSimulation' && mode !== 'ModelExchange')
    throw new TypeError('invalid FMI 2 interface');
  const api = element(root, mode),
    modelIdentifier = field(api, 'modelIdentifier'),
    guid = field(root, 'guid');
  if (!/^[a-zA-Z_]\w*$/.test(modelIdentifier)) throw new TypeError('invalid FMI model identifier');
  const nodes = children(element(root, 'ModelVariables'));
  const names = new Set<string>();
  const variables = nodes.map((v) => {
    if (v.nodeName !== 'ScalarVariable') throw new TypeError('expected FMI 2 ScalarVariable');
    const name = field(v, 'name');
    if (names.has(name)) throw new TypeError('duplicate FMI variable name');
    names.add(name);
    const elements = children(v).filter((x) => x.nodeName !== 'Annotations');
    const t = elements[0];
    if (elements.length !== 1 || !t || !Object.hasOwn(types, t.nodeName))
      throw new TypeError('invalid FMI 2 variable type');
    const type = types[t.nodeName as keyof typeof types];
    return Object.freeze({
      name,
      reference: count(field(v, 'valueReference')),
      type,
      causality: v.getAttribute?.('causality') ?? 'local',
      variability:
        v.getAttribute?.('variability') ?? (type === 'Float64' ? 'continuous' : 'discrete'),
      initial: v.getAttribute?.('initial') ?? null,
      unit: t.getAttribute?.('unit') ?? null,
      array: false,
    });
  });
  const state = flag(api, 'canGetAndSetFMUstate'),
    serializedState = flag(api, 'canSerializeFMUstate');
  if (serializedState && !state)
    throw new TypeError('serialized FMI state requires get and set state');
  const exchange = mode === 'ModelExchange';
  const continuousStates: string[] = [];
  if (exchange) {
    const structure = element(root, 'ModelStructure');
    if (children(structure, 'Derivatives').length) {
      for (const derivative of children(element(structure, 'Derivatives'))) {
        const d = nodes[count(field(derivative, 'index')) - 1];
        if (!d || derivative.nodeName !== 'Unknown') throw new TypeError('invalid FMI derivative');
        const v = variables[count(field(element(d, 'Real'), 'derivative')) - 1];
        if (
          v?.type !== 'Float64' ||
          v.variability !== 'continuous' ||
          continuousStates.includes(v.name)
        )
          throw new TypeError('invalid FMI continuous state');
        continuousStates.push(v.name);
      }
    }
  }
  return Object.freeze({
    modelName: field(root, 'modelName'),
    modelIdentifier,
    mode,
    guid,
    instantiationToken: guid,
    variableStep: exchange || flag(api, 'canHandleVariableCommunicationStepSize'),
    ...(!exchange && { maxOutputDerivativeOrder: outputOrder(api) }),
    providesDirectionalDerivatives: flag(api, 'providesDirectionalDerivative'),
    needsCompletedStep: exchange && !flag(api, 'completedIntegratorStepNotNeeded'),
    eventIndicators: count(field(root, 'numberOfEventIndicators')),
    continuousStates: Object.freeze(continuousStates),
    state,
    serializedState,
    variables: Object.freeze(variables),
  });
}

/** Host accessors throw on failed getters. Calls use the FMI 2 C scalar types. */
export interface Fmi2Component {
  getDirectionalDerivative?: FmiDerivative;
  getRealOutputDerivatives?(ref: Uint32Array, orders: Int32Array): Float64Array;
  setupExperiment(
    tolerance: number | undefined,
    startTime: number,
    stopTime: number | undefined
  ): Fmi3Status;
  enterInitializationMode(): Fmi3Status;
  exitInitializationMode(): Fmi3Status;
  terminate(): Fmi3Status;
  reset(): Fmi3Status;
  getFmuState?(): Uint8Array;
  setFmuState?(bytes: Uint8Array): Fmi3Status;
  getReal(ref: Uint32Array): Float64Array;
  setReal(ref: Uint32Array, data: Float64Array): Fmi3Status;
  getInteger?(ref: Uint32Array): Int32Array;
  setInteger?(ref: Uint32Array, data: Int32Array): Fmi3Status;
  getBoolean?(ref: Uint32Array): boolean[];
  setBoolean?(ref: Uint32Array, data: boolean[]): Fmi3Status;
  getString?(ref: Uint32Array): string[];
  setString?(ref: Uint32Array, data: string[]): Fmi3Status;
}

export interface Fmi2Instance extends Fmi2Component {
  /** Synchronous completion only. The binding must not start asynchronous work. */
  doStep(time: number, dt: number, noSetStatePriorToCurrentPoint: boolean): Fmi3Status;
}

export function fmi2Accessors(unit: Fmi2Component) {
  return {
    enterInitializationMode(tolerance: number | undefined, t: number, end: number | undefined) {
      status(unit.setupExperiment(tolerance, t, end), 'setupExperiment');
      return unit.enterInitializationMode();
    },
    exitInitializationMode: () => unit.exitInitializationMode(),
    terminate: () => unit.terminate(),
    reset: () => unit.reset(),
    getFloat64: unit.getReal.bind(unit),
    ...(unit.getDirectionalDerivative && {
      getDirectionalDerivative: unit.getDirectionalDerivative.bind(unit),
    }),
    setFloat64: unit.setReal.bind(unit),
    ...(unit.getRealOutputDerivatives && {
      getOutputDerivatives: (requests: [number, number][]) =>
        unit.getRealOutputDerivatives!(
          Uint32Array.from(requests, ([ref]) => ref),
          Int32Array.from(requests, ([, order]) => order)
        ),
    }),
    ...(unit.getInteger && { getInt32: unit.getInteger.bind(unit) }),
    ...(unit.setInteger && { setInt32: unit.setInteger.bind(unit) }),
    ...(unit.getBoolean && { getBoolean: unit.getBoolean.bind(unit) }),
    ...(unit.setBoolean && { setBoolean: unit.setBoolean.bind(unit) }),
    ...(unit.getString && { getString: unit.getString.bind(unit) }),
    ...(unit.setString && { setString: unit.setString.bind(unit) }),
    ...(unit.getFmuState && { getFmuState: unit.getFmuState.bind(unit) }),
    ...(unit.setFmuState && { setFmuState: unit.setFmuState.bind(unit) }),
  } satisfies Fmi3Component;
}

export function startFmi2(
  description: Fmi2Description,
  unit: Fmi2Instance,
  settings: Fmi3Experiment = {}
) {
  if (description.mode !== 'CoSimulation') throw new TypeError('expected FMI 2 co-simulation');
  return createSession(description, fmi2Accessors(unit), settings, {
    doStep(time, dt, noRestore) {
      status(unit.doStep(time, dt, noRestore), 'doStep');
      return {
        lastSuccessfulTime: time + dt,
        terminateSimulation: false,
        eventHandlingNeeded: false,
        earlyReturn: false,
      };
    },
  });
}
