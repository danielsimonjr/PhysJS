import { parseFmi3Description, startFmi3 } from '@danielsimonjr/physjs';

// The supplied instance must be new and the two instantiation flags must
// match this trial. The caller frees the instance after this function returns.
export function verifyFmiEvents(root, instance, trial, { readCounter = true } = {}) {
  const { name, dt, eventModeUsed, earlyReturnAllowed, calls, samples } = trial;
  let call = 0;
  const check = (actual, expected) => {
    if (
      actual.length !== expected.length ||
      actual.some((x, i) => !(Math.abs(x - expected[i]) <= 1e-12))
    )
      throw Error(
        'FMI mismatch at call ' + call + ' in ' + name + ': ' + actual + ' vs ' + expected
      );
  };
  // Forward to the original receiver, including for WIT resource methods.
  const monitored = new Proxy(instance, {
    get(target, key) {
      if (key === 'doStep')
        return (t, h, locked) => {
          const result = target.doStep(t, h, locked);
          check(
            [
              t,
              t + h,
              result.lastSuccessfulTime,
              Number(result.eventHandlingNeeded),
              Number(result.earlyReturn),
            ],
            calls[call++]
          );
          return result;
        };
      const value = target[key];
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  const session = startFmi3(parseFmi3Description(root), monitored, {
    eventModeUsed,
    earlyReturnAllowed,
    stopTime: dt * samples.length,
  });
  const replay = session.snapshot();
  for (let pass = 0; pass < 2; pass++) {
    if (pass) session.restore(replay);
    call = 0;
    for (const sample of samples) {
      const { time } = session.advance(dt);
      check([session.real('time')], [calls[call - 1][2]]);
      if (name === 'Stair' && !readCounter) check([time], [sample[0]]);
      else
        check(
          [
            time,
            ...(name === 'Stair'
              ? [session.read('counter')]
              : [session.real('h'), session.real('v')]),
          ],
          sample
        );
    }
    if (call !== calls.length || session.ended !== (name === 'Stair'))
      throw Error('Unexpected event count or termination');
  }
  session.terminate();
  return {
    name,
    dt,
    eventModeUsed,
    earlyReturnAllowed,
    calls: call,
    samples: samples.length,
    readCounter: name === 'Stair' && readCounter,
  };
}
