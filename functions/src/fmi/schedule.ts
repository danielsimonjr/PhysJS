import {
  children,
  element,
  field,
  configureLayout,
  parseFmi3,
  type FmiXmlNode,
  type Fmi3Description,
} from './description';
import {
  type Fmi3Component,
  type Fmi3Values,
  type Fmi3Value,
  type Fmi3Status,
  status,
  readValue,
  readArrayValue,
} from './instance';
import { sessionAccess, type Fmi3Checkpoint, type Fmi3Experiment } from './session';

const kinds = ['constant', 'fixed', 'tunable', 'changing', 'countdown', 'triggered'] as const;
export interface Fmi3Clock {
  readonly name: string;
  readonly reference: number;
  readonly causality: 'input' | 'output';
  readonly priority: number;
  readonly kind: (typeof kinds)[number];
  readonly period?: number;
  readonly shift: number;
  /** Exact periodic grid when the XML declares counters. */
  readonly grid?: { readonly period: bigint; readonly shift: bigint; readonly resolution: bigint };
}
export interface Fmi3ScheduleDescription extends Fmi3Description {
  readonly mode: 'ScheduledExecution';
  readonly clocks: readonly Fmi3Clock[];
}

function seconds(s: string) {
  const n = Number(s);
  if (!s.trim() || !Number.isFinite(n) || n < 0) throw new RangeError('invalid FMI clock time');
  return n;
}
function counter(s: string) {
  if (!/^\d+$/.test(s) || BigInt(s) > 0xffffffffffffffffn)
    throw new RangeError('invalid FMI clock counter');
  return BigInt(s);
}

export function parseFmi3ScheduledExecutionDescription(root: FmiXmlNode): Fmi3ScheduleDescription {
  const model = parseFmi3(root, 'ScheduledExecution');
  const clocks: Fmi3Clock[] = [];
  const clockTypes = new Map<string, FmiXmlNode>();
  for (const table of children(root, 'TypeDefinitions'))
    for (const node of children(table, 'ClockType')) {
      const key = field(node, 'name');
      if (clockTypes.has(key)) throw new TypeError('duplicate clock type ' + key);
      clockTypes.set(key, node);
    }
  const variables = children(element(root, 'ModelVariables'));
  for (const [i, v] of model.variables.entries()) {
    if (v.type !== 'Clock') continue;
    const xml = variables[i]!;
    const declared = xml.getAttribute?.('declaredType');
    const base = declared == null ? undefined : clockTypes.get(declared);
    if (declared != null && !base) throw new TypeError('unknown clock type ' + declared);
    const attr = (name: string) => xml.getAttribute?.(name) ?? base?.getAttribute?.(name);
    const kind = attr('intervalVariability') as Fmi3Clock['kind'];
    const { name, reference, causality } = v;
    if (
      !kinds.includes(kind) ||
      !(causality === 'input' || (causality === 'output' && kind === 'triggered'))
    )
      throw new TypeError('invalid scheduled FMI clock ' + name);
    if ((causality === 'input') !== (attr('priority') != null))
      throw new TypeError('expected priority on scheduled inputs only');
    const priority = Number(counter(attr('priority') ?? '0'));
    if (priority > 0xffffffff) throw new RangeError('invalid FMI clock priority');
    const periodic = kind === 'constant' || kind === 'fixed' || kind === 'tunable';
    const decimal = attr('intervalDecimal'),
      shift = attr('shiftDecimal');
    const ticks = attr('intervalCounter'),
      resolution = attr('resolution'),
      offset = attr('shiftCounter');
    if (!periodic && [resolution, ticks, offset, decimal, shift].some((x) => x != null))
      throw new TypeError('unexpected interval or shift for ' + name);
    if (shift != null && decimal == null)
      throw new TypeError('shiftDecimal requires intervalDecimal');
    if (decimal != null && seconds(decimal) === 0)
      throw new RangeError('invalid periodic interval');
    if (shift != null) seconds(shift);
    let grid;
    if (ticks != null || offset != null) {
      if (
        ticks == null ||
        resolution == null ||
        !counter(resolution) ||
        !['1', 'true'].includes(attr('supportsFraction') ?? '')
      )
        throw new TypeError('missing FMI clock grid');
      grid = Object.freeze({
        period: counter(ticks),
        shift: counter(offset ?? '0'),
        resolution: counter(resolution),
      });
    }
    const period = grid
      ? Number(grid.period) / Number(grid.resolution)
      : decimal == null
        ? undefined
        : seconds(decimal);
    const delay = grid ? Number(grid.shift) / Number(grid.resolution) : seconds(shift ?? '0');
    if ((kind === 'constant' && period === undefined) || period === 0)
      throw new RangeError('invalid periodic clock ' + name);
    clocks.push(
      Object.freeze({
        name,
        reference,
        causality,
        priority,
        kind,
        shift: delay,
        ...(period !== undefined && { period }),
        ...(grid && { grid }),
      })
    );
  }
  if (!clocks.some((c) => c.causality === 'input'))
    throw new TypeError('expected a scheduled FMI input clock');
  return Object.freeze({
    ...model,
    mode: 'ScheduledExecution' as const,
    clocks: Object.freeze(clocks),
  });
}

export interface Fmi3Interval {
  readonly qualifier: 'unknown' | 'unchanged' | 'changed';
  readonly interval: number;
}

/** A serial host forwards clockUpdate from inside activateModelPartition. */
export interface Fmi3ScheduledExecution extends Fmi3Component {
  activateModelPartition(reference: number, time: number, clockUpdate: () => void): Fmi3Status;
  getClock?(references: Uint32Array): readonly boolean[];
  getIntervalDecimal?(reference: number): Fmi3Interval;
  getShiftDecimal?(reference: number): number;
  setIntervalDecimal?(reference: number, period: number): Fmi3Status;
}

export interface Fmi3ScheduleSettings extends Fmi3Experiment {
  /** Variables sampled after every completed partition. */
  readonly observe?: readonly string[];
  /** Limit on partition calls in one runUntil. */
  readonly maxActivations?: number;
  /** Initial intervals of externally tunable or fixed periodic clocks. */
  readonly intervals?: Readonly<Record<string, number>>;
}
export interface Fmi3Trigger {
  readonly clock: string;
  readonly time: number;
  readonly inputs?: Fmi3Values;
}
export interface Fmi3Activation {
  readonly time: number;
  readonly clock: string;
  readonly outputs: readonly string[];
  readonly values: Fmi3Values;
}

interface Slot {
  clock: Fmi3Clock;
  next: number;
  last: number;
  ticks: number;
  anchor?: number;
  shift: number;
  period: number;
}

function period(h: number) {
  if (!Number.isFinite(h) || h <= 0) throw new RangeError('expected a positive clock interval');
  return h;
}
function later(t: number, h: number) {
  if (!(h >= 0) || !Number.isFinite(t + h) || (h > 0 && t + h <= t))
    throw new RangeError('invalid clock delay');
  return t + h;
}

function periodicTime(s: Slot, start: number) {
  if (s.anchor !== undefined) return later(s.anchor, s.ticks * s.period);
  const grid = s.clock.grid;
  const dt =
    grid && s.period === s.clock.period
      ? Number(grid.shift + BigInt(s.ticks) * grid.period) / Number(grid.resolution)
      : s.shift + s.ticks * s.period;
  return later(start, dt);
}

/** Run one synchronous scheduled-execution FMU, ordering equal-time tasks by
 * ascending priority and XML position. Communication times are absolute. */
export function startFmi3ScheduledExecution(
  model: Fmi3ScheduleDescription,
  unit: Fmi3ScheduledExecution,
  settings: Fmi3ScheduleSettings = {}
) {
  if (model.mode !== 'ScheduledExecution') throw new TypeError('expected scheduled execution');
  const description = configureLayout(model, settings.structuralParameters);
  const { startTime, stopTime, variable, puts, initialize } = sessionAccess(
    description,
    unit,
    settings
  );
  const { maxActivations = 100000 } = settings;
  if (!Number.isSafeInteger(maxActivations) || maxActivations < 1)
    throw new RangeError('invalid clock activation limit');
  const input = description.clocks.filter((c) => c.causality === 'input');
  const output = description.clocks.filter((c) => c.causality === 'output');
  const observed = (settings.observe ?? []).map(variable);
  if (observed.some((v) => v.type === 'Clock'))
    throw new TypeError('observe ticking clocks through activation outputs');
  if (output.length && !unit.getClock) throw new TypeError('missing FMI getClock');
  const requested = new Map(Object.entries(settings.intervals ?? {}));
  for (const [name, h] of requested) {
    const clock = input.find((c) => c.name === name);
    if (
      !clock ||
      !['fixed', 'tunable'].includes(clock.kind) ||
      clock.period === undefined ||
      !unit.setIntervalDecimal
    )
      throw new TypeError('expected externally specified FMI clock ' + name);
    period(h);
  }
  let slots: Slot[] = input.map((clock) => ({
    clock,
    next: Infinity,
    last: -Infinity,
    ticks: 0,
    period: 0,
    shift: clock.shift,
  }));
  let time = startTime,
    steps = 0,
    started = false,
    busy = false,
    broken = false,
    terminated = false;
  const canRestore = description.serializedState && !!unit.getFmuState && !!unit.setFmuState;
  const history = new WeakMap<
    Fmi3Checkpoint,
    { bytes: Uint8Array; slots: Slot[]; started: boolean }
  >();
  const copy = (slots: Slot[]) => slots.map((s) => ({ ...s }));
  function check() {
    if (busy || terminated || broken) throw new Error('FMI scheduler unavailable');
  }
  function snapshot(): Fmi3Checkpoint {
    check();
    if (!canRestore) throw new Error('FMU does not support serialized state');
    const key = Object.freeze({ time, steps });
    history.set(key, { slots: copy(slots), bytes: new Uint8Array(unit.getFmuState!()), started });
    return key;
  }
  function restore(key: Fmi3Checkpoint) {
    check();
    const saved = history.get(key);
    if (!saved) throw new Error('checkpoint belongs to a different FMI instance');
    broken = true;
    status(unit.setFmuState!(new Uint8Array(saved.bytes)), 'setFmuState');
    slots = copy(saved.slots);
    time = key.time;
    steps = key.steps;
    started = saved.started;
    broken = false;
  }
  function interval(s: Slot) {
    if (!unit.getIntervalDecimal) throw new TypeError('missing FMI interval getter');
    const info = unit.getIntervalDecimal(s.clock.reference);
    if (!['changed', 'unchanged', 'unknown'].includes(info.qualifier))
      throw new TypeError('invalid clock interval qualifier');
    return info;
  }
  function update(s: Slot, t: number) {
    const info = interval(s);
    if (info.qualifier === 'changed') {
      s.period = info.interval;
      s.next = later(t, s.period);
    } else if (s.clock.kind === 'changing') {
      if (info.qualifier !== 'unchanged' || !s.ticks) throw new Error('missing changing interval');
      s.next = later(t, s.period);
    } else if (info.qualifier === 'unknown') s.next = Infinity;
  }
  initialize(() => {
    for (const s of slots) {
      const c = s.clock;
      if (c.kind === 'triggered') continue;
      if (c.kind === 'countdown' || c.kind === 'changing') {
        update(s, startTime);
        continue;
      }
      if (c.period === undefined) {
        const info = interval(s);
        if (info.qualifier !== 'changed' || !unit.getShiftDecimal)
          throw new Error('missing periodic clock timing');
        s.period = period(info.interval);
        s.shift = unit.getShiftDecimal(c.reference);
        if (!Number.isFinite(s.shift) || s.shift < 0) throw new RangeError('invalid clock shift');
      } else {
        s.period = requested.get(c.name) ?? c.period;
        if (requested.has(c.name))
          status(unit.setIntervalDecimal!(c.reference, s.period), 'setIntervalDecimal');
      }
      s.next = periodicTime(s, startTime);
    }
  });
  function runUntil(end: number, triggers: readonly Fmi3Trigger[] = []): Fmi3Activation[] {
    check();
    if (!Number.isFinite(end) || end < time || (stopTime !== undefined && end > stopTime))
      throw new RangeError('invalid scheduled end time');
    const queue = triggers.map((t) => {
      const index = input.findIndex((c) => c.name === t.clock && c.kind === 'triggered');
      if (
        index < 0 ||
        !Number.isFinite(t.time) ||
        t.time < time ||
        t.time > end ||
        (started && t.time === time)
      )
        throw new RangeError('invalid triggered clock or time');
      return { index, time: t.time, writes: puts(t.inputs ?? {}, 'input') };
    });
    queue.sort(
      (a, b) =>
        a.time - b.time || input[a.index]!.priority - input[b.index]!.priority || a.index - b.index
    );
    for (let i = 1; i < queue.length; i++)
      if (queue[i]!.time === queue[i - 1]!.time && queue[i]!.index === queue[i - 1]!.index)
        throw new RangeError('duplicate scheduled trigger');
    return transaction(() => {
      const trace: Fmi3Activation[] = [];
      let cursor = 0;

      for (;;) {
        const event = queue[cursor];
        let t = event?.time ?? Infinity,
          index = event?.index ?? -1;
        for (const [i, s] of slots.entries()) {
          if (s.next === Infinity) continue;
          const next = atBoundary(s.next, end) ? end : s.next;
          if (next > end) continue;
          if (index < 0 || (!atBoundary(next, t) && next < t)) {
            t = next;
            index = i;
          } else if (atBoundary(next, t)) {
            // Equal-time tasks share an instant even when a decimal clock rounds up by an ulp.
            t = Math.min(next, t);
            const other = slots[index]!.clock;
            if (
              s.clock.priority < other.priority ||
              (s.clock.priority === other.priority && i < index)
            )
              index = i;
          }
        }
        if (index < 0) break;
        if (trace.length >= maxActivations) throw new RangeError('clock activation limit exceeded');
        const s = slots[index]!,
          c = s.clock;
        if (trace.length && s.last < time && atBoundary(t, time)) t = time;
        if (!(t > s.last) || t < time)
          throw new RangeError('non-increasing partition activation time');
        if (c.kind === 'triggered') {
          for (const write of event!.writes) write();
          cursor++;
        }
        s.last = time = t;
        s.next = Infinity;
        s.ticks++;
        const outputs: string[] = [];
        let active = true;
        function updateClocks() {
          if (!active) throw new Error('asynchronous clock update');
          if (output.length) {
            const ticks = unit.getClock!(Uint32Array.from(output, (v) => v.reference));
            if (ticks.length !== output.length) throw new RangeError('invalid clock output length');
            ticks.forEach((on, i) => {
              if (on) outputs.push(output[i]!.name);
            });
          }
          for (const other of slots) if (other.clock.kind === 'countdown') update(other, t);
        }
        try {
          status(
            unit.activateModelPartition(c.reference, t, updateClocks),
            'activateModelPartition'
          );
        } finally {
          active = false;
        }
        if (c.kind === 'changing') update(s, t);
        if (c.kind === 'constant' || c.kind === 'fixed' || c.kind === 'tunable') {
          s.next = periodicTime(s, startTime);
          if (!(s.next > t)) throw new RangeError('period below clock resolution');
        }
        const values: Record<string, Fmi3Values[string]> = Object.create(null);
        for (const v of observed)
          values[v.name] = v.array ? readArrayValue(unit, v) : readValue(unit, v);
        trace.push({ time, clock: c.name, outputs, values });
        steps++;
      }
      started = true;
      time = end;
      return trace;
    });
  }
  function transaction<T>(run: () => T) {
    const old = canRestore ? snapshot() : undefined;
    busy = true;
    try {
      return run();
    } catch (err) {
      busy = false;
      if (old) restore(old);
      else broken = true;
      throw err;
    } finally {
      busy = false;
    }
  }
  /** Change an externally tunable interval after a completed partition.
   * The first tick retains its shift. Subsequent periods start at the last tick. */
  function setInterval(name: string, h: number) {
    check();
    const s = slots.find((slot) => slot.clock.name === name);
    if (
      !s ||
      s.clock.kind !== 'tunable' ||
      s.clock.period === undefined ||
      !unit.setIntervalDecimal
    )
      throw new TypeError('expected externally tunable clock ' + name);
    period(h);
    const next = s.ticks ? later(s.last, h) : s.next;
    if (started && next <= time) throw new RangeError('new interval would repeat a closed instant');
    transaction(() => {
      status(unit.setIntervalDecimal!(s.clock.reference, h), 'setIntervalDecimal');
      if (s.ticks) {
        s.anchor = s.last;
        s.ticks = 1;
      }
      s.period = h;
      s.next = next;
    });
  }
  return {
    description,
    runUntil,
    setInterval,
    canRestore,
    snapshot,
    restore,
    get time() {
      return time;
    },
    get steps() {
      return steps;
    },
    get ended() {
      return broken || terminated;
    },
    get nextTime() {
      return slots.reduce((t, s) => Math.min(t, s.next), Infinity);
    },
    read(name: string): Fmi3Value {
      check();
      return readValue(unit, variable(name));
    },
    readArray(name: string) {
      check();
      return readArrayValue(unit, variable(name));
    },
    terminate() {
      if (terminated) return;
      check();
      terminated = true;
      status(unit.terminate(), 'terminate');
    },
  };
}

function atBoundary(a: number, b: number) {
  return a === b || Math.abs(a - b) <= 2 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b));
}

export type Fmi3ScheduledSession = ReturnType<typeof startFmi3ScheduledExecution>;
