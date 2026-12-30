import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  checksum,
  createWorld,
  createScenario,
  createWasmStepper,
  findContacts,
  getAngularVelocity,
  getLinearVelocity,
  getMass,
  getPosition,
  loadScenario,
  restore,
  serializeScenario,
  setBodyType,
  setColliderMass,
  setColliderShape,
  setDensity,
  snapshot,
  step,
  type ShapeDescriptor,
} from '../src/index';

const samples = readFileSync(new URL('./fixtures/rapier-plane-mass.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((l) => l.split(',').map(Number));
const wasm = createWasmStepper();
for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const plane = {
    type: dims === 2 ? 'halfSpace2d' : 'halfSpace',
    normal: v(0, 1),
  } satisfies ShapeDescriptor;
  const ball: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 };
  const carrier = (mass: number, I: number) => ({ mass, inertia: dims === 2 ? [I] : [I, I, I] });
  for (const [name, advance] of [
    ['TS', step],
    ['WASM', wasm],
  ] as const) {
    it(
      name + ' reproduces ' + dims + 'D moving plane recoil and spin in frictionless impacts',
      () => {
        const cases = samples.filter(([d]) => d === dims);
        expect(cases).toHaveLength(48);
        for (const [, mass, I, x, speed, bounce, va, spin, vb, ya, yb] of cases) {
          const w = createWorld({ dims, gravity: v(0, 0) });
          const a = addBody(w, { type: 'dynamic', linearVelocity: v(0, speed!) });
          const material = { friction: 0, restitution: bounce!, density: 1 };
          addCollider(w, a, { ...material, shape: plane, massOverride: carrier(mass!, I!) });
          const b = addBody(w, {
            type: 'dynamic',
            mass: 1,
            position: v(x!, 0.25),
            linearVelocity: v(0, -3),
          });
          addCollider(w, b, { ...material, shape: ball, contributesMass: false });
          expect(getMass(w, a)).toBe(mass!);
          expect(findContacts(w)).toHaveLength(1);
          advance(w, 1 / 120);
          const first = getLinearVelocity(w, a)[1]!,
            second = getLinearVelocity(w, b)[1]!,
            rotation = getAngularVelocity(w, a).at(-1)!;
          const j = ((3 + speed!) * (1 + bounce!)) / (1 + 1 / mass! + (x! * x!) / I!);
          expect(first).toBeCloseTo(speed! - j / mass!, 9);
          expect(second).toBeCloseTo(j - 3, 9);
          expect(rotation).toBeCloseTo((-x! * j) / I!, 9);
          expect(
            Math.max(Math.abs(first - va!), Math.abs(rotation - spin!), Math.abs(second - vb!))
          ).toBeLessThan(3e-7);
          expect(Math.abs(getPosition(w, a)[1]! - ya!)).toBeLessThan(0.006113);
          expect(Math.abs(getPosition(w, b)[1]! - yb!)).toBeLessThan(0.015281);
          const saved = snapshot(w);
          advance(w, 1 / 120);
          const after = checksum(w);
          restore(w, saved);
          (name === 'TS' ? wasm : step)(w, 1 / 120);
          expect(checksum(w)).toBe(after);
        }
      }
    );
  }
  it(dims + 'D requires finite inertia through plane mass edits and owner changes', () => {
    const w = createWorld({ dims });
    const a = addBody(w, { type: 'dynamic' });
    const h = addCollider(w, a, { shape: plane, density: 1, massOverride: carrier(3, 1) });
    setColliderMass(w, h, carrier(5, 2));
    setColliderShape(w, h, { ...plane, normal: v(1, 0) });
    expect(getMass(w, a)).toBe(5);
    const before = snapshot(w);
    for (const bad of [
      () => setDensity(w, h, 1),
      () => setColliderMass(w, h, 2),
      () => setColliderMass(w, h, carrier(1, 0)),
      () =>
        addCollider(w, a, {
          shape: plane,
          density: 1,
          contributesMass: false,
          massOverride: carrier(1, 1),
        }),
    ]) {
      expect(bad).toThrow();
      expect(snapshot(w)).toEqual(before);
    }
    setBodyType(w, a, 'static');
    setBodyType(w, a, 'dynamic');
    expect(getMass(w, a)).toBe(5);
    setBodyType(w, a, 'static');
    setDensity(w, h, 1);
    expect(() => setBodyType(w, a, 'dynamic')).toThrow();
  });
  it(dims + 'D keeps the plane and mass frame in JSON and YAML', () => {
    const scene = createScenario({
      version: 1,
      world: { dims, gravity: v(0, 0) },
      assets: [
        {
          id: 'plate',
          body: { type: 'dynamic', linearVelocity: v(0, 0.5) },
          colliders: [
            {
              shape: plane,
              offset: v(0, 0.5),
              density: 1,
              massOverride: { ...carrier(4, 2), centroid: v(0, -0.5) },
            },
          ],
        },
      ],
      instances: [{ id: 'carrier', asset: 'plate' }],
    });
    for (const format of ['json', 'yaml'] as const) {
      const loaded = loadScenario(serializeScenario(scene.scenario, format), format);
      expect(checksum(loaded.world)).toBe(checksum(scene.world));
      expect(getMass(loaded.world, loaded.bodies.get('carrier')!)).toBe(4);
    }
  });
}
