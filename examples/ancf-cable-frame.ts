import {
  createSparseAncfCable,
  stepSparseAncfCable,
  setAncfCableFrames,
  ancfCableFrameReactions,
  type AncfCableFrame,
  type AncfCableOptions,
} from '@danielsimonjr/physjs';

const n = 4;
const options: AncfCableOptions = {
  nodes: Array.from({ length: n + 1 }, (_, i) => ({
    position: [i / n, 0, 0],
    slope: [1, 0, 0],
    ...(i === n && { load: [6, -4, 2, 0, 0, 0] }),
  })),
  elements: Array.from({ length: n }, (_, i) => ({
    nodes: [i, i + 1],
    young: 100000,
    density: 500,
    area: 0.01,
    inertia: 0.0001,
  })),
  frames: [{ node: 0, position: [0, 0, 0], direction: [1, 0, 0] }],
};
const cable = createSparseAncfCable(options);
// Move the support on a smooth ramp. Allow axial stretch at the root.
for (let i = 1; i <= 24; i++) {
  const s = (1 - Math.cos((Math.PI * i) / 24)) / 2,
    a = 0.08 * s;
  const target: AncfCableFrame = {
    node: 0,
    position: [0.003 * s, -0.005 * s, 0.001 * s],
    direction: [Math.cos(a), 0.8 * Math.sin(a), -0.6 * Math.sin(a)],
  };
  if (i === 13) cable.load.fill(0);
  setAncfCableFrames(cable, [target]);
  stepSparseAncfCable(cable, 0.002);
  if (i % 12 === 0) {
    const support = ancfCableFrameReactions(cable)[0]!;
    console.log({
      seconds: cable.time,
      rootStretch: Math.hypot(...support.slope),
      forceN: support.force,
      torqueNm: support.torque,
    });
  }
}
