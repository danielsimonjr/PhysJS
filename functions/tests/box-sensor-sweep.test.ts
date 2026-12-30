import { deferredSweeps } from '../src/box-continuous';
import { commandsAfterFrame } from './box-frame';
import { BoxEvents } from '../src/box-events';
import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addJoint,
  createWorld,
  getPosition,
  querySensorOverlaps,
  seekFrame,
  replayBoxCommands,
  setBodySolverOptions,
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
  it(`restarts Box${dims}D visitor history on an interior frame including transient crossings`, () => {
    const options = {
      continuousResponse: 'deferred',
      sensorTiming: 'frame-end',
      useContactDefaults: true,
    } as const;
    const r = replayBoxRecording(bytes, options);
    const expected = checksum(r.world);
    seekFrame(r.world, r.history, 1);
    const initial = checksum(r.world);
    const input = {
      ...r,
      ...options,
      subscriptions: r.subscriptionHistory.get(1)!,
      shapeFilters: r.filterHistory.get(1)!,
      surfaces: r.surfaceHistory.get(1)!,
      ...r.massHistory.get(1)!,
    };
    const remaining = commandsAfterFrame(bytes, 1);
    const visitors = r.sensorHistory.get(1)!;
    const resumed = replayBoxCommands(remaining, r.world, {
      ...input,
      sensorVisitors: visitors,
      advance: wasm,
    });
    expect(resumed.sensorHistory.get(0)).toEqual(visitors);
    expect(resumed.pairEvents).toEqual(
      r.pairEvents
        .filter((e) => e.frame > 1)
        .map(({ frame, event }) => ({ frame: frame - 1, event }))
    );
    expect(checksum(resumed.world)).toBe(expected);
    const [sensor, list] = [...visitors][0]!;
    for (const [id, entries] of [
      [sensor, [sensor]],
      [sensor, [...list, ...list]],
      [list[0]!, [sensor]],
    ] as const)
      expect(() =>
        replayBoxCommands(remaining, r.world, {
          ...input,
          sensorVisitors: new Map([[id, entries]]),
        })
      ).toThrow('sensor visitor');
    expect(checksum(r.world)).toBe(initial);
  });

  it(`reports the welded visitor seen with Box${dims}D frame-end sampling`, () => {
    // Native GetSensorEvents reports one begin for a static sensor and a welded
    // dynamic visitor at the same point despite collideConnected being false.
    const world = createWorld({ dims, gravity: Array(dims).fill(0) });
    const bodyA = addBody(world, { type: 'static' }),
      bodyB = addBody(world, { type: 'dynamic' });
    const shape =
      dims === 2
        ? { type: 'circle' as const, radius: 0.5 }
        : { type: 'sphere' as const, radius: 0.5 };
    const a = addCollider(world, bodyA, { shape, sensor: true, density: 1 });
    const b = addCollider(world, bodyB, { shape, density: 1 });
    addJoint(world, {
      type: 'fixed',
      bodyA,
      bodyB,
      anchorA: Array(dims).fill(0),
      collideConnected: false,
    });
    const events = new BoxEvents(world, new Map(), () => true);
    events.edit([a, b], { sensor: true });
    step(world, 0.01);
    expect(querySensorOverlaps(world, a)).toEqual([]);
    events.sampleSensors(1, []);
    expect(events.visitors().get(a)).toEqual([b]);
    expect(events.reports.map(({ event }) => event.type)).toEqual(['sensorBegin']);
  });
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

for (const dims of [2, 3] as const)
  it('moves attached sensors with clipped ' + dims + 'D bodies before bullet sweeps', () => {
    for (const advance of [step, wasm]) {
      const v = (x = 0, y = 0) => [x, y, 0].slice(0, dims);
      const world = createWorld({ dims, gravity: v() });
      const shape = (radius: number) =>
        dims === 2 ? { type: 'circle' as const, radius } : { type: 'sphere' as const, radius };
      const wall = addBody(world, { type: 'static' });
      addCollider(world, wall, { shape: shape(0.5), density: 1 });
      const target = addBody(world, { type: 'dynamic', position: v(-3), linearVelocity: v(300) });
      addCollider(world, target, { shape: shape(0.5), density: 1 });
      const sensor = addCollider(world, target, {
        shape: shape(0.2),
        offset: v(0, 3),
        density: 1,
        sensor: true,
        contributesMass: false,
      });
      const bullet = addBody(world, {
        type: 'dynamic',
        position: v(-0.995, 1.5),
        linearVelocity: v(0, 150),
      });
      const shot = addCollider(world, bullet, { shape: shape(0.1), density: 1 });
      setBodySolverOptions(world, bullet, { ccdEnabled: true });
      const sweep = deferredSweeps(world, 0.02, new Map(), () => true, undefined, {
        wantsSensor: () => true,
      });
      advance(world, 0.02);
      expect(getPosition(world, target)[0]).toBeCloseTo(3, 7);
      expect(sweep()).toEqual([[shot, sensor]]);
      expect(getPosition(world, target)[0]).toBeCloseTo(-0.995, 7);
      expect(getPosition(world, bullet)[1]).toBeCloseTo(4.5, 7);
    }
  });
