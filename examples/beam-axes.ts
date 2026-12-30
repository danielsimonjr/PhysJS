import {
  createFrame,
  frameSection,
  loadContinuum,
  serializeContinuum,
  solveFrame,
  spatialBeamInertia,
  stepSparseSpatialBeam,
} from '@danielsimonjr/physjs';

// One metre of pretwisted spar. Keep the ballast axes independent of
// the elastic axes. All offsets use the local Y,Z of the member.
const options = {
  nodes: [{ position: [0, 0, 0], fixed: Array<boolean>(6).fill(true) }, { position: [1, 0, 0] }],
  elements: [
    {
      nodes: [0, 1],
      up: [0, 1, 0],
      young: 1000,
      shear: 400,
      density: 1.25,
      area: 0.8,
      iy: 0.001,
      iz: 0.002,
      torsion: 0.003,
      shearRigidity: [8, 12],
      elasticAngle: 0,
      massAngle: -0.35,
      massProduct: -0.00013,
      massCenter: [0.03, -0.02],
      endSection: { elasticAngle: Math.PI, massAngle: 0.35 },
    },
  ],
};
const frame = createFrame(options);
frame.load[10] = 0.01; // moment about Y, in N m
solveFrame(frame);
console.log('Tip Y displacement in metres', frame.displacement[7], 'exact', 0.01 / (8 * Math.PI));
console.log('Midspan curvature per metre', frameSection(frame, 0, 0.5).curvature);

const yaml = serializeContinuum({ version: 1, type: 'sparse-spatial-beam', options }, 'yaml');
const beam = loadContinuum(yaml, 'yaml');
if (beam.type !== 'sparse-spatial-beam') throw Error('Expected sparse spatial beam');
beam.load[7] = -2; // tip force along Y, in N
stepSparseSpatialBeam(beam, 0.012, { steps: 6 });
beam.load.fill(0);
stepSparseSpatialBeam(beam, 0.008, { steps: 4 });
console.log('Released tip rotation rates in rad/s', Array.from(beam.velocity.slice(-3)));
console.log('Tip spatial inertia', spatialBeamInertia(beam, 1).matrix);
