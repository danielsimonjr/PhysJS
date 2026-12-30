// Map the two WIT callback imports to this module. Each synchronous doStep
// dispatches updates to its own instance without sharing model state.
let current;
export function logMessage() {}
export function intermediateUpdate(time, setRequested, getAllowed, stepFinished, canReturnEarly) {
  if (current && !current.failure) {
    try {
      const result = current.notify({
        time,
        setRequested,
        getAllowed,
        stepFinished,
        canReturnEarly,
      });
      if (result !== undefined) return [true, result];
    } catch (error) {
      current.failure = { error };
    }
  }
  return [false, 0];
}

export function bindIntermediate(unit, references) {
  unit.intermediate = {
    references: Object.freeze(Array.from(references)),
    doStep(t, h, locked, notify) {
      if (current) throw new Error('overlapping FMI calls in one callback module');
      current = { notify };
      try {
        const result = unit.doStep(t, h, locked);
        if (current.failure) throw current.failure.error;
        return result;
      } finally {
        current = undefined;
      }
    },
  };
  return unit;
}
