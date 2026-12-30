import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  setDensity,
  applyImpulse,
  createWorld,
  effectiveMassAtPoint,
  getBodyMassProperties,
  getAngularVelocity,
  getLinearVelocity,
  removeBody,
  setAxisLocks,
  setMassProperties,
  setRotation,
  snapshot,
  velocityAtPoint,
  restore,
} from '../src/index';

const samples = readFileSync(new URL('./fixtures/rapier-inertia.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const flags = (mask: number, n: number) => Array.from({ length: n }, (_, i) => !!(mask & (1 << i)));
const planar = (v: number[]) => [v[0]!, v[1]!, v[2] ?? 0];
const axial = (v: number[]) => (v.length === 1 ? [0, 0, v[0]!] : v);
function multiply(a: number[][], b: number[][]) {
  return a.map((row) => row.map((_, k) => row.reduce((s, v, i) => s + v * b[i]![k]!, 0)));
}

for (const dims of [2, 3] as const) {
  it(
    'predicts mass, angular mobility and point velocity under every lock mask in ' +
      dims +
      'D against Rapier',
    () => {
      const data = samples.filter((row) => row[0] === dims);
      expect(data.length).toBe(dims === 2 ? 32 : 256);
      let tensor = 0,
        speed = 0;
      for (const row of data) {
        const angle = [0, 0.37, -1.23, 2.1][row[1]!]!;
        const r = Math.sin(angle / 2) / 3;
        const w = createWorld({ dims });
        const b = addBody(w, {
          type: 'dynamic',
          mass: 3.25,
          inertia: dims === 2 ? [2.5] : [1, 2, 2.5],
          rotation: dims === 2 ? [angle] : [Math.cos(angle / 2), r, -2 * r, 2 * r],
        });
        setAxisLocks(w, b, {
          translation: flags(row[2]!, dims),
          rotation: flags(row[3]!, dims === 2 ? 1 : 3),
        });
        const point = [0.4, -0.9, 0.7].slice(0, dims);
        const impulse = [-2, 1.5, 4].slice(0, dims);
        const m = getBodyMassProperties(w, b);
        const inv = m.effectiveWorldInverseInertia;
        const projected = multiply(multiply(inv, m.effectiveAngularInertia), inv);
        inv
          .flat()
          .forEach((v, k) => expect(Math.abs(v - projected.flat()[k]!)).toBeLessThan(1e-12));
        const upper =
          dims === 2 ? [0, 0, 0, 0, 0, inv[0]![0]!] : inv.flatMap((values, i) => values.slice(i));
        const reported = [
          m.inverseMass,
          ...planar(m.effectiveInverseMass),
          ...axial(m.inversePrincipalInertia),
          ...upper,
        ];
        reported.forEach((v, k) => {
          tensor = Math.max(tensor, Math.abs(v - row[k + 4]!));
        });
        const mass = effectiveMassAtPoint(w, b, point, impulse);
        applyImpulse(w, b, impulse, point);
        const change = velocityAtPoint(w, b, point);
        const response = impulse.reduce((s, v, k) => s + v * change[k]!, 0);
        expect(response).toBeCloseTo(Math.hypot(...impulse) ** 2 / mass, 11);
        const values = [
          ...planar(getLinearVelocity(w, b)),
          ...axial(getAngularVelocity(w, b)),
          ...planar(change),
        ];
        values.forEach((v, k) => {
          speed = Math.max(speed, Math.abs(v - row[k + 17]!));
        });
      }
      expect(tensor).toBeLessThan(dims === 2 ? 1.2e-8 : 1.9e-7);
      expect(speed).toBeLessThan(dims === 2 ? 3.3e-8 : 1.3e-6);
    }
  );
}

it('measures the point response about the live mass centre and reads through a checkpoint', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'dynamic', mass: 3, inertia: [2], position: [0.5, 0.5] });
  const saved = snapshot(w);
  const m = getBodyMassProperties(w, b);
  expect(m.principalInertia).toEqual([2]);
  expect(m.effectiveAngularInertia).toEqual([[2]]);
  m.principalInertia[0] = 100;
  expect(getBodyMassProperties(w, b).principalInertia).toEqual([2]);
  expect(effectiveMassAtPoint(w, b, [0.5, 0.5], [0, -3])).toBe(3);
  expect(effectiveMassAtPoint(w, b, [2.5, 0.5], [0, -3])).toBeCloseTo(3 / 7, 14);
  expect(snapshot(w)).toEqual(saved);
  const copy = createWorld({ dims: 2 });
  restore(copy, saved);
  expect(getBodyMassProperties(copy, b)).toEqual(getBodyMassProperties(w, b));
  setAxisLocks(copy, b, { translation: [false, true] });
  expect(effectiveMassAtPoint(copy, b, [0.5, 0.5], [0, 1])).toBe(Infinity);
  expect(effectiveMassAtPoint(copy, b, [2.5, 0.5], [0, 1])).toBe(0.5);
});

it('rotates and resizes a three-dimensional tensor and preserves infinite principal moments', () => {
  const w = createWorld({ dims: 3 });
  const b = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 2, Infinity] });
  expect(getBodyMassProperties(w, b).effectiveAngularInertia).toEqual([
    [1, 0, 0],
    [0, 2, 0],
    [0, 0, 0],
  ]);
  setRotation(w, b, [0.5, 0.5, 0.5, 0.5]);
  expect(getBodyMassProperties(w, b).effectiveWorldInverseInertia).toEqual([
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0.5],
  ]);
  setMassProperties(w, b, 2, [3, 4, 5]);
  const p = getBodyMassProperties(w, b);
  expect(p.effectiveInverseMass).toEqual([0.5, 0.5, 0.5]);
  expect(p.principalInertia).toEqual([3, 4, 5]);
  expect(p.effectiveAngularInertia[0]![0]).toBeCloseTo(5, 12);
});

it('gives immobile bodies zero response and rejects invalid directions, points and handles', () => {
  const w = createWorld({ dims: 3 });
  for (const type of ['static', 'kinematic-position', 'kinematic-velocity'] as const) {
    const b = addBody(w, { type });
    expect(getBodyMassProperties(w, b).effectiveAngularInertia.flat()).toEqual(Array(9).fill(0));
    expect(effectiveMassAtPoint(w, b, [0, 1, 2], [1, 0, 0])).toBe(Infinity);
    expect(() => effectiveMassAtPoint(w, b, [0, 1, 2], [0, 0, 0])).toThrow();
    expect(() => effectiveMassAtPoint(w, b, [0, 1, 2], [1, 0, NaN])).toThrow();
    expect(() => effectiveMassAtPoint(w, b, [0, 1], [1, 0, 0])).toThrow();
    removeBody(w, b);
    expect(() => getBodyMassProperties(w, b)).toThrow();
  }
});

it('recalculates point mobility after recentering an offset collider', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'dynamic', massFrame: 'automatic' });
  const c = addCollider(w, b, { shape: { type: 'circle', radius: 1 }, offset: [0, 2], density: 1 });
  expect(effectiveMassAtPoint(w, b, [0, 2], [1, 0])).toBeCloseTo(Math.PI, 12);
  expect(effectiveMassAtPoint(w, b, [0, 0], [1, 0])).toBeCloseTo(Math.PI / 9, 12);
  setDensity(w, c, 3);
  expect(effectiveMassAtPoint(w, b, [0, 0], [1, 0])).toBeCloseTo(Math.PI / 3, 12);
});
