import {
  createSparseWarpingFrame,
  solveSparseWarpingFrame,
  sparseWarpingFrameModes,
  warpingFrameSection,
  type FpmWarpingElement,
  type WarpingFrameInput,
} from '@danielsimonjr/physjs';

// A reference-line force can drive twist even at zero applied torque.
// Compare a rigid diaphragm with a root free to warp. Both prevent
// translation and rotation, and carry exactly the same axial force.
const diagonal = (d: number[]) => d.map((v, i) => d.map((_, j) => (i === j ? v : 0)));
const C = diagonal([800, 12, 8, 2, 1.2, 1]);
C[0]![3] = C[3]![0] = -32;
const n = 8;
const elements = Array.from({ length: n }, (_, i): FpmWarpingElement => ({
  nodes: [i, i + 1],
  up: [0, 1, 0],
  rigidityMatrix: C,
  massMatrix: diagonal([1, 1, 1, 0.016, 0.006, 0.01]),
  young: 800,
  warpingConstant: 0.12 / 800,
  warpingMass: 0.0004,
}));
for (const restrained of [false, true]) {
  const input: WarpingFrameInput = {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [i / n, 0, 0],
      fixed: [!i, !i, !i, !i, !i, !i, !i && restrained],
      ...(i === n && { load: [0.7, 0, 0, 0, 0, 0, 0] }),
    })),
    elements,
  };
  const frame = createSparseWarpingFrame(input);
  solveSparseWarpingFrame(frame, { relativeTolerance: 1e-11, maxIterations: 500 });
  const cut = warpingFrameSection(frame, 0, 0, 0.004);
  const tip = warpingFrameSection(frame, n - 1, 1);
  console.log(restrained ? 'Warping restrained' : 'Warping free', {
    tipTwistRadians: tip.rotation[0],
    rootBimomentNm2: cut.equilibratedBimoment,
    firstFrequencyHz: sparseWarpingFrameModes(frame, 1).modes[0]!.frequency,
  });
}
