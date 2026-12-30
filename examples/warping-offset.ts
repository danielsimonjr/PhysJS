import {
  createSparseWarpingFrame,
  setWarpingFrameLoads,
  solveSparseWarpingFrame,
  stepSparseWarpingFrame,
  warpingFrameSection,
} from '@danielsimonjr/physjs';

// A steel channel cantilever. Local Y runs up the web, Z along both
// flanges. The node line follows the middle of the web. Neglect fillets.
const h = 0.15,
  b = 0.06,
  t = 0.004;
const c = (b * b) / (h + 2 * b); // mass and elastic centers
const s = (-3 * b * b) / (h + 6 * b); // shear center lies behind the web
const shear = 81e9;
const section = {
  up: [0, 1, 0],
  young: 210e9,
  shear,
  density: 7850,
  area: t * (h + 2 * b),
  iy: t * ((2 * b ** 3) / 3 - (2 * b + h) * c * c),
  iz: (t * h * h * (h + 6 * b)) / 12,
  torsion: (t ** 3 * (h + 2 * b)) / 3,
  shearRigidity: [shear * t * h, shear * t * 2 * b],
  massCenter: [0, c],
  elasticCenter: [0, c],
  shearCenter: [0, s],
  // omega = s*y on the web and (s+z)*y on each flange.
  warpingConstant:
    t * ((s * s * h ** 3) / 12 + ((h * h) / 2) * (s * s * b + s * b * b + b ** 3 / 3)),
};
const n = 10;
const beam = createSparseWarpingFrame({
  nodes: Array.from({ length: n + 1 }, (_, i) => ({
    position: [(2 * i) / n, 0, 0],
    fixed: Array<boolean>(7).fill(i === 0),
  })),
  elements: Array.from({ length: n }, (_, i) => ({ ...section, nodes: [i, i + 1] })),
});
const control = { relativeTolerance: 1e-10, maxIterations: 500 };
const q = [0, -400, 0];
for (const z of [s, c, b]) {
  for (let i = 0; i < n; i++)
    setWarpingFrameLoads(beam, i, { loadCenter: [0, z], forceDensity: [q, q] });
  solveSparseWarpingFrame(beam, control);
  const root = warpingFrameSection(beam, 0, 0, ((s + b) * h) / 2);
  const end = warpingFrameSection(beam, n - 1, 1);
  console.log(
    'Load Z (mm)',
    (1000 * z).toFixed(3),
    'tip twist (mrad)',
    (1000 * end.rotation[0]!).toFixed(6),
    'root torque about S (N m)',
    root.equilibratedTorque.toFixed(4),
    'flange warping stress (MPa)',
    (root.warpingStress / 1e6).toFixed(3)
  );
}
// Release the distributed force and follow free vibration from its static deflection.
for (let i = 0; i < n; i++) setWarpingFrameLoads(beam, i, {});
for (let i = 0; i < 20; i++) stepSparseWarpingFrame(beam, 0.0001, 'implicit-midpoint', control);
console.log('Tip twist after 2 ms (mrad)', (1000 * beam.displacement[7 * n + 3]!).toFixed(6));
