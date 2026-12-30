import {
  createSparseAncfCable,
  solveSparseAncfCable,
  ancfCableHingeReactions,
  type AncfCableHinge,
  type AncfCableOptions,
} from '@danielsimonjr/physjs';

// Three cable branches meet at a freely rotating junction.
// A duplicate position keeps each branch's material slope independent.
const axes = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const joint: AncfCableHinge = { nodes: [1, 3, 5] };
const input: AncfCableOptions = {
  nodes: axes.flatMap((slope) => [
    { position: slope.map((x) => -x), slope, fixed: Array<boolean>(6).fill(true) },
    { position: [0, 0, 0], slope },
  ]),
  elements: axes.map((_, i) => ({
    nodes: [2 * i, 2 * i + 1],
    young: 1e5,
    area: 0.01,
    inertia: 0.0001,
    density: 500,
  })),
  hinges: [joint],
};
const c = createSparseAncfCable(input);
c.load.set([2, -3, 1], 6 * 1);
c.load.set([-0.5, 0.2, 1], 6 * 3);
solveSparseAncfCable(c, { steps: 12 });
for (const row of ancfCableHingeReactions(c)) {
  console.log({ position: row.position, node: row.other, force: row.forceOnOther });
}
