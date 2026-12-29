/** Externally measured data and tolerances are described in docs/design/REFERENCE_IMPACT.md. */
import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  getLinearVelocity,
  getPosition,
  getMass,
  createWorld,
  step,
  createWasmStepper,
} from '../src/index';
import reference from './fixtures/head-on.json';

for (const [name, capture] of Object.entries(reference)) {
  it(`compares an unequal-mass impact against ${name} ${capture.version} on both backends`, () => {
    const dims = capture.dimensions === 2 ? 2 : 3;
    const vector = (x: number, y: number) => [x, y, 0].slice(0, dims);
    for (const advance of [step, createWasmStepper()]) {
      const w = createWorld({ dims, gravity: vector(0, -9.81) });
      const bodies = [-1, 1].map((x, i) => {
        const b = addBody(w, {
          type: 'dynamic',
          position: vector(x, 2),
          linearVelocity: vector(-2 * x, 0),
        });
        addCollider(w, b, {
          shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 },
          density: 1 + i,
          friction: 0,
          restitution: 0.75,
        });
        expect(Math.abs(getMass(w, b) - capture.mass[i]!)).toBeLessThan(1e-7);
        return b;
      });
      let reversal = 0;
      const measured = capture.samples.find((row) => row[3]! < 0)![0]!;
      for (const row of capture.samples) {
        const frame = row[0]!;
        while (w.steps < frame) {
          advance(w, 1 / 120);
          if (!reversal && getLinearVelocity(w, bodies[0]!)[0]! < 0) reversal = w.steps;
        }
        for (const [i, b] of bodies.entries()) {
          const p = getPosition(w, b),
            v = getLinearVelocity(w, b);
          const index = 1 + 4 * i;
          const dx = Math.abs(p[0]! - row[index]!);
          const dy = Math.abs(p[1]! - row[index + 1]!);
          // Frame 31 straddles the velocity discontinuity for Box3D.
          const boundX =
            frame <= 30 ? 1e-6 : name === 'box3d' ? 0.057 : name === 'chrono' ? 1e-8 : 0.017;
          const boundY = name.startsWith('rapier') ? (0.031 * frame) / 120 : 4e-6;
          expect(dx).toBeLessThan(boundX);
          expect(dy).toBeLessThan(boundY);
          if (frame >= measured === reversal > 0)
            expect(Math.abs(v[0]! - row[index + 2]!)).toBeLessThan(1e-6);
          expect(Math.abs(v[1]! - row[index + 3]!)).toBeLessThan(2e-5);
          if (dims === 3) expect([p[2], v[2]]).toEqual([0, 0]);
        }
      }
      expect(reversal).toBe(31);
      expect(Math.abs(measured - reversal)).toBeLessThanOrEqual(name === 'box3d' ? 1 : 0);
      // The closed-form restitution solution gives a stricter invariant than the floats.
      const [a, b] = bodies.map((h) => getLinearVelocity(w, h)[0]!);
      expect(a! + 2 * b!).toBeCloseTo(-2, 10);
      expect((b! - a!) / 4).toBeCloseTo(0.75, 10);
    }
  });
}
