import {
  createSparseSpatialShell,
  spatialShellRotation,
  stepSparseSpatialShell,
  type SpatialShellOptions,
} from '@danielsimonjr/physjs';

// A clamped trapezoid under world forces and two rotating end couples.
// Run all three rotation fields on the very same geometry and loading.
const nodes = [
  [0, 0, 0],
  [1.05, 0.03, 0],
  [0.91, 0.66, 0],
  [-0.04, 0.56, 0],
].map((position, i) => ({
  position,
  fixed: Array<boolean>(6).fill(i === 0 || i === 3),
}));
for (const rotationInterpolation of ['normalized', 'logarithmic', 'chrono-10'] as const) {
  const model: SpatialShellOptions = {
    nodes,
    elements: [
      {
        nodes: [0, 1, 2, 3],
        formulation: 'reissner',
        thickness: 0.05,
        density: 40,
        young: 60000,
        poisson: 0.2,
        sectionAxes: 'tangent',
        shearInterpolation: 'material',
        inertia: 'panel-orthogonal',
        rotationInterpolation,
      },
    ],
  };
  const panel = createSparseSpatialShell(model);
  for (let step = 1; step <= 32; step++) {
    const scale = step <= 12 ? 1 : step <= 20 ? 0 : -0.4;
    const scaled = (v: number[]) => v.map((x) => x * scale);
    panel.load.set(scaled([-12, 5, 35]), 6);
    panel.load.set(scaled([14, -5, 15]), 12);
    panel.localTorque.set(scaled([2, -1, 0.6, -0.7, -1.5, -0.8]), 3);
    stepSparseSpatialShell(panel, 0.002);
    if ([12, 20, 32].includes(step))
      console.log(
        rotationInterpolation,
        step * 2,
        'ms',
        panel.displacement[8],
        'm Z',
        spatialShellRotation(panel, 2),
        'rad'
      );
  }
}
