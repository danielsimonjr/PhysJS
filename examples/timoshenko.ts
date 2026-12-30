import {
  createFrame,
  createSparseSpatialBeam,
  solveFrame,
  solveSparseSpatialBeam,
  stepSparseSpatialBeam,
  frameSection,
  spatialBeamSection,
  sparseSpatialBeamResponse,
} from '@danielsimonjr/physjs';

// Compare a short shear-flexible beam to the slender-beam prediction.
// The same section also works with rotating supports and transient loads.
const n = 4;
const nodes = Array.from({ length: n + 1 }, (_, i) => ({
  position: [i / n, 0, 0],
  fixed: Array<boolean>(6).fill(i === 0),
  load: [0, i === n ? -0.01 : 0, 0, 0, 0, 0],
}));
const section = {
  young: 1000,
  shear: 400,
  density: 1.25,
  area: 0.8,
  iy: 0.001,
  iz: 0.002,
  torsion: 0.003,
  up: [0, 1, 0],
};
const slender = Array.from({ length: n }, (_, i) => ({ ...section, nodes: [i, i + 1] }));
const elements = slender.map((e) => ({ ...e, shearRigidity: [8, 12] }));
const frame = createFrame({ nodes, elements });
const reference = createFrame({ nodes, elements: slender });
solveFrame(frame);
solveFrame(reference);
console.log({
  shearFlexibleTipY: frameSection(frame, n - 1, 1).position[1],
  slenderTipY: frameSection(reference, n - 1, 1).position[1],
  shearStrain: frameSection(frame, 0, 0.5).strain[1],
});
const s = createSparseSpatialBeam({ nodes, elements });
s.load[6 * n + 1] = -1;
solveSparseSpatialBeam(s, { steps: 4 });
console.log('Loaded tip in metres', spatialBeamSection(s, n - 1, 1).position);
s.load.fill(0);
stepSparseSpatialBeam(s, 0.01, { steps: 5 });
const response = sparseSpatialBeamResponse(s);
console.log({
  time: s.time,
  tip: spatialBeamSection(s, n - 1, 1).position,
  kineticJ: response.kinetic,
  elasticJ: response.elastic,
});
