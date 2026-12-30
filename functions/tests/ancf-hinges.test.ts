import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  createAncfCable,
  createSparseAncfCable,
  solveAncfCable,
  solveSparseAncfCable,
  stepAncfCable,
  stepSparseAncfCable,
  stepAdaptive,
  ancfCableResponse,
  ancfCableHingeReactions,
  ancfCableFrameReactions,
  setAncfCableFrames,
  discoverAncfCablePairs,
  sampleAncfCablePairs,
  createWorld,
  addBody,
  getLinearVelocity,
  createWasmStepper,
  step,
  createAncfCableFrameCoupling,
  stepCoupledAncfCable,
  restoreAncfCableCoupling,
  snapshotAncfCableCoupling,
  serializeContinuum,
  loadContinuum,
  sparseAncfCableResponse,
  type AncfCableOptions,
  type AncfCableNode,
  type AncfCableElement,
  type AncfCable,
  type SparseAncfCable,
} from '../src/index';
const zero = [0, 0, 0],
  axes = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
const settings = { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 };
const close = (x: ArrayLike<number>, y: ArrayLike<number>, tol = 1e-10) => {
  expect(x.length).toBe(y.length);
  expect(Math.max(...Array.from(x, (a, i) => Math.abs(a - y[i]!)))).toBeLessThan(tol);
};
function network(n = 1, arms = 2, damped = false, clamp = true): AncfCableOptions {
  const nodes: AncfCableNode[] = [],
    elements: AncfCableElement[] = [],
    ends: number[] = [];
  for (const axis of axes.slice(0, arms)) {
    for (let j = 0; j <= n; j++) {
      const i = nodes.length;
      nodes.push({
        position: axis.map((x) => (x * (j - n)) / n),
        slope: axis,
        fixed: Array<boolean>(6).fill(!j && clamp),
      });
      if (j > 0)
        elements.push({
          nodes: [i - 1, i],
          young: 1e5,
          density: 500,
          area: 0.01,
          inertia: 0.0001,
          alphaDamp: damped ? 0.002 : 0,
        });
    }
    ends.push(nodes.length - 1);
  }
  return { nodes, elements, hinges: [{ nodes: ends }] };
}

it('agrees with native ChLinkNodeNode force transfer and each independent slope for two and three branches', () => {
  const rows = readFileSync(new URL('./fixtures/chrono-ancf-hinges.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
  expect(rows).toHaveLength(21);
  let checked = 0;
  for (const [n, arms, mode] of [
    [1, 2, 0],
    [2, 3, 0],
    [2, 2, 1],
    [1, 3, 2],
  ] as const) {
    const input = network(n, arms, mode === 2);
    const m = (arms === 2 ? createAncfCable : createSparseAncfCable)(input);
    for (let j = 1; j <= (mode ? 12 : 3); j++) {
      const factor = mode ? (j <= 6 ? 1 : 0) : [0, 1, -0.5, 0][j]!;
      m.load.set(
        [2, -3, 1].map((x) => factor * x),
        6 * n
      );
      m.load.set(
        [-0.5, 0.2, 1].map((x) => factor * x),
        6 * (2 * n + 1)
      );
      if (m.type === 'ancf-cable') {
        if (mode) stepAncfCable(m, 0.002, settings);
        else solveAncfCable(m, { ...settings, steps: 12 });
      } else if (mode) stepSparseAncfCable(m, 0.002, settings);
      else solveSparseAncfCable(m, { ...settings, steps: 12 });
      const reports = ancfCableHingeReactions(m);
      expect(reports).toHaveLength(arms - 1);
      for (const r of rows.filter(
        (r) => r[0] === n && r[1] === arms && r[2] === mode && r[3] === j
      )) {
        checked++;
        const other = (n + 1) * (1 + r[4]!) - 1;
        const row = reports[r[4]! - 1]!;
        expect([row.hinge, row.primary, row.other]).toEqual([0, n, other]);
        const current = (i: number) =>
          [0, 1, 2].map((d) => m.rest[i + d]! + m.displacement[i + d]!);
        close(row.position, r.slice(5, 8));
        close(current(6 * other), row.position, 1e-15);
        close(current(6 * other), r.slice(8, 11));
        close(current(6 * n + 3), r.slice(11, 14));
        close(current(6 * other + 3), r.slice(14, 17));
        close(m.velocity.slice(6 * other, 6 * other + 3), r.slice(17, 20));
        close(row.forceOnPrimary, r.slice(20, 23), 1e-8);
        close(row.forceOnOther, r.slice(23, 26), 1e-8);
      }
    }
  }
  expect(checked).toBe(rows.length);
}, 30000);

it('distinguishes the external support from individual branch reactions and sums the virtual work exactly', () => {
  const c = createAncfCable({ ...network(1, 3), frames: [{ node: 1, position: zero }] });
  c.load.set([3, 4, 5], 6);
  c.load.set([-2, 1, 5], 18);
  c.load.set([8, 3, -1], 30);
  solveAncfCable(c, settings);
  close(c.displacement, new Float64Array(c.rest.length));
  const links = ancfCableHingeReactions(c);
  close(links[0]!.forceOnPrimary, [-2, 1, 5]);
  close(links[1]!.forceOnPrimary, [8, 3, -1]);
  close(ancfCableFrameReactions(c)[0]!.force, [-9, -8, -9]);
  for (let i = 0; i < c.rest.length; i++) expect(c.reaction[i]).toBeCloseTo(-c.load[i]!, 12);
  // A prescribed guide removes only one of the joint's three coordinates.
  setAncfCableFrames(c, [{ node: 1, position: zero, guide: { type: 'plane', normal: [1, 1, 0] } }]);
  solveAncfCable(c, { ...settings, steps: 4 });
  const p = ancfCableFrameReactions(c)[0]!;
  expect(p.position[2]).toBeGreaterThan(0.001);
  expect(p.force[0]).toBeCloseTo(p.force[1]!, 10);
  expect(p.force[2]).toBeCloseTo(0, 12);
  expect(p.position[0]! + p.position[1]!).toBeCloseTo(0, 12);
  const internal = ancfCableResponse(c).internal;
  close(
    c.reaction,
    internal.map((x, i) => x - c.load[i]!),
    1e-8
  );
});

function momentum(m: AncfCable | SparseAncfCable) {
  const p = m.massMatrix.matvec(Array.from(m.velocity));
  const result = [0, 0, 0];
  for (let i = 0; i < p.length; i++) if (i % 6 < 3) result[i % 6]! += p[i]!;
  return result;
}
it('transfers a velocity jump through the consistent mass with no external impulse', () => {
  const original = network(1, 3, false, false);
  const nodes = original.nodes.map((node, i) => ({
    ...node,
    velocity: [...[0.2, -0.1, 0.05].map((x) => x * (1 + i)), 0, 0, 0],
    mass: 0.1 * i,
  }));
  for (const create of [createAncfCable, createSparseAncfCable]) {
    const m = create({ ...original, nodes });
    const before = momentum(m);
    const initial = m.velocity.slice();
    if (m.type === 'ancf-cable') stepAncfCable(m, 0.002, settings);
    else stepSparseAncfCable(m, 0.002, settings);
    close(momentum(m), before, 1e-9);
    const inertial = m.massMatrix.matvec(
      Array.from(m.velocity, (x, i) => (x - initial[i]!) / 0.002)
    );
    const internal = (m.type === 'ancf-cable' ? ancfCableResponse(m) : sparseAncfCableResponse(m))
      .internal;
    close(
      m.reaction,
      internal.map((v, i) => v + inertial[i]!),
      1e-7
    );
    for (const { other, forceOnOther } of ancfCableHingeReactions(m)) {
      close(m.velocity.slice(6 * other, 6 * other + 3), m.velocity.slice(6, 9));
      expect(Math.hypot(...forceOnOther)).toBeGreaterThan(1);
    }
  }
}, 30000);

it('passes a joined load to a dynamic World attachment including pending state and checkpoint identity', () => {
  const input = network(1, 2, false, false);
  const blank = () => createWorld({ dims: 3, gravity: zero, solver: { sleeping: false } });
  for (const advance of [step, createWasmStepper()]) {
    const world = blank(),
      m = createSparseAncfCable(input);
    const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 1, 1], position: zero });
    m.load.set([2, -1, 3], 18);
    const pair = createAncfCableFrameCoupling(world, m, [{ node: 1, body }]);
    const bytes = snapshotAncfCableCoupling(pair);
    const options = { advance, newton: settings, forceTolerance: 1e-9, relativeTolerance: 1e-10 };
    const dt = 0.001;
    const report = stepCoupledAncfCable(pair, dt, options);
    const total = momentum(m),
      v = getLinearVelocity(world, body);
    close(
      total.map((p, i) => p + 2 * v[i]!),
      [2 * dt, -dt, 3 * dt]
    );
    close(
      report.loads[0]!.force,
      v.map((x) => (2 * x) / dt),
      1e-8
    );
    const copy = restoreAncfCableCoupling(blank(), createSparseAncfCable(input), bytes);
    expect(stepCoupledAncfCable(copy, dt, options)).toEqual(report);
    close(copy.cable.velocity, m.velocity, 1e-14);
    expect(() =>
      restoreAncfCableCoupling(blank(), createSparseAncfCable({ ...input, hinges: [] }), bytes)
    ).toThrow(/Incompatible/);
  }
}, 30000);

it('excludes connected spans at zero search radius for self-contact and prevents explicit duplicate contact', () => {
  const network3 = network(1, 3),
    law = { normalStiffness: 5000, cableRadius: 0.025 };
  const model = createSparseAncfCable({
    ...network3,
    selfContact: { ...law, automatic: { maxSpacing: 0.25, exclusionLength: 0 } },
  });
  expect(discoverAncfCablePairs(model).candidates).toEqual([]);
  expect(sampleAncfCablePairs(model).points).toHaveLength(0);
  expect(() =>
    createAncfCable({ ...network3, selfContact: { ...law, pairs: [{ a: [1], b: [2] }] } })
  ).toThrow(/share/);
});

it('round trips the joined network with secondary slope constraints and rolls back failed adaptive and Newton attempts', () => {
  const initial = network(1, 2);
  for (const format of ['json', 'yaml'] as const) {
    const input: AncfCableOptions = { ...initial, frames: [{ node: 3, direction: [0, 1, 0] }] };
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
    expect(m.hinges).toEqual(input.hinges);
    m.load.set([0, 0, 1], 18);
    const report = stepAdaptive(m, 0.004, {
      maxStep: 0.002,
      relativeTolerance: 0.1,
      velocityTolerance: 0.05,
    });
    expect(report.accepted).toBeGreaterThanOrEqual(2);
    const [r] = ancfCableHingeReactions(m);
    expect(Math.abs(r!.forceOnPrimary[2]!)).toBeGreaterThan(0.01);
    close(m.displacement.slice(6, 9), m.displacement.slice(18, 21), 1e-15);
    close(m.velocity.slice(6, 9), m.velocity.slice(18, 21), 1e-15);
    close(m.displacement.slice(21, 24), [0, m.displacement[22]!, 0]);
    m.load.set([0, 1, 5], 6);
    const capture = () =>
      structuredClone([m.displacement, m.velocity, m.reaction, m.time, m.previousLoad]);
    const saved = capture();
    expect(() => stepAdaptive(m, 0.004, { maxStep: 0.002, maxAttempts: 1 })).toThrow();
    expect(capture()).toEqual(saved);
    const hard = { maxIterations: 1, absoluteTolerance: 1e-14, relativeTolerance: 1e-14 };
    expect(() =>
      m.type === 'ancf-cable' ? stepAncfCable(m, 0.004, hard) : stepSparseAncfCable(m, 0.004, hard)
    ).toThrow();
    expect(capture()).toEqual(saved);
  }
}, 30000);

it('requires disjoint coincident hinge groups and permits position constraints only on their primary nodes', () => {
  const input = network(1, 3);
  for (const hinges of [
    [{ nodes: [1] }],
    [{ nodes: [1, 3, 1] }],
    [{ nodes: [1, 3] }, { nodes: [3, 5] }],
    [{ nodes: [1, 2] }],
    [{ nodes: [1, 42] }],
    [{ nodes: [1, 3.1] }],
  ])
    expect(() => createAncfCable({ ...input, hinges })).toThrow();
  expect(() => createAncfCable({ ...input, frames: [{ node: 3, position: zero }] })).toThrow(
    /restrained/
  );
  expect(() =>
    createAncfCable({
      ...input,
      nodes: input.nodes.map((v, i) =>
        i === 5 ? { ...v, fixed: [true, false, false, false, false, false] } : v
      ),
    })
  ).toThrow(/primary/);
  const nodes = [1, 3, 5],
    m = createSparseAncfCable({ ...input, hinges: [{ nodes }] });
  nodes[1] = 4;
  expect(m.hinges).toEqual(input.hinges);
  expect(() => setAncfCableFrames(m, [{ node: 5, position: zero }])).toThrow(/restrained/);
  m.prescribed[18] = 1;
  expect(() => stepSparseAncfCable(m, 0.002)).toThrow(/primary/);
  m.prescribed[18] = 0;
  m.displacement[18] = 1;
  expect(() => stepSparseAncfCable(m, 0.002)).toThrow(/Inconsistent/);
  expect(m.time).toBe(0);
});

it('preserves the primary choice as a reporting convention with multiple joined groups', () => {
  const parts = network(1, 2);
  const input: AncfCableOptions = {
    nodes: [
      ...parts.nodes,
      ...parts.nodes.map((v) => ({
        ...v,
        position: v.position.map((x, i) => x + (i === 2 ? 1 : 0)),
      })),
    ],
    elements: [
      ...parts.elements,
      ...parts.elements.map((e) => ({ ...e, nodes: e.nodes.map((i) => i + 4) })),
    ],
    hinges: [{ nodes: [1, 3] }, { nodes: [7, 5] }],
  };
  const c = createAncfCable(input);
  c.load.set([1, -2, 3], 18);
  c.load.set([1, -2, 3], 42);
  solveAncfCable(c, { ...settings, steps: 8 });
  close(c.displacement.slice(0, 24), c.displacement.slice(24));
  const [a, b] = ancfCableHingeReactions(c);
  close(a!.forceOnPrimary, b!.forceOnOther, 1e-8);
});
