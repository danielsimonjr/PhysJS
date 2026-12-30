// Use a trusted FMI 3 BouncingBall model opened with intermediateVariables: ['h', 'v'].
import { startFmi3 } from '@danielsimonjr/physjs';

export function sampleBall(model, instance, trial) {
  const samples = [],
    endpoints = [];
  const session = startFmi3(model, instance, {
    eventModeUsed: trial.events,
    earlyReturnAllowed: trial.events,
    stopTime: trial.dt * trial.endpoints.length,
    intermediateUpdate({ time, setRequested, getAllowed, stepFinished, canReturnEarly, outputs }) {
      if (setRequested || !getAllowed || !stepFinished || canReturnEarly)
        throw new Error('unexpected BouncingBall intermediate flags');
      samples.push([time, outputs.h, outputs.v]);
    },
  });
  const start = session.snapshot();
  try {
    for (let pass = 0; pass < 2; pass++) {
      if (pass) session.restore(start);
      for (const _ of trial.endpoints) {
        session.advance(trial.dt);
        endpoints.push([session.time, session.real('h'), session.real('v')]);
      }
    }
    return { samples, endpoints };
  } finally {
    session.terminate();
  }
}
