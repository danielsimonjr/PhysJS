import {
  createSparseAncfShell,
  stepSparseAncfShell,
  sparseAncfShellContactResponse,
} from '@danielsimonjr/physjs';

// The four corners are coplanar. Their slopes produce an arch 50 mm high.
const shell = createSparseAncfShell({
  nodes: (
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ] as const
  ).map(([x, y]) => ({
    position: [x, y, 0],
    gradientX: [1, 0, 0.2 * (1 - 2 * x)],
    gradientY: [0, 1, 0],
    gradientZ: [0, 0, 1],
    fixed: Array<boolean>(12).fill(!x),
  })),
  elements: [
    {
      nodes: [0, 1, 2, 3],
      lengthX: 1,
      lengthY: 1,
      layers: [{ thickness: 0.05, density: 80, young: 120000, poisson: 0.2, alphaDamp: 0.001 }],
    },
  ],
  sphereContact: {
    spheres: [{ center: [0.41, 0.35, 0.102], radius: 0.025, mass: 0.23, velocity: [0.3, 0, -1.1] }],
    normalStiffness: 8000,
    normalDamping: 6,
    shearDamping: 4,
    friction: 0.3,
  },
});
const offset = shell.sphereContact!.spheres[0]!.dof;
const dt = 0.0005;
let peakForce = 0,
  peakDepth = 0;
for (let i = 0; i < 20; i++) {
  stepSparseAncfShell(shell, dt);
  const impact = sparseAncfShellContactResponse(shell, shell.displacement, dt).points[0];
  if (impact) {
    peakForce = Math.max(peakForce, impact.normalForce);
    peakDepth = Math.max(peakDepth, impact.depth);
  }
}
console.log({
  time: shell.time,
  peakForceN: peakForce,
  peakDepthMm: 1000 * peakDepth,
  linearSpeed: Array.from(shell.velocity.slice(offset, offset + 3)),
  spin: Array.from(shell.velocity.slice(offset + 3, offset + 6)),
});
