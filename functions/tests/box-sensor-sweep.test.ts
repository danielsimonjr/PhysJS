import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  replayBoxRecording,
  step,
  type ColliderHandle,
} from '../src/index';

// Captured with b2World_GetSensorEvents and b3World_GetSensorEvents after
// each native step. Pairs use one-based shape indices in creation order.
const trace = [
  { start: ['1/5', '6/9', '14/17'], end: [], active: ['1/5', '6/9', '14/17'] },
  { start: ['8/9'], end: ['1/5', '6/9'], active: ['8/9', '14/17'] },
  { start: ['16/17'], end: ['8/9', '14/17'], active: ['16/17'] },
  { start: [], end: ['16/17'], active: [] },
];
const wasm = createWasmStepper();
for (const dims of [2, 3] as const) {
  const bytes = readFileSync(new URL('./fixtures/sensor-sweep.b' + dims + 'rec', import.meta.url));
  it(`matches Box${dims}D sweep visitors, blocked paths, subscriptions and exits`, () => {
    for (const advance of [step, wasm]) {
      const result = replayBoxRecording(bytes, {
        advance,
        continuousResponse: 'deferred',
        sensorTiming: 'frame-end',
        useContactDefaults: true,
      });
      const id = (h: ColliderHandle) => Number(result.shapeFilters.get(h)!.shapeId! >> 32n);
      const name = (a: ColliderHandle, b: ColliderHandle) => id(a) + '/' + id(b);
      expect(result.sensorHistory.get(0)!.size).toBe(0);
      for (const [i, row] of trace.entries()) {
        const events = result.pairEvents.filter((e) => e.frame === i + 1).map((e) => e.event);
        for (const [type, list] of [
          ['sensorBegin', row.start],
          ['sensorEnd', row.end],
        ] as const)
          expect(
            events
              .filter((e) => e.type === type)
              .map((e) => name(e.colliderA, e.colliderB))
              .sort()
          ).toEqual([...list].sort());
        const active = [...result.sensorHistory.get(i + 1)!].flatMap(([a, visitors]) =>
          visitors.map((b) => name(a, b))
        );
        expect(active.sort()).toEqual([...row.active].sort());
      }
      const standard = replayBoxRecording(bytes, {
        advance,
        continuousResponse: 'deferred',
        useContactDefaults: true,
      });
      expect(checksum(result.world)).toBe(checksum(standard.world));
    }
  });
  it(`separates Box${dims}D end poses from swept hits and evicts historical sensor visitors`, () => {
    const r = replayBoxRecording(bytes, { sensorTiming: 'frame-end' });
    expect(r.pairEvents.map(({ frame, event }) => [frame, event.type])).toEqual([
      [1, 'sensorBegin'],
      [2, 'sensorEnd'],
    ]);
    const short = replayBoxRecording(bytes, {
      sensorTiming: 'frame-end',
      continuousResponse: 'deferred',
      capacity: 2,
    });
    expect([...short.sensorHistory.keys()]).toEqual([3, 4]);
    expect(short.sensorHistory.get(3)!.size).toBe(1);
    expect(short.sensorHistory.get(4)!.size).toBe(0);
    expect(() => replayBoxRecording(bytes, { sensorTiming: 'skip' as never })).toThrow(
      'sensor timing'
    );
  });
}
