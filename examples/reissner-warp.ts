import {
  createSparseSpatialShell,
  solveSparseSpatialShell,
  spatialShellReferenceFrame,
  sparseSpatialShellResponse,
  type SpatialShellOptions,
} from '@danielsimonjr/physjs';

// Two joined saddle patches, fixed along the outer edges.
const nodes = [-1, 1].flatMap((t) =>
  [-1, 0, 1].map((r) => ({
    position: [0.7 * r, 0.4 * t, 0.16 * r * t],
    fixed: Array<boolean>(6).fill(r !== 0),
  }))
);
const options: SpatialShellOptions = {
  nodes,
  elements: [
    [0, 1, 4, 3],
    [1, 2, 5, 4],
  ].map((nodes) => ({
    nodes,
    formulation: 'reissner',
    sectionAxes: 'tangent',
    rotationInterpolation: 'logarithmic',
    thickness: 0.04,
    young: 60000,
    poisson: 0.2,
    density: 40,
    pressure: 6,
  })),
};
const model = createSparseSpatialShell(options);
console.log('First corner normal', spatialShellReferenceFrame(model, 0, -1, -1).z);
solveSparseSpatialShell(model, { steps: 4 });
console.log('Center edge displacements in m', model.displacement[5], model.displacement[14]);
console.log('First patch section', sparseSpatialShellResponse(model).elements[0]!.reissner);
