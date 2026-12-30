import { intermediateStep, type Fmi3IntermediateUpdate } from './intermediate';
import type { Fmi3Description } from './description';
import { status, type Fmi3Instance } from './instance';
import type { Fmi3Experiment, SessionDriver } from './session';

export interface Fmi3CoSimulationSettings extends Fmi3Experiment {
  /** Match the flags supplied at instantiation. Both default to false. */
  readonly eventModeUsed?: boolean;
  readonly earlyReturnAllowed?: boolean;
  /** Called synchronously for each intermediate update during doStep. */
  readonly intermediateUpdate?: Fmi3IntermediateUpdate;
  /** Bound doStep calls in one communication interval, including zero-time returns. */
  readonly maxSubsteps?: number;
  /** Bound discrete updates at one event instant. */
  readonly maxEventIterations?: number;
}

export function coSimulationDriver(
  model: Fmi3Description,
  unit: Fmi3Instance,
  settings: Fmi3CoSimulationSettings
): SessionDriver {
  const {
    eventModeUsed = false,
    earlyReturnAllowed = false,
    maxSubsteps = 10000,
    maxEventIterations = 100,
  } = settings;
  if (
    typeof eventModeUsed !== 'boolean' ||
    typeof earlyReturnAllowed !== 'boolean' ||
    !Number.isSafeInteger(maxSubsteps) ||
    maxSubsteps < 1 ||
    !Number.isSafeInteger(maxEventIterations) ||
    maxEventIterations < 1
  )
    throw new RangeError('invalid FMI co-simulation settings');
  if (
    eventModeUsed &&
    (!model.hasEventMode ||
      !unit.enterEventMode ||
      !unit.updateDiscreteStates ||
      !unit.enterStepMode)
  )
    throw new TypeError('missing FMI co-simulation event mode support');
  const run = intermediateStep(model, unit, settings.intermediateUpdate, earlyReturnAllowed);
  if (!eventModeUsed && !earlyReturnAllowed) return { doStep: run };

  let next = Infinity,
    pending = false;
  function enter() {
    status(unit.enterEventMode!(), 'enterEventMode');
    pending = true;
  }
  function settle(t: number) {
    for (let i = 0; i < maxEventIterations; i++) {
      const info = unit.updateDiscreteStates!();
      if (info.terminateSimulation) return true;
      if (info.newDiscreteStatesNeeded) continue;
      if (info.nextEventTimeDefined && info.nextEventTime === undefined)
        throw new TypeError('missing next FMI event time');
      next = info.nextEventTimeDefined ? info.nextEventTime! : Infinity;
      if (info.nextEventTimeDefined && (!Number.isFinite(next) || next <= t))
        throw new RangeError('invalid next FMI event time');
      status(unit.enterStepMode!(), 'enterStepMode');
      pending = false;
      return false;
    }
    throw new Error('FMI event iteration limit exceeded');
  }
  return {
    afterInitialization(time) {
      if (eventModeUsed && settle(time)) throw new Error('FMI termination during initialization');
    },
    beforeInputs() {
      if (eventModeUsed) enter();
    },
    nextEvent: () => next,
    restoreEvent(time) {
      next = time;
      pending = false;
    },
    doStep(start, dt, noRestore, end) {
      let t = start;
      let ended = pending && settle(t);
      for (let i = 0; t < end && !ended; i++) {
        if (i >= maxSubsteps) throw new Error('FMI co-simulation step limit exceeded');
        // Treat a scheduled event at 0.3 and an endpoint at 3 * 0.1 as one instant.
        const boundary = next <= end + 4 * Number.EPSILON * Math.abs(end);
        const target = boundary && next < end - 4 * Number.EPSILON * Math.abs(end) ? next : end;
        if (!model.variableStep && (target !== end || t !== start))
          throw new RangeError('cannot split a fixed FMI communication step');
        const result = run(t, model.variableStep ? target - t : dt, noRestore);
        if (
          (result.earlyReturn && !earlyReturnAllowed) ||
          (result.eventHandlingNeeded && !eventModeUsed)
        )
          throw new Error('unexpected FMI early return or event request');
        // A full step may finish off-grid internally. Only an early return
        // changes the communication point (FMI 3.0.2, section 4.2).
        if (result.earlyReturn) {
          const reached = result.lastSuccessfulTime;
          const tolerance = Math.min(
            (target - t) / 2,
            8 * Number.EPSILON * Math.max(Math.abs(t), Math.abs(target))
          );
          if (!Number.isFinite(reached) || reached < t || reached > target + tolerance)
            throw new RangeError('invalid FMI early return time');
          t = target - reached <= tolerance ? target : reached;
        } else t = target;
        if (result.terminateSimulation) {
          t = result.lastSuccessfulTime;
          ended = true;
        } else if (result.eventHandlingNeeded || (boundary && t === target)) {
          enter();
          ended = settle(t);
        }
      }
      return {
        earlyReturn: false,
        eventHandlingNeeded: false,
        terminateSimulation: ended,
        lastSuccessfulTime: t,
      };
    },
  };
}
