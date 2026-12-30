// Move a nozzle across an elastic beam while a uniform dead load remains
// on part of the span. Restart on a sparse solver between load changes.
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  setSpatialBeamWrench,
  solveSpatialBeam,
  spatialBeamCheckpoint,
  spatialBeamWrench,
  stepSparseSpatialBeam,
  type SpatialBeamInput,
  type SpatialBeamWrench,
} from '@danielsimonjr/physjs';

const nozzle: SpatialBeamWrench = {
  member: 0,
  at: 0.2,
  frame: 'section',
  offset: [0, 0.06, 0.05],
  wrench: [0, -0.2, 0.05, 0.01, 0, 0],
};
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
      area: 0.8,
      density: 1.25,
      iy: 0.001,
      iz: 0.002,
      torsion: 0.003,
      shearRigidity: [40, 24],
      cosserat: { spline: { degree: 2 } },
    },
  ],
  wrenches: [nozzle, { member: 0, interval: [0.15, 0.85], wrench: [0, -0.07, 0, 0, 0, 0] }],
};
const beam = createSpatialBeam(options);
solveSpatialBeam(beam, { steps: 3 });
console.log('Clamp force and moment', beam.reaction.slice(0, 6));
setSpatialBeamWrench(beam, 0, nozzle.wrench, 0.83);
const restart = createSparseSpatialBeam({ ...options, checkpoint: spatialBeamCheckpoint(beam) });
stepSparseSpatialBeam(restart, 0.024, { steps: 8 });
const applied = spatialBeamWrench(restart, 0, 'accepted');
console.log('Outlet in world metres', applied.stations[0]!.position);
console.log('Thrust in world N', applied.force);
console.log('Moment about world origin in N m', applied.moment);
