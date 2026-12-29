import { expect, it } from 'bun:test';
import {
  createWorld,
  addBody,
  addCollider,
  getLinearVelocity,
  getCollider,
  step,
  createWasmStepper,
  setMaterialRules,
  setSurfaceVelocity,
  setAxisLocks,
  checksum,
  snapshot,
  restore,
  type CombineRule,
} from '../src/index';

it('uses the higher-priority explicit coefficient rule in either collider order', () => {
  const result = (a: CombineRule, b: CombineRule, reverse: boolean) => {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const moving = addBody(w, { type: 'dynamic', position: [0, 1], linearVelocity: [0, -4] });
    const wall = addBody(w, { type: 'static' });
    const shape = { type: 'circle', radius: 0.5 } as const;
    const first = () =>
      addCollider(w, moving, { shape, density: 1, restitution: 0.25, combine: { restitution: a } });
    const second = () =>
      addCollider(w, wall, { shape, density: 1, restitution: 0.75, combine: { restitution: b } });
    for (const make of reverse ? [second, first] : [first, second]) make();
    step(w, 0.01);
    return getLinearVelocity(w, moving)[1];
  };
  for (const reverse of [true, false]) {
    expect(result('average', 'average', reverse)).toBeCloseTo(2, 10);
    expect(result('average', 'min', reverse)).toBeCloseTo(1, 10);
    expect(result('multiply', 'min', reverse)).toBeCloseTo(0.75, 10);
    expect(result('max', 'multiply', reverse)).toBeCloseTo(3, 10);
  }
});

it('drives a belt in collider coordinates and bounds the tangential impulse by friction', () => {
  for (const advance of [step, createWasmStepper()]) {
    const w = createWorld({ dims: 2, gravity: [0, -10] });
    const b = addBody(w, { type: 'dynamic', position: [0, 0.5] });
    setAxisLocks(w, b, { rotation: true });
    addCollider(w, b, { shape: { type: 'circle', radius: 0.5 }, density: 1, friction: 1 });
    const f = addBody(w, { type: 'static', position: [0, -1] });
    const velocity = [0, -2];
    const belt = addCollider(w, f, {
      shape: { type: 'rectangle', halfExtents: [1, 5] },
      rotation: [Math.PI / 2],
      surfaceVelocity: velocity,
      density: 1,
      friction: 0.25,
    });
    velocity[1] = 5;
    const before = snapshot(w);
    advance(w, 0.1);
    expect(getLinearVelocity(w, b)[0]).toBeCloseTo(0.5, 8);
    restore(w, before);
    setMaterialRules(w, belt, { friction: 'min' });
    setSurfaceVelocity(w, belt, [5, 2]);
    advance(w, 0.1);
    expect(getLinearVelocity(w, b)[0]).toBeCloseTo(-0.25, 8);
    expect(getLinearVelocity(w, b)[1]).toBeCloseTo(0, 8);
    expect(getCollider(w, belt)!.combine).toEqual({ friction: 'min' });
    const after = checksum(w);
    expect(() => setMaterialRules(w, belt, { friction: 'sum' as CombineRule })).toThrow();
    expect(() => setSurfaceVelocity(w, belt, [0, NaN])).toThrow();
    expect(checksum(w)).toBe(after);
  }
});

it('uses relative surface velocity for diagonal 3D belts on two bodies', () => {
  const w = createWorld({ dims: 3, gravity: [0, -10, 0] });
  const floor = addBody(w, { type: 'static', position: [0, -1, 0] });
  addCollider(w, floor, {
    shape: { type: 'box', halfExtents: [10, 1, 10] },
    density: 1,
    friction: 10,
    surfaceVelocity: [0.5, 100, 1],
  });
  const b = addBody(w, { type: 'dynamic', position: [0, 0.5, 0] });
  addCollider(w, b, {
    shape: { type: 'sphere', radius: 0.5 },
    density: 1,
    friction: 10,
    surfaceVelocity: [0.5, 1, 0.25],
  });
  setAxisLocks(w, b, { rotation: true });
  step(w, 0.1);
  expect(getLinearVelocity(w, b)[0]).toBeCloseTo(0, 8);
  expect(getLinearVelocity(w, b)[1]).toBeCloseTo(0, 8);
  expect(getLinearVelocity(w, b)[2]).toBeCloseTo(0.75, 8);
});
