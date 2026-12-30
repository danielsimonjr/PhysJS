import {
  createSparseTriangleShell,
  solveSparseTriangleShell,
  sparseTriangleShellLoadResponse,
  sparseTriangleShellResponse,
  stepSparseTriangleShell,
  type TriangleShellNode,
  type TriangleShellElement,
} from '@danielsimonjr/physjs';

// Clamp the tangent plane without fixing a whole row of faces.
const nodes: TriangleShellNode[] = [];
const elements: TriangleShellElement[] = [];
for (let i = 0; i <= 4; i++) {
  for (const j of [0, 1])
    nodes.push({ position: [0.25 * i, 0.23 * j, 0], fixed: [i === 0, i === 0, i === 0] });
  if (i === 4) continue;
  const a = 2 * i;
  for (const ids of [
    [a, a + 2, a + 3],
    [a, a + 3, a + 1],
  ])
    elements.push({
      nodes: ids,
      young: 2.1e6,
      poisson: 0.26,
      density: 1200,
      thickness: 0.012,
      followerPressure: 1,
    });
}
const model = createSparseTriangleShell({
  nodes,
  elements,
  slopes: [{ nodes: [1, 0] }],
  // Vary the normal line traction along the free end. Switch it on later.
  edgeLoads: [
    {
      nodes: [8, 9],
      frame: 'edge',
      length: 'current',
      traction: [0, 0, 0.03],
      endTraction: [0, 0, 0.06],
      scale: 0,
    },
  ],
});
function report() {
  const shell = sparseTriangleShellResponse(model);
  const load = sparseTriangleShellLoadResponse(model);
  const total = [0, 1, 2].map((k) => load.force.reduce((f, v, i) => f + (i % 3 === k ? v : 0), 0));
  console.log('Tip height (m)', model.displacement.at(-1));
  console.log('Pressure and line force (N)', total);
  console.log('Support moment (N m)', shell.slopeReactions[0]);
}
const options = { steps: 4, maxIterations: 40 };
solveSparseTriangleShell(model, options);
report();
model.slopeAngle[0] = 0.1;
model.edgeScale[0] = 1;
solveSparseTriangleShell(model, options);
report();
// Hold the supported slope while removing all forcing.
model.followerPressure.fill(0);
model.edgeScale[0] = 0;
stepSparseTriangleShell(model, 0.02, { steps: 4 });
report();
