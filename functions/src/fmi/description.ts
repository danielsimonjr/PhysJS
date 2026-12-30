/** Read the element tree supplied by the application's XML parser. */
export interface FmiXmlNode {
  readonly nodeName: string;
  readonly nodeType: number;
  readonly childNodes: ArrayLike<FmiXmlNode>;
  getAttribute?(name: string): string | null;
}

const types = [
  'Float32',
  'Float64',
  'Int8',
  'UInt8',
  'Int16',
  'UInt16',
  'Int32',
  'UInt32',
  'Int64',
  'UInt64',
  'Enumeration',
  'Boolean',
  'String',
  'Binary',
  'Clock',
] as const;
export type Fmi3Type = (typeof types)[number];

export interface Fmi3Variable {
  readonly name: string;
  readonly reference: number;
  readonly type: Fmi3Type;
  readonly causality: string;
  readonly variability: string;
  readonly initial: string | null;
  readonly intermediateUpdate?: boolean;
  readonly unit: string | null;
  /** Array extents in declaration order, after resolving structural parameters. */
  readonly dimensions?: readonly number[];
  /** A null entry denotes a fixed dimension. */
  readonly dimensionReferences?: readonly (number | null)[];
  /** Initial value and inclusive range of a scalar UInt64 structural parameter. */
  readonly extent?: { readonly start: bigint; readonly min: bigint; readonly max: bigint };
  readonly array: boolean;
}

export interface Fmi3Description {
  readonly modelName: string;
  readonly modelIdentifier: string;
  readonly instantiationToken: string;
  readonly variableStep: boolean;
  readonly maxOutputDerivativeOrder?: number;
  readonly providesDirectionalDerivatives?: boolean;
  readonly providesAdjointDerivatives?: boolean;
  readonly hasEventMode?: boolean;
  readonly providesIntermediateUpdate?: boolean;
  readonly canReturnEarlyAfterIntermediateUpdate?: boolean;
  readonly mightReturnEarlyFromDoStep?: boolean;
  readonly state: boolean;
  readonly serializedState: boolean;
  readonly fixedInternalStepSize?: number;
  readonly variables: readonly Fmi3Variable[];
}

export function children(node: FmiXmlNode, name?: string) {
  return Array.from(node.childNodes).filter(
    (n) => n.nodeType === 1 && (!name || n.nodeName === name)
  );
}
export function element(root: FmiXmlNode, name: string) {
  const matches = children(root, name);
  if (matches.length !== 1) throw new TypeError('expected one ' + name + ' element');
  return matches[0]!;
}
export function field(node: FmiXmlNode, name: string) {
  const v = node.getAttribute?.(name);
  if (!v?.trim()) throw new TypeError('missing FMI ' + name);
  return v;
}
export function flag(node: FmiXmlNode, name: string) {
  const v = node.getAttribute?.(name);
  if (v === 'true' || v === '1') return true;
  if (v == null || v === 'false' || v === '0') return false;
  throw new TypeError('invalid FMI ' + name);
}

export function outputOrder(api: FmiXmlNode) {
  const text = api.getAttribute?.('maxOutputDerivativeOrder');
  if (text == null) return 0;
  if (!/^\d+$/.test(text) || Number(text) > 0xffffffff)
    throw new RangeError('invalid FMI maximum output derivative order');
  return Number(text);
}

function unsigned(text: string) {
  if (!/^\d+$/.test(text) || BigInt(text) > 0xffffffffffffffffn)
    throw new RangeError('invalid FMI UInt64 extent');
  return BigInt(text);
}

/** Count flattened values without allocating an array of the declared size. */
export function valueCount(v: Fmi3Variable) {
  if (!v.array) return 1;
  if (!v.dimensions?.length) throw new TypeError('missing FMI dimensions for ' + v.name);
  let count = 1;
  for (const d of v.dimensions) {
    count *= d;
    if (!Number.isSafeInteger(d) || d < 0 || !Number.isSafeInteger(count) || count > 0xffffffff)
      throw new RangeError('invalid FMI array size for ' + v.name);
  }
  return count;
}

function resolve(variables: readonly Fmi3Variable[]) {
  const refs = new Map(variables.map((v) => [v.reference, v]));
  return Object.freeze(
    variables.map((v) => {
      if (!v.dimensionReferences) return v;
      const dimensions = v.dimensionReferences.map((ref, i) => {
        if (ref === null) return v.dimensions![i]!;
        const parameter = refs.get(ref);
        if (!parameter?.extent)
          throw new TypeError('expected scalar UInt64 structural parameter for ' + v.name);
        return Number(parameter.extent.start);
      });
      const item = Object.freeze({ ...v, dimensions: Object.freeze(dimensions) });
      valueCount(item);
      return item;
    })
  );
}

function exchangeLayout(
  variables: readonly Fmi3Variable[],
  states: readonly string[],
  indicators: readonly string[]
) {
  const map = new Map(variables.map((v) => [v.name, v]));
  function total(names: readonly string[]) {
    let n = 0;
    for (const name of names) {
      n += valueCount(map.get(name)!);
      if (n > 0xffffffff) throw new RangeError('invalid FMI vector size');
    }
    return n;
  }
  return { continuousStateCount: total(states), eventIndicators: total(indicators) };
}

/** Resolve the session layout before writing parameters or allocating native buffers. */
export function configureLayout<T extends Fmi3Description>(
  model: T,
  requested: Readonly<Record<string, bigint>> | undefined
): T {
  const entries = new Map(Object.entries(requested ?? {}));
  if (!entries.size) return model;
  const variables = resolve(
    model.variables.map((v) => {
      if (!entries.has(v.name)) return v;
      const x = entries.get(v.name)!;
      entries.delete(v.name);
      if (
        !v.extent ||
        v.causality !== 'structuralParameter' ||
        (v.variability !== 'fixed' && v.variability !== 'tunable')
      )
        throw new TypeError('expected writable UInt64 structural parameter ' + v.name);
      if (typeof x !== 'bigint' || x < v.extent.min || x > v.extent.max)
        throw new RangeError('invalid FMI structural parameter ' + v.name);
      return Object.freeze({ ...v, extent: Object.freeze({ ...v.extent, start: x }) });
    })
  );
  if (entries.size)
    throw new RangeError('unknown FMI structural parameter ' + entries.keys().next().value);
  const layout =
    'indicatorVariables' in model && 'continuousStates' in model
      ? exchangeLayout(
          variables,
          model.continuousStates as readonly string[],
          model.indicatorVariables as readonly string[]
        )
      : {};
  return Object.freeze({ ...model, variables, ...layout });
}

/** Extract the FMI 3 co-simulation declaration, without loading code or reading files. */
export function parseFmi3Description(root: FmiXmlNode): Fmi3Description {
  return parseFmi3(root, 'CoSimulation');
}

export function parseFmi3(
  root: FmiXmlNode,
  mode: 'CoSimulation' | 'ModelExchange' | 'ScheduledExecution'
): Fmi3Description {
  if (root.nodeName !== 'fmiModelDescription' || field(root, 'fmiVersion') !== '3.0')
    throw new TypeError('expected an FMI 3.0 model description element');
  const co = element(root, mode);
  const modelIdentifier = field(co, 'modelIdentifier');
  if (!/^[a-zA-Z_]\w*$/.test(modelIdentifier)) throw new TypeError('invalid FMI model identifier');
  const names = new Set<string>(),
    refs = new Set<number>();
  const variables = children(element(root, 'ModelVariables')).map((v) => {
    const name = field(v, 'name'),
      text = field(v, 'valueReference'),
      reference = Number(text);
    if (!/^\d+$/.test(text) || reference > 0xffffffff)
      throw new RangeError('invalid FMI value reference');
    if (names.has(name) || refs.has(reference))
      throw new TypeError('duplicate FMI variable or value reference');
    names.add(name);
    refs.add(reference);
    const type = v.nodeName as Fmi3Type;
    if (!types.includes(type)) throw new TypeError('unknown FMI variable type ' + type);
    const causality = v.getAttribute?.('causality') ?? 'local';
    const variability =
      v.getAttribute?.('variability') ??
      (type === 'Float32' || type === 'Float64' ? 'continuous' : 'discrete');
    const intermediateUpdate = mode === 'CoSimulation' && flag(v, 'intermediateUpdate');
    if (
      intermediateUpdate &&
      (variability !== 'continuous' || (type !== 'Float32' && type !== 'Float64'))
    )
      throw new TypeError('intermediate updates require continuous FMI variables');
    const sizes = children(v, 'Dimension');
    const dimensions: number[] = [];
    const dimensionReferences: (number | null)[] = [];
    for (const d of sizes) {
      const fixed = d.getAttribute?.('start'),
        ref = d.getAttribute?.('valueReference');
      if ((fixed == null) === (ref == null) || type === 'Clock')
        throw new TypeError('invalid FMI dimension');
      if (ref != null && (!/^\d+$/.test(ref) || Number(ref) > 0xffffffff))
        throw new RangeError('invalid FMI dimension reference');
      dimensions.push(fixed == null ? 0 : Number(unsigned(fixed)));
      dimensionReferences.push(ref == null ? null : Number(ref));
    }
    let extent;
    if (causality === 'structuralParameter' && type === 'UInt64' && sizes.length === 0) {
      const start = unsigned(field(v, 'start')),
        min = unsigned(v.getAttribute?.('min') ?? '0'),
        max = unsigned(v.getAttribute?.('max') ?? '18446744073709551615');
      if (start < min || start > max)
        throw new RangeError('invalid FMI structural parameter range');
      extent = Object.freeze({ start, min, max });
    }
    return Object.freeze({
      name,
      reference,
      type,
      causality,
      variability,
      unit: v.getAttribute?.('unit') ?? null,
      initial: v.getAttribute?.('initial') ?? null,
      array: sizes.length > 0,
      ...(intermediateUpdate && { intermediateUpdate }),
      ...(extent && { extent }),
      ...(sizes.length && {
        dimensions: Object.freeze(dimensions),
        dimensionReferences: Object.freeze(dimensionReferences),
      }),
    });
  });
  const providesIntermediateUpdate =
    mode === 'CoSimulation' && flag(co, 'providesIntermediateUpdate');
  const canReturnEarlyAfterIntermediateUpdate =
    mode === 'CoSimulation' && flag(co, 'canReturnEarlyAfterIntermediateUpdate');
  if (canReturnEarlyAfterIntermediateUpdate && !providesIntermediateUpdate)
    throw new TypeError('early returns after intermediate updates require FMI callback support');
  const internal = co.getAttribute?.('fixedInternalStepSize');
  const h = Number(internal);
  if (internal != null && (!Number.isFinite(h) || h <= 0))
    throw new RangeError('invalid FMI internal step');
  const state = flag(co, 'canGetAndSetFMUState'),
    serializedState = flag(co, 'canSerializeFMUState');
  if (serializedState && !state)
    throw new TypeError('serialized FMI state requires get and set state');
  return Object.freeze({
    modelName: field(root, 'modelName'),
    instantiationToken: field(root, 'instantiationToken'),
    modelIdentifier,
    state,
    serializedState,
    providesDirectionalDerivatives: flag(co, 'providesDirectionalDerivatives'),
    providesAdjointDerivatives: flag(co, 'providesAdjointDerivatives'),
    ...(mode === 'CoSimulation' && {
      maxOutputDerivativeOrder: outputOrder(co),
      hasEventMode: flag(co, 'hasEventMode'),
      providesIntermediateUpdate,
      canReturnEarlyAfterIntermediateUpdate,
      mightReturnEarlyFromDoStep: flag(co, 'mightReturnEarlyFromDoStep'),
    }),
    variableStep: mode === 'ModelExchange' || flag(co, 'canHandleVariableCommunicationStepSize'),
    ...(internal == null ? {} : { fixedInternalStepSize: h }),
    variables: resolve(variables),
  });
}

export interface Fmi3ExchangeDescription extends Fmi3Description {
  readonly mode: 'ModelExchange';
  readonly continuousStates: readonly string[];
  /** Total scalar width in the continuous state vector. */
  readonly continuousStateCount?: number;
  readonly indicatorVariables?: readonly string[];
  readonly eventIndicators: number;
  readonly needsCompletedStep: boolean;
}

/** Resolve states by value reference in the order of ModelStructure. */
export function parseFmi3ModelExchangeDescription(root: FmiXmlNode): Fmi3ExchangeDescription {
  const model = parseFmi3(root, 'ModelExchange');
  const structure = element(root, 'ModelStructure');
  const variables = children(element(root, 'ModelVariables'));
  const indices = new Map(model.variables.map((v, i) => [v.reference, i]));
  function index(v: FmiXmlNode, key = 'valueReference') {
    const value = field(v, key);
    const i = indices.get(Number(value));
    if (!/^\d+$/.test(value) || i === undefined) throw new TypeError('invalid FMI 3 ' + key);
    const variable = model.variables[i]!;
    if (variable.type !== 'Float64' || variable.variability !== 'continuous')
      throw new TypeError('expected continuous Float64');
    return i;
  }
  const states = children(structure, 'ContinuousStateDerivative').map((d) => {
    const i = index(d);
    const state = model.variables[index(variables[i]!, 'derivative')]!;
    const derivative = model.variables[i]!;
    const dims = state.dimensions ?? [];
    if (
      dims.length !== (derivative.dimensions?.length ?? 0) ||
      dims.some(
        (v, j) =>
          v !== derivative.dimensions![j] ||
          state.dimensionReferences![j] !== derivative.dimensionReferences![j]
      )
    )
      throw new TypeError('different FMI state and derivative dimensions');
    return state.name;
  });
  if (new Set(states).size !== states.length) throw new TypeError('duplicate FMI 3 state');
  const indicators = children(structure, 'EventIndicator').map(
    (i) => model.variables[index(i)]!.name
  );
  if (new Set(indicators).size !== indicators.length)
    throw new TypeError('duplicate FMI 3 event indicator');
  return Object.freeze({
    ...model,
    mode: 'ModelExchange' as const,
    continuousStates: Object.freeze(states),
    indicatorVariables: Object.freeze(indicators),
    ...exchangeLayout(model.variables, states, indicators),
    needsCompletedStep: flag(element(root, 'ModelExchange'), 'needsCompletedIntegratorStep'),
  });
}
