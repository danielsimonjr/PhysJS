import {
  createSparseAncfBeam,
  solveSparseAncfBeam,
  ancfBeamLayerPoint,
  ancfBeamSection,
  type AncfBeamLayer,
} from '@danielsimonjr/physjs';

// The same two materials in opposite stacking orders. An axial force
// applied at the geometric center bends each beam toward its stiffer ply.
const stiff: AncfBeamLayer = { thickness: 0.04, young: 4.2e6, poisson: 0, density: 1200 };
const soft: AncfBeamLayer = { thickness: 0.04, young: 1.5e6, poisson: 0, density: 430 };
const n = 4;
for (const layers of [
  [soft, stiff],
  [stiff, soft],
]) {
  const beam = createSparseAncfBeam({
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [i / n, 0, 0],
      slope: [1, 0, 0],
      directorY: [0, 1, 0],
      directorZ: [0, 0, 1],
      fixed: Array<boolean>(12).fill(i === 0),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      width: 0.1,
      layers,
      integration: 'full',
    })),
  });
  beam.load[n * 12] = 15;
  solveSparseAncfBeam(beam, { steps: 4 });
  // Compare the two material stresses on the same interface at midspan.
  const lower = ancfBeamLayerPoint(beam, 2, 0, 0, 0, 1);
  const upper = ancfBeamLayerPoint(beam, 2, 1, 0, 0, -1);
  const cut = ancfBeamSection(beam, 2, 0);
  console.log({
    lowerYoungPa: layers[0]!.young,
    tipZmm: 1e3 * beam.displacement[n * 12 + 2]!,
    stressBelowPa: lower.stress[0]![0],
    stressAbovePa: upper.stress[0]![0],
    layerAxialLoadsN: cut.layers.map((layer) => layer.force[0]),
  });
}
