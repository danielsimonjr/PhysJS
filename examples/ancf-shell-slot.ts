import {
  createSparseAncfShell,
  sparseAncfShellContactResponse,
  stepSparseAncfShell,
  ancfShellResultant,
  type AncfShellPatches,
} from '@danielsimonjr/physjs';

// A preloaded ball releases two free sheets. Both supports act on
// the same six sphere coordinates even as the nearer surface changes.
const patches: AncfShellPatches = 'connected';
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;
const model = createSparseAncfShell({
  nodes: [-0.045, 0.044].flatMap((z) =>
    corners.map(([x, y]) => ({
      position: [x - 0.32, y - 0.45, z],
      gradientX: [1, 0, 0],
      gradientY: [0, 1, 0],
      gradientZ: [0, 0, 1],
    }))
  ),
  elements: [0, 4].map((i) => ({
    nodes: [i, i + 1, i + 2, i + 3],
    lengthX: 1,
    lengthY: 1,
    layers: [{ thickness: 0.05, density: 40, young: 60000, poisson: 0.2 }],
  })),
  sphereContact: {
    spheres: [{ center: [0, 0, 0], radius: 0.025, mass: 0.25, velocity: [0.2, 0, -0.15], patches }],
    normalStiffness: 5000,
    friction: 0.22,
    shearDamping: 6,
  },
});
const dt = 0.00025,
  base = model.sphereContact!.spheres[0]!.dof;
for (let i = 0; i <= 8; i++) {
  if (i) stepSparseAncfShell(model, dt);
  if (i % 4 === 0) {
    const response = sparseAncfShellContactResponse(model, model.displacement, dt);
    console.log({
      time: model.time,
      supports: response.points.map((p) => ({ patch: p.patch, force: p.force })),
      verticalForce: response.load[base + 2],
      spinY: model.velocity[base + 4],
      unbalancedMoment: ancfShellResultant(model, response.load).moment,
    });
  }
}
