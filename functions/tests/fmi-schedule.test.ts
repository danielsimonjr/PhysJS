import { expect, it } from 'bun:test';
import {
  parseFmi3ScheduledExecutionDescription,
  startFmi3ScheduledExecution,
  type Fmi3ScheduledExecution,
  type FmiXmlNode,
  type Fmi3Interval,
} from '../src/index';
import records from './fixtures/fmi3-clock-schedule.json';

function xml(
  nodeName: string,
  attrs: Record<string, string> = {},
  childNodes: FmiXmlNode[] = []
): FmiXmlNode {
  return { nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null };
}
function clock(id: number, kind: string, attrs: Record<string, string> = {}) {
  return xml('Clock', {
    name: 'c' + id,
    causality: 'input',
    valueReference: String(id),
    intervalVariability: kind,
    ...(attrs.causality === 'output' ? {} : { priority: '0' }),
    ...attrs,
  });
}
function model(clocks: FmiXmlNode[], serialize = true) {
  return parseFmi3ScheduledExecutionDescription(
    xml(
      'fmiModelDescription',
      { fmiVersion: '3.0', modelName: 'Timing', instantiationToken: 'test' },
      [
        xml('ScheduledExecution', {
          modelIdentifier: 'Timing',
          canGetAndSetFMUState: String(serialize),
          canSerializeFMUState: String(serialize),
        }),
        xml('ModelVariables', {}, [
          ...clocks,
          ...Array.from({ length: 7 }, (_, i) =>
            xml('Int32', {
              name: 'v' + i,
              causality: i === 5 ? 'input' : 'output',
              valueReference: String(i + 2001),
            })
          ),
        ]),
      ]
    )
  );
}
const inputs = [
  clock(1002, 'triggered', { priority: '1' }),
  clock(1003, 'countdown', { priority: '2' }),
  clock(1001, 'constant', { priority: '0', intervalDecimal: '1' }),
  clock(1005, 'triggered', { causality: 'output' }),
];
const observe = ['v0', 'v1', 'v2', 'v3', 'v4', 'v6'];
const ok = () => 'ok' as const;
class Timer implements Fmi3ScheduledExecution {
  data = new Int32Array(9);
  active = false;
  fault = Infinity;
  enterInitializationMode = ok;
  exitInitializationMode = ok;
  reset = ok;
  terminate = ok;
  setFloat64 = ok;
  getFloat64() {
    return new Float64Array();
  }
  getInt32(ref: Uint32Array) {
    return Int32Array.of(this.data[ref[0]! - 2001]!);
  }
  setInt32(ref: Uint32Array, v: Int32Array) {
    this.data[ref[0]! - 2001] = v[0]!;
    return ok();
  }
  getFmuState() {
    return new Uint8Array(this.data.buffer);
  }
  setFmuState(bytes: Uint8Array) {
    this.data.set(new Int32Array(bytes.buffer));
    return ok();
  }
  getIntervalDecimal(_ref: number): Fmi3Interval {
    const flag = this.data[7];
    if (flag === 2) this.data[7] = 1;
    return {
      qualifier: flag === 2 ? 'changed' : flag === 1 ? 'unchanged' : 'unknown',
      interval: 0,
    };
  }
  getClock() {
    if (!this.active) throw new Error('clock read outside update');
    const on = this.data[8] === 1;
    this.data[8] = 0;
    return [on];
  }
  activateModelPartition(ref: number, time: number, notify: () => void) {
    const a = this.data;
    a[ref - 1001] = a[ref - 1001]! + 1;
    a[3] = a[3]! + 1;
    if (time === this.fault) throw new Error('timer failure');
    if (ref === 1001 && time === 4) a[7] = 2;
    if (ref === 1002) {
      a[4] = a[4]! + a[5]!;
      a[5] = 0;
    }
    if (ref === 1003) a[6] = 1000;
    a[8] = +(a[3]! % 5 === 0);
    if (a[7] === 2 || a[8]) {
      this.active = true;
      try {
        notify();
      } finally {
        this.active = false;
      }
    }
    return ok();
  }
}

it('matches four reference schedules including simultaneous triggers, countdowns and output pulses', () => {
  const desc = model(inputs);
  let total = 0,
    output = 0;
  for (const record of records) {
    const session = startFmi3ScheduledExecution(desc, new Timer(), { observe });
    const events = record.triggers
      .map((time) => ({ time, clock: 'c1002', inputs: { v5: time * 16 + 1 } }))
      .reverse();
    const first = session.runUntil(
      3,
      events.filter((e) => e.time <= 3)
    );
    const key = session.snapshot();
    const tail = () =>
      session.runUntil(
        9.75,
        events.filter((e) => e.time > 3)
      );
    const last = tail();
    session.restore(key);
    expect(tail()).toEqual(last);
    const rows = [...first, ...last].map((e) => [
      e.time,
      Number(e.clock.slice(1)),
      +e.outputs.includes('c1005'),
      ...observe.map((x) => e.values[x]),
    ]);
    expect(rows).toEqual(record.rows);
    expect(session.steps).toBe(rows.length);
    expect(session.nextTime).toBe(10);
    expect(session.read('v6')).toBe(1000);
    total += rows.length;
    output += rows.filter((r) => r[2]).length;
  }
  expect({ total, output }).toEqual({ total: 66, output: 12 });
});

it('orders a shifted fractional clock and a decimal clock at a shared boundary without accumulated drift', () => {
  const desc = model([
    clock(1001, 'constant', { priority: '3', intervalDecimal: '0.1' }),
    clock(1002, 'fixed', {
      priority: '1',
      resolution: '10',
      intervalCounter: '2',
      shiftCounter: '1',
      supportsFraction: 'true',
    }),
  ]);
  const s = startFmi3ScheduledExecution(desc, new Timer());
  const first = s.runUntil(0.3);
  expect(first.map((e) => [e.clock, e.time])).toEqual([
    ['c1001', 0],
    ['c1002', 0.1],
    ['c1001', 0.1],
    ['c1001', 0.2],
    ['c1002', 0.3],
    ['c1001', 0.3],
  ]);
  expect(s.runUntil(0.3)).toEqual([]);
  s.runUntil(100);
  expect(s.steps).toBe(1501);
  expect(s.nextTime).toBeCloseTo(100.1, 12);
});

it('reads changing intervals after activation and reschedules or keeps an existing countdown only on notification', () => {
  class Changing extends Timer {
    calls = 0;
    armed = false;
    override getIntervalDecimal(ref: number): Fmi3Interval {
      if (ref === 1003) {
        const fire = this.armed;
        this.armed = false;
        return {
          qualifier: fire ? 'changed' : this.calls === 0 ? 'unknown' : 'unchanged',
          interval: this.calls === 2 ? 1 : 0.375,
        };
      }
      this.calls++;
      return {
        qualifier: this.calls === 3 ? 'unchanged' : 'changed',
        interval: this.calls === 1 ? 0.125 : 0.25,
      };
    }
    override activateModelPartition(ref: number, _time: number, notify: () => void) {
      if (ref === 1001 && this.calls <= 3) {
        this.armed = this.calls <= 2;
        notify();
      }
      return ok();
    }
  }
  const clocked = startFmi3ScheduledExecution(
    model([clock(1003, 'countdown'), clock(1001, 'changing')]),
    new Changing()
  );
  const trace = clocked.runUntil(1.25);
  expect(trace.map((e) => [e.clock, e.time])).toEqual([
    ['c1001', 0.125],
    ['c1001', 0.375],
    ['c1001', 0.625],
    ['c1001', 0.875],
    ['c1001', 1.125],
  ]);
  expect(clocked.runUntil(1.375).map((e) => e.clock)).toEqual(['c1003', 'c1001']);
});

it('checks the whole trigger batch before executing and restores timers and component state after failed activations', () => {
  const unit = new Timer();
  const s = startFmi3ScheduledExecution(model(inputs), unit, { stopTime: 10, maxActivations: 7 });
  const trigger = { clock: 'c1002', time: 2 };
  for (const invalid of [
    [trigger, trigger],
    [{ ...trigger, inputs: { v5: 1.5 } }],
    [{ ...trigger, time: -1 }],
    [{ ...trigger, clock: 'c1001' }],
  ]) {
    expect(() => s.runUntil(5, invalid)).toThrow();
    expect(s.steps).toBe(0);
  }
  const first = s.snapshot();
  unit.fault = 5;
  expect(() => s.runUntil(6)).toThrow('timer failure');
  expect(s.read('v3')).toBe(0);
  expect(s.time).toBe(0);
  expect(s.nextTime).toBe(0);
  unit.fault = Infinity;
  expect(() => s.runUntil(9)).toThrow('limit');
  expect(s.runUntil(3)).toHaveLength(4);
  expect(() => s.runUntil(3, [trigger])).toThrow();
  expect(() => s.runUntil(11)).toThrow();
  expect(() => s.runUntil(2)).toThrow();
  expect(() =>
    s.restore(startFmi3ScheduledExecution(model(inputs), new Timer()).snapshot())
  ).toThrow('different');
  s.restore(first);
  expect(s.runUntil(0)).toHaveLength(1);
  s.terminate();
  expect(() => s.runUntil(3)).toThrow();
});

it('obtains the period and shift in initialization mode and accepts an explicit tunable period', () => {
  class Adjustable extends Timer {
    h = 0;
    override getIntervalDecimal(): Fmi3Interval {
      return { qualifier: 'changed', interval: 0.5 };
    }
    getShiftDecimal() {
      return 0.25;
    }
    setIntervalDecimal(_ref: number, h: number) {
      this.h = h;
      return ok();
    }
  }
  const unit = new Adjustable();
  const s = startFmi3ScheduledExecution(
    model([clock(1001, 'fixed'), clock(1002, 'tunable', { intervalDecimal: '0.1' })]),
    unit,
    { startTime: 3, intervals: { c1002: 0.5 } }
  );
  expect(unit.h).toBe(0.5);
  expect(() => s.setInterval('c1001', 1)).toThrow('tunable');
  expect(s.runUntil(4).map((v) => v.time)).toEqual([3, 3.25, 3.5, 3.75, 4]);
  s.setInterval('c1002', 0.125);
  expect(s.runUntil(4.3125).map((v) => v.time)).toEqual([4.125, 4.25, 4.25]);
  expect(() => s.setInterval('c1002', 0.01)).toThrow('closed');
  expect(unit.h).toBe(0.125);
  s.setInterval('c1002', 0.5);
  expect(s.runUntil(4.75).map((v) => v.time)).toEqual([4.75, 4.75]);
});

it('rejects unsupported clocks, ill-formed time grids and repeated zero-time activations', () => {
  for (const c of [
    clock(1001, 'triggered', { causality: 'local' }),
    clock(1001, 'constant'),
    clock(1001, 'constant', { resolution: '0', intervalCounter: '1' }),
    clock(1001, 'changing', { shiftDecimal: '1' }),
    clock(1001, 'bad'),
    clock(1001, 'fixed', { intervalDecimal: '-1' }),
    clock(1001, 'constant', { intervalDecimal: '1', shiftDecimal: '-1' }),
    clock(1001, 'triggered', { causality: 'output', priority: '2' }),
    xml('Clock', {
      name: 'missing',
      valueReference: '1001',
      causality: 'input',
      intervalVariability: 'triggered',
    }),
  ])
    expect(() => model([c])).toThrow();
  const unit = new Timer();
  unit.getIntervalDecimal = () => ({ qualifier: 'changed', interval: 0 });
  const s = startFmi3ScheduledExecution(model([clock(1001, 'changing')], false), unit);
  expect(() => s.runUntil(0)).toThrow('non-increasing');
  expect(s.ended).toBe(true);
  expect(() => s.runUntil(1)).toThrow('unavailable');
});

it('permits delayed first activation after several periods and coalesces decimal ticks in the interior', () => {
  const s = startFmi3ScheduledExecution(
    model([
      clock(1002, 'constant', { priority: '1', intervalDecimal: '0.1' }),
      clock(1001, 'constant', { priority: '0', intervalDecimal: '0.1', shiftDecimal: '0.3' }),
    ]),
    new Timer()
  );
  expect(
    s
      .runUntil(0.35)
      .slice(-2)
      .map((e) => [e.time, e.clock])
  ).toEqual([
    [0.3, 'c1001'],
    [0.3, 'c1002'],
  ]);
});
