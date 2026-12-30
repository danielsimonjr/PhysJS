import { expect, it } from 'bun:test';
import {
  addBody,
  getLinearVelocity,
  getAngularVelocity,
  getPosition,
  createWorld,
  createWasmStepper,
  step,
  startFmi3,
  stepFmi3World,
  parseFmi3Description,
  snapshot,
  restore,
  setBodyEnabled,
  type Fmi3Instance,
  type FmiXmlNode,
  type Fmi3Coupling,
  type Fmi3Step,
} from '../src/index';
import reference from './fixtures/fmi3-motion.json';

function element(
  nodeName: string,
  attributes: Record<string, string> = {},
  childNodes: FmiXmlNode[] = []
): FmiXmlNode {
  return { nodeName, nodeType: 1, childNodes, getAttribute: (name) => attributes[name] ?? null };
}
function model(fixed = false) {
  return element(
    'fmiModelDescription',
    { modelName: 'Dynamics', instantiationToken: 'trial', fmiVersion: '3.0' },
    [
      element('CoSimulation', {
        modelIdentifier: 'Dynamics',
        canGetAndSetFMUState: 'true',
        canSerializeFMUState: 'true',
        canHandleVariableCommunicationStepSize: fixed ? 'false' : '1',
      }),
      element('ModelVariables', {}, [
        element('Float64', { name: 'x', causality: 'output', valueReference: '1' }),
        element('Float64', {
          name: 'k',
          causality: 'parameter',
          valueReference: '2',
          variability: 'fixed',
        }),
        element('Float64', { name: 'u', causality: 'input', valueReference: '3' }),
        element('Float64', { name: 'f', causality: 'output', valueReference: '4' }),
        element('Float64', { name: 'array', valueReference: '5' }, [
          element('Dimension', { start: '3' }),
        ]),
        element('UInt64', { name: 'u64', causality: 'input', valueReference: '6' }),
        element('Int8', { name: 'i8', causality: 'input', valueReference: '7' }),
        element('Float32', { name: 'single', causality: 'input', valueReference: '8' }),
      ]),
    ]
  );
}

class Unit implements Fmi3Instance {
  phase = 'new';
  data = Float64Array.of(0, 1, 1, 0, 0);
  code: 'ok' | 'discard' = 'ok';
  event = false;
  early = false;
  corrupt = false;
  stop = false;
  enterInitializationMode(_tolerance: number | undefined, start: number) {
    if (this.phase !== 'new') throw Error('unexpected setup');
    this.data[0] = start;
    this.phase = 'initializing';
    return 'ok' as const;
  }
  exitInitializationMode() {
    this.phase = 'running';
    return 'warning' as const;
  }
  reset() {
    this.phase = 'new';
    return 'ok' as const;
  }
  terminate() {
    this.phase = 'complete';
    return 'ok' as const;
  }
  setFloat64(ref: Uint32Array, values: Float64Array) {
    if (ref[0] === 2 && this.phase !== 'new') throw Error('late parameter');
    this.data[ref[0]!] = values[0]!;
    return this.code;
  }
  setUint64() {
    return 'ok' as const;
  }
  setInt8() {
    return 'ok' as const;
  }
  setFloat32() {
    return 'ok' as const;
  }
  getFloat64(ref: Uint32Array) {
    return Float64Array.of(this.data[ref[0]!]!);
  }
  getFmuState() {
    return new Uint8Array(this.data.buffer);
  }
  setFmuState(bytes: Uint8Array) {
    this.data.set(new Float64Array(bytes.buffer, bytes.byteOffset, this.data.length));
    return 'ok' as const;
  }
  doStep(t: number, h: number, ignoreRollback: boolean): Fmi3Step {
    if (ignoreRollback || this.phase !== 'running') throw Error('unexpected mode');
    this.data[0] = t + h;
    this.data[1] = this.data[1]! * (1 - h * this.data[2]!);
    this.data[4] = this.corrupt ? NaN : this.data[3]!;
    return {
      lastSuccessfulTime: t + h,
      eventHandlingNeeded: this.event,
      terminateSimulation: this.stop,
      earlyReturn: this.early,
    };
  }
}

it('steps the Dahlquist equation against native FMI 3 samples and replays a checkpoint', () => {
  const desc = parseFmi3Description(model());
  const unit = new Unit();
  const session = startFmi3(desc, unit, { parameters: { k: 1 }, inputs: { u: -2 }, stopTime: 2 });
  const table = reference.Dahlquist;
  const first = session.snapshot();
  for (let pass = 0; pass < 2; pass++) {
    session.restore(first);
    for (const [i, [time, x]] of table.samples.entries()) {
      if (i) session.advance(table.stepSize);
      expect(session.time).toBeCloseTo(time!, 13);
      expect(session.real('x')).toBeCloseTo(x!, 13);
    }
    expect(session.steps).toBe(20);
    expect(() => session.advance(0.1)).toThrow('stop time');
  }
  session.terminate();
  session.terminate();
  expect(unit.phase).toBe('complete');
  expect(() => session.advance(0.1)).toThrow('unavailable');
});

it('rejects invalid scalar assignment, fixed step changes, early returns and foreign checkpoints', () => {
  const desc = parseFmi3Description(model(true));
  const unit = new Unit(),
    s = startFmi3(desc, unit);
  const initial = s.snapshot();
  const other = startFmi3(desc, new Unit());
  expect(() => other.restore(initial)).toThrow('different');
  for (const values of [
    { x: 0 },
    { k: 5 },
    { u: NaN },
    { missing: 1 },
    { i8: -129 },
    { u64: 1 },
    { u64: 1n << 64n },
    { single: 1e39 },
  ])
    expect(() => s.advance(0.01, values)).toThrow();
  expect(() => s.read('array')).toThrow('scalar');
  expect(s.steps).toBe(0);
  unit.code = 'discard';
  expect(() => s.advance(0.01, { u: 2 })).toThrow('discard');
  expect(s.read('u')).toBe(0);
  unit.code = 'ok';
  unit.early = true;
  expect(() => s.advance(0.01)).toThrow('early return');
  expect(s.real('x')).toBe(1);
  unit.early = false;
  s.advance(0.01, { i8: -128, u64: 1n << 63n, single: 1.5 });
  expect(() => s.advance(0.02)).toThrow('fixed');
  s.restore(initial);
  unit.stop = true;
  expect(s.advance(0.2).terminateSimulation).toBe(true);
  expect(() => s.advance(0.2)).toThrow('termination');
  s.restore(initial);
  expect(s.ended).toBe(false);
});

it('rejects malformed model metadata without loading an FMU', () => {
  const root = model();
  expect(() => parseFmi3Description(element('fmiModelDescription', { fmiVersion: '2.0' }))).toThrow(
    '3.0'
  );
  function replace(i: number, e: FmiXmlNode) {
    const childNodes = Array.from(root.childNodes);
    childNodes[i] = e;
    return { ...root, childNodes };
  }
  const a = element('Float64', { name: 'a', valueReference: '2' });
  expect(() => parseFmi3Description(replace(1, element('ModelVariables', {}, [a, a])))).toThrow(
    'duplicate'
  );
  expect(() =>
    parseFmi3Description(replace(0, element('CoSimulation', { modelIdentifier: '../bad' })))
  ).toThrow('identifier');
  expect(() =>
    parseFmi3Description(
      replace(0, element('CoSimulation', { modelIdentifier: 'body', canSerializeFMUState: 'true' }))
    )
  ).toThrow('state');
  expect(() =>
    parseFmi3Description(
      replace(
        1,
        element('ModelVariables', {}, [element('Float64', { name: 'a', valueReference: '-1' })])
      )
    )
  ).toThrow('reference');
});

for (const dims of [2, 3] as const)
  it('couples velocity feedback and torque over a complete restart in ' + dims + 'D', () => {
    for (const advance of [step, createWasmStepper({ simd: 'off' }), createWasmStepper()]) {
      const world = createWorld({ dims, gravity: [0, 0, 0].slice(0, dims) });
      const body = addBody(world, {
        type: 'dynamic',
        mass: 2,
        inertia: dims === 2 ? [1] : [1, 1, 1],
        linearVelocity: [1, 0, 0].slice(0, dims),
      });
      const s = startFmi3(parseFmi3Description(model()), new Unit());
      const link: Fmi3Coupling = {
        session: s,
        bodies: [
          {
            body,
            linearVelocity: [{ name: 'u', scale: -2 }, null, null].slice(0, dims),
            force: ['f', null, null].slice(0, dims),
            torque: dims === 2 ? ['f'] : [null, null, 'f'],
          },
        ],
      };
      const saved = s.snapshot(),
        bytes = snapshot(world);
      for (let trial = 0; trial < 2; trial++) {
        restore(world, bytes);
        s.restore(saved);
        for (let i = 0; i < 20; i++) {
          const report = stepFmi3World(world, 0.1, [link], advance);
          expect(report[0]!.loads[0]!.force![0]).toBeCloseTo(-2 * 0.9 ** i, 12);
        }
        expect(getLinearVelocity(world, body)[0]).toBeCloseTo(0.9 ** 20, 12);
        expect(getPosition(world, body)[0]).toBeCloseTo(0.9 * (1 - 0.9 ** 20), 12);
        expect(getAngularVelocity(world, body)[dims === 2 ? 0 : 2]).toBeCloseTo(
          -2 * (1 - 0.9 ** 20),
          12
        );
      }
    }
  });

it('rolls back a batch after a second unit fails, a load is invalid or the rigid step is rejected', () => {
  const world = createWorld({ dims: 2 });
  const body = addBody(world, { type: 'dynamic', mass: 1 });
  const desc = parseFmi3Description(model());
  const units = [new Unit(), new Unit()];
  const links = units.map((unit) => ({
    session: startFmi3(desc, unit),
    inputs: { u: 3 },
    bodies: [{ body, force: ['f', null] }],
  }));
  const saved = snapshot(world);
  function unchanged() {
    expect(snapshot(world)).toEqual(saved);
    for (const { session } of links) {
      expect(session.time).toBe(0);
      expect(session.real('x')).toBe(1);
      expect(session.real('u')).toBe(0);
    }
  }
  units[1]!.event = true;
  expect(() => stepFmi3World(world, 0.01, links)).toThrow('event');
  unchanged();
  units[1]!.event = false;
  units[1]!.corrupt = true;
  expect(() => stepFmi3World(world, 0.01, links)).toThrow('non-finite');
  unchanged();
  units[1]!.corrupt = false;
  expect(() => stepFmi3World(world, 0.01, links, () => {})).toThrow('synchronous');
  unchanged();
  expect(() => stepFmi3World(world, 0.01, [links[0]!, links[0]!])).toThrow('single');
  expect(() =>
    stepFmi3World(world, 0.01, [{ ...links[0]!, bodies: [{ body, position: ['u', null] }] }])
  ).toThrow('duplicate');
  unchanged();
  setBodyEnabled(world, body, false);
  expect(() => stepFmi3World(world, 0.01, links)).toThrow('disabled');
  setBodyEnabled(world, body, true);
  stepFmi3World(world, 0.01, links);
  expect(getLinearVelocity(world, body)[0]).toBeCloseTo(0.06, 12);
});

it('keeps integer widths and signedness, Boolean, string and binary values in a typed host binding', () => {
  const fields = [
    'Float32',
    'Int8',
    'Int16',
    'Int32',
    'Int64',
    'UInt8',
    'UInt16',
    'UInt32',
    'UInt64',
    'Boolean',
    'String',
    'Binary',
    'Enumeration',
  ];
  const values = [
    0.75,
    -128,
    -32000,
    -2000000000,
    -(1n << 54n),
    255,
    65535,
    4000000000,
    1n << 63n,
    true,
    'wheel',
    Uint8Array.of(0, 3, 255),
    2n,
  ];
  const root = model();
  const variables = fields.map((t, i) =>
    element(t, { name: t, causality: 'input', valueReference: String(i + 10) })
  );
  const desc = parseFmi3Description({
    ...root,
    childNodes: [root.childNodes[0]!, element('ModelVariables', {}, variables)],
  });
  const memory = new Map<number, ArrayLike<unknown>>();
  const unit = new Unit();
  for (const t of fields) {
    const name = t === 'Enumeration' ? 'Int64' : t.replace('UInt', 'Uint');
    Object.assign(unit, {
      ['set' + name]: (ref: Uint32Array, data: ArrayLike<unknown>) => {
        memory.set(ref[0]!, data);
        return 'ok';
      },
      ['get' + name]: (ref: Uint32Array) => memory.get(ref[0]!),
    });
  }
  const s = startFmi3(desc, unit);
  s.advance(0.1, Object.fromEntries(fields.map((name, i) => [name, values[i]!])));
  for (const [index, key] of fields.entries()) expect(s.read(key)).toEqual(values[index]!);
  const bytes = s.read('Binary') as Uint8Array;
  bytes.fill(0);
  expect(s.read('Binary')).toEqual(Uint8Array.of(0, 3, 255));
  expect(() => s.real('Boolean')).toThrow('real');
  expect(() => s.advance(0.1, { String: 'bad\0name' })).toThrow();
  expect(() => s.advance(0.1, { Binary: 'bad' })).toThrow();
  expect(() => s.advance(0.1, { Boolean: 1 })).toThrow();
});
