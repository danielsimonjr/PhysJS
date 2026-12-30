import {
  createAncfCable,
  createSparseAncfCable,
  stepAncfCable,
  stepSparseAncfCable,
  ancfCableSection,
  type AncfCableOptions,
  type AncfCableNode,
  type AncfCableElement,
} from '@danielsimonjr/physjs';

// Two free one-metre cables. The upper one falls at 1 m/s.
// bun examples/ancf-crossing.ts [lower elements] [steps per millisecond]
const n = Number(process.argv[2] ?? 1),
  rate = Number(process.argv[3] ?? 1);
if (![1, 2, 4].includes(n) || ![1, 2, 4].includes(rate))
  throw new RangeError('Use 1, 2 or 4 for each argument');
const nodes: AncfCableNode[] = [],
  elements: AncfCableElement[] = [];
function strand(upper: boolean) {
  const count = upper ? 2 * n : n;
  const patch: number[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const id = nodes.length;
    nodes.push({
      position: upper ? [0.37, t - 0.5, 0.051] : [t, 0, 0],
      slope: upper ? [0, 1, 0] : [1, 0, 0],
      velocity: [0, 0, upper ? -1 : 0, 0, 0, 0],
    });
    if (i) {
      patch.push(elements.length);
      elements.push({
        nodes: [id - 1, id],
        young: 1e5,
        density: 500,
        area: 0.01,
        inertia: 0.0001,
        reference: 'chrono-10',
      });
    }
  }
  return patch;
}
const a = strand(false),
  b = strand(true);
const options: AncfCableOptions = {
  nodes,
  elements,
  selfContact: {
    cableRadius: 0.025,
    normalStiffness: 5000,
    normalDamping: 20,
    shearStiffness: 2500,
    shearDamping: 5,
    friction: 0.25,
    pairs: [{ a, b }],
  },
};
const model = n === 1 ? createAncfCable(options) : createSparseAncfCable(options);
const dt = 0.001 / rate;
for (let step = 1; step <= 25 * rate; step++) {
  if (model.type === 'ancf-cable') stepAncfCable(model, dt);
  else stepSparseAncfCable(model, dt);
  if (step % rate || (step / rate > 3 && (step / rate) % 5)) continue;
  const p = model.lastSelfContact!.points[0];
  const A = ancfCableSection(model, n - 1, 1),
    B = ancfCableSection(model, 3 * n - 1, 1);
  console.log(
    JSON.stringify({
      n,
      rate,
      step,
      force: p?.b.force ?? [0, 0, 0],
      positionA: A.position,
      positionB: B.position,
      velocityA: A.velocity,
      velocityB: B.velocity,
    })
  );
}
