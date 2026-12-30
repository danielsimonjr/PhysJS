import {
  createFrame,
  createSparseSpatialBeam,
  solveFrame,
  spatialBeamInertia,
  stepAdaptive,
} from '@danielsimonjr/physjs';

// The principal mass axes are parallel to the beam's local axes. A ballast
// offset can differ from both elastic and shear centers.
const element = {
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
  massCenter: [0.03, -0.02],
  massInertia: [0.00125, 0.0025],
};
const nodes = [{ position: [0, 0, 0] }, { position: [1, 0, 0] }];
const cantilever = createFrame({
  nodes: [{ ...nodes[0]!, fixed: Array<boolean>(6).fill(true) }, nodes[1]!],
  gravity: [0.5, -2, 1],
  elements: [element],
});
solveFrame(cantilever);
console.log('Support force and moment', Array.from(cantilever.reaction.slice(0, 6)));

// Free spin around the offset mass line. Give both reference nodes the
// velocity that keeps their mass centers initially stationary.
const free = createSparseSpatialBeam({ nodes, elements: [element] });
for (const i of [0, 1]) free.velocity.set([0, -0.08, -0.12, 4, 0, 0], 6 * i);
stepAdaptive(free, 0.02, { method: 'sdirk2', maxStep: 0.002 });
const tip = spatialBeamInertia(free, 1);
console.log({
  tipPosition: Array.from(free.displacement.slice(3), (u, i) => free.rest[i + 3]! + u),
  massCenter: tip.offset.map((r, i) => free.rest[i + 3]! + free.displacement[i + 3]! + r),
  linearMomentum: tip.linearMomentum,
  angularMomentumAboutCentroid: tip.spin,
  kineticJ: tip.kinetic,
});
