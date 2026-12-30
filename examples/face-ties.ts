// A payload mounted 0.1 m above a flexible bracket. Three moving corners
// support its force and moment, while its own orientation stays independent.
import {
  createSparseSpatialShell,
  solveSparseSpatialShell,
  stepSparseSpatialShell,
  spatialFaceTie,
  type SpatialFaceTie,
  type SpatialShellOptions,
} from '@danielsimonjr/physjs';

const clamp = Array<boolean>(6).fill(true);
const mount: SpatialFaceTie = { node: 4, face: [0, 1, 2] };
const options: SpatialShellOptions = {
  nodes: [
    { position: [0, 0, 0], fixed: clamp },
    { position: [1, 0, 0] },
    { position: [1, 1, 0] },
    { position: [0, 1, 0], fixed: clamp },
    {
      position: [0.7, 0.2, 0.1],
      mass: 0.02,
      inertia: 0.0001,
      fixed: [false, false, false, true, true, true],
      load: [0.08, -0.02, -0.3, 0, 0, 0],
    },
  ],
  elements: [{ nodes: [0, 1, 2, 3], young: 60000, poisson: 0.2, density: 1, thickness: 0.1 }],
  faceTies: [mount],
};
const bracket = createSparseSpatialShell(options);
solveSparseSpatialShell(bracket, { steps: 3 });
const loaded = spatialFaceTie(bracket, 0);
console.log('Loaded position in m', loaded.position);
console.log('Corner forces in N', loaded.reactions);
bracket.load.fill(0);
for (let i = 0; i < 4; i++) {
  stepSparseSpatialShell(bracket, 0.001);
  const tie = spatialFaceTie(bracket, 0);
  console.log('Seconds, height in m, support force in N', bracket.time, tie.position[2], tie.force);
}
