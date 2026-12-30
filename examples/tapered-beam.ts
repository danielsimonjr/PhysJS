import {
  createFrame,
  createSparseSpatialBeam,
  frameSection,
  solveFrame,
  solveSparseSpatialBeam,
  spatialBeamSection,
  stepSparseSpatialBeam,
  type BeamSectionProperties,
} from '@danielsimonjr/physjs';

// Linearly varying section rigidities with independent elastic and shear axes.
function section(t: number): BeamSectionProperties {
  return {
    young: 1000,
    shear: 400,
    density: 1.25,
    area: 0.8 - 0.4 * t,
    iy: 0.001 - 0.0006 * t,
    iz: 0.002 - 0.00135 * t,
    torsion: (1.2 - 0.55 * t) / 400,
    shearRigidity: [8 - 4 * t, 12 - 6 * t],
    elasticCenter: [0.012, -0.018],
    shearCenter: [-0.01, 0.02],
  };
}
const n = 4;
const nodes = Array.from({ length: n + 1 }, (_, i) => ({
  position: [i / n, 0, 0],
  fixed: Array<boolean>(6).fill(i === 0),
  load: [i === n ? 1 : 0, 0, 0, 0, 0, 0],
}));
const elements = Array.from({ length: n }, (_, i) => ({
  nodes: [i, i + 1],
  up: [0, 1, 0],
  ...section(i / n),
  endSection: section((i + 1) / n),
}));
// Axial loading on the reference line bends the eccentric member.
const f = createFrame({ nodes, elements });
solveFrame(f);
console.log('Linear tip displacement in metres', frameSection(f, n - 1, 1).displacement);
console.log('Root curvatures in 1/m', frameSection(f, 0, 0).curvature);

const beam = createSparseSpatialBeam({ nodes, elements });
beam.load.set([0.25, -0.4, 0.32], 6 * n);
solveSparseSpatialBeam(beam, { steps: 4 });
console.log('Loaded tip in metres', spatialBeamSection(beam, n - 1, 1).position);
beam.load.fill(0);
stepSparseSpatialBeam(beam, 0.01, { steps: 5 });
console.log('Tip 10 ms after release', spatialBeamSection(beam, n - 1, 1).position);
