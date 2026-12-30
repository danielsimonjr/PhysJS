import {
  createSparseSpatialBeam,
  solveSparseSpatialBeam,
  spatialBeamSection,
  cosseratFiberProperties,
  type CosseratFiberSection,
} from '@danielsimonjr/physjs';

// A one-metre bar under axial load. Choose the desired peak stretch,
// convert the corresponding second Piola stress into a force, then unload.
const E = 62500,
  stretch = 1.15,
  Y = 3000,
  H = 7500,
  B = 3750;
const section: CosseratFiberSection = {
  vertices: [
    [-0.08, -0.04],
    [0.08, -0.04],
    [0.08, 0.04],
    [-0.08, 0.04],
  ],
  triangles: [
    [0, 1, 2],
    [0, 2, 3],
  ],
  materials: [{ young: E, shear: E / 2, yield: Y, hardening: H, kinematicHardening: B }],
  strainMeasure: 'green-lagrange',
};
const material = cosseratFiberProperties(section, 78.125);
const s = createSparseSpatialBeam({
  nodes: [0, 1].map((x) => ({ position: [x, 0, 0], fixed: [!x, true, true, true, true, true] })),
  elements: [{ ...material, nodes: [0, 1], up: [0, 1, 0] }],
});
const strain = (stretch ** 2 - 1) / 2;
const plastic = (E * strain - Y) / (E + H + B);
const load = material.area * stretch * E * (strain - plastic);
for (const force of [load, 0]) {
  s.load[6] = force;
  solveSparseSpatialBeam(s, { steps: 4, absoluteTolerance: 1e-10, relativeTolerance: 1e-10 });
  const cut = spatialBeamSection(s, 0, 0.5).cosserat!;
  const fiber = cut.fibers![0]!;
  console.log({
    force,
    extension: s.displacement[3],
    secondPiola: fiber.stress[0],
    traction: fiber.firstPiola![0],
    plastic: fiber.plasticStrain,
    dissipation: cut.dissipation,
  });
}
console.log({ predictedPermanentExtension: Math.sqrt(1 + 2 * plastic) - 1 });
