import { it, expect } from 'bun:test';
import {
  createWorld,
  addBody,
  addCollider,
  applyImpulse,
  setAxisLocks,
  step,
  setGravity,
  setGravityScale,
  setBodyType,
  setDamping,
  createWasmStepper,
  getPosition,
  getRotation,
  setLinearVelocity,
  getLinearVelocity,
  getAngularVelocity,
  setMassProperties,
  getMass,
  getCollider,
  setDensity,
  setColliderMaterial,
  snapshot,
  restore,
  sleepBody,
  isSleeping,
} from '../src/index';

it('enforces locks on setters, impulses, gravity and contact for both steppers', () => {
  for (const advance of [step, createWasmStepper()]) {
    const w = createWorld({ dims: 2 });
    const b = addBody(w, { type: 'dynamic', mass: 1, inertia: [1] });
    setAxisLocks(w, b, { translation: [false, true], rotation: true });
    setLinearVelocity(w, b, [0, 2]);
    applyImpulse(w, b, [1, 2], [0, 1]);
    expect(getLinearVelocity(w, b)).toEqual([1, 0]);
    expect(getAngularVelocity(w, b)).toEqual([0]);
    const saved = snapshot(w);
    setAxisLocks(w, b, {});
    restore(w, saved);
    advance(w, 0.5);
    expect(getPosition(w, b)).toEqual([0.5, 0]);
    expect(getRotation(w, b)).toEqual([0]);
    setAxisLocks(w, b, {});
    advance(w, 0.5);
    expect(getPosition(w, b)[1]).toBeLessThan(-2);
  }
});
it('uses directional effective mass in constraints', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const a = addBody(w, { type: 'dynamic', position: [0, 0] });
  const b = addBody(w, { type: 'dynamic', position: [1, 0], linearVelocity: [-2, 0] });
  for (const h of [a, b]) addCollider(w, h, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  setAxisLocks(w, a, { translation: [true, false] });
  step(w, 0.1);
  expect(getPosition(w, a)).toEqual([0, 0]);
  expect(getLinearVelocity(w, b)[0]).toBeCloseTo(0, 7);
});
it('updates a collider and changes body type without replacing handles', () => {
  const w = createWorld({ dims: 3 });
  const b = addBody(w, { type: 'static' });
  const c = addCollider(w, b, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 4 });
  setBodyType(w, b, 'dynamic');
  expect(getMass(w, b)).toBe(4);
  setDensity(w, c, 3);
  setColliderMaterial(w, c, { spinningFriction: 0.02, restitution: 0.3 });
  expect(getMass(w, b)).toBe(3);
  expect(getCollider(w, c)!.restitution).toBe(0.3);
  setMassProperties(w, b, 2, [1, 2, 3]);
  expect(getMass(w, b)).toBe(2);
  sleepBody(w, b);
  expect(isSleeping(w, b)).toBe(true);
  setGravity(w, [0, -10, 0]);
  expect(isSleeping(w, b)).toBe(false);
  setDamping(w, b, 2, 0);
  setGravityScale(w, b, 0.5);
  step(w, 0.5);
  expect(getLinearVelocity(w, b)[1]).toBeCloseTo(-1.25);
  setBodyType(w, b, 'static');
  expect(getMass(w, b)).toBe(Infinity);
  expect(getLinearVelocity(w, b)).toEqual([0, 0, 0]);
});
