// The native Clocks example uses a periodic clock, external triggers, a countdown and a pulse output.
import { runFmi } from './fmi-native.mjs';

export function runClockSequence(root, library, times) {
  const observe = [
    'inClock1Ticks',
    'inClock2Ticks',
    'inClock3Ticks',
    'totalInClockTicks',
    'result2',
    'output3',
  ];
  const triggers = times.map((time) => ({
    clock: 'inClock2',
    time,
    inputs: { input2: Math.round(time * 16) + 1 },
  }));
  return runFmi(root, library, 'ScheduledExecution', { stopTime: 10, observe }, (session) => {
    const trace = session.runUntil(9.75, triggers);
    return trace.map(({ time, clock, outputs, values }) => [
      time,
      session.description.clocks.find((c) => c.name === clock).reference,
      Number(outputs.includes('outClock')),
      ...observe.map((key) => values[key]),
    ]);
  });
}
