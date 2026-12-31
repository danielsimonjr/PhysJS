import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  createWasmStepper,
  createWorld,
  drainEvents,
  getBodyContacts,
  getColliderContacts,
  getSensorOverlaps,
  querySensorOverlaps,
  setPosition,
  stepWithReports,
  step,
  setColliderEnabled,
  setBodyEnabled,
  setSensor,
  sleepBody,
  wakeBody,
  removeCollider,
  removeBody,
  snapshot,
  restore,
  checksum,
  type World,
} from '../src/index';
import samples from './fixtures/box-body-moves.json';

for (const dims of [2, 3] as const) {
  const v = (x: number) => Array.from({ length: dims }, (_, k) => (k === 0 ? x : 0));
  const shape = { type: dims === 2 ? ('circle' as const) : ('sphere' as const), radius: 0.5 };
  function actor(
    w: World,
    x: number,
    speed: number,
    type: 'static' | 'dynamic' | 'kinematic-velocity' = 'dynamic',
    sensor = false
  ) {
    const body = addBody(w, { type, position: v(x), linearVelocity: v(speed) });
    return [body, addCollider(w, body, { shape, density: 1, sensor })] as const;
  }
  describe('Box' + dims + 'D step notifications', () => {
    it('matches native wake, sleep, stationary, moving and disabled body reports', () => {
      for (const advance of [
        step,
        createWasmStepper({ simd: 'off' }),
        createWasmStepper({ simd: 'required' }),
      ]) {
        const w = createWorld({ dims, gravity: v(0) });
        const [fixed, sensor] = actor(w, 0, 0, 'static', true);
        const [visitor, part] = actor(w, -1.125, 1);
        const [stationary] = actor(w, 5, 0);
        const [driven] = actor(w, 10, -0.5, 'kinematic-velocity');
        const [disabled] = actor(w, 15, 2);
        setBodyEnabled(w, disabled, false);
        const [asleep] = actor(w, 20, 0);
        sleepBody(w, asleep);
        const order = [fixed, visitor, stationary, driven, disabled, asleep];
        for (const [frame, n, rows] of samples as [number, number, [number, number, boolean][]][]) {
          if (frame === 4) wakeBody(w, asleep);
          const first = w.events.length;
          const report = stepWithReports(w, 0.125, advance);
          expect(
            report.moves.map((m) => [order.indexOf(m.body) + 1, m.position[0], m.fellAsleep])
          ).toEqual(rows);
          expect(report.events).toEqual(w.events.slice(first));
          expect(report.contacts).toEqual([]);
          const actual = getSensorOverlaps(w, sensor);
          expect(actual.length).toBe(frame === 1 ? 0 : frame === 18 ? 1 : n);
          expect(querySensorOverlaps(w, sensor)).toEqual(n ? [part] : []);
          if (actual.length) expect(actual).toEqual([part]);
        }
        expect(drainEvents(w).filter((e) => e.type === 'sleep')).toHaveLength(3);
      }
    });
    it('separates final poses from the filtered detection pass and omits retired handles', () => {
      const w = createWorld({ dims, gravity: v(0) });
      const [moving, part] = actor(w, 0.8, 0);
      const [, sensor] = actor(w, 0, 0, 'static', true);
      const [, same] = actor(w, 0, 0, 'static', true);
      const filter = (m: { colliderA: number; colliderB: number }) =>
        m.colliderA !== same && m.colliderB !== same;
      const report = stepWithReports(w, 0.01, step, { filter });
      expect(report.events.map((e) => e.type)).toEqual(['sensorBegin']);
      expect(getBodyContacts(w, moving)).toEqual([]);
      expect(getColliderContacts(w, sensor)).toEqual([]);
      expect(getSensorOverlaps(w, sensor)).toEqual([part]);
      expect(getSensorOverlaps(w, same)).toEqual([]);
      const before = checksum(w);
      expect(querySensorOverlaps(w, sensor, filter)).toEqual([part]);
      expect(querySensorOverlaps(w, sensor, () => false)).toEqual([]);
      expect(checksum(w)).toBe(before);
      setPosition(w, moving, v(4));
      expect(querySensorOverlaps(w, sensor, filter)).toEqual([]);
      setColliderEnabled(w, part, false);
      expect(getSensorOverlaps(w, sensor)).toEqual([]);
      setColliderEnabled(w, part, true);
      setSensor(w, sensor, false);
      expect(() => getSensorOverlaps(w, sensor)).toThrow(/sensor/);
      removeCollider(w, part);
      expect(() => getColliderContacts(w, part)).toThrow(/collider/);
      removeBody(w, moving);
      expect(() => getBodyContacts(w, moving)).toThrow(/not a live body in this world/);
    });
    it('reports independent contact data, preserves postSolve and restores the accepted pairs', () => {
      const w = createWorld({ dims, gravity: v(0) });
      const [a, c] = actor(w, 0, 0, 'static');
      const [b, d] = actor(w, 0.99, -1);
      const before = structuredClone(w);
      let calls = 0;
      const result = stepWithReports(w, 1 / 60, createWasmStepper(), {
        postSolve() {
          calls++;
        },
      });
      expect(calls).toBe(1);
      expect(result.contacts[0]!.normalImpulse).toBeGreaterThan(0);
      expect(result.events[0]!.type).toBe('contactBegin');
      const contacts = getBodyContacts(w, b);
      expect(contacts).toHaveLength(1);
      expect(contacts[0]!.impulses[0]!.normal).toBeCloseTo(result.contacts[0]!.normalImpulse, 10);
      expect(getBodyContacts(w, a)).toEqual(contacts);
      expect(getColliderContacts(w, c)).toEqual(contacts);
      restore(before, snapshot(w));
      expect(getColliderContacts(before, d)).toEqual(contacts);
      const mark = checksum(w);
      Reflect.set(contacts[0]!.impulses[0]!.position, 0, 500);
      expect(checksum(w)).toBe(mark);
      expect(getBodyContacts(w, b)).not.toEqual(contacts);
      removeCollider(w, c);
      expect(getBodyContacts(w, b)).toEqual([]);
      expect(result.contacts).toHaveLength(1);
    });
    it('distinguishes response overrides from filtered pairs and supports async steppers', async () => {
      const w = createWorld({ dims, gravity: v(0) });
      const [, part] = actor(w, 0, 0, 'static');
      actor(w, 0.99, 0);
      const report = await stepWithReports(
        w,
        0.01,
        async (world, dt, hooks) => step(world, dt, hooks),
        { preSolve: () => false }
      );
      expect(getColliderContacts(w, part)[0]!.impulses).toEqual([]);
      expect(report.contacts).toEqual([]);
      const filtered = stepWithReports(w, 0.01, step, { filter: () => false });
      expect(filtered.events.map((e) => e.type)).toEqual(['contactEnd']);
      expect(getColliderContacts(w, part)).toEqual([]);
      expect(drainEvents(w).map((e) => e.type)).toEqual(['contactBegin', 'contactEnd']);
    });
  });
}
