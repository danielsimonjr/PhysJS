import {
  createSparseSpatialBeam,
  solveSparseSpatialBeam,
  spatialBeamRotation,
  type SpatialBeamElement,
} from '@danielsimonjr/physjs';

// Compare the two transformations under a world force and a tip-local torque.
for (const corotation of ['energy', 'chrono-10'] as const) {
  const section: SpatialBeamElement = {
    nodes: [0, 1],
    up: [0, 1, 0],
    young: 1000,
    shear: 400,
    area: 0.8,
    density: 1.25,
    torsion: 0.003,
    iy: 0.001,
    iz: 0.002,
    shearRigidity: [8, 12],
    corotation,
  };
  const beam = createSparseSpatialBeam({
    nodes: [
      { position: [0, 0, 0], fixed: Array<boolean>(6).fill(true) },
      { position: [1, 0, 0], localTorque: [0.2, 0, 0] },
    ],
    elements: [section],
  });
  beam.load.set([0, -1, 0.75], 6);
  const report = solveSparseSpatialBeam(beam, {
    steps: 4,
    maxIterations: 120,
    absoluteTolerance: 1e-10,
    relativeTolerance: 1e-10,
  });
  console.log({
    corotation,
    tip: beam.displacement.slice(-3),
    rotation: spatialBeamRotation(beam, 1),
    support: beam.reaction.slice(0, 6),
    residual: report.residual,
  });
}
