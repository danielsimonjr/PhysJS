import {
  createSparseSpatialBeam,
  solveSparseSpatialBeam,
  spatialBeamCheckpoint,
  sparseSpatialBeamResponse,
  spatialBeamSection,
  type FpmSpatialElement,
  type SpatialBeamInput,
} from '@danielsimonjr/physjs';

// Extension twists this 1 m cantilever. The tip end has lower yield limits.
const diagonal = (d: number[]) => d.map((x, i) => d.map((_, j) => (i === j ? x : 0)));
const C = diagonal([800, 12, 8, 2, 1.2, 1]);
C[0]![3] = C[3]![0] = 12;
const member: FpmSpatialElement = {
  nodes: [0, 1],
  up: [0, 1, 0],
  rigidityMatrix: C,
  massMatrix: diagonal([1, 1, 1, 0.016, 0.006, 0.01]),
  plasticity: {
    yield: [8, 0.18, 0.15, 0.06, 0.036, 0.03],
    hardening: [120, 1.4, 1.3, 0.24, 0.18, 0.13],
    kinematicHardening: [50, 0.8, 0.42, 0.1, 0.09, 0.07],
  },
  endPlasticity: { yield: [5, 0.13, 0.11, 0.04, 0.022, 0.02] },
};
const options: SpatialBeamInput = {
  nodes: [{ position: [0, 0, 0], fixed: Array(6).fill(true) }, { position: [1, 0, 0] }],
  elements: [member],
};
const loaded = createSparseSpatialBeam(options);
loaded.load[6] = 7;
loaded.load[9] = 0.055;
solveSparseSpatialBeam(loaded, { steps: 4 });
const beam = createSparseSpatialBeam({ ...options, checkpoint: spatialBeamCheckpoint(loaded) });
beam.load.fill(0);
solveSparseSpatialBeam(beam, { steps: 4 });
const result = sparseSpatialBeamResponse(beam);
console.log('Residual elongation (m)', beam.displacement[3]);
console.log('Cumulative dissipation (J)', result.dissipation);
for (const p of result.elements[0]!.fpmStations!) {
  const cut = spatialBeamSection(beam, 0, p.t);
  console.log(
    'Station, permanent axial strain, residual torque (N m)',
    p.t,
    p.plasticStrain[0],
    cut.moment[0]
  );
}
