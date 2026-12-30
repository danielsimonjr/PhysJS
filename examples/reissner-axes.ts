// Compare the two cell geometries and material axes on the same trapezoid.
// The reference control uses a native pressure of −8 Pa.
import {
  createSparseSpatialShell,
  setSpatialShellSurfaceScale,
  spatialShellReferenceFrame,
  stepSparseSpatialShell,
  type SpatialShellOptions,
} from '@danielsimonjr/physjs';

for (const mapped of [false, true]) {
  const options: SpatialShellOptions = {
    nodes: [
      [0, 0, 0],
      [1.05, 0.03, 0],
      [0.91, 0.66, 0],
      [-0.04, 0.56, 0],
    ].map((position, i) => ({
      position,
      fixed: Array<boolean>(6).fill(i === 0 || i === 3),
    })),
    elements: [
      {
        nodes: [0, 1, 2, 3],
        thickness: 0.05,
        density: 40,
        young: 60000,
        poisson: 0.2,
        formulation: 'reissner',
        shearInterpolation: 'material',
        sectionAxes: mapped ? 'tangent' : 'edge',
        inertia: mapped ? 'panel-orthogonal' : 'panel',
      },
    ],
    surfaceLoads: [{ element: 0, pressure: 8, order: 4, convention: 'chrono-10' }],
  };
  const s = createSparseSpatialShell(options);
  const frame = spatialShellReferenceFrame(s, 0, 0, 1);
  for (const scale of [1, 0, -0.5]) {
    setSpatialShellSurfaceScale(s, 0, scale);
    stepSparseSpatialShell(s, 0.016, {
      steps: 8,
      absoluteTolerance: 1e-10,
      relativeTolerance: 1e-11,
      linear: { absoluteTolerance: 1e-14, relativeTolerance: 1e-12 },
    });
  }
  const z = s.displacement[8]!;
  const nativeZ = 0.0020763474087474253;
  console.log({ mapped, upperDirection: frame.x, tipHeight: z, differenceInMetres: z - nativeZ });
}
