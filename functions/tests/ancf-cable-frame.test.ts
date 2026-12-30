import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  createAncfCable,
  createSparseAncfCable,
  solveAncfCable,
  solveSparseAncfCable,
  stepAncfCable,
  stepSparseAncfCable,
  ancfCableFrameReactions,
  setAncfCableFrames,
  ancfCableResponse,
  stepAdaptive,
  serializeContinuum,
  loadContinuum,
  type AncfCableFrame,
  type AncfCableOptions,
} from '../src/index';

const zero = [0, 0, 0],
  X = [1, 0, 0];
const clamp: AncfCableFrame = { node: 0, position: zero, direction: X };
function cable(n: number, damped = false) {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({ position: [i / n, 0, 0], slope: X })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      young: 1e5,
      area: 0.01,
      inertia: 0.0001,
      density: 500,
      alphaDamp: damped ? 0.002 : 0,
    })),
  };
}
const options = { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 };
const close = (x: ArrayLike<number>, y: ArrayLike<number>, tol = 1e-10) => {
  expect(x.length).toBe(y.length);
  expect(Math.max(...Array.from(x, (a, i) => Math.abs(a - y[i]!)))).toBeLessThan(tol);
};
const rows = (suffix = '') =>
  readFileSync(new URL('./fixtures/chrono-ancf-frames' + suffix + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));

it('compares three meshes with native Chrono node and slope frame statics including reaction torque', () => {
  const records = rows().filter((r) => !r[2]);
  expect(records).toHaveLength(12);
  for (const n of [1, 2, 4]) {
    const m = createAncfCable({ ...cable(n), frames: [clamp] });
    for (const r of records.filter((r) => r[0] === n)) {
      m.load.set(r.slice(4, 7), 6 * n);
      solveAncfCable(m, { ...options, steps: 16 });
      const p = ancfCableFrameReactions(m)[0]!;
      const u = m.displacement.map((x, i) => m.rest[i]! + x);
      close([...p.position, ...p.slope, ...u.slice(-6)], r.slice(13, 25), 2e-8);
      close(p.force, r.slice(31, 34), 1e-8);
      close(p.torque, r.slice(34, 37), 3e-7);
      expect(p.slopeForce[0]).toBeCloseTo(0, 12);
    }
  }
}, 30000);

it('replays both moving native links separately and together with consistent inertia and optional structural damping', () => {
  const all = [...rows().filter((r) => r[2]), ...rows('-extended')];
  expect(all).toHaveLength(39);
  let checked = 0;
  for (const n of [2, 4])
    for (const mode of [1, 2, 3])
      for (const d of [1, 2]) {
        const samples = all.filter((r) => r[0] === n && r[1] === mode && r[2] === d);
        if (!samples.length) continue;
        const input = cable(n, d === 2);
        const m = d === 1 ? createAncfCable(input) : createSparseAncfCable(input);
        for (let i = 1; i <= 24; i++) {
          const s = 0.5 * (1 - Math.cos((Math.PI * i) / 24)),
            angle = 0.08 * s;
          const position = [0.003 * s, -0.005 * s, 0.001 * s];
          const direction = [Math.cos(angle), 0.8 * Math.sin(angle), -0.6 * Math.sin(angle)];
          setAncfCableFrames(m, [
            { node: 0, ...(mode & 1 && { position }), ...(mode & 2 && { direction }) },
          ]);
          m.load.set(i <= 12 ? [6, -4, 2] : zero, n * 6);
          if (m.type === 'ancf-cable') stepAncfCable(m, 0.002, options);
          else stepSparseAncfCable(m, 0.002, options);
          const r = samples.find((q) => q[3] === i);
          if (!r) continue;
          checked++;
          const p = ancfCableFrameReactions(m)[0]!;
          const u = m.displacement.map((x, j) => m.rest[j]! + x);
          close([...p.position, ...p.slope, ...u.slice(-6)], r.slice(13, 25), 1e-9);
          close(m.velocity.slice(-6), r.slice(25, 31), 2e-8);
          close([...p.force, ...p.torque], r.slice(31, 37), 5e-8);
        }
      }
  expect(checked).toBe(all.length);
}, 30000);

it('constrains two slope components and solves the third under homogeneous finite extension', () => {
  const a = [0.8, 0.48, -0.36],
    stretch = 1.12;
  const n = 3;
  // Two reaction entries distinguish coincident links at the same node.
  const frames = [
    { node: 0, position: zero },
    { node: 0, direction: a.map((x) => -5 * x) },
    { node: n, position: a.map((x) => x * stretch) },
  ];
  const input = {
    ...cable(n),
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: a.map((x) => (i * x) / n),
      slope: a,
    })),
    frames,
  };
  const m = createSparseAncfCable(input);
  solveSparseAncfCable(m, { ...options, steps: 6 });
  const [p, r, b] = ancfCableFrameReactions(m);
  const F = 0.5 * 1000 * stretch * (stretch ** 2 - 1);
  close(
    p!.force,
    a.map((x) => -F * x),
    1e-8
  );
  close(
    b!.force,
    a.map((x) => F * x),
    1e-8
  );
  close(p!.slopeForce, zero);
  close(
    r!.slope,
    a.map((x) => stretch * x)
  );
  close(r!.slopeForce, zero);
  close(r!.force, zero);
  close(r!.torque, zero);
});

it('transfers the world-space force and slope couple including inertia and damping into support reactions', () => {
  const o = cable(2, true),
    m = createAncfCable({ ...o, damping: 0.15 });
  const dt = 0.006;
  const x = [0.006, 0.008, -0.001],
    r = [1, 0.1, -0.05];
  m.velocity.set([0.01, 0.02, -0.04, 0.035, -0.06, 0.045], 6);
  const v = m.velocity.slice();
  setAncfCableFrames(m, [{ node: 1, position: x.map((a, i) => a + (i ? 0 : 0.5)), direction: r }]);
  stepAncfCable(m, dt, options);
  const p = ancfCableFrameReactions(m)[0]!;
  const j = ancfCableResponse(m);
  const inertia = m.massMatrix.matvec(
    Array.from(m.velocity, (w, i) => (w - v[i]!) / dt + 0.15 * w)
  );
  const balance = j.internal.map((y, i) => y + inertia[i]! - m.load[i]!);
  close(m.reaction, balance, 1e-7);
  close([...p.force, ...p.slopeForce], m.reaction.slice(6, 12));
  expect(Math.abs(p.slopeForce.reduce((s, w, i) => s + w * r[i]!, 0))).toBeLessThan(1e-9);
  expect(Math.hypot(...p.torque)).toBeGreaterThan(0.001);
});

it('round trips frame definitions and follows one consistent adaptive path across rejected trials', () => {
  const o = cable(1);
  const input: AncfCableOptions = {
    ...o,
    frames: [{ node: 0, position: [0.0001, 0, 0], direction: [1, 0.0002, 0] }],
  };
  for (const format of ['json', 'yaml'] as const) {
    const m = loadContinuum(
      serializeContinuum(
        {
          version: 1,
          type: format === 'json' ? 'ancf-cable' : 'sparse-ancf-cable',
          options: input,
        },
        format
      ),
      format
    );
    if (m.type !== 'ancf-cable' && m.type !== 'sparse-ancf-cable') throw Error(m.type);
    const initial = structuredClone([m.displacement, m.velocity, m.reaction, m.frames, m.time]);
    expect(() => stepAdaptive(m, 0.005, { maxAttempts: 1, maxStep: 0.001 })).toThrow();
    expect([m.displacement, m.velocity, m.reaction, m.frames, m.time]).toEqual(initial);
    const report = stepAdaptive(m, 0.005, {
      method: 'backward-euler',
      maxStep: 0.0025,
      relativeTolerance: 0.2,
      velocityTolerance: 0.05,
    });
    expect(report.accepted).toBeGreaterThanOrEqual(2);
    const p = ancfCableFrameReactions(m)[0]!;
    close(p.position, [0.0001, 0, 0]);
    close(m.velocity.slice(0, 3), [0.02, 0, 0]);
    expect(p.slope[1]! / p.slope[0]!).toBeCloseTo(0.0002, 11);
    setAncfCableFrames(m, []);
    expect(ancfCableFrameReactions(m)).toEqual([]);
  }
}, 30000);

it('rejects conflicting or degenerate frames and preserves accepted state after Newton failure', () => {
  const o = cable(1);
  const m = createSparseAncfCable({ ...o, frames: [clamp] });
  const before = m.frames;
  for (const frames of [
    [clamp, clamp],
    [{ node: 1 }],
    [{ node: 1, direction: zero }],
    [{ node: 2, position: zero }],
    [{ node: 1.1, direction: X }],
    [{ node: 0, position: [1, NaN, 3] }],
  ]) {
    expect(() => setAncfCableFrames(m, frames)).toThrow();
    expect(m.frames).toBe(before);
  }
  expect(() =>
    createAncfCable({
      nodes: [{ ...o.nodes[0]!, fixed: [false, false, false, true, false, false] }, o.nodes[1]!],
      elements: o.elements,
      frames: [clamp],
    })
  ).toThrow();
  m.load.set([1, -3, 1], 6);
  solveSparseAncfCable(m, { steps: 3 });
  setAncfCableFrames(m, [{ node: 0, position: [0.1, 0.02, -0.02], direction: [1, 0.6, 0.2] }]);
  const initial = structuredClone([m.displacement, m.velocity, m.previousLoad, m.reaction, m.time]);
  expect(() => stepSparseAncfCable(m, 0.02, { maxIterations: 1 })).toThrow();
  expect([m.displacement, m.velocity, m.previousLoad, m.reaction, m.time]).toEqual(initial);
});
