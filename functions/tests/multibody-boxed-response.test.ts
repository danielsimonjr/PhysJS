import { expect, it } from 'bun:test';
import { boxedChange, type LinkRow } from '../src/multibody/contact';

function responseRow(trialSpeed: (impulse: number) => number): LinkRow {
  return {
    direction: [1, 0, 0],
    angularB: [0, 0, 0],
    inverse: 1,
    minimumInverse: 0,
    constrained: true,
    responses: [],
    rigid: undefined,
    coupling: () => 0,
    maxSpeed: () => Infinity,
    impulse: 0,
    stopSpeed: Infinity,
    stopSpeedNeg: -Infinity,
    speed: () => 0,
    initialSpeed: () => 0,
    trial: (amount) => ({ states: [], speed: trialSpeed(amount) }),
    stopped: () => false,
    apply(amount) {
      this.impulse += amount;
    },
  };
}

it('reports an exhausted search for a constrained impulse', () => {
  // Mobility falls after the first active-set change. The reachable target
  // takes a larger impulse than the search can bracket within its limit.
  const row = responseRow((amount) => Math.min(amount, 0.25) + Math.max(0, amount - 0.25) * 1e-30);
  expect(() => boxedChange(row, 1, 0, 0, Infinity)).toThrow(
    new RangeError('multibody contact response did not converge')
  );
  expect(row.impulse).toBe(0);
});

it('still returns the impulse for a converged constraint', () => {
  const row = responseRow((amount) => amount);
  expect(boxedChange(row, 1, 0, 0, 2)).toBe(1);
});
