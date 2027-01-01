import { fmi2Accessors, type Fmi2Component, type Fmi2Description } from './fmi2';
import { configureLayout, type Fmi3ExchangeDescription } from './description';
import { status, type Fmi3Component, type Fmi3Status } from './instance';
import { createSession, type Fmi3Experiment } from './session';

export interface FmiEventUpdate {
  readonly newDiscreteStatesNeeded: boolean;
  readonly terminateSimulation: boolean;
  readonly nominalsOfContinuousStatesChanged?: boolean;
  readonly valuesOfContinuousStatesChanged?: boolean;
  readonly nextEventTime?: number;
}

interface Integrator {
  setTime(time: number): Fmi3Status;
  getContinuousStates(count: number): Float64Array;
  setContinuousStates(x: Float64Array): Fmi3Status;
  getDerivatives(count: number): Float64Array;
  getEventIndicators(count: number): Float64Array;
  enterEventMode(): Fmi3Status;
  newDiscreteStates(): FmiEventUpdate;
  enterContinuousTimeMode(): Fmi3Status;
  completedIntegratorStep?(noRestore: boolean): {
    enterEventMode: boolean;
    terminateSimulation: boolean;
  };
}

export interface Fmi2ModelExchange extends Fmi2Component, Integrator {}

/** FMI 3 Model Exchange functions, using the Reference FMU WIT names. */
export interface Fmi3ModelExchange extends Fmi3Component {
  setTime(time: number): Fmi3Status;
  getContinuousStates(count?: number): Float64Array;
  setContinuousStates(x: Float64Array): Fmi3Status;
  getContinuousStateDerivatives(count?: number): Float64Array;
  getEventIndicators(count?: number): Float64Array;
  enterEventMode(): Fmi3Status;
  updateDiscreteStates(): FmiEventUpdate & { nextEventTimeDefined: boolean };
  enterContinuousTimeMode(): Fmi3Status;
  completedIntegratorStep?(noRestore: boolean): {
    enterEventMode: boolean;
    terminateSimulation: boolean;
  };
}

export interface FmiExchangeSettings extends Fmi3Experiment {
  /** Upper bound on each internal Runge–Kutta step, in seconds. */
  readonly maxStep: number;
  /** Absolute tolerance for event times, in seconds. Defaults to 1e-12. */
  readonly eventTolerance?: number;
  /** Bound continuous steps and event restarts per communication interval. */
  readonly maxSubsteps?: number;
  /** Bound discrete fixed-point iterations at any one event. */
  readonly maxEventIterations?: number;
}

function vector(v: Float64Array, n: number) {
  if (v.length !== n || !v.every(Number.isFinite))
    throw new RangeError('invalid FMI state, derivative or indicator');
  // Bindings can reuse the same scratch memory for every output.
  return v.slice();
}

function crosses(a: Float64Array, b: Float64Array) {
  return a.some((v, i) => v > 0 !== b[i]! > 0);
}

/** Integrate a model exchange component with held scalar inputs and localized events. */
export function startFmi2ModelExchange(
  model: Fmi2Description,
  unit: Fmi2ModelExchange,
  settings: FmiExchangeSettings
) {
  if (model.mode !== 'ModelExchange') throw new TypeError('expected FMI 2 model exchange');
  return integrate(model, fmi2Accessors(unit), unit, settings);
}

export function startFmi3ModelExchange(
  model: Fmi3ExchangeDescription,
  unit: Fmi3ModelExchange,
  settings: FmiExchangeSettings
) {
  if (model.mode !== 'ModelExchange') throw new TypeError('expected FMI 3 model exchange');
  return integrate(
    configureLayout(model, settings.structuralParameters),
    unit,
    {
      setTime: (t) => unit.setTime(t),
      setContinuousStates: (x) => unit.setContinuousStates(x),
      getContinuousStates: (n) => unit.getContinuousStates(n),
      getDerivatives: (n) => unit.getContinuousStateDerivatives(n),
      getEventIndicators: (n) => unit.getEventIndicators(n),
      enterEventMode: () => unit.enterEventMode(),
      enterContinuousTimeMode: () => unit.enterContinuousTimeMode(),
      newDiscreteStates() {
        const info = unit.updateDiscreteStates();
        if (info.nextEventTimeDefined && info.nextEventTime === undefined)
          throw new TypeError('missing next FMI event time');
        return {
          newDiscreteStatesNeeded: info.newDiscreteStatesNeeded,
          terminateSimulation: info.terminateSimulation,
          ...(info.nominalsOfContinuousStatesChanged !== undefined && {
            nominalsOfContinuousStatesChanged: info.nominalsOfContinuousStatesChanged,
          }),
          ...(info.valuesOfContinuousStatesChanged !== undefined && {
            valuesOfContinuousStatesChanged: info.valuesOfContinuousStatesChanged,
          }),
          ...(info.nextEventTimeDefined && { nextEventTime: info.nextEventTime! }),
        };
      },
      ...(unit.completedIntegratorStep && {
        completedIntegratorStep: unit.completedIntegratorStep.bind(unit),
      }),
    },
    settings
  );
}

function integrate<T extends Fmi2Description | Fmi3ExchangeDescription>(
  model: T,
  access: Fmi3Component,
  unit: Integrator,
  settings: FmiExchangeSettings
) {
  const {
    maxStep,
    eventTolerance = 1e-12,
    maxSubsteps = 100000,
    maxEventIterations = 100,
  } = settings;
  if (
    !Number.isFinite(maxStep) ||
    maxStep <= 0 ||
    !Number.isFinite(eventTolerance) ||
    eventTolerance <= 0 ||
    !Number.isSafeInteger(maxSubsteps) ||
    maxSubsteps < 1 ||
    !Number.isSafeInteger(maxEventIterations) ||
    maxEventIterations < 1
  )
    throw new RangeError('invalid FMI integration settings');
  if (model.needsCompletedStep && !unit.completedIntegratorStep)
    throw new TypeError('missing completedIntegratorStep');
  const n =
      ('continuousStateCount' in model ? model.continuousStateCount : undefined) ??
      model.continuousStates.length,
    nz = model.eventIndicators;
  let next = Infinity,
    pending = false;
  function enter() {
    status(unit.enterEventMode(), 'enterEventMode');
    pending = true;
  }
  function settle(time: number) {
    for (let iteration = 0; iteration < maxEventIterations; iteration++) {
      const info = unit.newDiscreteStates();
      if (info.terminateSimulation) return true;
      if (info.newDiscreteStatesNeeded) continue;
      if (
        info.nextEventTime !== undefined &&
        (!Number.isFinite(info.nextEventTime) || info.nextEventTime <= time)
      )
        throw new RangeError('invalid next FMI event time');
      next = info.nextEventTime ?? Infinity;
      status(unit.enterContinuousTimeMode(), 'enterContinuousTimeMode');
      pending = false;
      return false;
    }
    throw new Error('FMI event iteration limit exceeded');
  }
  function stage(time: number, x: Float64Array) {
    if (!x.every(Number.isFinite)) throw new RangeError('non-finite integrated FMI state');
    status(unit.setTime(time), 'setTime');
    if (n) status(unit.setContinuousStates(x), 'setContinuousStates');
  }
  function indicators() {
    return nz ? vector(unit.getEventIndicators(nz), nz) : new Float64Array();
  }
  function trial(t: number, x: Float64Array, end: number) {
    if (n === 0) {
      stage(end, x);
      return indicators();
    }
    const h = end - t,
      mid = t + h / 2;
    function slope(time: number, state: Float64Array) {
      stage(time, state);
      return vector(unit.getDerivatives(n), n);
    }
    const a = slope(t, x);
    const b = slope(
      mid,
      x.map((v, i) => v + (h / 2) * a[i]!)
    );
    const c = slope(
      mid,
      x.map((v, i) => v + (h / 2) * b[i]!)
    );
    const d = slope(
      end,
      x.map((v, i) => v + h * c[i]!)
    );
    stage(
      end,
      x.map((v, i) => v + (h / 6) * (a[i]! + 2 * (b[i]! + c[i]!) + d[i]!))
    );
    return indicators();
  }
  function advanceTo(t: number, end: number, noRestore: boolean) {
    let terminateSimulation = pending && settle(t);
    for (let step = 0; !terminateSimulation && t < end; step++) {
      if (step >= maxSubsteps) throw new Error('FMI integration step limit exceeded');
      let target = Math.min(end, next, t + maxStep);
      if (target <= t) throw new RangeError('FMI integration step too small');
      const x = n ? vector(unit.getContinuousStates(n), n) : new Float64Array();
      const before = indicators();
      const crossed = crosses(before, trial(t, x, target));
      if (crossed) {
        // Keep the high end on the new side of the first bracketed crossing.
        let low = t;
        while (target - low > eventTolerance) {
          const mid = low + (target - low) / 2;
          if (mid === target || mid === low) break;
          if (crosses(before, trial(t, x, mid))) target = mid;
          else low = mid;
        }
        trial(t, x, target);
      }
      t = target;
      const completed = model.needsCompletedStep
        ? unit.completedIntegratorStep!(noRestore)
        : undefined;
      if (completed?.terminateSimulation) terminateSimulation = true;
      else if (crossed || t === next || completed?.enterEventMode) {
        enter();
        terminateSimulation = settle(t);
      }
    }
    return {
      terminateSimulation,
      lastSuccessfulTime: t,
      earlyReturn: false,
      eventHandlingNeeded: false,
    };
  }
  return createSession(model, access, settings, {
    afterInitialization(time) {
      if (settle(time)) throw new Error('FMI termination during initialization');
    },
    beforeInputs: enter,
    doStep: (t, _dt, noRestore, end) => advanceTo(t, end, noRestore),
    nextEvent: () => next,
    restoreEvent(time) {
      next = time;
      pending = false;
    },
  });
}
