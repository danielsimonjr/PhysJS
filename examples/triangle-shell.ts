import {
  createSparseTriangleShell,
  solveSparseTriangleShell,
  sparseTriangleShellResponse,
  stepSparseTriangleShell,
  type TriangleShellElement,
  type TriangleShellNode,
} from '@danielsimonjr/physjs';

// One metre long, 23 cm wide strip. Clamp a whole end panel to fix the slope.
const nodes: TriangleShellNode[] = [];
const elements: TriangleShellElement[] = [];
const panelCount = 6;
for (let i = 0; i <= panelCount; i++) {
  for (const side of [0, 1])
    nodes.push({
      position: [i / panelCount, side * 0.23, 0],
      fixed: [i < 2, i < 2, i < 2],
      load: [0, 0, i === panelCount ? 0.01 : 0],
    });
  if (i === panelCount) break;
  const a = 2 * i;
  for (const face of [
    [a, a + 2, a + 3],
    [a, a + 3, a + 1],
  ])
    elements.push({
      nodes: face,
      young: 2.1e6,
      poisson: 0.26,
      density: 1200,
      thickness: 0.012,
    });
}
const shell = createSparseTriangleShell({ nodes, elements, massModel: 'consistent' });
solveSparseTriangleShell(shell, { steps: 8, maxIterations: 50 });
const result = sparseTriangleShellResponse(shell);
console.log('Loaded tip height (m)', shell.displacement.at(-1));
console.log('Elastic energy (J)', result.elastic);
console.log('First free face curvature (1/m)', result.elements[2]!.curvature);
shell.load.fill(0);
for (let step = 0; step < 10; step++) stepSparseTriangleShell(shell, 0.005);
console.log('Tip height after release (m)', shell.displacement.at(-1));
