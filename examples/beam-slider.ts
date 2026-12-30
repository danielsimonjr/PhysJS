import {
  createSparseSpatialBeam,
  setSpatialBeamSlider,
  solveSparseSpatialBeam,
  spatialBeamCheckpoint,
  spatialBeamSlider,
  stepSparseSpatialBeam,
  type SpatialBeamInput,
} from '@danielsimonjr/physjs';

// Pull a loaded spline through an outlet and resume motion from a checkpoint.
const options: SpatialBeamInput = {
  nodes: [0, 0.25, 0.75, 1].map((x, i) => ({
    position: [x, 0, 0],
    fixed: Array<boolean>(6).fill(!i),
  })),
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
  sliders: [{ member: 0, position: [0.35, 0, 0] }],
};
const f = createSparseSpatialBeam(options);
f.load.set([0.04, 0.12, 0], 18);
solveSparseSpatialBeam(f, { steps: 3 });
function log(model: typeof f) {
  const support = spatialBeamSlider(model, 0);
  console.log(
    'time',
    model.time,
    'span',
    support.element,
    'knot coordinate',
    support.parameter,
    'load on support (N)',
    support.reaction
  );
}
log(f);
setSpatialBeamSlider(f, 0, [0.65, 0.003, 0]);
const continued = createSparseSpatialBeam({ ...options, checkpoint: spatialBeamCheckpoint(f) });
stepSparseSpatialBeam(continued, 0.06, { steps: 12 });
log(continued);
