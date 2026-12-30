import type { Fmi3Description, Fmi3Variable } from './description';
import {
  readValue,
  setter,
  status,
  type Fmi3Instance,
  type Fmi3Values,
  type Fmi3Value,
} from './instance';

export interface Fmi3Experiment {
  readonly startTime?: number;
  readonly stopTime?: number;
  readonly tolerance?: number;
  readonly parameters?: Fmi3Values;
  readonly inputs?: Fmi3Values;
}

export interface Fmi3Checkpoint {
  readonly time: number;
  readonly steps: number;
}

export type Fmi3Session = ReturnType<typeof startFmi3>;

/** Run an already instantiated co-simulation unit. The application retains ownership of the instance. */
export function startFmi3(
  description: Fmi3Description,
  instance: Fmi3Instance,
  settings: Fmi3Experiment = {}
) {
  const vars = new Map(description.variables.map((v) => [v.name, v]));
  const { startTime = 0, stopTime, tolerance } = settings;
  if (
    !Number.isFinite(startTime) ||
    (stopTime !== undefined && (!Number.isFinite(stopTime) || stopTime <= startTime))
  )
    throw new RangeError('invalid FMI experiment interval');
  if (tolerance !== undefined && (!Number.isFinite(tolerance) || tolerance <= 0))
    throw new RangeError('invalid FMI tolerance');
  const rollback = description.serializedState && !!instance.getFmuState && !!instance.setFmuState;
  let time = startTime,
    steps = 0,
    ended = false,
    broken = false,
    terminated = false;
  let fixedStep: number | undefined;
  let anchor = startTime,
    count = 0;
  const states = new WeakMap<
    Fmi3Checkpoint,
    { bytes: Uint8Array; step: number | undefined; ended: boolean; anchor: number; count: number }
  >();
  function variable(name: string): Fmi3Variable {
    const v = vars.get(name);
    if (!v) throw new RangeError('unknown FMI variable ' + name);
    return v;
  }
  function checkScalar(name: string, kind: 'input' | 'output') {
    const v = variable(name);
    if (v.causality !== kind || v.array || !(v.type === 'Float64' || v.type === 'Float32'))
      throw new TypeError('expected scalar real FMI ' + kind + ' ' + name);
  }
  function puts(values: Fmi3Values, kind: 'parameter' | 'input') {
    return Object.entries(values).map(([name, x]) => {
      const v = variable(name);
      if (v.causality !== kind || v.variability === 'constant' || v.initial === 'calculated')
        throw new TypeError('expected a writable FMI ' + kind + ': ' + name);
      return setter(instance, v, x);
    });
  }
  function check() {
    if (broken || terminated) throw new Error('FMI instance unavailable');
  }
  function initialize() {
    const parameters = puts(settings.parameters ?? {}, 'parameter');
    const inputs = puts(settings.inputs ?? {}, 'input');
    for (const write of parameters) write();
    status(
      instance.enterInitializationMode(tolerance, startTime, stopTime),
      'enterInitializationMode'
    );
    for (const write of inputs) write();
    status(instance.exitInitializationMode(), 'exitInitializationMode');
  }
  function snapshot(): Fmi3Checkpoint {
    check();
    if (!rollback) throw new Error('FMU does not support serialized state');
    const key = Object.freeze({ time, steps });
    states.set(key, {
      bytes: new Uint8Array(instance.getFmuState!()),
      step: fixedStep,
      ended,
      anchor,
      count,
    });
    return key;
  }
  function restore(key: Fmi3Checkpoint) {
    check();
    const data = states.get(key);
    if (!data) throw new Error('checkpoint belongs to a different FMI instance');
    broken = true;
    status(instance.setFmuState!(new Uint8Array(data.bytes)), 'setFmuState');
    time = key.time;
    steps = key.steps;
    ended = data.ended;
    fixedStep = data.step;
    anchor = data.anchor;
    count = data.count;
    broken = false;
  }
  function advance(dt: number, inputs: Fmi3Values = {}) {
    check();
    if (ended) throw new Error('FMU requested termination');
    // Count equal intervals from a single origin to limit clock drift.
    const base = dt === fixedStep ? anchor : time;
    const n = dt === fixedStep ? count + 1 : 1;
    const end = base + n * dt;
    if (!Number.isFinite(dt) || !Number.isFinite(end) || end <= time)
      throw new RangeError('invalid communication step');
    if (
      stopTime !== undefined &&
      end > stopTime + 8 * Number.EPSILON * Math.max(1, Math.abs(stopTime))
    )
      throw new RangeError('step exceeds experiment stop time');
    if (!description.variableStep && fixedStep !== undefined && dt !== fixedStep)
      throw new RangeError('FMU requires a fixed communication step');
    const updates = puts(inputs, 'input');
    const old = rollback ? snapshot() : undefined;
    try {
      for (const apply of updates) apply();
      const result = instance.doStep(time, dt, !rollback);
      if (result.earlyReturn || result.eventHandlingNeeded)
        throw new Error('unexpected FMI early return or event request');
      if (
        result.terminateSimulation &&
        (!Number.isFinite(result.lastSuccessfulTime) ||
          Math.abs(result.lastSuccessfulTime - end) >
            8 * Number.EPSILON * Math.max(1, Math.abs(end)))
      )
        throw new Error('FMU terminated during a communication step');
      time = end;
      steps++;
      fixedStep = dt;
      anchor = base;
      count = n;
      ended = result.terminateSimulation;
      return { time, steps, terminateSimulation: ended };
    } catch (error) {
      if (old) restore(old);
      else broken = true;
      throw error;
    }
  }
  function read(name: string): Fmi3Value {
    check();
    return readValue(instance, variable(name));
  }
  function real(name: string) {
    const v = variable(name);
    if (v.type !== 'Float32' && v.type !== 'Float64')
      throw new TypeError('expected an FMI real variable');
    const x = read(name);
    if (typeof x !== 'number' || !Number.isFinite(x))
      throw new RangeError('non-finite FMI output ' + name);
    return x;
  }
  initialize();
  return {
    description,
    checkScalar,
    get time() {
      return time;
    },
    get steps() {
      return steps;
    },
    get ended() {
      return ended || broken || terminated;
    },
    canRestore: rollback,
    read,
    real,
    advance,
    snapshot,
    restore,
    terminate() {
      if (terminated) return;
      check();
      terminated = true;
      status(instance.terminate(), 'terminate');
    },
  };
}
