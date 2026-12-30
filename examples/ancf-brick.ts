import {
  ancfBrickPoint,
  ancfBrickPointLoad,
  ancfBrickFace,
  ancfShellResultant,
  solveSparseAncfShell,
  stepSparseAncfShell,
  serializeContinuum,
  loadContinuum,
  type AncfBrickOptions,
  type AncfBrickNode,
  type AncfBrickElement,
} from '@danielsimonjr/physjs';

// Two fully parameterized material cells along a cylindrical cantilever.
// Each 12-coordinate node on x=0 fixes both its position and all three gradients.
const nodes: AncfBrickNode[] = [],
  bricks: AncfBrickElement[] = [];
for (const x of [0, 0.5, 1]) {
  const c = Math.cos(0.65 * x),
    s = Math.sin(0.65 * x);
  const i = nodes.length;
  for (const z of [0, 0.24])
    for (const y of [0, 0.42]) {
      const r = 1 - 0.65 * z;
      nodes.push({
        position: [(s * r) / 0.65, y, (1 - c * r) / 0.65],
        gradientX: [c * r, 0, s * r],
        gradientY: [0, 1, 0],
        gradientZ: [-s, 0, c],
        fixed: Array<boolean>(12).fill(x === 0),
      });
    }
  if (x < 1)
    bricks.push({
      nodes: [0, 4, 5, 1, 2, 6, 7, 3].map((j) => i + j),
      lengthX: 0.5,
      lengthY: 0.42,
      lengthZ: 0.24,
      density: 1200,
      young: 2.1e6,
      poisson: 0.26,
    });
}
const options: AncfBrickOptions = { family: '3843', nodes, bricks, gravity: [0, 0, 0] };
const yaml = serializeContinuum({ version: 1, type: 'sparse-ancf-shell', options }, 'yaml');
const s = loadContinuum(yaml, 'yaml');
if (s.type !== 'sparse-ancf-shell' || s.family !== '3843')
  throw Error('Expected a sparse brick mesh');
// Find the free end by local face number. The common face is absent.
const end = ancfBrickFace(s, 1, 1);
if (end === undefined) throw Error('Missing end face');
s.followerPressure[end] = 30; // Pa, positive outward
const tip = () => ancfBrickPoint(s, 1, 1, 0, 0);
const z = tip().position[2]!;
// World force and a spatial couple at the free-end center, evaluated at rest.
s.load.set(ancfBrickPointLoad(s, 1, 1, 0, 0, [0, 0, 5], [0, -0.2, 0]));
solveSparseAncfShell(s, { steps: 2, absoluteTolerance: 1e-8 });
const tipRiseMm = 1000 * (tip().position[2]! - z);
const support = ancfShellResultant(s);
const stressPa = ancfBrickPoint(s, 0, 0, 0, 0.9).cauchyVonMises;
s.load.fill(0);
s.followerPressure.fill(0);
stepSparseAncfShell(s, 0.006, { absoluteTolerance: 1e-8 });
console.log({ tipRiseMm, stressPa, support, afterReleaseMm: 1000 * (tip().position[2]! - z) });
