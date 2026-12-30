import { expect, it } from 'bun:test';
import {
  addBody,
  createWorld,
  createWasmStepper,
  getLinearVelocity,
  parseFmi3Description,
  snapshot,
  startFmi3,
  step,
  stepFmiWorld,
  type Fmi3Instance,
  type Fmi3Step,
  type FmiXmlNode,
} from '../src/index';
import trials from './fixtures/fmi3-events.json';

function xml(
  nodeName: string,
  attrs: Record<string, string>,
  childNodes: FmiXmlNode[] = []
): FmiXmlNode {
  return { nodeName, nodeType: 1, getAttribute: (k) => attrs[k] ?? null, childNodes };
}
function description(flags: Record<string, string> = {}) {
  return parseFmi3Description(
    xml(
      'fmiModelDescription',
      { modelName: 'Control', instantiationToken: 'unit', fmiVersion: '3.0' },
      [
        xml('CoSimulation', {
          modelIdentifier: 'Control',
          hasEventMode: 'true',
          mightReturnEarlyFromDoStep: '1',
          canHandleVariableCommunicationStepSize: 'true',
          canGetAndSetFMUState: '1',
          canSerializeFMUState: '1',
          ...flags,
        }),
        xml('ModelVariables', {}, [
          xml('Float64', { name: 'force', valueReference: '1', causality: 'output' }),
          xml('Float64', {
            name: 'input',
            valueReference: '2',
            causality: 'input',
            variability: 'discrete',
          }),
        ]),
      ]
    )
  );
}
const ok = () => 'ok' as const;
function full(t: number, h: number): Fmi3Step {
  return {
    lastSuccessfulTime: t + h,
    earlyReturn: false,
    eventHandlingNeeded: false,
    terminateSimulation: false,
  };
}

// A periodic discrete controller. Force increases by the held input at each tick.
class Pulse implements Fmi3Instance {
  time = 0;
  ticks = 0;
  force = 0;
  gain = 1;
  period = 0.25;
  limit = Infinity;
  repeat = false;
  event = false;
  calls = 0;
  updates = 0;
  reset = ok;
  terminate = ok;
  enterInitializationMode = ok;
  exitInitializationMode() {
    this.event = true;
    return ok();
  }
  enterEventMode() {
    expect(this.event).toBe(false);
    this.event = true;
    return ok();
  }
  enterStepMode() {
    expect(this.event).toBe(true);
    this.event = false;
    return ok();
  }
  updateDiscreteStates() {
    expect(this.event).toBe(true);
    this.updates++;
    if (this.time >= (this.ticks + 1) * this.period - 1e-14) {
      this.ticks++;
      this.force += this.gain;
    }
    return {
      newDiscreteStatesNeeded: this.repeat,
      terminateSimulation: this.ticks >= this.limit,
      nextEventTimeDefined: this.period !== Infinity,
      nextEventTime: (this.ticks + 1) * this.period,
    };
  }
  getFloat64() {
    return Float64Array.of(this.force);
  }
  setFloat64(_r: Uint32Array, data: Float64Array) {
    expect(this.event).toBe(true);
    this.gain = data[0]!;
    return ok();
  }
  getFmuState() {
    return new Uint8Array(Float64Array.of(this.time, this.ticks, this.force, this.gain).buffer);
  }
  setFmuState(bytes: Uint8Array) {
    const v = new Float64Array(bytes.buffer);
    this.time = v[0]!;
    this.ticks = v[1]!;
    this.force = v[2]!;
    this.gain = v[3]!;
    this.event = false;
    return ok();
  }
  doStep(t: number, h: number, locked: boolean): Fmi3Step {
    expect(locked).toBe(false);
    expect(this.event).toBe(false);
    expect(t).toBeCloseTo(this.time, 12);
    expect(h).toBeGreaterThan(0);
    this.time = t + h;
    this.calls++;
    return full(t, h);
  }
}

const mode = { eventModeUsed: true, earlyReturnAllowed: true };

// Drive the importer with recorded branch decisions, not a reimplementation
// of the FMU's numerical method. The example also runs the actual components.
for (const trial of trials)
  it(
    'requests the native ' +
      trial.name +
      ' intervals, dt=' +
      trial.dt +
      ' events=' +
      trial.eventModeUsed +
      ' early=' +
      trial.earlyReturnAllowed,
    () => {
      const unit = new Pulse();
      const stair = trial.name === 'Stair';
      unit.period = stair ? 1 : Infinity;
      if (stair) unit.limit = 9;
      unit.doStep = (t, h, locked) => {
        expect(locked).toBe(false);
        const row = trial.calls[unit.calls++]!;
        expect(t).toBeCloseTo(row[0]!, 13);
        expect(t + h).toBeCloseTo(row[1]!, 13);
        unit.time = row[2]!;
        return {
          ...full(t, h),
          lastSuccessfulTime: unit.time,
          eventHandlingNeeded: !!row[3],
          earlyReturn: !!row[4],
        };
      };
      const session = startFmi3(description(), unit, trial);
      const checkpoint = session.snapshot();
      for (let i = 0; i < 2; i++) {
        if (i) session.restore(checkpoint);
        unit.calls = 0;
        unit.updates = 0;
        for (const [time, counter] of trial.samples) {
          expect(session.advance(trial.dt).time).toBeCloseTo(time!, 13);
          if (stair) expect(1 + unit.ticks).toBe(counter!);
        }
        expect(session.ended).toBe(stair);
        expect(unit.calls).toBe(trial.calls.length);
        expect(unit.updates).toBe(trial.calls.filter((row) => row[3]).length);
      }
    }
  );

it('accepts a same-instant event, settles repeated updates and keeps one outer step', () => {
  const unit = new Pulse();
  unit.period = Infinity;
  const update = unit.updateDiscreteStates.bind(unit);
  unit.updateDiscreteStates = () => ({
    ...update(),
    newDiscreteStatesNeeded: unit.updates % 2 === 1,
  });
  unit.doStep = (t, h) =>
    ++unit.calls === 1
      ? { ...full(t, 0), earlyReturn: true, eventHandlingNeeded: true }
      : full(t, h);
  const session = startFmi3(description(), unit, mode);
  expect(session.advance(1)).toEqual({ time: 1, steps: 1, terminateSimulation: false });
  expect(unit.calls).toBe(2);
  expect(unit.updates).toBe(4);
});

it('handles scheduled times near a rounded endpoint on a fixed communication grid', () => {
  const unit = new Pulse();
  unit.period = 0.3;
  const s = startFmi3(description({ canHandleVariableCommunicationStepSize: '0' }), unit, mode);
  for (let i = 0; i < 9; i++) s.advance(0.1);
  expect(unit.ticks).toBe(3);
  expect(unit.calls).toBe(9);
  const offGrid = startFmi3(
    description({ canHandleVariableCommunicationStepSize: '0' }),
    new Pulse(),
    mode
  );
  expect(() => offGrid.advance(0.3)).toThrow('fixed');
  expect(offGrid.steps).toBe(0);
});

it('rejects unsupported flags and invalid iteration limits before touching the instance', () => {
  const unit = new Pulse();
  expect(description().mightReturnEarlyFromDoStep).toBe(true);
  expect(() => description({ hasEventMode: 'yes' })).toThrow('hasEventMode');
  expect(() => startFmi3(description({ hasEventMode: '0' }), unit, mode)).toThrow('event mode');
  for (const cap of [0, -1, 1.5, Infinity]) {
    expect(() => startFmi3(description(), unit, { ...mode, maxEventIterations: cap })).toThrow(
      'settings'
    );
    expect(() => startFmi3(description(), unit, { ...mode, maxSubsteps: cap })).toThrow('settings');
  }
  expect(unit.updates).toBe(0);
});

it('rejects invalid, stalled and unnegotiated early returns and events', () => {
  const unit = new Pulse();
  const s = startFmi3(description(), unit, { ...mode, maxSubsteps: 3 });
  for (const x of [NaN, Infinity, 0.26, -0.1, 0]) {
    unit.doStep = (t) => ({ ...full(t, x), earlyReturn: true });
    expect(() => s.advance(1)).toThrow(x === 0 ? 'step limit' : 'early return time');
    expect(s.time).toBe(0);
  }
  for (const events of [false, true]) {
    const u = new Pulse();
    u.doStep = (t, h) => ({ ...full(t, h), earlyReturn: events, eventHandlingNeeded: !events });
    const one = startFmi3(description(), u, { eventModeUsed: events, earlyReturnAllowed: !events });
    expect(() => one.advance(0.25)).toThrow('unexpected');
  }
});

it('rolls back event times and outputs on partial termination, bad schedules and iteration limits', () => {
  const unit = new Pulse();
  const s = startFmi3(description(), unit, { ...mode, maxEventIterations: 2 });
  s.advance(0.2);
  unit.limit = 2;
  expect(() => s.advance(0.5)).toThrow('terminated');
  unit.limit = Infinity;
  unit.repeat = true;
  expect(() => s.advance(0.5)).toThrow('iteration limit');
  unit.repeat = false;
  const update = unit.updateDiscreteStates.bind(unit);
  for (const time of [0.25, NaN, Infinity]) {
    unit.updateDiscreteStates = () => ({ ...update(), nextEventTime: time });
    expect(() => s.advance(0.5)).toThrow('event time');
  }
  unit.updateDiscreteStates = update;
  expect(s.real('force')).toBe(0);
  expect(s.time).toBe(0.2);
  s.advance(0.5);
  expect(s.real('force')).toBe(2);
});

it('holds inputs through internal events and restores rejected coupled steps on all backends', () => {
  for (const advance of [step, createWasmStepper({ simd: 'off' }), createWasmStepper()]) {
    const unit = new Pulse();
    const session = startFmi3(description(), unit, mode);
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const body = addBody(world, { type: 'dynamic', mass: 2 });
    const links = [{ session, inputs: { input: 3 }, bodies: [{ body, force: ['force', null] }] }];
    const before = snapshot(world);
    expect(() =>
      stepFmiWorld(world, 0.5, links, () => {
        throw Error('rejected');
      })
    ).toThrow('rejected');
    expect(snapshot(world)).toEqual(before);
    expect(session.steps).toBe(0);
    expect(unit.gain).toBe(1);
    expect(unit.ticks).toBe(0);
    stepFmiWorld(world, 0.5, links, advance);
    expect(getLinearVelocity(world, body)[0]).toBeCloseTo(1.5, 12);
    expect(session.real('force')).toBe(6);
    expect(session.steps).toBe(1);
    expect(unit.ticks).toBe(2);
  }
});
