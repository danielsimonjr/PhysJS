import {
  createSpatialBeam,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  spatialBeamRotation,
  spatialBeamCheckpoint,
  spatialBeamSection,
  serializeContinuum,
  loadContinuum,
  sparseSpatialBeamResponse,
} from '@danielsimonjr/physjs';

// Numerical benchmark. A one-metre cantilever with EI_z = 2 N m²,
// yielding at 0.12 N m under a tip moment. Reverse after unloading.
const n = 4;
const material = {
  up: [0, 1, 0],
  young: 1000,
  shear: 400,
  density: 1.25,
  area: 0.8,
  iy: 0.001,
  iz: 0.002,
  torsion: 0.003,
  shearRigidity: [40, 24],
  cosserat: {
    plasticity: {
      yield: [8, 0.8, 0.72, 0.048, 0.05, 0.12],
      hardening: [160, 4.4, 2.88, 0.168, 0.17, 0.3],
      kinematicHardening: [40, 2.8, 2.16, 0.096, 0.04, 0.12],
    },
  },
};
const geometry = {
  nodes: Array.from({ length: n + 1 }, (_, i) => ({
    position: [i / n, 0, 0],
    fixed: Array<boolean>(6).fill(i === 0),
  })),
  elements: Array.from({ length: n }, (_, i) => ({ ...material, nodes: [i, i + 1] })),
};
const first = createSpatialBeam(geometry);
first.load[6 * n + 5] = 0.42;
solveSpatialBeam(first, { steps: 8 });
console.log('Loaded angle (rad)', spatialBeamRotation(first, n)[2]);

// Serialize once, then continue the same load path on the sparse solver.
const scenario = serializeContinuum(
  {
    version: 1,
    type: 'sparse-spatial-beam',
    options: { ...geometry, checkpoint: spatialBeamCheckpoint(first) },
  },
  'yaml'
);
const frame = loadContinuum(scenario, 'yaml');
if (frame.type !== 'sparse-spatial-beam') throw Error('Expected a sparse beam');
for (const torque of [0, -0.42, 0]) {
  frame.load[6 * n + 5] = torque;
  solveSparseSpatialBeam(frame, { steps: 8 });
  const root = spatialBeamSection(frame, 0, 0.5).cosserat!;
  console.log({
    torque,
    tipAngle: spatialBeamRotation(frame, n)[2],
    plasticCurvature: root.plasticStrain[5],
    accumulatedCurvature: root.accumulated[5],
    dissipation: sparseSpatialBeamResponse(frame).dissipation,
  });
}
