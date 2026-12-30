import { expect, it } from 'bun:test';
import {
  fmi3IntermediateReferences,
  parseFmi3Description,
  startFmi3,
  type Fmi3Instance,
  type Fmi3IntermediateBinding,
  type Fmi3IntermediatePoint,
  type Fmi3IntermediateUpdate,
  type Fmi3Session,
  type Fmi3Step,
  type FmiXmlNode,
} from '../src/index';
import trials from './fixtures/fmi3-intermediate.json';

function xml(
  nodeName: string,
  fields: Record<string, string>,
  childNodes: FmiXmlNode[] = []
): FmiXmlNode {
  return { nodeType: 1, nodeName, getAttribute: (k) => fields[k] ?? null, childNodes };
}

function model(flags: Record<string, string> = {}, variability = 'continuous') {
  const dim = xml('Dimension', { valueReference: '5' });
  return parseFmi3Description(
    xml(
      'fmiModelDescription',
      { modelName: 'control', instantiationToken: 'mid', fmiVersion: '3.0' },
      [
        xml('CoSimulation', {
          modelIdentifier: 'control',
          canGetAndSetFMUState: 'true',
          canSerializeFMUState: 'true',
          providesIntermediateUpdate: '1',
          canReturnEarlyAfterIntermediateUpdate: 'true',
          canHandleVariableCommunicationStepSize: 'true',
          ...flags,
        }),
        xml('ModelVariables', {}, [
          xml('Float64', {
            name: 'h',
            valueReference: '1',
            causality: 'output',
            intermediateUpdate: '1',
          }),
          xml('Float64', {
            name: 'v',
            valueReference: '3',
            causality: 'output',
            intermediateUpdate: 'true',
          }),
          xml('Float64', {
            name: 'u',
            valueReference: '4',
            causality: 'input',
            variability,
            intermediateUpdate: 'true',
          }),
          xml('UInt64', {
            name: 'width',
            valueReference: '5',
            causality: 'structuralParameter',
            variability: 'fixed',
            start: '2',
          }),
          xml(
            'Float32',
            { name: 'a', valueReference: '6', causality: 'input', intermediateUpdate: 'true' },
            [dim]
          ),
          xml(
            'Float32',
            { name: 'b', valueReference: '7', causality: 'output', intermediateUpdate: '1' },
            [dim]
          ),
          xml('Float32', { name: 'other', valueReference: '8', causality: 'input' }),
        ]),
      ]
    )
  );
}

const ok = () => 'ok' as const;
const full = (end: number, earlyReturn = false): Fmi3Step => ({
  lastSuccessfulTime: end,
  earlyReturn,
  eventHandlingNeeded: false,
  terminateSimulation: false,
});
const point = (
  time: number,
  edits: Partial<Fmi3IntermediatePoint> = {}
): Fmi3IntermediatePoint => ({
  time,
  getAllowed: true,
  setRequested: false,
  stepFinished: true,
  canReturnEarly: false,
  ...edits,
});
type Step = Fmi3IntermediateBinding['doStep'];
function control(doStep: Step, references: number[] = [1, 3, 4, 6, 7]) {
  const log: string[] = [];
  const unit: Fmi3Instance = {
    enterInitializationMode: ok,
    exitInitializationMode: ok,
    terminate: ok,
    reset: ok,
    enterConfigurationMode: ok,
    exitConfigurationMode: ok,
    setUint64: ok,
    getFmuState: () => new Uint8Array(),
    setFmuState: () => {
      log.push('restore');
      return 'ok';
    },
    intermediate: { references, doStep },
    doStep() {
      throw new Error('expected callback binding');
    },
    getFloat64(ref) {
      log.push('read ' + ref[0]);
      return Float64Array.of(ref[0]!);
    },
    setFloat64(ref, x) {
      log.push('write ' + ref[0] + ' ' + x[0]);
      return 'ok';
    },
    getFloat32(_, count) {
      log.push('vector ' + count);
      return new Float32Array(count!).fill(10);
    },
    setFloat32(_, x) {
      log.push('write ' + Array.from(x));
      return 'ok';
    },
  };
  return { unit, log };
}

it('registers the declared continuous variables only and requires an explicit callback binding', () => {
  const m = model();
  expect(fmi3IntermediateReferences(m, ['a', 'h', 'u'])).toEqual(Uint32Array.of(6, 1, 4));
  for (const names of [['u', 'u'], ['unknown'], ['width'], ['other']])
    expect(() => fmi3IntermediateReferences(m, names)).toThrow();
  expect(() => model({ providesIntermediateUpdate: 'false' })).toThrow();
  expect(() => model({ providesIntermediateUpdate: 'invalid' })).toThrow();
  expect(() => model({}, 'discrete')).toThrow();
  const update = () => {};
  for (const refs of [[1, 1], [2], [8]]) {
    const { unit } = control(() => full(0), refs);
    expect(() => startFmi3(m, unit, { intermediateUpdate: update })).toThrow();
  }
  const { unit } = control(() => full(0));
  expect(() => startFmi3(m, unit)).toThrow();
  expect(() =>
    startFmi3({ ...m, providesIntermediateUpdate: false }, unit, { intermediateUpdate: update })
  ).toThrow();
  const { intermediate: _, ...ordinary } = unit;
  expect(() => startFmi3(m, ordinary, { intermediateUpdate: update })).toThrow();
});

it('interpolates inputs after reads, supports a tentative retry and resolves vector dimensions', () => {
  let late!: Parameters<Step>[3];
  const { unit, log } = control((t, h, _, notify) => {
    late = notify;
    notify(point(0.8, { stepFinished: false }));
    notify(point(0.25, { setRequested: true }));
    notify(point(0.5, { setRequested: true, getAllowed: false }));
    return full(t + h);
  });
  const history: number[] = [];
  const session = startFmi3(model(), unit, {
    structuralParameters: { width: 3n },
    intermediateUpdate(s) {
      history.push(s.time);
      expect(s.outputs).toEqual(s.getAllowed ? { h: 1, v: 3, b: [10, 10, 10] } : {});
      if (s.setRequested) return { inputs: { u: 2 * s.time, a: Float32Array.of(1, 2, s.time) } };
      return undefined;
    },
  });
  session.advance(1);
  expect(history).toEqual([0.8, 0.25, 0.5]);
  expect(log).toEqual([
    'read 1',
    'read 3',
    'vector 3',
    'read 1',
    'read 3',
    'vector 3',
    'write 4 0.5',
    'write 1,2,0.25',
    'write 4 1',
    'write 1,2,0.5',
  ]);
  expect(() => late(point(1))).toThrow(/lifetime/);
});

it('honors a callback return request within the substep and advances the remainder', () => {
  const windows: number[][] = [];
  const { unit } = control((t, h, _, notify) => {
    windows.push([t, h]);
    const requested = notify(point(t + h / 4, { canReturnEarly: true }));
    return requested === undefined ? full(t + h) : full(requested, true);
  });
  const session = startFmi3(model(), unit, {
    earlyReturnAllowed: true,
    intermediateUpdate(s) {
      expect(s.canReturnEarly).toBe(true);
      if (s.time === 0.25) return { earlyReturnTime: 0.5 };
      return undefined;
    },
  });
  expect(session.advance(1).time).toBe(1);
  expect(windows).toEqual([
    [0, 1],
    [0.5, 0.5],
  ]);
});

it('validates the batch and flags before any intermediate assignment', () => {
  const cases: [Partial<Fmi3IntermediatePoint>, Fmi3IntermediateUpdate][] = [
    [{ setRequested: false }, () => ({ inputs: { u: 1 } })],
    [{}, () => ({ inputs: { u: 1, a: [2] } })],
    [{}, () => ({ inputs: { u: 1, h: 2 } })],
    [{}, () => ({ inputs: { other: 1 } })],
    [{}, () => ({ inputs: { a: [1, NaN] } })],
    [{}, () => ({ earlyReturnTime: 2, inputs: { u: 1 } })],
    [{ canReturnEarly: false }, () => ({ earlyReturnTime: 0.25 })],
    [{ getAllowed: 1 as unknown as boolean }, () => {}],
    [{}, (async () => {}) as unknown as Fmi3IntermediateUpdate],
  ];
  for (const [fields, intermediateUpdate] of cases) {
    const { unit, log } = control((_t, _h, _, notify) => {
      notify(point(0.25, { canReturnEarly: true, setRequested: true, ...fields }));
      return full(1);
    });
    const session = startFmi3(model(), unit, { earlyReturnAllowed: true, intermediateUpdate });
    expect(() => session.advance(1)).toThrow();
    expect(session.steps).toBe(0);
    expect(log.at(-1)).toBe('restore');
    expect(log.some((x) => x.startsWith('write'))).toBe(false);
  }
});

it('rejects time travel past finished steps and disallows recursive FMI calls', () => {
  for (const time of [-1, 0.49, 1.1, NaN, Infinity]) {
    const { unit } = control((_t, _h, _, notify) => {
      notify(point(0.5));
      notify(point(time));
      return full(1);
    });
    const session = startFmi3(model(), unit, { intermediateUpdate() {} });
    expect(() => session.advance(1)).toThrow(/time/);
  }
  let session: Fmi3Session,
    rejected = false;
  const { unit } = control((_t, _h, _, notify) => {
    notify(point(0.5));
    return full(1);
  });
  session = startFmi3(model(), unit, {
    intermediateUpdate() {
      expect(() => session.snapshot()).toThrow(/re-entered/);
      expect(() => session.terminate()).toThrow(/re-entered/);
      expect(() => session.real('h')).toThrow(/re-entered/);
      if (!rejected) {
        rejected = true;
        session.advance(1);
      }
    },
  });
  expect(() => session.advance(1)).toThrow(/re-entered/);
  expect(session.advance(1).steps).toBe(1);
});

it('matches native BouncingBall positions and velocities at every internal step, before impact resolution', () => {
  for (const trial of trials) {
    let h = 1,
      v = 0,
      i = 0;
    const { unit } = control(
      (t, dt, _, notify) => {
        for (let k = Math.round(t * 1000) + 1; k <= Math.round((t + dt) * 1000); k++) {
          h += 0.001 * v;
          v -= 0.001 * 9.81;
          notify(point(k * 0.001));
          if (h <= 0) {
            h = 0;
            v *= -0.7;
          }
        }
        return full(t + dt);
      },
      [1, 3]
    );
    unit.getFloat64 = (ref) => Float64Array.of(ref[0] === 1 ? h : v);
    const session = startFmi3(model(), unit, {
      intermediateUpdate(s) {
        const expected = trial.samples[i++]!;
        expect(s.time).toBeCloseTo(expected[0]!, 13);
        expect(s.outputs.h).toBeCloseTo(expected[1]!, 12);
        expect(s.outputs.v).toBeCloseTo(expected[2]!, 12);
      },
    });
    for (const end of trial.endpoints) {
      session.advance(trial.dt);
      expect(session.time).toBe(end[0]!);
      expect(session.real('h')).toBeCloseTo(end[1]!, 12);
      expect(session.real('v')).toBeCloseTo(end[2]!, 12);
    }
    expect(i).toBe(trial.samples.length);
  }
});
