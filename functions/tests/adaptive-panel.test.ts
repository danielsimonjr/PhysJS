import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  quaternionConjugate as inverse,
  quaternionMultiply as multiply,
  quaternionRotate as rotate,
  quaternionFromAxisAngle as turn,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialShell,
  createSparseSpatialShell,
  stepAdaptive,
  AdaptiveStepError,
  type SpatialShellOptions,
  type SpatialShell,
  type SparseSpatialShell,
} from '../src/continuum';

type Model = SpatialShell | SparseSpatialShell;
const t = 0.064,
  h = 0.04,
  m = 5;
const transverse = (m * (1 + h * h)) / 48,
  polar = (2 * m) / 48;
const spin = [4, -3, 6];
const precession = [4, -3, (6 * polar) / transverse];
const relative = 6 - precession[2]!;
const identity = [1, 0, 0, 0],
  tilt = turn([1, -2, 3], 0.82);
const fixed = [true, true, true, true, true, true];
function plate(frame = identity): SpatialShellOptions {
  return {
    nodes: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
    ].map((p, i) => ({
      position: rotate(frame, p),
      fixed: i ? fixed : [true, true, true, false, false, false],
    })),
    elements: [
      {
        nodes: [0, 1, 2, 3],
        formulation: 'reissner',
        inertia: 'panel',
        thickness: h,
        density: 500,
        young: 1e-10,
        poisson: 0.25,
      },
    ],
  };
}
function exact(time: number, frame = identity) {
  const q1 = turn(precession, Math.hypot(...precession) * time);
  const q2 = turn([0, 0, 1], relative * time);
  const omega = precession.map((x, j) => x + relative * rotate(q1, [0, 0, 1])[j]!);
  return {
    q: multiply(multiply(frame, multiply(q1, q2)), inverse(frame)),
    w: rotate(frame, omega),
  };
}
const diff = (a: number[], b: number[]) => Math.max(...a.map((x, i) => Math.abs(x - b[i]!)));
function read(s: Model, frame = identity) {
  const q = Array.from(s.rotation.slice(0, 4)),
    w = Array.from(s.velocity.slice(3, 6));
  const n = rotate(q, rotate(frame, [0, 0, 1]));
  const rate = n.reduce((sum, x, i) => sum + x * w[i]!, 0);
  const L = w.map((x, i) => transverse * x + (polar - transverse) * rate * n[i]!);
  return { q, w, L };
}
function solve(s: Model, n: number, frame = identity) {
  s.velocity.set(rotate(frame, spin), 3);
  const initial = read(s, frame);
  const r = stepAdaptive(s, t, {
    maxStep: t / n,
    relativeTolerance: 0,
    rotationTolerance: 1,
    angularVelocityTolerance: 10,
    newton: { relativeTolerance: 1e-12, absoluteTolerance: 1e-10 },
  });
  expect(r.accepted).toBe(n);
  expect(r.method).toBe('sdirk2');
  const out = read(s, frame);
  expect(diff(out.L, initial.L)).toBeLessThan(1e-9);
  return out;
}
it('preserves world spin momentum and recovers second order precession in an inclined panel with products of inertia', () => {
  for (const frame of [identity, tilt]) {
    const reference = exact(t, frame);
    let e1 = 0,
      e2 = 0;
    for (const n of [1, 2, 4, 8]) {
      const input = plate(frame);
      const s = n === 4 ? createSparseSpatialShell(input) : createSpatialShell(input);
      if (frame === tilt) expect(s.rotaryProducts!.some((x) => Math.abs(x) > 0.01)).toBe(true);
      const out = solve(s, n, frame);
      const q = diff(reference.q, out.q),
        w = diff(reference.w, out.w);
      if (n > 1) {
        expect(e1 / q).toBeGreaterThan(3.6);
        expect(e2 / w).toBeGreaterThan(3.6);
      }
      e1 = q;
      e2 = w;
    }
  }
}, 90000);

it('tracks an imposed angular impulse and rolls back all stages on exhausted retries', () => {
  const s = createSparseSpatialShell(plate(tilt));
  const torque = [0.4, -0.8, 1.3];
  s.load.set(torque, 3);
  s.velocity.set(rotate(tilt, spin), 3);
  const before = structuredClone(s),
    initial = read(s, tilt);
  expect(() => stepAdaptive(s, t, { initialStep: t / 4, maxAttempts: 1 })).toThrow(
    AdaptiveStepError
  );
  expect(s).toEqual(before);
  const r = stepAdaptive(s, t, { relativeTolerance: 0.0005 });
  expect(r.rejected).toBeGreaterThan(0);
  const out = read(s, tilt);
  expect(
    diff(
      out.L,
      initial.L.map((v, i) => v + t * torque[i]!)
    )
  ).toBeLessThan(1e-8);
}, 60000);

it('compares free precession with an equivalent gyroscopic body measured in Chrono 10', () => {
  const rows = readFileSync(new URL('fixtures/chrono-panel-top.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
  expect(rows).toHaveLength(16);
  const final = solve(createSpatialShell(plate()), 8);
  for (const row of rows) {
    const rate = row[0]!,
      time = row[2]!;
    const reference = exact(time);
    const q = row.slice(3, 7),
      w = row.slice(7, 10);
    expect(diff(reference.q, q)).toBeLessThan(0.0004 / rate);
    expect(diff(reference.w, w)).toBeLessThan(0.0114 / rate);
    if (rate === 64 && time === t) {
      expect(diff(final.q, q)).toBeLessThan(0.0001);
      expect(diff(final.w, w)).toBeLessThan(0.002);
    }
  }
}, 30000);
