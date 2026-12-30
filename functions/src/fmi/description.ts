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
  readonly unit: string | null;
  /** The scalar accessors reject array variables, including those with computed dimensions. */
  readonly array: boolean;
}

export interface Fmi3Description {
  readonly modelName: string;
  readonly modelIdentifier: string;
  readonly instantiationToken: string;
  readonly variableStep: boolean;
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

/** Extract the FMI 3 co-simulation declaration, without loading code or reading files. */
export function parseFmi3Description(root: FmiXmlNode): Fmi3Description {
  return parseFmi3(root, 'CoSimulation');
}

function parseFmi3(root: FmiXmlNode, mode: 'CoSimulation' | 'ModelExchange'): Fmi3Description {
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
    return Object.freeze({
      name,
      reference,
      type,
      causality,
      variability,
      unit: v.getAttribute?.('unit') ?? null,
      initial: v.getAttribute?.('initial') ?? null,
      array: children(v, 'Dimension').length > 0,
    });
  });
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
    variableStep: mode === 'ModelExchange' || flag(co, 'canHandleVariableCommunicationStepSize'),
    ...(internal == null ? {} : { fixedInternalStepSize: h }),
    variables: Object.freeze(variables),
  });
}

export interface Fmi3ExchangeDescription extends Fmi3Description {
  readonly mode: 'ModelExchange';
  readonly continuousStates: readonly string[];
  readonly eventIndicators: number;
  readonly needsCompletedStep: boolean;
}

/** Resolve scalar states by value reference in the order of ModelStructure. */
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
    if (variable.type !== 'Float64' || variable.array || variable.variability !== 'continuous')
      throw new TypeError('expected continuous scalar Float64');
    return i;
  }
  const states = children(structure, 'ContinuousStateDerivative').map((d) => {
    const derivative = variables[index(d)]!;
    return model.variables[index(derivative, 'derivative')]!.name;
  });
  if (new Set(states).size !== states.length) throw new TypeError('duplicate FMI 3 state');
  const indicators = children(structure, 'EventIndicator').map((i) => index(i));
  if (new Set(indicators).size !== indicators.length)
    throw new TypeError('duplicate FMI 3 event indicator');
  return Object.freeze({
    ...model,
    mode: 'ModelExchange' as const,
    continuousStates: Object.freeze(states),
    eventIndicators: indicators.length,
    needsCompletedStep: flag(element(root, 'ModelExchange'), 'needsCompletedIntegratorStep'),
  });
}
