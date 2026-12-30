import {
  createFrame,
  createSparseSpatialBeam,
  fpmShapeFunctions,
  frameSection,
  solveFrame,
  solveSparseSpatialBeam,
  spatialBeamSection,
  stepSparseSpatialBeam,
  spatialBeamMass,
  spatialBeamDamping,
  stepFrame,
  type FpmBeamElement,
  type FpmSpatialElement,
  type FrameInput,
  type SpatialBeamInput,
} from '@danielsimonjr/physjs';

// Unit-length composite cantilever. A tensile load twists the beam,
// and a bending moment produces a small amount of shear.
const nodes = [
  { position: [0, 0, 0], fixed: Array<boolean>(6).fill(true) },
  { position: [1, 0, 0], load: [1, 0, 0, 0, 0, 0] },
];
const section = [
  [800, 0, 0, 12, 0, 0],
  [0, 12, 0, 0, 0, 0.8],
  [0, 0, 8, 0, 0, 0],
  [12, 0, 0, 2, 0, 0],
  [0, 0, 0, 0, 1.2, 0],
  [0, 0.8, 0, 0, 0, 1],
];
const inertia = [1, 1, 1, 0.016, 0.006, 0.01];
const member: FpmBeamElement = {
  nodes: [0, 1],
  up: [0, 1, 0],
  rigidityMatrix: section,
  massMatrix: inertia.map((x, i) => inertia.map((_, j) => (i === j ? x : 0))),
  endSection: { rigidityMatrix: section.map((r) => r.map((x) => 0.5 * x)) },
};
const frameInput: FrameInput = {
  nodes,
  elements: [{ ...member, dampingFactors: [0.01, 0.015, 0.015, 0.02, 0.015, 0.015] }],
};
const frame = createFrame(frameInput);
solveFrame(frame);
console.log(
  'Axial displacement and twist at the tip',
  frame.displacement[6],
  frame.displacement[9]
);

// Apply a local 0.1 N downward point load at 70% span. For this X-directed
// member the local and global axes coincide.
frame.load.fill(0);
const { shape } = fpmShapeFunctions(frame, 0, 0.7);
frame.load.set(shape[1]!.map((x) => -0.1 * x));
stepFrame(frame, 0.001);
console.log('Load point after 1 ms', frameSection(frame, 0, 0.7).position);

// Use the same section for a sparse geometrically nonlinear equilibrium.
const spatialMember: FpmSpatialElement = {
  ...member,
  massRule: 'consistent',
  dampingFactors: [0.01, 0.015, 0.015, 0.02, 0.015, 0.015],
};
const spatialInput: SpatialBeamInput = { nodes, elements: [spatialMember] };
const beam = createSparseSpatialBeam(spatialInput);
solveSparseSpatialBeam(beam, { steps: 3 });
console.log('Corotating section at the tip', spatialBeamSection(beam, 0, 1));

// Release the tensile load. The moving sections contribute to every
// velocity block, including the coupling between the two ends.
beam.load.fill(0);
stepSparseSpatialBeam(beam, 0.001);
console.log('Kinetic energy after release in J', spatialBeamMass(beam).kinetic);
console.log('Instantaneous power loss in W', spatialBeamDamping(beam).power);
