import { it, expect } from 'bun:test';
import {
  addBody,
  addCollider,
  applyWind,
  createWorld,
  createWasmStepper,
  step,
  sleepBody,
  isSleeping,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  setColliderEnabled,
  checksum,
  type ShapeDescriptor,
} from '../src/index';
import samples from './fixtures/box-shapes.json';

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number) => [x, y, 0].slice(0, dims);
  const ball: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 };
  const capsule: ShapeDescriptor = {
    type: dims === 2 ? 'capsule2d' : 'capsule',
    radius: 0.25,
    halfHeight: 0.75,
  };
  const box: ShapeDescriptor =
    dims === 2
      ? { type: 'rectangle', halfExtents: [0.8, 0.45] }
      : { type: 'box', halfExtents: [0.8, 0.45, 0.3] };
  it('drives live shapes from Box' + dims + 'D projected wind and lift', () => {
    for (const advance of [step, createWasmStepper()]) {
      const w = createWorld({ dims, gravity: v(0, 0) });
      const bodies = [ball, capsule, box, ball].map((shape, i) => {
        const body = addBody(w, {
          type: 'dynamic',
          position: v(i * 3, 0),
          linearVelocity: i === 3 ? v(0, 0) : v(0.5, -0.15),
        });
        const collider = addCollider(w, body, { shape, density: 2 });
        if (i === 3) sleepBody(w, body);
        return { body, collider };
      });
      for (const [index, expected] of samples[
        ('Box' + dims + 'D') as keyof typeof samples
      ].wind.entries()) {
        // Native frames apply a single load through both 10 ms substeps.
        const loads = bodies.map(({ collider }) =>
          applyWind(w, collider, v(5, 3), {
            drag: 0.5,
            lift: 0.35,
            ...(dims === 3 && { maxSpeed: 3 }),
            wake: index === 1,
          })
        );
        expect(isSleeping(w, bodies[3]!.body)).toBe(index === 0);
        const force = w.bodies.fields.force.slice(),
          torque = w.bodies.fields.torque.slice();
        advance(w, 0.01);
        w.bodies.fields.force.set(force);
        w.bodies.fields.torque.set(torque);
        advance(w, 0.01);
        expect(loads[3]!.length).toBe(index);
        for (const [i, { body }] of bodies.entries()) {
          const actual = [
            ...getPosition(w, body).slice(0, 2),
            ...getLinearVelocity(w, body).slice(0, 2),
            getAngularVelocity(w, body).at(-1)!,
          ];
          const diff = Math.max(...actual.map((x, k) => Math.abs(x - expected[i]![k]!)));
          expect(diff).toBeLessThan(4e-7);
        }
      }
    }
  });
  it(
    'returns a force in newtons at an offset and handles pause and validation in ' + dims + 'D',
    () => {
      const w = createWorld({ dims, gravity: v(0, 0) });
      const body = addBody(w, { type: 'dynamic', mass: 2, inertia: dims === 2 ? [1] : [1, 1, 1] });
      const c = addCollider(w, body, {
        shape: ball,
        density: 1,
        contributesMass: false,
        offset: v(0, 1),
      });
      const pressure = 0.5 * 1.225 * 4;
      const expected = pressure * (dims === 2 ? 1 : Math.PI / 4);
      const loads = applyWind(w, c, v(8, 0), { maxSpeed: 2 });
      expect(loads.length).toBe(1);
      expect(loads[0]!.point).toEqual(v(0, 1));
      expect(loads[0]!.force[0]).toBeCloseTo(expected, 12);
      step(w, 0.1);
      expect(getLinearVelocity(w, body)[0]).toBeCloseTo(0.05 * expected, 10);
      expect(getAngularVelocity(w, body).at(-1)).toBeCloseTo(-0.1 * expected, 10);
      sleepBody(w, body);
      const before = checksum(w);
      for (const bad of [
        { wake: 10 },
        { lift: Infinity },
        { drag: NaN },
        { density: -1 },
        { maxSpeed: -0.5 },
        { unknown: 1 },
      ])
        expect(() => applyWind(w, c, v(2, 0), bad as { drag: number })).toThrow();
      expect(() => applyWind(w, c, [3])).toThrow();
      expect(checksum(w)).toBe(before);
      expect(applyWind(w, c, v(1, 2), { wake: false })).toEqual([]);
      expect(isSleeping(w, body)).toBe(true);
      setColliderEnabled(w, c, false);
      expect(applyWind(w, c, v(1, 2))).toEqual([]);
    }
  );
  it(
    'uses the core of a rounded box, respects density and does not consume a wake request on invalid input in ' +
      dims +
      'D',
    () => {
      const w = createWorld({ dims, gravity: v(0, 0) });
      const body = addBody(w, { type: 'dynamic' });
      const c = addCollider(w, body, {
        density: 1,
        shape:
          dims === 2
            ? { type: 'roundedRectangle', halfExtents: [0.5, 1], borderRadius: 0.2 }
            : { type: 'roundedBox', halfExtents: [0.5, 1, 0.75], borderRadius: 0.2 },
      });
      sleepBody(w, body);
      expect(() => applyWind(w, c, v(1e200, 0))).toThrow(/overflow/);
      expect(isSleeping(w, body)).toBe(true);
      const loads = applyWind(w, c, v(2, 0), { density: 0.5 });
      expect(loads.reduce((sum, l) => sum + l.force[0]!, 0)).toBeCloseTo(dims === 2 ? 2 : 3, 10);
      expect(isSleeping(w, body)).toBe(false);
      expect(applyWind(w, c, v(2, 0), { density: 0 })).toEqual([]);
    }
  );
}
