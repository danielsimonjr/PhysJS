import { expect, it } from 'bun:test';
import {
  parseFmi3Description,
  parseFmi3ModelExchangeDescription,
  startFmi3,
  startFmi3ModelExchange,
  stepFmiWorld,
  createWorld,
  addBody,
  step,
  createWasmStepper,
  getLinearVelocity,
  snapshot,
  type Fmi3Instance,
  type Fmi3ModelExchange,
  type FmiXmlNode,
  type Fmi3Status,
} from '../src/index';
import measured from './fixtures/fmi3-state-space.json';

function xml(
  nodeName: string,
  attrs: Record<string, string> = {},
  childNodes: FmiXmlNode[] = []
): FmiXmlNode {
  return { nodeName, childNodes, nodeType: 1, getAttribute: (name) => attrs[name] ?? null };
}
const dim = (ref: number) => xml('Dimension', { valueReference: String(ref) });
const fixed = (n: number) => xml('Dimension', { start: String(n) });
function metadata(extra: FmiXmlNode[] = [], derivative = dim(2)) {
  const labels = ['m', 'n', 'r'];
  const variables = labels.map((name, i) =>
    xml('UInt64', {
      name,
      causality: 'structuralParameter',
      variability: 'tunable',
      start: '3',
      min: '0',
      max: '5',
      valueReference: String(i + 1),
    })
  );
  function real(
    name: string,
    id: number,
    causality: string,
    dims: FmiXmlNode[],
    attrs: Record<string, string> = {}
  ) {
    variables.push(xml('Float64', { name, causality, valueReference: String(id), ...attrs }, dims));
  }
  real('A', 4, 'parameter', [dim(2), dim(2)]);
  real('B', 5, 'parameter', [dim(2), dim(1)]);
  real('C', 6, 'parameter', [dim(3), dim(2)]);
  real('D', 7, 'parameter', [dim(3), dim(1)]);
  real('u', 9, 'input', [dim(1)]);
  real('y', 10, 'output', [dim(3)]);
  real('x', 11, 'local', [dim(2)]);
  real('dx', 12, 'local', [derivative], { derivative: '11' });
  real('zero', 13, 'local', [dim(2)]);
  const mode = {
    modelIdentifier: 'StateSpace',
    canGetAndSetFMUState: 'true',
    canSerializeFMUState: 'true',
  };
  return xml(
    'fmiModelDescription',
    { modelName: 'StateSpace', fmiVersion: '3.0', instantiationToken: 'test' },
    [
      xml('CoSimulation', mode),
      xml('ModelExchange', mode),
      xml('ModelVariables', {}, [...variables, ...extra]),
      xml('ModelStructure', {}, [
        xml('ContinuousStateDerivative', { valueReference: '12' }),
        xml('EventIndicator', { valueReference: '13' }),
      ]),
    ]
  );
}
const ok = () => 'ok' as const;

/** Minimal host that exposes the differential equation x' = Ax + Bu and y = Cx + Du. */
class Linear implements Fmi3ModelExchange, Fmi3Instance {
  m = 3;
  n = 3;
  r = 3;
  arrays = new Map<number, Float64Array>();
  phase = 'new';
  inputs = 0;
  x: Float64Array = new Float64Array(3);
  broken = false;
  enterConfigurationMode() {
    expect(this.phase).toBe('new');
    this.phase = 'configuring';
    return ok();
  }
  setUint64(ref: Uint32Array, data: BigUint64Array) {
    expect(this.phase).toBe('configuring');
    const key = (['m', 'n', 'r'] as const)[ref[0]! - 1]!;
    this[key] = Number(data[0]);
    return ok();
  }
  exitConfigurationMode() {
    this.phase = 'ready';
    this.x = new Float64Array(this.n);
    return ok();
  }
  enterInitializationMode() {
    this.phase = 'initializing';
    return ok();
  }
  exitInitializationMode() {
    this.phase = 'active';
    return ok();
  }
  setFloat64(ref: Uint32Array, data: Float64Array) {
    expect(ref.length).toBe(1);
    expect(['initializing', 'active'].includes(this.phase)).toBe(ref[0] === 9);
    this.arrays.set(ref[0]!, data.slice());
    this.inputs++;
    return ok();
  }
  evaluate(first: number, rows: number) {
    const left = this.arrays.get(first)!,
      right = this.arrays.get(first + 1);
    const u = this.arrays.get(9);
    const out = new Float64Array(rows);
    for (let i = 0; i < rows; i++) {
      let value = 0;
      for (let j = 0; j < this.n; j++) value += left[i * this.n + j]! * this.x[j]!;
      for (let j = 0; j < this.m; j++) value += right![i * this.m + j]! * u![j]!;
      out[i] = value;
    }
    return out;
  }
  getFloat64(ref: Uint32Array, count?: number) {
    const id = ref[0]!;
    const out = id === 10 ? this.evaluate(6, this.r) : id === 11 ? this.x : this.arrays.get(id)!;
    expect(count).toBe(out.length);
    return this.broken ? out.slice(1) : out;
  }
  getContinuousStates() {
    return this.x;
  }
  setContinuousStates(x: Float64Array) {
    this.x = x.slice();
    return ok();
  }
  getContinuousStateDerivatives() {
    return this.evaluate(4, this.n);
  }
  getEventIndicators(count?: number) {
    if (count !== this.n) throw new Error('event indicator count');
    return new Float64Array(this.n).fill(1);
  }
  setTime = ok;
  enterEventMode = ok;
  enterContinuousTimeMode = ok;
  updateDiscreteStates() {
    return {
      newDiscreteStatesNeeded: false,
      terminateSimulation: false,
      nextEventTimeDefined: false,
    };
  }
  getFmuState() {
    return new Uint8Array(Float64Array.from([...this.x, ...(this.arrays.get(9) ?? [])]).buffer);
  }
  setFmuState(bytes: Uint8Array) {
    const values = new Float64Array(bytes.buffer);
    this.x = values.slice(0, this.n);
    this.arrays.set(9, values.slice(this.n));
    return ok();
  }
  doStep(t: number, h: number) {
    for (let i = 0; i < Math.round(h * 1000); i++) {
      const dx = this.getContinuousStateDerivatives();
      for (let j = 0; j < this.n; j++) this.x[j] = this.x[j]! + 0.001 * dx[j]!;
    }
    return {
      lastSuccessfulTime: t + h,
      eventHandlingNeeded: false,
      terminateSimulation: false,
      earlyReturn: false,
    };
  }
  terminate = ok;
  reset = ok;
}

it('reproduces StateSpace on six layouts, including a zero-width input and rectangular matrices', () => {
  const cs = parseFmi3Description(metadata());
  const me = parseFmi3ModelExchangeDescription(metadata());
  let cases = 0;
  for (const trial of measured.trials) {
    const { m, n, r, inputs, parameters } = trial;
    const settings = {
      structuralParameters: { m: BigInt(m), n: BigInt(n), r: BigInt(r) },
      inputs: { u: inputs[0]! },
      parameters,
      maxStep: 0.0025,
    };
    for (const mode of ['CoSimulation', 'ModelExchange'] as const) {
      const unit = new Linear();
      const s =
        mode === 'CoSimulation'
          ? startFmi3(cs, unit, settings)
          : startFmi3ModelExchange(me, unit, settings);
      expect(s.dimensions('B')).toEqual([n, m]);
      expect(s.dimensions('C')).toEqual([r, n]);
      expect(s.readArray('B')).toEqual(parameters.B);
      expect(s.readArray('D')).toEqual(parameters.D);
      const start = s.snapshot();
      for (const [i, u] of inputs.entries()) {
        s.advance(measured.h, { u: Float64Array.from(u) });
        const result = [...s.readArray('x'), ...s.readArray('y')];
        result.forEach((v, j) => expect(v).toBeCloseTo(trial[mode][i]![j]!, 10));
        cases++;
      }
      s.restore(start);
      expect(s.readArray('x')).toEqual(Array(n).fill(0));
    }
  }
  expect(cases).toBe(240);
  expect(me.eventIndicators).toBe(3);
  expect(me.continuousStateCount).toBe(3);
  expect(me.variables.find((v) => v.name === 'B')!.dimensions).toEqual([3, 3]);
});

it('validates dimensions and every element before configuration or input writes', () => {
  const model = parseFmi3Description(metadata());
  const unit = new Linear();
  for (const settings of [
    { structuralParameters: { n: 6n } },
    { structuralParameters: { n: -1n } },
    { structuralParameters: { other: 1n } },
    { structuralParameters: { n: 2n }, parameters: { A: [1, 2, 3] } },
    {
      structuralParameters: { n: 2n },
      parameters: { A: [1, 2, 3, 4] },
      inputs: { u: [0, 1, Infinity] },
    },
  ]) {
    expect(() => startFmi3(model, unit, settings)).toThrow();
    expect(unit.phase).toBe('new');
    expect(unit.inputs).toBe(0);
  }
  const s = startFmi3(model, unit, { inputs: { u: [1, 2, 3] } });
  expect(() => s.read('u')).toThrow('scalar');
  expect(() => s.advance(0.1, { u: 1 })).toThrow();
  expect(() => s.advance(0.1, { u: [1, 2] })).toThrow();
  expect(s.steps).toBe(0);
  const input = s.readArray('u');
  input[1] = 99;
  expect(s.readArray('u')).toEqual([1, 2, 3]);
  unit.broken = true;
  expect(() => s.readArray('u')).toThrow('length');
  for (const shape of [
    [fixed(-1)],
    [fixed(1e8), fixed(100)],
    [dim(11)],
    [dim(50)],
    [xml('Dimension')],
    [xml('Dimension', { start: '4', valueReference: '1' })],
  ]) {
    expect(() =>
      parseFmi3Description(
        metadata([xml('Float32', { name: 'extra', valueReference: '22' }, shape)])
      )
    ).toThrow();
  }
  expect(() => parseFmi3ModelExchangeDescription(metadata([], dim(1)))).toThrow('dimensions');
});

it('applies vector feedback in one call, validates rank and rolls back the rigid step together with the input', () => {
  for (const advance of [step, createWasmStepper({ simd: 'off' }), createWasmStepper()]) {
    for (const dims of [2, 3] as const) {
      const world = createWorld({ dims, gravity: Array(dims).fill(0) });
      const v = [1, 2, -1].slice(0, dims);
      const body = addBody(world, { type: 'dynamic', mass: 2, linearVelocity: v });
      const unit = new Linear();
      const size = BigInt(dims);
      const matrix = Array.from({ length: dims * dims }, (_, i) => +(i % (dims + 1) === 0));
      const zero = matrix.map(() => 0);
      const s = startFmi3(parseFmi3Description(metadata()), unit, {
        structuralParameters: { m: size, n: size, r: size },
        parameters: { A: zero, B: zero, C: zero, D: matrix },
        inputs: { u: Array(dims).fill(0) },
      });
      const link = {
        session: s,
        bodies: [
          { body, linearVelocity: { array: 'u', scale: -1 }, force: { array: 'y', scale: 2 } },
        ],
      };
      expect(() => stepFmiWorld(world, 0.1, [{ ...link, inputs: { u: v } }], advance)).toThrow(
        'duplicate'
      );
      expect(() =>
        stepFmiWorld(world, 0.1, [{ ...link, bodies: [{ body, force: { array: 'D' } }] }], advance)
      ).toThrow('vector');
      const before = snapshot(world);
      unit.broken = true;
      expect(() => stepFmiWorld(world, 0.1, [link], advance)).toThrow('length');
      unit.broken = false;
      expect(s.steps).toBe(0);
      expect(s.readArray('u')).toEqual(Array(dims).fill(0));
      expect(snapshot(world)).toEqual(before);
      for (let i = 0; i < 10; i++) stepFmiWorld(world, 0.1, [link], advance);
      const next = getLinearVelocity(world, body);
      for (let i = 0; i < dims; i++) expect(next[i]).toBeCloseTo(v[i]! * 0.9 ** 10, 12);
    }
  }
});

it('copies binary elements independently and checks each integer, string and logical entry before calling a setter', () => {
  const model = parseFmi3Description(
    metadata(
      ['Binary', 'Boolean', 'String', 'UInt64', 'Int8', 'UInt8'].map((type, i) =>
        xml(type, { valueReference: String(20 + i), name: type, causality: 'input' }, [fixed(2)])
      )
    )
  );
  const host = new Linear();
  const memory = new Map<number, ArrayLike<unknown>>();
  let writes = 0;
  for (const name of ['Binary', 'Boolean', 'String', 'Uint64', 'Int8', 'Uint8']) {
    Object.assign(host, {
      ['get' + name]: (ref: Uint32Array) => memory.get(ref[0]!),
      ['set' + name]: (ref: Uint32Array, data: ArrayLike<unknown>): Fmi3Status => {
        memory.set(ref[0]!, data);
        writes++;
        return ok();
      },
    });
  }
  const payload = new Uint8Array([2, 3]);
  const inputs = {
    Binary: [payload, new Uint8Array()],
    Boolean: [true, false],
    String: ['hello', 'μ'],
    UInt64: [0n, (1n << 64n) - 1n],
    Int8: [-128, 127],
    UInt8: Uint8Array.of(0, 255),
  };
  const s = startFmi3(model, host, { inputs });
  for (const [name, values] of Object.entries(inputs))
    expect(s.readArray(name)).toEqual([...values]);
  payload[0] = 9;
  (s.readArray('Binary')[0] as Uint8Array).fill(1);
  expect(s.readArray('Binary')[0]).toEqual(Uint8Array.of(2, 3));
  expect(writes).toBe(6);
  for (const bad of [
    { UInt64: [1n, -1n] },
    { String: ['yes', 'foo\0bar'] },
    { Int8: [127, 128] },
    { Binary: [new Uint8Array(), 4] },
    { Boolean: [true, 1] },
    { UInt8: [0, 255.1] },
  ])
    expect(() => s.advance(0.1, { ...inputs, ...bad })).toThrow();
  expect(writes).toBe(6);
});
