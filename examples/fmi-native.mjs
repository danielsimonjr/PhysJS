// Linux x86-64 and Bun. The application selects a trusted native library and parses the XML.
import { openFmi3Library } from './fmi3-native.mjs';
import { openFmi2Library } from './fmi2-native.mjs';
import {
  parseFmi3Description,
  parseFmi3ScheduledExecutionDescription,
  startFmi3ScheduledExecution,
  parseFmi3ModelExchangeDescription,
  startFmi3,
  startFmi3ModelExchange,
  parseFmi2Description,
  startFmi2,
  startFmi2ModelExchange,
} from '@danielsimonjr/physjs';

export function runFmi(root, library, mode, experiment, run, options) {
  const v3 = root.getAttribute('fmiVersion') === '3.0',
    exchange = mode === 'ModelExchange';
  if (mode === 'ScheduledExecution' && v3) {
    const model = parseFmi3ScheduledExecutionDescription(root);
    const host = openFmi3Library(model, library, options);
    try {
      const session = startFmi3ScheduledExecution(model, host.instance, experiment);
      const result = run(session);
      session.terminate();
      return result;
    } finally {
      host.close();
    }
  }
  if (!exchange && mode !== 'CoSimulation')
    throw new TypeError('unrecognized FMI mode for this version');
  const parse = exchange ? parseFmi3ModelExchangeDescription : parseFmi3Description;
  const model = v3 ? parse(root) : parseFmi2Description(root, mode);
  const open = v3 ? openFmi3Library : openFmi2Library;
  const host = open(
    model,
    library,
    v3 && !exchange
      ? {
          ...options,
          eventModeUsed: experiment?.eventModeUsed,
          earlyReturnAllowed: experiment?.earlyReturnAllowed,
        }
      : options
  );
  try {
    const start = v3
      ? exchange
        ? startFmi3ModelExchange
        : startFmi3
      : exchange
        ? startFmi2ModelExchange
        : startFmi2;
    const session = start(model, host.instance, experiment);
    const result = run(session);
    session.terminate();
    return result;
  } finally {
    host.close();
  }
}

export function verifyFmiMotion(root, library, reference) {
  return ['CoSimulation', 'ModelExchange'].map((mode) =>
    runFmi(root, library, mode, { stopTime: 2, maxStep: 0.005 }, (session) => {
      const trace = reference[mode],
        mid = (trace.length - 1) / 2;
      const samples = [];
      let maxError = 0;
      function check(i) {
        const result = reference.columns.map((c) => session.read(c));
        result.forEach((x, j) => {
          if (samples[i] && x !== samples[i][j]) throw new Error('FMI restore mismatch');
          maxError = Math.max(maxError, Math.abs(trace[i][j] - x));
        });
        samples[i] = result;
      }
      check(0);
      for (let i = 1; i <= mid; i++) {
        session.advance(reference.stepSize);
        check(i);
      }
      const point = session.snapshot();
      for (let pass = 0; pass < 2; pass++) {
        if (pass) session.restore(point);
        for (let i = mid + 1; i < trace.length; i++) {
          session.advance(reference.stepSize);
          check(i);
        }
      }
      if (!(maxError <= (mode === 'CoSimulation' ? 1e-12 : 1e-8)))
        throw new Error('FMI motion error ' + maxError);
      return { mode, samples: trace.length, maxError };
    })
  );
}
