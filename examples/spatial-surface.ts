// A 1 m × 0.8 m gate fixed to the left jamb. Water reaches 0.39 m.
// The head and normal follow the loaded face as the gate bends.
import {
  loadContinuum,
  serializeContinuum,
  setSpatialShellSurfaceScale,
  solveSparseSpatialShell,
  sparseSpatialShellSurfaceResponse,
  stepSparseSpatialShell,
  type SpatialShellOptions,
} from '@danielsimonjr/physjs';

const options: SpatialShellOptions = {
  nodes: [
    [0, 0, 0],
    [1, 0, 0],
    [1, 0.8, 0],
    [0, 0.8, 0],
  ].map((position) => ({
    position,
    fixed: Array<boolean>(6).fill(position[0] === 0),
  })),
  elements: [
    {
      nodes: [0, 1, 2, 3],
      thickness: 0.05,
      young: 120e6,
      poisson: 0.28,
      density: 750,
      formulation: 'reissner',
      inertia: 'panel',
    },
  ],
  surfaceLoads: [
    {
      element: 0,
      zeta: -1,
      hydrostatic: { density: 1000, point: [0, 0.39, 0], gravity: [0, -9.81, 0] },
    },
    { element: 0, zeta: -1, traction: [12, 0, 0], couple: [0, 1, 0] },
  ],
};
const yaml = serializeContinuum({ version: 1, type: 'sparse-spatial-shell', options }, 'yaml');
const decoded = loadContinuum(yaml, 'yaml');
if (decoded.type !== 'sparse-spatial-shell') throw Error(decoded.type);
const gate = decoded;
function report(stage: string) {
  const r = sparseSpatialShellSurfaceResponse(gate);
  const normalLoad = [2, 8, 14, 20].reduce((f, i) => f + r.force[i]!, 0);
  console.log(stage, {
    wetSquareMetres: r.wetArea[0],
    loadZ: normalLoad,
    lowerTipZ: gate.displacement[5],
  });
}
report('At rest');
solveSparseSpatialShell(gate, { steps: 6 });
report('Equilibrium');
setSpatialShellSurfaceScale(gate, 0, 0.5);
stepSparseSpatialShell(gate, 0.004, { steps: 4 });
report('After 4 ms at half pressure');
