import {
  createSparseAncfCable,
  solveSparseAncfCable,
  ancfCableFrameReactions,
  setAncfCableFrames,
  type AncfCableGuide,
} from '@danielsimonjr/physjs';

// A point on the cable tip can slide along a rail, or on a flat bearing.
// Both guides pass through the initial tip. The material slope is free.
const cable = createSparseAncfCable({
  nodes: [0, 0.5, 1].map((x) => ({
    position: [x, 0, 0],
    slope: [1, 0, 0],
    fixed: Array<boolean>(6).fill(x === 0),
  })),
  elements: [0, 1].map((i) => ({
    nodes: [i, i + 1],
    young: 1e5,
    area: 0.01,
    inertia: 0.0001,
    density: 500,
  })),
});
const axis = [0.6, 0.48, 0.64];
const guides: AncfCableGuide[] = [
  { type: 'line', axis },
  { type: 'plane', normal: axis },
];
for (const guide of guides) {
  setAncfCableFrames(cable, [{ node: 2, position: [1, 0, 0], guide }]);
  for (const load of [
    [3, -1, 2],
    [0, 0, 0],
  ]) {
    cable.load.set(load, 12);
    solveSparseAncfCable(cable, { steps: 12 });
    const tip = ancfCableFrameReactions(cable)[0]!;
    console.log({ guide: guide.type, load, tip: tip.position, reaction: tip.force });
  }
}
