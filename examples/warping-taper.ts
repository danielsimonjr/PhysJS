import {
  createSparseWarpingFrame,
  solveSparseWarpingFrame,
  warpingFrameSection,
  type WarpingEndSection,
  type WarpingBeamElement,
} from '@danielsimonjr/physjs';

// A 1 m member with a changing sectorial mode. Restrain twist and
// warping at the root, apply torque and bimoment at the tip.
const n = 12;
const scale = (x: number) => 1 + 0.6 * x;
const moment = (x: number) => ((0.12 - 0.09 * x) * scale(x) ** 2) / 800;
const nodes = Array.from({ length: n + 1 }, (_, i) => ({
  position: [i / n, 0, 0],
  fixed: [true, true, true, !i, true, true, !i],
}));
const elements = Array.from({ length: n }, (_, i): WarpingBeamElement => {
  const a = i / n,
    b = (i + 1) / n;
  const endWarping: WarpingEndSection = {
    warpingConstant: moment(b),
    modeScale: scale(b) / scale(a),
  };
  return {
    nodes: [i, i + 1],
    up: [0, 1, 0],
    young: 800,
    shear: 400,
    density: 3,
    area: 0.4,
    iy: 0.002,
    iz: 0.004,
    torsion: 0.005,
    warpingConstant: moment(a),
    endWarping,
  };
});
const f = createSparseWarpingFrame({ nodes, elements });
f.load[7 * n + 3] = 0.31;
f.load[7 * n + 6] = -0.024;
solveSparseWarpingFrame(f, { relativeTolerance: 1e-10, maxIterations: 1500 });
console.log('Tip angle (rad)', f.displacement[7 * n + 3]);
console.log('Restraining bimoment (N m²)', f.reaction[6]);
for (let i = 0; i < n; i++) {
  const section = warpingFrameSection(f, i, 0.5, 0.012 * scale(i / n));
  console.log(
    (i + 0.5) / n,
    section.sectorial!.warpingConstant,
    section.equilibratedBimoment,
    section.warpingStress
  );
}
