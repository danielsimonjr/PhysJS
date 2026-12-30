import {
  createWorld,
  addBody,
  createSparseAncfShell,
  createAncfShellCoupling,
  stepAdaptiveCoupledAncfShell,
  getLinearVelocity,
} from '@danielsimonjr/physjs';

// A single unconstrained 26 ms step would move the sphere all the way
// through the panel. Resolve the complete elastic contact within that step.
const mass = 0.25,
  radius = 0.025,
  center = [0, 0, 0.08];
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, {
  type: 'dynamic',
  position: center,
  linearVelocity: [0, 0, -6],
  mass,
  inertia: Array(3).fill(0.4 * mass * radius ** 2),
});
const shell = createSparseAncfShell({
  nodes: [
    [-0.32, -0.35],
    [0.68, -0.35],
    [0.68, 0.65],
    [-0.32, 0.65],
  ].map((xy) => ({
    position: [...xy, 0],
    gradientX: [1, 0, 0],
    gradientY: [0, 1, 0],
    gradientZ: [0, 0, 1],
    fixed: Array<boolean>(12).fill(true),
  })),
  elements: [
    {
      nodes: [0, 1, 2, 3],
      lengthX: 1,
      lengthY: 1,
      layers: [{ thickness: 0.05, density: 1000, young: 6e6, poisson: 0.2 }],
    },
  ],
  sphereContact: { spheres: [{ center, radius }], surface: 'triangles', normalStiffness: 62500 },
});
const coupling = createAncfShellCoupling(world, shell, [{ sphere: 0, body }]);
const result = stepAdaptiveCoupledAncfShell(coupling, 0.026, {
  contactStep: 0.000125,
  eventTolerance: 0.000005,
});
for (const { type, lower, upper } of result.events)
  console.log(type, { lowerMs: 1000 * lower, upperMs: 1000 * upper });
console.log({
  accepted: result.accepted,
  rejected: result.rejected,
  peakForceN: result.bodies[0]!.peakForce,
  impulseNs: result.bodies[0]!.linear[2],
  exitVelocity: getLinearVelocity(world, body)[2],
  contactsAtEnd: result.last.points.length,
});
