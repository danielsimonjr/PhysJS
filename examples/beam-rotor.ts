// A balanced centroid with a nonspherical inertia mounted in a torque-free bearing.
import {
  createSparseSpatialBeam,
  spatialBeamInertia,
  stepSparseSpatialBeam,
} from '@danielsimonjr/physjs';
const bearing = [0, 0, 0];
for (const rotaryRule of ['world', 'chrono-10'] as const) {
  const rotor = createSparseSpatialBeam({
    nodes: [
      {
        position: bearing,
        mass: 2,
        inertiaTensor: [
          [0.5, 0.07, -0.03],
          [0.07, 0.6, 0.05],
          [-0.03, 0.05, 0.8],
        ],
      },
      { position: bearing, fixed: [true, true, true, true, true, true], mass: 1, inertia: 1 },
    ],
    elements: [],
    bushings: [{ nodes: [0, 1], position: bearing, stiffness: [100, 100, 100, 0, 0, 0] }],
    rotaryRule,
  });
  rotor.velocity.set([1.8, -0.6, 3.7], 3);
  const initial = spatialBeamInertia(rotor, 0);
  stepSparseSpatialBeam(rotor, 0.2, { steps: 20 });
  const end = spatialBeamInertia(rotor, 0);
  console.log({
    rotaryRule,
    spinChange: end.spin.map((x, i) => x - initial.spin[i]!),
    energyChange: end.kinetic - initial.kinetic,
  });
}
