import { expect, it } from 'bun:test';
import {
  addBody,
  createWorld,
  getLinearVelocity,
  parseFmi2Description,
  parseFmi3ModelExchangeDescription,
  startFmi3ModelExchange,
  type Fmi3ModelExchange,
  startFmi2,
  startFmi2ModelExchange,
  stepFmiWorld,
  type FmiXmlNode,
  type Fmi2Instance,
  type Fmi2ModelExchange,
  type FmiEventUpdate,
} from '../src/index';
import reference from './fixtures/fmi2-motion.json';

function xml(
  nodeName: string,
  attrs: Record<string, string> = {},
  childNodes: FmiXmlNode[] = []
): FmiXmlNode {
  return { nodeName, childNodes, nodeType: 1, getAttribute: (name) => attrs[name] ?? null };
}
function variable(
  name: string,
  ref: number,
  causality: string,
  type = 'Real',
  attrs: Record<string, string> = {}
) {
  return xml('ScalarVariable', { name, valueReference: String(ref), causality }, [
    xml(type, attrs),
  ]);
}
function declaration(
  names: string[],
  input = false,
  discrete = false,
  events = 0,
  completed = false
) {
  const fields = names.flatMap((name, i) => [
    variable(name, i * 2 + 1, 'output'),
    variable('der(' + name + ')', i * 2 + 2, 'local', 'Real', { derivative: String(i * 2 + 1) }),
  ]);
  if (input)
    fields.push(
      variable('force', 50, 'input'),
      variable('alias', 50, 'input'),
      variable('load', 50, 'output')
    );
  if (discrete) fields.push(variable('counter', 1, 'output', 'Integer'));
  const model = {
    modelIdentifier: 'Trial',
    canGetAndSetFMUstate: 'true',
    canSerializeFMUstate: '1',
  };
  return xml(
    'fmiModelDescription',
    { fmiVersion: '2.0', guid: 'abc', modelName: 'Trial', numberOfEventIndicators: String(events) },
    [
      xml('CoSimulation', { ...model, canHandleVariableCommunicationStepSize: 'true' }),
      xml('ModelExchange', { ...model, completedIntegratorStepNotNeeded: String(!completed) }),
      xml('ModelVariables', {}, fields),
      xml('ModelStructure', {}, [
        xml(
          'Derivatives',
          {},
          names.map((_, i) => xml('Unknown', { index: String(i * 2 + 2) }))
        ),
      ]),
    ]
  );
}

function component(
  initial: number[],
  derivatives: (x: number[]) => number[],
  event: (state: number[], time: number) => FmiEventUpdate = () => idle
) {
  let x = initial.slice(),
    time = 0,
    load = 0;
  let inEvent = false;
  const idleStatus = () => 'ok' as const;
  const instance: Fmi2ModelExchange = {
    setupExperiment(_tol, t) {
      time = t;
      return 'ok';
    },
    enterInitializationMode: idleStatus,
    exitInitializationMode() {
      inEvent = true;
      return 'ok';
    },
    terminate: idleStatus,
    reset: idleStatus,
    enterEventMode() {
      expect(inEvent).toBe(false);
      inEvent = true;
      return 'ok';
    },
    enterContinuousTimeMode() {
      expect(inEvent).toBe(true);
      inEvent = false;
      return 'ok';
    },
    newDiscreteStates() {
      expect(inEvent).toBe(true);
      return event(x, time);
    },
    setTime(t) {
      time = t;
      return 'ok';
    },
    getReal(r) {
      return Float64Array.from(r, (v) => (v === 50 ? load : x[(v - 1) / 2]!));
    },
    setReal(_r, v) {
      load = v[0]!;
      return 'ok';
    },
    getInteger() {
      return Int32Array.of(x[0]!);
    },
    getContinuousStates() {
      return Float64Array.from(x);
    },
    setContinuousStates(v) {
      x = Array.from(v);
      return 'ok';
    },
    getDerivatives() {
      return Float64Array.from(derivatives(x));
    },
    getEventIndicators() {
      return Float64Array.of(x[0]!);
    },
    getFmuState() {
      return new Uint8Array(Float64Array.of(time, load, ...x).buffer);
    },
    setFmuState(bytes) {
      const a = new Float64Array(bytes.slice().buffer);
      time = a[0]!;
      load = a[1]!;
      x = Array.from(a.slice(2));
      inEvent = false;
      return 'ok';
    },
  };
  return instance;
}
const idle = { newDiscreteStatesNeeded: false, terminateSimulation: false };

it('normalizes FMI 2 declarations, state references and compatible aliases', () => {
  const root = declaration(['x', 'y'], true);
  const model = parseFmi2Description(root, 'ModelExchange');
  expect(model.continuousStates).toEqual(['x', 'y']);
  expect(model.guid).toBe('abc');
  expect(model.serializedState).toBe(true);
  expect(model.needsCompletedStep).toBe(false);
  expect(() => parseFmi2Description(xml('fmiModelDescription', { fmiVersion: '3.0' }))).toThrow();
  expect(() => parseFmi2Description(declaration(['x', 'x']))).toThrow('duplicate');
  expect(() => parseFmi2Description(declaration([], false, false, -1))).toThrow();
  const host = component([0, 0], () => [0, 0]);
  expect(() =>
    startFmi2ModelExchange(parseFmi2Description(root), host, { maxStep: 0.01 })
  ).toThrow();
  expect(() => startFmi2ModelExchange(model, host, { maxStep: 0 })).toThrow();
  const session = startFmi2ModelExchange(model, host, { maxStep: 0.02 });
  expect(() => session.advance(0.1, { force: 1, alias: 3 })).toThrow('aliases');
  expect(session.time).toBe(0);
  session.advance(0.1, { alias: 3 });
  expect(session.real('load')).toBe(3);
});

it('coordinates FMI 2 setup, synchronous failures, port loads and restore with a rigid world', () => {
  const calls: string[] = [];
  let fail = true;
  const instance: Fmi2Instance = {
    ...component([], () => []),
    setupExperiment(tol, t, end) {
      calls.push([tol, t, end].join('/'));
      return 'warning';
    },
    enterInitializationMode() {
      calls.push('init');
      return 'ok';
    },
    exitInitializationMode() {
      calls.push('step');
      return 'ok';
    },
    doStep(t, h, locked) {
      expect([t, h, locked]).toEqual([0, 0.1, false]);
      return fail ? 'discard' : 'ok';
    },
  };
  const session = startFmi2(parseFmi2Description(declaration([], true)), instance, {
    stopTime: 1,
    tolerance: 1e-5,
  });
  expect(calls).toEqual(['0.00001/0/1', 'init', 'step']);
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const body = addBody(world, { type: 'dynamic', mass: 2 });
  const links = [{ session, inputs: { force: 4 }, bodies: [{ body, force: ['load', null] }] }];
  expect(() => stepFmiWorld(world, 0.1, links)).toThrow('discard');
  expect([session.real('load'), session.time, world.time]).toEqual([0, 0, 0]);
  fail = false;
  stepFmiWorld(world, 0.1, links);
  expect(getLinearVelocity(world, body)).toEqual([0.2, 0]);
  expect(session.real('load')).toBe(4);
});

const cases = {
  Dahlquist: () => component([1], ([x]) => [-x!]),
  VanDerPol: () => component([2, 0], ([x, v]) => [v!, (1 - x! * x!) * v! - x!]),
  BouncingBall: () =>
    component(
      [1, 0],
      ([, v]) => [v!, -9.81],
      (x) => {
        if (x[0]! <= 0 && x[1]! < 0) {
          x[0] = Number.MIN_VALUE;
          x[1] = -x[1]! * 0.7;
        }
        return idle;
      }
    ),
  Stair: () =>
    component(
      [1],
      () => [],
      (x, t) => {
        if (t === x[0]) x[0] = x[0]! + 1;
        return { ...idle, nextEventTime: x[0]! };
      }
    ),
};
for (const key of Object.keys(cases) as (keyof typeof cases)[]) {
  it(
    'integrates ' + key + ' with held inputs against FMPy CVode and replays from the midpoint',
    () => {
      const data = reference[key],
        stair = key === 'Stair';
      const model = parseFmi2Description(
        declaration(stair ? [] : data.columns, false, stair, key === 'BouncingBall' ? 1 : 0),
        'ModelExchange'
      );
      const session = startFmi2ModelExchange(model, cases[key](), { maxStep: 0.005 });
      const rows = data.ModelExchange;
      let worst = 0;
      const sample = (i: number) => {
        if (i > 0) session.advance(data.stepSize);
        const row = data.columns.map((name) => Number(session.read(name)));
        row.forEach((v, j) => {
          worst = Math.max(worst, Math.abs(rows[i]![j]! - v));
        });
        return row;
      };
      const mid = (rows.length - 1) / 2;
      for (let i = 0; i <= mid; i++) sample(i);
      const checkpoint = session.snapshot();
      const finish = () => Array.from({ length: mid }, (_, i) => sample(i + mid + 1));
      const a = finish();
      session.restore(checkpoint);
      expect(finish()).toEqual(a);
      expect(worst).toBeLessThan(1e-8);
      expect(session.time).toBe(2);
    }
  );
}

it('limits internal attempts and restores a scheduled event when a trial crosses it', () => {
  const model = parseFmi2Description(declaration([], false, true), 'ModelExchange');
  const s = startFmi2ModelExchange(model, cases.Stair(), { maxStep: 0.5, maxSubsteps: 2 });
  expect(() => s.advance(1.5)).toThrow('step limit');
  expect([s.time, s.read('counter')]).toEqual([0, 1]);
  s.advance(0.75);
  s.advance(0.45);
  expect(s.read('counter')).toBe(2);
});

it('handles integrator events, discrete iteration failure and termination at the reported boundary', () => {
  const model = parseFmi2Description(declaration(['x'], false, false, 0, true), 'ModelExchange');
  let loop = false,
    stop = false;
  const unit = component(
    [1],
    () => [1],
    () => ({ ...idle, newDiscreteStatesNeeded: loop, terminateSimulation: stop })
  );
  expect(() => startFmi2ModelExchange(model, unit, { maxStep: 0.05 })).toThrow(
    'completedIntegratorStep'
  );
  unit.completedIntegratorStep = (locked) => ({
    enterEventMode: !locked,
    terminateSimulation: false,
  });
  const s = startFmi2ModelExchange(model, unit, { maxStep: 0.05, maxEventIterations: 2 });
  loop = true;
  expect(() => s.advance(0.1)).toThrow('iteration limit');
  loop = false;
  stop = true;
  expect(() => s.advance(0.1)).toThrow('terminated during');
  expect([s.time, s.real('x')]).toEqual([0, 1]);
  expect(s.advance(0.05).terminateSimulation).toBe(true);
  expect(s.ended).toBe(true);
  expect(() => s.advance(0.05)).toThrow('termination');
});

function exchangeDescriptor(derivative = '15') {
  return xml(
    'fmiModelDescription',
    { fmiVersion: '3.0', modelName: 'Decay', instantiationToken: 'sample' },
    [
      xml('ModelExchange', {
        modelIdentifier: 'Decay',
        canGetAndSetFMUState: 'true',
        canSerializeFMUState: 'true',
      }),
      xml('ModelVariables', {}, [
        xml('Float64', { name: 'der(x)', valueReference: '3', derivative }),
        xml('Float64', { name: 'x', valueReference: '15', causality: 'output' }),
      ]),
      xml('ModelStructure', {}, [
        xml('ContinuousStateDerivative', { valueReference: '3' }),
        xml('EventIndicator', { valueReference: '15' }),
      ]),
    ]
  );
}
it('uses FMI 3 value references for model exchange, including reusable derivative views', () => {
  expect(() => parseFmi3ModelExchangeDescription(exchangeDescriptor('2'))).toThrow('derivative');
  const model = parseFmi3ModelExchangeDescription(exchangeDescriptor());
  expect(model.continuousStates).toEqual(['x']);
  expect(model.eventIndicators).toBe(1);
  let x = 1;
  const scratch = new Float64Array(1);
  const scalar = (v: number) => {
    scratch[0] = v;
    return scratch;
  };
  const ok = () => 'ok' as const;
  const host: Fmi3ModelExchange = {
    enterInitializationMode: ok,
    exitInitializationMode: ok,
    terminate: ok,
    reset: ok,
    enterEventMode: ok,
    enterContinuousTimeMode: ok,
    updateDiscreteStates: () => ({ ...idle, nextEventTimeDefined: false, nextEventTime: 0 }),
    getContinuousStates: () => scalar(x),
    getContinuousStateDerivatives: () => scalar(-x),
    getEventIndicators: () => scalar(x),
    setTime: ok,
    setContinuousStates(v) {
      x = v[0]!;
      return 'ok';
    },
    getFloat64: () => scalar(x),
    setFloat64: ok,
    getFmuState: () => new Uint8Array(Float64Array.of(x).buffer),
    setFmuState(b) {
      x = new Float64Array(b.buffer)[0]!;
      return 'ok';
    },
  };
  const run = startFmi3ModelExchange(model, host, { maxStep: 0.005 });
  const state = run.snapshot();
  const expected = reference.Dahlquist;
  for (let i = 1; i < expected.ModelExchange.length; i++) {
    run.advance(expected.stepSize);
    expect(Math.abs(run.real('x') - expected.ModelExchange[i]![0]!)).toBeLessThan(2e-10);
  }
  run.restore(state);
  expect(run.real('x')).toBe(1);
  host.getEventIndicators = () => Float64Array.of(NaN);
  expect(() => run.advance(0.01)).toThrow('indicator');
  expect([run.time, run.real('x')]).toEqual([0, 1]);
  host.updateDiscreteStates = () => ({ ...idle, nextEventTimeDefined: true });
  expect(() => startFmi3ModelExchange(model, host, { maxStep: 1 })).toThrow('next FMI event time');
});
