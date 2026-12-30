import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  addBody,
  createWorld,
  createWasmStepper,
  step,
  setKinematicTarget,
  getPosition,
  getAngularVelocity,
  createAncfCable,
  createSparseAncfCable,
  solveAncfCable,
  solveSparseAncfCable,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  createAncfCableFrameCoupling,
  stepCoupledAncfCable,
  snapshotAncfCableCoupling,
  restoreAncfCableCoupling,
  ancfCableFrameReactions,
  setAncfCableFrames,
  type AncfCableGuide,
  type AncfCableOptions,
} from '../src/index';

const X = [1, 0, 0],
  zero = [0, 0, 0],
  axis = [0.6, 0.48, 0.64],
  tangent = [-0.48, 0.856, -0.192];
const guide = (mode: number): AncfCableGuide =>
  mode % 2 === 1 ? { type: 'line', axis } : { type: 'plane', normal: axis };
function cable(n = 1, clamp = false): AncfCableOptions {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [i / n, 0, 0],
      slope: X,
      ...(i === 0 && clamp && { fixed: Array<boolean>(6).fill(true) }),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      young: 1e5,
      area: 0.01,
      inertia: 0.0001,
      density: 500,
    })),
  };
}
const rows = (suffix = '') =>
  readFileSync(new URL('./fixtures/chrono-ancf-guide' + suffix + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
const mul = (x: readonly number[], v: number) => x.map((a) => a * v);
const dot = (x: readonly number[], y: readonly number[]) =>
  x.reduce((sum, a, i) => sum + a * y[i]!, 0);
const cross = (x: readonly number[], y: readonly number[]) =>
  [0, 1, 2].map((i) => {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return x[j]! * y[k]! - x[k]! * y[j]!;
  });
const close = (x: ArrayLike<number>, y: ArrayLike<number>, tol = 1e-10) => {
  expect(x.length).toBe(y.length);
  expect(Math.max(...Array.from(x, (a, i) => Math.abs(a - y[i]!)))).toBeLessThan(tol);
};
const newton = { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 };
const wasm = createWasmStepper();
const blank = () => createWorld({ dims: 3, gravity: zero, solver: { sleeping: false } });
it('matches rotated Chrono ChLinkNodeFrameGeneric line and plane supports under load reversal and release', () => {
  const records = rows('-static');
  expect(records).toHaveLength(12);
  for (const mode of [1, 2, 3, 4]) {
    const n = mode > 2 ? 2 : 1;
    const m = (n === 1 ? createAncfCable : createSparseAncfCable)({
      ...cable(n, true),
      frames: [
        {
          node: n,
          position: X,
          guide: guide(mode),
          ...(mode > 2 && { direction: X }),
        },
      ],
    });
    const path = records.filter((r) => r[1] === mode);
    expect(path).toHaveLength(3);
    for (const r of path) {
      m.load.set(r.slice(3, 6), 6 * n);
      const settings = { ...newton, steps: 12 };
      if (m.type === 'ancf-cable') solveAncfCable(m, settings);
      else solveSparseAncfCable(m, settings);
      const p = ancfCableFrameReactions(m)[0]!;
      close([...p.position, ...p.slope], r.slice(6, 12), 1e-8);
      close([...p.force, ...p.torque], r.slice(12, 18), 1e-7);
      const slide = p.position.map((x, i) => x - X[i]!);
      if (mode % 2 === 1) {
        close(cross(slide, axis), zero);
        expect(Math.abs(dot(axis, p.force))).toBeLessThan(1e-8);
      } else {
        expect(Math.abs(dot(axis, slide))).toBeLessThan(1e-10);
        close(cross(axis, p.force), zero, 1e-8);
      }
      expect(Math.abs(dot(slide, p.force))).toBeLessThan(1e-10);
    }
  }
}, 30000);

it('follows dynamic rotated guides and measures reaction torque about a moving Chrono body centre', () => {
  const records = rows();
  expect(records).toHaveLength(8);
  for (const mode of [1, 2, 3, 4]) {
    const n = mode > 2 ? 2 : 1,
      rate = n;
    const w = blank(),
      m = (n === 1 ? createAncfCable : createSparseAncfCable)(cable(n));
    const body = addBody(w, {
      type: 'dynamic',
      mass: 3,
      inertia: [0.08, 0.08, 0.08],
      position: [1, 0.12, -0.04],
      linearVelocity: [0.025, 0.05, -0.035],
      angularVelocity: [0.12, -0.21, 0.16],
    });
    const slide = mode % 2 === 1 ? axis : tangent;
    const offset = [0, -0.12, 0.04].map((v, i) => v + (n === 1 ? 0.2 : 0) * slide[i]!);
    const c = createAncfCableFrameCoupling(w, m, [
      {
        node: n,
        body,
        mode: mode > 2 ? 'both' : 'position',
        offset,
        guide: guide(mode),
      },
    ]);
    const path = records.filter((r) => r[1] === mode);
    expect(path).toHaveLength(2);
    for (const r of path) {
      const result = stepCoupledAncfCable(c, 0.002 / rate, {
        advance: mode % 2 === 1 ? step : wasm,
        newton,
        relativeTolerance: 1e-9,
        forceTolerance: 1e-8,
        torqueTolerance: 1e-9,
      });
      const row = result.frameReactions![0]!,
        load = result.loads[0]!;
      const p = getPosition(w, body);
      close(p, r.slice(5, 8), 2e-8);
      close(getAngularVelocity(w, body), r.slice(14, 17), 7e-5);
      close(row.position, r.slice(17, 20), 2e-7);
      close(load.force, r.slice(26, 29), 0.001);
      close(load.torque, r.slice(29, 32), 0.0002);
      const moment = cross(
        row.position.map((x, i) => x - p[i]!),
        row.force
      );
      close(
        load.torque,
        moment.map((v, i) => -v - row.torque[i]!)
      );
    }
  }
}, 30000);

it('allows uniform stretch along free axes while transferring only constrained forces', () => {
  const stretch = 1.02,
    axial = 500 * stretch * (stretch ** 2 - 1);
  const options: AncfCableGuide[] = [
    { type: 'line', axis: mul(X, -2) },
    { type: 'plane', normal: [0, -8, 0] },
  ];
  for (const g of options) {
    const m = createAncfCable({
      ...cable(),
      frames: [
        { node: 0, position: zero, direction: X },
        { node: 1, position: [0.5, 0, 0], guide: g },
      ],
    });
    m.load.set([axial, 6, 0], 6);
    solveAncfCable(m, { ...newton, steps: 4 });
    const [root, end] = ancfCableFrameReactions(m);
    close(root!.force, [-axial, 0, 0], 1e-8);
    close(root!.slope, [stretch, 0, 0]);
    close(end!.position, [stretch, 0, 0]);
    close(end!.force, [0, -6, 0], 1e-8);
  }
});

it('keeps prescribed sliding through JSON, YAML, substeps and rejected adaptive trials', () => {
  const input = cable();
  for (const format of ['json', 'yaml'] as const) {
    const options: AncfCableOptions = {
      ...input,
      nodes: input.nodes.map((p) => ({ ...p, velocity: [0.1, 0, 0, 0, 0, 0] })),
      frames: [
        { node: 0, position: [1, 0, 0], guide: { type: 'line', axis: X } },
        { node: 1, position: zero, guide: { type: 'plane', normal: [0, 1, 0] } },
      ],
    };
    const m = loadContinuum(
      serializeContinuum(
        { version: 1, type: format === 'json' ? 'ancf-cable' : 'sparse-ancf-cable', options },
        format
      ),
      format
    );
    if (m.type !== 'ancf-cable' && m.type !== 'sparse-ancf-cable') throw Error(m.type);
    const saved = structuredClone([m.displacement, m.velocity, m.reaction, m.frames, m.time]);
    expect(() => stepAdaptive(m, 0.02, { maxStep: 0.01, maxAttempts: 1 })).toThrow();
    expect([m.displacement, m.velocity, m.reaction, m.frames, m.time]).toEqual(saved);
    const report = stepAdaptive(m, 0.02, { maxStep: 0.01, method: 'backward-euler' });
    expect(report.accepted).toBeGreaterThanOrEqual(2);
    for (const r of ancfCableFrameReactions(m)) {
      close(r.position, [r.node + 0.002, 0, 0]);
      close(r.force, zero, 1e-8);
    }
  }
});

it('replays both guide kinds, rejects excessive turns and preserves the motion target after failure', () => {
  const w = blank(),
    m = createSparseAncfCable({
      ...cable(),
      frames: [{ node: 0, position: zero, guide: { type: 'plane', normal: [1, -2, 3] } }],
    });
  const body = addBody(w, { type: 'kinematic-position', position: X });
  const c = createAncfCableFrameCoupling(w, m, [
    { node: 1, body, guide: { type: 'line', axis: [3, -2, 1] } },
  ]);
  const options = { advance: wasm, newton };
  setKinematicTarget(w, body, [1, 0.0001, 0], [Math.cos(0.01), 0, 0, Math.sin(0.01)]);
  const checkpoint = snapshotAncfCableCoupling(c);
  const first = stepCoupledAncfCable(c, 0.002, options);
  const copy = restoreAncfCableCoupling(blank(), createSparseAncfCable(cable()), checkpoint);
  expect(stepCoupledAncfCable(copy, 0.002, options)).toEqual(first);
  expect(copy.frames).toEqual(c.frames);
  expect(copy.cable.frames).toEqual(m.frames);
  expect(copy.cable.velocity).toEqual(m.velocity);
  setKinematicTarget(w, body, X, [0.5, 0, 0, Math.sqrt(0.75)]);
  const saved = new Uint8Array(snapshotAncfCableCoupling(c));
  expect(() => stepCoupledAncfCable(c, 0.002, options)).toThrow(/turn/);
  expect(new Uint8Array(snapshotAncfCableCoupling(c))).toEqual(saved);
});

it('rejects ill-defined, duplicate and incompatible guides without changing prior supports', () => {
  const m = createAncfCable(cable()),
    w = blank();
  const body = addBody(w, { type: 'static' });
  setAncfCableFrames(m, [{ node: 1, position: X, guide: guide(2) }]);
  const initial = m.frames;
  for (const invalid of [
    { type: 'line', axis: zero },
    { type: 'plane', normal: zero },
    { type: 'plane', normal: [0, NaN, 1] },
    { type: 'line', axis: X, normal: X },
    { type: 'line', normal: X },
    { type: 'surface', axis: X },
    null,
  ]) {
    expect(() =>
      setAncfCableFrames(m, [{ node: 0, position: zero, guide: invalid as AncfCableGuide }])
    ).toThrow();
    expect(() =>
      createAncfCableFrameCoupling(w, m, [{ node: 0, body, guide: invalid as AncfCableGuide }])
    ).toThrow();
  }
  expect(() => setAncfCableFrames(m, [{ node: 0, direction: X, guide: guide(1) }])).toThrow(
    /position/
  );
  expect(() => createAncfCableFrameCoupling(w, m, [{ node: 1, body, guide: guide(1) }])).toThrow(
    /Duplicate/
  );
  expect(() =>
    createAncfCableFrameCoupling(w, m, [{ node: 0, body, mode: 'direction', guide: guide(1) }])
  ).toThrow();
  expect(m.frames).toBe(initial);
});
