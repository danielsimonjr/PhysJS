// Rotate a beam about a compliant attachment offset from both nodes.
import {
  createSparseSpatialBeam,
  solveSparseSpatialBeam,
  spatialBeamBushingForces,
  stepSparseSpatialBeam,
  type SpatialBeamBushing,
} from '@danielsimonjr/physjs';
const mount: SpatialBeamBushing = {
  nodes: [1, 2],
  position: [1, 0.1, 0],
  stiffness: [1000, 1300, 1100, 10, 12, 14],
  damping: [3, 4, 6, 0.25, 0.35, 0.3],
};
const fixed = Array<boolean>(6).fill(true);
const beam = createSparseSpatialBeam({
  nodes: [
    { position: [0, 0, 0], fixed },
    { position: [1, 0, 0], load: [0, 0, 0, 0, 0, 8] },
    { position: [1, 0.25, 0], fixed, mass: 1, inertia: 0.1 },
  ],
  elements: [
    {
      nodes: [0, 1],
      up: [0, 1, 0],
      young: 1e5,
      shear: 4e4,
      density: 500,
      area: 0.01,
      iy: 0.0001,
      iz: 0.0001,
      torsion: 0.0002,
    },
  ],
  bushings: [mount],
});
solveSparseSpatialBeam(beam, { steps: 8 });
beam.load.fill(0);
for (let i = 0; i <= 20; i++) {
  if (i % 5 === 0) {
    const { momentOnB, forceOnB, dampingPower } = spatialBeamBushingForces(beam)[0]!;
    console.log({ seconds: beam.time, forceOnB, momentOnB, dampingPower });
  }
  if (i < 20) stepSparseSpatialBeam(beam, 0.002);
}
