import {
  ancfShellLayerPoint,
  ancfShellStrainModes,
  ancfShellResultant,
  solveSparseAncfShell,
  stepSparseAncfShell,
  serializeContinuum,
  loadContinuum,
  type AncfShell3423Node,
  type AncfShell3423Options,
  type AncfShellElement,
} from '@danielsimonjr/physjs';

// Refine a cylindrical cantilever along its arc. The directors are independent
// degrees of freedom, with a stress-free reference normal at each endpoint.
function strip(n: number): AncfShell3423Options {
  const nodes: AncfShell3423Node[] = [],
    elements: AncfShellElement[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (0.65 * i) / n,
      c = Math.cos(a),
      t = Math.sin(a);
    for (const y of [0, 0.42]) {
      nodes.push({
        position: [t / 0.65, y, (1 - c) / 0.65],
        gradientZ: [-t, 0, c],
        fixed: Array<boolean>(6).fill(!i),
      });
    }
    if (i < n)
      elements.push({
        nodes: [0, 2, 3, 1].map((j) => 2 * i + j),
        lengthX: 1 / n,
        lengthY: 0.42,
        layers: [{ thickness: 0.06, density: 1200, young: 2.1e6, poisson: 0.26 }],
      });
  }
  return { family: '3423', nodes, elements };
}
for (const count of [1, 2, 4]) {
  const yaml = serializeContinuum(
    { version: 1, type: 'sparse-ancf-shell', options: strip(count) },
    'yaml'
  );
  const s = loadContinuum(yaml, 'yaml');
  if (s.type !== 'sparse-ancf-shell' || s.family !== '3423')
    throw Error('Expected a 3423 panel mesh');
  // Each node has a position and a material derivative in Z.
  s.load.set(
    [0.27, -0.1, 0.8].map((x) => 0.4 * x),
    12 * count
  );
  s.load.set(
    [0.16, 0.19, 1.1].map((x) => 0.4 * x),
    12 * count + 6
  );
  solveSparseAncfShell(s, { steps: 3, absoluteTolerance: 1e-9 });
  const rise = () => 1000 * s.displacement[12 * count + 2]!;
  const riseMm = rise(),
    supportZ = ancfShellResultant(s).force[2];
  const top = ancfShellLayerPoint(s, 0, 0, 0, 0, 1);
  const thicknessMode = ancfShellStrainModes(s, 0, 0).parameters[4];
  s.load.fill(0);
  stepSparseAncfShell(s, 0.006, { absoluteTolerance: 1e-9 });
  console.log({
    count,
    riseMm,
    supportZ,
    topStressPa: top.cauchyVonMises,
    thicknessMode,
    afterReleaseMm: rise(),
  });
}
