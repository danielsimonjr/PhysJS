import {
  createWorld,
  addBody,
  addCollider,
  createWasmStepper,
  createSparseAncfShell,
  createAncfShellCoupling,
  stepCoupledAncfShell,
  snapshotAncfShellCoupling,
  restoreAncfShellCoupling,
  getLinearVelocity,
  type AncfShellOptions,
} from '@danielsimonjr/physjs';

// A second ball continues to squeeze the first against a flexible panel.
// The World owns both masses and the contact between the two rigid balls.
const radius = 0.025,
  mass = 0.25,
  normalStiffness = 5000;
const centers = [
  [0.37, 0.32, 0.047],
  [0.37, 0.32, 0.095],
];
const world = createWorld({
  dims: 3,
  gravity: [0, 0, 0],
  solver: { contactStiffness: normalStiffness, contactMargin: 0, sleeping: false },
});
const bodies = centers.map((position, i) => {
  const body = addBody(world, {
    type: 'dynamic',
    position,
    linearVelocity: [0, 0, i ? -0.75 : -0.3],
  });
  addCollider(world, body, {
    shape: { type: 'sphere', radius },
    density: mass / ((4 * Math.PI * radius ** 3) / 3),
    friction: 0,
    restitution: 0,
  });
  return body;
});
const options: AncfShellOptions = {
  nodes: [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map((xy) => ({
    position: [...xy, 0],
    gradientX: [1, 0, 0],
    gradientY: [0, 1, 0],
    gradientZ: [0, 0, 1],
  })),
  elements: [
    {
      nodes: [0, 1, 2, 3],
      lengthX: 1,
      lengthY: 1,
      layers: [{ density: 40, thickness: 0.05, young: 60000, poisson: 0.2 }],
    },
  ],
  sphereContact: { normalStiffness, spheres: centers.map((center) => ({ center, radius })) },
};
const c = createAncfShellCoupling(
  world,
  createSparseAncfShell(options),
  bodies.map((body, sphere) => ({ body, sphere }))
);
const dt = 0.0005,
  advance = createWasmStepper();
for (let i = 0; i < 3; i++) {
  const r = stepCoupledAncfShell(c, dt, { advance });
  console.log({
    time: world.time,
    iterations: r.iterations,
    normalForce: r.points[0]?.normalForce,
  });
}
const saved = snapshotAncfShellCoupling(c);
const copy = restoreAncfShellCoupling(
  createWorld({ dims: 3 }),
  createSparseAncfShell(options),
  saved
);
const ts = stepCoupledAncfShell(copy, dt);
const wasm = stepCoupledAncfShell(c, dt, { advance });
console.log({
  checkpointBytes: saved.byteLength,
  velocityZ: bodies.map((b) => getLinearVelocity(copy.world, b)[2]),
  resumedForceDifference: ts.loads[0]!.force[2]! - wasm.loads[0]!.force[2]!,
});
