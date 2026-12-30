import { expect, it } from 'bun:test';
import {
  parseFmi2Description,
  parseFmi3Description,
  startFmi2,
  startFmi3,
  type Fmi3Instance,
  type FmiDerivative,
  type FmiXmlNode,
} from '../src/index';
import outputs from './fixtures/fmi-output-derivatives.json';
import trials from './fixtures/fmi-derivatives.json';

function tag(
  nodeName: string,
  fields: Record<string, string> = {},
  childNodes: FmiXmlNode[] = []
): FmiXmlNode {
  return { nodeName, nodeType: 1, getAttribute: (key) => fields[key] ?? null, childNodes };
}
const names = ['x0', 'der(x0)', 'x1', 'der(x1)'];
const states = ['x0', 'x1'],
  rates = ['der(x0)', 'der(x1)'];
function model(
  flags: Record<string, string> = {
    providesDirectionalDerivatives: '1',
    providesAdjointDerivatives: 'true',
  }
) {
  return parseFmi3Description(
    tag('fmiModelDescription', { fmiVersion: '3.0', modelName: 'test', instantiationToken: 'a' }, [
      tag('CoSimulation', { modelIdentifier: 'Test', ...flags }),
      tag('ModelVariables', {}, [
        ...names.map((name, i) =>
          tag('Float64', {
            name,
            causality: i % 2 ? 'local' : 'output',
            valueReference: String(i + 1),
          })
        ),
        tag('Int32', { name: 'counter', valueReference: '5' }),
        tag('Float64', { name: 'constant', valueReference: '6', variability: 'constant' }),
        tag('UInt64', {
          name: 'n',
          valueReference: '7',
          causality: 'structuralParameter',
          variability: 'fixed',
          start: '1',
        }),
        tag('Float32', { name: 'grid', causality: 'output', valueReference: '8' }, [
          tag('Dimension', { start: '2' }),
          tag('Dimension', { valueReference: '7' }),
        ]),
      ]),
    ])
  );
}
const ok = () => 'ok' as const;
const base = {
  enterInitializationMode: ok,
  exitInitializationMode: ok,
  terminate: ok,
  reset: ok,
  getFloat64: () => Float64Array.of(0),
  setFloat64: ok,
  doStep: (t: number, h: number) => ({
    lastSuccessfulTime: t + h,
    eventHandlingNeeded: false,
    earlyReturn: false,
    terminateSimulation: false,
  }),
} satisfies Fmi3Instance;
const model2 = parseFmi2Description(
  tag(
    'fmiModelDescription',
    { fmiVersion: '2.0', guid: 'b', modelName: 'test', numberOfEventIndicators: '0' },
    [
      tag('CoSimulation', {
        modelIdentifier: 'Test',
        providesDirectionalDerivative: 'true',
        maxOutputDerivativeOrder: '1',
      }),
      tag(
        'ModelVariables',
        {},
        names.map((name, i) =>
          tag(
            'ScalarVariable',
            { name, causality: i % 2 ? 'local' : 'output', valueReference: String(i + 1) },
            [tag('Real')]
          )
        )
      ),
    ]
  )
);

it('matches FMPy products at 126 Van der Pol states with reordered, rectangular submatrices', () => {
  for (const { version, mu, samples } of trials) {
    let x = 0,
      v = 0;
    // Analytic Jacobian, independent of both the native and WebAssembly bindings.
    function entry(out: number, input: number) {
      if (out === 2) return input === 1 ? 0 : 1;
      return input === 1 ? -2 * mu * x * v - 1 : mu * (1 - x * x);
    }
    const forward: FmiDerivative = (u, k, d) =>
      Float64Array.from(u, (a) => k.reduce((sum, b, j) => sum + entry(a, b) * d[j]!, 0));
    const reverse: FmiDerivative = (u, k, d) =>
      Float64Array.from(k, (b) => u.reduce((sum, a, j) => sum + entry(a, b) * d[j]!, 0));
    const session =
      version === 2
        ? startFmi2(model2, {
            ...base,
            setupExperiment: ok,
            getReal: base.getFloat64,
            setReal: ok,
            doStep: ok,
            getDirectionalDerivative: forward,
          })
        : startFmi3(model(), {
            ...base,
            getDirectionalDerivative: forward,
            getAdjointDerivative: reverse,
          });
    for (const row of samples) {
      x = row[1]!;
      v = row[2]!;
      const actual = [
        ...session.directionalDerivative(rates, states, [0.75, -0.25]),
        ...session.directionalDerivative([rates[1]!], ['x1', 'x0'], [0.375, 0.625]),
      ];
      if (version === 3) {
        actual.push(
          ...session.adjointDerivative(rates, states, [-2, 0.5]),
          ...session.adjointDerivative([rates[1]!], ['x1', 'x0'], [-0.125])
        );
      }
      expect(actual.length).toBe(row.length - 3);
      for (let j = 0; j < actual.length; j++) expect(actual[j]).toBeCloseTo(row[j + 3]!, 13);
      const { data } = session.jacobian(rates, states);
      expect([...data]).toEqual([0, 1, entry(4, 1), entry(4, 3)]);
      expect([...session.jacobian(['der(x1)'], states).data]).toEqual([entry(4, 1), entry(4, 3)]);
    }
    if (version === 2)
      expect(() => session.adjointDerivative(rates, states, [1, 2])).toThrow('unsupported');
    session.terminate();
  }
});

it('resolves structural extents and assembles a rectangular matrix with one adjoint call per row', () => {
  let calls = 0;
  const scratch = new Float64Array(5);
  const s = startFmi3(
    model(),
    {
      ...base,
      enterConfigurationMode: ok,
      exitConfigurationMode: ok,
      setUint64: ok,
      getDirectionalDerivative() {
        throw Error('unnecessary column solve');
      },
      getAdjointDerivative(u, k, seed, n) {
        expect([...u]).toEqual([2, 4]);
        expect([...k]).toEqual([8, 1]);
        expect(n).toBe(5);
        for (let j = 0; j < 5; j++) scratch[j] = (j + 1) * seed[0]! + (10 - j) * seed[1]!;
        seed.fill(0);
        calls++;
        return scratch;
      },
    },
    { structuralParameters: { n: 2n } }
  );
  expect(s.jacobian(rates, ['grid', 'x0'])).toEqual({
    rows: 2,
    columns: 5,
    data: Float64Array.of(1, 2, 3, 4, 5, 10, 9, 8, 7, 6),
  });
  expect(calls).toBe(2);
  const seed = Float64Array.of(1, 2),
    product = s.adjointDerivative(rates, ['grid', 'x0'], seed);
  scratch.fill(0);
  expect([...seed]).toEqual([1, 2]);
  expect([...product]).toEqual([21, 20, 19, 18, 17]);
  expect(s.steps).toBe(0);
});

it('uses forward products for tall matrices and accepts an adjoint-only binding', () => {
  const unit = {
    ...base,
    getDirectionalDerivative(u: Uint32Array, k: Uint32Array, d: Float64Array, n?: number) {
      expect(n).toBe(3);
      expect([...u]).toEqual([8, 4]);
      expect([...k]).toEqual([3]);
      return Float64Array.of(d[0]!, 2 * d[0]!, 3 * d[0]!);
    },
  };
  const s = startFmi3(model(), unit);
  expect([...s.jacobian(['grid', 'der(x1)'], ['x1']).data]).toEqual([1, 2, 3]);
  const r = startFmi3(model(), {
    ...base,
    getAdjointDerivative: (_u, _k, d) => Float64Array.of(d[0]! + 2 * d[1]! + 3 * d[2]!),
  });
  expect([...r.jacobian(['grid', 'der(x1)'], ['x1']).data]).toEqual([1, 2, 3]);
});

it('rejects unsupported operations, non-real and repeated references, invalid seeds and malformed replies', () => {
  let calls = 0;
  const unit = {
    ...base,
    getDirectionalDerivative: () => {
      calls++;
      return calls === 1 ? Float64Array.of(1) : Float64Array.of(NaN, 2);
    },
  };
  const s = startFmi3(model(), unit);
  expect(() => startFmi3(model({}), unit).directionalDerivative(rates, states, [1, 1])).toThrow(
    'unsupported'
  );
  expect(() => model({ providesAdjointDerivatives: 'yes' })).toThrow('invalid');
  expect(() => s.adjointDerivative(rates, states, [0, 1])).toThrow('unsupported');
  for (const bad of [[], ['x0', 'x0'], ['counter'], ['constant'], ['missing']])
    expect(() => s.jacobian(rates, bad)).toThrow();
  for (const seed of [[0], [1, NaN], [1, Infinity], [1, 2, 3]])
    expect(() => s.directionalDerivative(rates, states, seed)).toThrow('seed');
  expect(calls).toBe(0);
  expect(() => s.jacobian(rates, states)).toThrow('result');
  expect(() => s.directionalDerivative(rates, states, [0, 0])).toThrow('result');
  s.terminate();
  expect(() => s.jacobian(rates, states)).toThrow('unavailable');
  expect(calls).toBe(2);
});

it('maps first time derivatives by output reference through both FMI protocols', () => {
  for (const { version, samples } of outputs) {
    let speed = 0;
    const get = (ref: number) => (ref === 3 ? -9.81 : speed);
    const s =
      version === 2
        ? startFmi2(model2, {
            ...base,
            setupExperiment: ok,
            getReal: base.getFloat64,
            setReal: ok,
            doStep: ok,
            getRealOutputDerivatives(refs, orders) {
              expect([...orders]).toEqual([1, 1]);
              return Float64Array.from(refs, get);
            },
          })
        : startFmi3(model({ maxOutputDerivativeOrder: '1' }), {
            ...base,
            getOutputDerivatives(requests) {
              expect(requests).toEqual([
                [3, 1],
                [1, 1],
              ]);
              return Float64Array.from(requests, ([ref]) => get(ref));
            },
          });
    for (const sample of samples) {
      speed = sample[2]!;
      s.advance(0.025);
      expect([
        ...s.outputDerivatives([
          ['x1', 1],
          ['x0', 1],
        ]),
      ]).toEqual(sample.slice(3));
    }
    s.terminate();
  }
});
it('checks the entire request before calling the host and flattens array outputs in request order', () => {
  let calls = 0;
  const reply = Float64Array.of(8, 9, 12, 13);
  const unit = {
    ...base,
    getOutputDerivatives(pairs: [number, number][], n?: number) {
      calls++;
      expect(n).toBe(4);
      expect(pairs).toEqual([
        [8, 2],
        [1, 1],
        [1, 2],
      ]);
      return reply;
    },
  };
  expect(() => startFmi3(model(), unit).outputDerivatives([['x0', 1]])).toThrow('unsupported');
  for (const text of ['-1', '1.5', '4294967296'])
    expect(() => model({ maxOutputDerivativeOrder: text })).toThrow('maximum');
  const s = startFmi3(model({ maxOutputDerivativeOrder: '2' }), unit);
  for (const order of [0, 1.5, 3, NaN])
    expect(() =>
      s.outputDerivatives([
        ['x0', 1],
        ['grid', order],
      ])
    ).toThrow('order');
  expect(() => s.outputDerivatives([['der(x0)', 1]])).toThrow('output');
  expect(() => s.outputDerivatives([])).toThrow('empty');
  expect(calls).toBe(0);
  const data = s.outputDerivatives([
    ['grid', 2],
    ['x0', 1],
    ['x0', 2],
  ]);
  reply.fill(0);
  expect([...data]).toEqual([8, 9, 12, 13]);
  expect(calls).toBe(1);
});
