import {
  loadContinuum,
  serializeContinuum,
  solveSparseWarpingFrame,
  warpingFrameSection,
  sparseWarpingFrameModes,
} from '@danielsimonjr/physjs';

// Thin-walled, doubly symmetric steel I section. Dimensions in metres.
// h is the separation of the flange midplanes. Neglect fillets.
const b = 0.1,
  h = 0.2,
  tf = 0.01,
  tw = 0.006;
const young = 210e9,
  shear = 81e9;
const crossSection = {
  up: [0, 1, 0],
  young,
  shear,
  density: 7850,
  area: 2 * b * tf + h * tw,
  iy: 2 * b * tf * (h / 2) ** 2 + (tw * h ** 3) / 12,
  iz: (tf * b ** 3) / 6 + (h * tw ** 3) / 12,
  torsion: (2 * b * tf ** 3 + h * tw ** 3) / 3,
  warpingConstant: (tf * b ** 3 * h ** 2) / 24,
};
const n = 12,
  L = 2,
  T = 100;
const options = {
  nodes: Array.from({ length: n + 1 }, (_, i) => ({
    position: [(L * i) / n, 0, 0],
    // This example isolates torsion. The root restrains twist and warping.
    fixed: [true, true, true, i === 0, true, true, i === 0],
    load: [0, 0, 0, i === n ? T : 0, 0, 0, 0],
  })),
  elements: Array.from({ length: n }, (_, i) => ({ nodes: [i, i + 1], ...crossSection })),
};
const yaml = serializeContinuum({ version: 1, type: 'sparse-warping-frame', options }, 'yaml');
const frame = loadContinuum(yaml, 'yaml');
if (frame.type !== 'sparse-warping-frame') throw Error('Expected a warping frame');
const report = solveSparseWarpingFrame(frame);
const S = shear * crossSection.torsion,
  H = young * crossSection.warpingConstant;
const lambda = Math.sqrt(S / H);
const root = warpingFrameSection(frame, 0, 0, (-b * h) / 4);
console.log({
  freeWarpingTwistRad: (T * L) / S,
  restrainedTwistRad: frame.displacement[7 * n + 3],
  exactRestrainedRad: (T / S) * (L - Math.tanh(lambda * L) / lambda),
  rootBimomentNm2: root.equilibratedBimoment,
  rootFlangeStressPa: root.warpingStress,
  firstTorsionHz: sparseWarpingFrameModes(frame, 1).modes[0]!.frequency,
  residual: report.residual,
});
