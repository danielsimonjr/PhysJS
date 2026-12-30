import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addJoint,
  createWorld,
  step,
  createWasmStepper,
  getLinearVelocity,
  getPosition,
  box2DContactHooks,
  box2DJointEvents,
  checksum,
  snapshot,
  restore,
  type World,
} from '../src/index';
import { createWasmPhases } from '../src/wasm';
import { rowSpeed, type SolverBody, type Row } from '../src/dynamics/solver';

const native = readFileSync(new URL('./fixtures/box2d-graph.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1, 11)
  .map((line) => line.split(' ').map(Number));

function rowSet(w: World, y: number) {
  const bodies = [0, 1, 2].map((i) => {
    const b = addBody(w, {
      type: i === 0 ? 'static' : 'dynamic',
      mass: 1,
      position: [i, y],
      linearVelocity: [[-0, -2, 0.5][i]!, 0],
    });
    addCollider(w, b, {
      shape: { type: 'circle', radius: 0.5 },
      density: 1,
      friction: 0,
      restitution: 0,
    });
    return b;
  });
  const joint = addJoint(w, {
    type: 'distance',
    bodyA: bodies[1]!,
    bodyB: bodies[2]!,
    anchorA: [1, y],
    anchorB: [2, y],
    restLength: 1,
  });
  return { bodies, joint };
}

for (const simd of ['off', 'auto'] as const) {
  const advance = createWasmStepper({ simd });
  it(
    'projects independent Box2D impact lanes and preserves native load decisions using ' + simd,
    () => {
      const w = createWorld({ dims: 2, gravity: [0, 0], solver: { sleeping: false } });
      const pairs = [rowSet(w, 0), rowSet(w, 4), rowSet(w, 8)];
      const thresholds = new Map(pairs.map((p) => [p.joint, { forceThreshold: 20 }]));
      const ref = structuredClone(w);
      let count = 0;
      for (const row of native) {
        if (row[1] === 6) restore(w, snapshot(w));
        step(ref, 0.01, box2DContactHooks(ref));
        advance(w, 0.01, box2DContactHooks(w));
        count += advance.constraintPairs;
        expect(checksum(w)).toBe(checksum(ref));
        expect(box2DJointEvents(w, thresholds)).toHaveLength(3 * row[3]!);
        for (const p of pairs)
          for (const i of [1, 2]) {
            const body = p.bodies[i]!,
              k = 7 + 5 * (i - 1);
            expect(Math.abs(getPosition(w, body)[0]! - row[k]!)).toBeLessThan(2e-6);
            expect(Math.abs(getLinearVelocity(w, body)[0]! - row[k + 2]!)).toBeLessThan(2e-5);
          }
      }
      expect(count).toBeGreaterThan(0);
      advance(createWorld({ dims: 2 }), 0.01);
      expect(advance.constraintPairs).toBe(0);
    }
  );

  for (const dims of [2, 3] as const)
    it(
      'preserves ' + dims + 'D contacts sharing only a fixed support using ' + simd,
      () => {
        const w = createWorld({
          dims,
          gravity: dims === 2 ? [0, -9.81] : [0, -9.81, 0],
          solver: { sleeping: false },
        });
        const floor = addBody(w, { type: 'static' });
        addCollider(w, floor, {
          density: 1,
          shape: {
            type: dims === 2 ? 'halfSpace2d' : 'halfSpace',
            normal: [0, 1, 0].slice(0, dims),
          },
        });
        for (let i = 0; i < 7; i++) {
          const b = addBody(w, {
            type: 'dynamic',
            mass: 1,
            position: [i * 3, 0.49, 0].slice(0, dims),
            linearVelocity: [0.2 * i, -i / 8, 0.07].slice(0, dims),
            angularVelocity: dims === 2 ? [0.3] : [0.3, 0.4, 0.5],
          });
          addCollider(w, b, {
            density: i + 1,
            friction: 0.5,
            restitution: 0.1,
            shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 },
          });
        }
        const ref = structuredClone(w);
        let count = 0;
        for (let i = 0; i < 25; i++) {
          step(ref, 0.005);
          advance(w, 0.005);
          count += advance.constraintPairs;
          expect(snapshot(w)).toEqual(snapshot(ref));
        }
        expect(count).toBeGreaterThan(0);
      },
      30000
    );

  it('keeps sequential dependencies and pairs independent distance rows using ' + simd, () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const anchor = addBody(w, { type: 'static' });
    const hub = addBody(w, { type: 'dynamic', mass: 3, position: [1, 0, 0] });
    for (const y of [-2, 2]) {
      const node = addBody(w, { type: 'dynamic', mass: 1, position: [2, y, 0] });
      addJoint(w, {
        type: 'distance',
        bodyA: hub,
        bodyB: node,
        anchorA: [1, 0, 0],
        anchorB: [2, y, 0],
        restLength: 2,
      });
    }
    advance(w, 0.01);
    expect(advance.constraintPairs).toBe(0);
    const other = addBody(w, { type: 'dynamic', mass: 1, position: [4, 0, 0] });
    addJoint(w, {
      type: 'distance',
      bodyA: anchor,
      bodyB: other,
      anchorA: [0, 0, 0],
      anchorB: [4, 0, 0],
      restLength: 3,
    });
    const ref = structuredClone(w);
    step(ref, 0.01);
    advance(w, 0.01);
    expect(advance.constraintPairs).toBeGreaterThan(0);
    expect(snapshot(w)).toEqual(snapshot(ref));
  });

  it('keeps the scalar projection order for signed, capped and compliant rows with ' + simd, () => {
    const { projectPair } = createWasmPhases({ simd });
    let seed = 123;
    const value = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2147483648 - 1;
    };
    const vector = () => [value(), value(), value()];
    const body = (slot: number): SolverBody => ({
      slot,
      v: vector(),
      w: vector(),
      inverseMass: 0,
      inverseInertia: [0, 0, 0],
      position: [0, 0, 0],
      rotation: [1, 0, 0, 0],
    });
    const build = (slot: number): Row => ({
      a: body(slot),
      b: body(slot + 1),
      linear: vector(),
      angularA: vector(),
      angularB: vector(),
      mass: Math.abs(value()),
      impulse: value(),
      target: value(),
      softness: Math.abs(value()),
      lower: -0.4,
      upper: 0.7,
    });
    for (let i = 0; i < 512; i++) {
      const a = build(0),
        b = build(2);
      const normal = i % 2 === 0;
      const expected = [a, b].map((r) =>
        Math.min(
          r.upper!,
          Math.max(
            normal ? 0 : r.lower!,
            r.impulse + r.mass * (r.target - rowSpeed(r) - r.softness! * r.impulse)
          )
        )
      );
      projectPair(a, b, normal);
      expect([a.impulse, b.impulse]).toEqual(expected);
    }
  });
}
