import {
  createSparseSpatialBeam,
  stepSparseSpatialBeam,
  spatialBeamSlider,
  spatialBeamRotation,
  type SpatialBeamInput,
} from '@danielsimonjr/physjs';

// A free guide with an offset eyelet slides along a clamped flexible rod.
// Node 4 carries its inertia, and the rod uses only controls 0 through 3.
const options: SpatialBeamInput = {
  nodes: [
    ...[0, 0.25, 0.75, 1].map((x, i) => ({
      position: [x, 0, 0],
      fixed: Array<boolean>(6).fill(!i),
    })),
    { position: [0.34, -0.035, 0.04], mass: 0.6, inertia: 0.015 },
  ],
  elements: [
    {
      nodes: [0, 1, 2, 3],
      up: [0, 1, 0],
      young: 1000,
      shear: 400,
      density: 1.25,
      area: 0.8,
      iy: 0.001,
      iz: 0.002,
      torsion: 0.003,
      shearRigidity: [40, 24],
      cosserat: { spline: { degree: 2 } },
    },
  ],
  sliders: [{ member: 0, position: [0.4, 0, 0], frame: 4 }],
};
const beam = createSparseSpatialBeam(options);
beam.velocity[24] = 1.6;
beam.load[29] = 0.12;
for (let i = 0; i < 24; i++) {
  stepSparseSpatialBeam(beam, 0.004);
  if (i % 4 === 3) {
    const g = spatialBeamSlider(beam, 0);
    console.log(beam.time, g.parameter, spatialBeamRotation(beam, 4), g.reaction, g.frameMoment);
  }
}
