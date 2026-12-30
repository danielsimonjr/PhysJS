import {
  ancfShellPoint,
  ancfShellPointLoad,
  ancfShellResultant,
  createSparseAncfShell,
  solveSparseAncfShell,
  stepSparseAncfShell,
  serializeContinuum,
  loadContinuum,
  type AncfShellOptions,
  type AncfShell3833Options,
} from '@danielsimonjr/physjs';

// Compare the two representations of a one-metre cylindrical cantilever.
// Arc length x runs along the strip, y across its 420 mm width.
const corners = [
  [0, 0],
  [1, 0],
  [1, 0.42],
  [0, 0.42],
] as const;
const edges = [
  [0.5, 0],
  [1, 0.21],
  [0.5, 0.42],
  [0, 0.21],
] as const;
const panel = {
  lengthX: 1,
  lengthY: 0.42,
  layers: [{ thickness: 0.06, density: 1200, young: 2.1e6, poisson: 0.26 }],
};
function geometry(x: number, y: number) {
  const a = 0.65 * x,
    c = Math.cos(a),
    s = Math.sin(a);
  return { position: [s / 0.65, y, (1 - c) / 0.65], gradientZ: [-s, 0, c] };
}
// Existing four-node callers can omit the family and supply surface gradients.
const original: AncfShellOptions = {
  nodes: corners.map(([x, y]) => ({
    ...geometry(x, y),
    gradientX: [Math.cos(0.65 * x), 0, Math.sin(0.65 * x)],
    gradientY: [0, 1, 0],
    fixed: Array<boolean>(12).fill(x === 0),
  })),
  elements: [{ ...panel, nodes: [0, 1, 2, 3] }],
};
// Nodes E–H resolve the edge midpoints. Straight initial thickness lines
// have zero curvature. The solve can subsequently bend those lines.
const quadratic: AncfShell3833Options = {
  family: '3833',
  nodes: [...corners, ...edges].map(([x, y]) => ({
    ...geometry(x, y),
    curvatureZ: [0, 0, 0],
    fixed: Array<boolean>(9).fill(x === 0),
  })),
  elements: [{ ...panel, nodes: [0, 1, 2, 3, 4, 5, 6, 7] }],
};
const yaml = serializeContinuum(
  { version: 1, type: 'sparse-ancf-shell', options: quadratic },
  'yaml'
);
const loaded = loadContinuum(yaml, 'yaml');
if (loaded.type !== 'sparse-ancf-shell') throw Error('Expected a sparse shell');
for (const s of [createSparseAncfShell(original), loaded]) {
  // Force at the outer face of the free edge. Its generalized load includes
  // a moment and, on 3833, a conjugate force for the curvature coordinates.
  const tip = () => ancfShellPoint(s, 0, 1, 0, 1);
  const height = tip().position[2]!;
  s.load.set(ancfShellPointLoad(s, 0, 1, 0, 1, [0, 0, 0.4]));
  solveSparseAncfShell(s, { steps: 3, absoluteTolerance: 1e-9 });
  const tipRiseMm = 1000 * (tip().position[2]! - height);
  const supportZ = ancfShellResultant(s).force[2];
  s.load.fill(0);
  stepSparseAncfShell(s, 0.006, { absoluteTolerance: 1e-9 });
  console.log({
    family: s.family,
    tipRiseMm,
    supportZ,
    afterReleaseMm: 1000 * (tip().position[2]! - height),
  });
}
