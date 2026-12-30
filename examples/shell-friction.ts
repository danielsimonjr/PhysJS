// Run bun run build, then bun examples/shell-friction.ts.
import {
  loadContinuum,
  serializeContinuum,
  solveSparseSpatialShell,
  stepAdaptive,
  type ShellSelfContact,
  type SpatialShellOptions,
} from '@danielsimonjr/physjs';

const contact: ShellSelfContact = {
  normalStiffness: 20000,
  normalDamping: 80,
  shearStiffness: 10000,
  friction: 0.25,
  memory: 'elastic',
};
function plates(fixed: boolean) {
  const corners = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  const options: SpatialShellOptions = {
    selfContact: contact,
    nodes: [0, 0.096].flatMap((z) =>
      corners.map((xy) => ({
        position: [...xy, z],
        fixed: Array<boolean>(6).fill(fixed),
      }))
    ),
    elements: [0, 4].map((i) => ({
      nodes: [i, i + 1, i + 2, i + 3],
      young: 60000,
      poisson: 0.2,
      thickness: 0.1,
      density: 40,
    })),
  };
  const yaml = serializeContinuum({ version: 1, type: 'sparse-spatial-shell', options }, 'yaml');
  const s = loadContinuum(yaml, 'yaml');
  if (s.type !== 'sparse-spatial-shell') throw Error('Expected shell');
  return s;
}

// Two compressed squares. Drive, reverse and release the upper square.
const drive = plates(true);
for (const [x, z] of [
  [0.001, 0],
  [0.004, 0],
  [0.003, 0],
  [0.001, 0],
  [0.001, 0.01],
] as const) {
  for (let node = 4; node < 8; node++) drive.prescribed.set([x, 0, z], 6 * node);
  solveSparseSpatialShell(drive);
  const state = drive.lastContact!;
  const force = [4, 5, 6, 7].reduce((sum, node) => sum + drive.reaction[6 * node]!, 0);
  console.log({
    x,
    z,
    actuatorForce: force,
    elastic: state.elastic,
    frictionLoss: state.frictionDissipation,
  });
}

// Remove the restraints and let relative motion excite bending and spin.
const free = plates(false);
for (let i = 0; i < 8; i++) free.velocity[6 * i] = i < 4 ? -1 : 1;
const report = stepAdaptive(free, 0.006, {
  relativeTolerance: 0.02,
  velocityTolerance: 0.01,
  angularVelocityTolerance: 0.01,
  rotationTolerance: 1e-4,
  displacementTolerance: 1e-5,
  contactEnergyTolerance: 1e-4,
});
const last = free.lastContact!;
console.log({
  time: free.time,
  steps: report.accepted,
  frictionLoss: last.frictionDissipation,
  dampingLoss: last.dampingDissipation,
});
