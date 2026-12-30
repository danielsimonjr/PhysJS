import {
  createSparseWagnerFrame,
  solveSparseWagnerFrame,
  stepSparseWagnerFrame,
  wagnerFrameSection,
  wagnerFrameEnergy,
  type WagnerFrameOptions,
} from '@danielsimonjr/physjs';

// Compare axial bracing and free shortening under the same end torque.
// The four transverse flags suppress linear bending in this torsion test.
const n = 8;
for (const braced of [true, false]) {
  const options: WagnerFrameOptions = {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [i / n, 0, 0],
      fixed: [braced || !i, true, true, !i, true, true, !i],
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      up: [0, 1, 0],
      young: 1000,
      shear: 400,
      area: 0.4,
      density: 3,
      iy: 0.003,
      iz: 0.003,
      torsion: 0.005,
      warpingConstant: 0.0005,
      polarFourthMoment: 0.0005,
    })),
  };
  const beam = createSparseWagnerFrame(options);
  beam.load[7 * n + 3] = 3;
  solveSparseWagnerFrame(beam, { steps: 4 });
  const root = wagnerFrameSection(beam, 0, 0);
  const tip = wagnerFrameSection(beam, n - 1, 1);
  console.log({
    braced,
    angle: tip.rotation[0],
    extension: beam.displacement[7 * n],
    rootBimoment: root.equilibratedBimoment,
    wagnerTorque: tip.wagnerTorque,
    stored: wagnerFrameEnergy(beam).elastic,
  });
  beam.load[7 * n + 3] = 0;
  stepSparseWagnerFrame(beam, 0.02, { steps: 10 });
  console.log({ time: beam.time, angle: beam.displacement[7 * n + 3], ...wagnerFrameEnergy(beam) });
}
