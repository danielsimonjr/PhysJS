import {
  createSparseSpatialBeam,
  solveSparseSpatialBeam,
  sparseSpatialBeamResponse,
  spatialBeamCheckpoint,
  serializeContinuum,
  loadContinuum,
  type CosseratMatrix,
} from '@danielsimonjr/physjs';

// A one-metre beam where a pure axial stretch also produces a torque.
// Double the rigidity from root to tip while keeping line mass constant.
const C: CosseratMatrix = [
  [800, 0, 0, 6, 0, 0],
  [0, 40, 0, 0, 0, 0],
  [0, 0, 24, 0, 0, 0],
  [6, 0, 0, 1.2, 0, 0],
  [0, 0, 0, 0, 1, 0],
  [0, 0, 0, 0, 0, 2],
];
const nodes = [0, 0.125, 0.375, 0.625, 0.875, 1].map((x, i) => ({
  position: [x, 0, 0],
  fixed: Array<boolean>(6).fill(i === 0),
}));
const options = {
  nodes,
  elements: [
    {
      nodes: nodes.map((_, i) => i),
      up: [0, 1, 0],
      young: 1000,
      shear: 400,
      density: 1.25,
      area: 0.8,
      iy: 0.001,
      iz: 0.002,
      torsion: 0.003,
      cosserat: {
        rigidityMatrix: C,
        endRigidityMatrix: C.map((row) => row.map((x) => 2 * x)),
        spline: {
          degree: 2 as const,
          integration: 'full' as const,
          massRule: 'consistent' as const,
        },
        plasticity: {
          yield: [8, 0.8, 0.72, 0.048, 0.05, 0.12],
          hardening: [160, 4.4, 2.88, 0.168, 0.17, 0.3],
          kinematicHardening: [40, 2.8, 2.16, 0.096, 0.04, 0.12],
        },
      },
    },
  ],
};
let beam = createSparseSpatialBeam(options);
for (const factor of [1, 0, -1, 0]) {
  beam.load.set([12 * factor, 0, 0, 0.09 * factor], beam.mass.length - 6);
  solveSparseSpatialBeam(beam, { steps: 8 });
  const { dissipation } = sparseSpatialBeamResponse(beam);
  console.log({
    factor,
    extension: beam.displacement.at(-3),
    twist: 2 * Math.atan2(beam.rotation.at(-3)!, beam.rotation.at(-4)!),
    dissipation,
  });
  if (factor === 1) {
    const checkpoint = spatialBeamCheckpoint(beam);
    const scenario = serializeContinuum(
      { version: 1, type: 'sparse-spatial-beam', options: { ...options, checkpoint } },
      'yaml'
    );
    const restarted = loadContinuum(scenario, 'yaml');
    if (restarted.type !== 'sparse-spatial-beam') throw Error(restarted.type);
    beam = restarted;
  }
}
