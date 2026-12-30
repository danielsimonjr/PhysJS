import {
  cosseratFiberProperties,
  createSparseSpatialBeam,
  solveSparseSpatialBeam,
  sparseSpatialBeamResponse,
  type CosseratFiberSection,
} from '@danielsimonjr/physjs';

// The neutral axis runs down the middle of an 80 mm by 160 mm cross section.
// Use strips through the depth to resolve the moving elastic core.
const vertices: number[][] = [],
  triangles: number[][] = [];
const strips = 24;
for (let i = 0; i <= strips; i++) {
  const y = 0.08 * ((2 * i) / strips - 1);
  vertices.push([y, -0.04], [y, 0], [y, 0.04]);
  if (i) {
    // Mirror the quadrature points across Z = 0 so partially yielded
    // strips do not introduce a spurious out-of-plane bending moment.
    const j = 3 * i - 3;
    triangles.push(
      [j, j + 3, j + 4],
      [j, j + 4, j + 1],
      [j + 2, j + 4, j + 5],
      [j + 2, j + 1, j + 4]
    );
  }
}
const section: CosseratFiberSection = {
  vertices,
  triangles,
  materials: [{ young: 62500, shear: 25000, yield: 1000 }],
};
const properties = cosseratFiberProperties(section, 78.125);
const beam = createSparseSpatialBeam({
  nodes: [0, 0.25, 0.5, 0.75, 1].map((x, i) => ({
    position: [x, 0, 0],
    fixed: Array<boolean>(6).fill(i === 0),
  })),
  elements: [0, 1, 2, 3].map((i) => ({ ...properties, nodes: [i, i + 1], up: [0, 1, 0] })),
});
for (const moment of [0.3, 0.45, 0, -0.45, 0]) {
  beam.load[29] = moment;
  solveSparseSpatialBeam(beam, { steps: 8 });
  const response = sparseSpatialBeamResponse(beam);
  const root = response.elements[0]!.cosserat!;
  const fibers = root.fibers!;
  console.log({
    moment,
    curvature: root.strain[5],
    rootResultant: root.stress[5],
    tipDisplacement: beam.displacement.slice(-3),
    yieldedArea:
      fibers.reduce((sum, f) => sum + (f.accumulated > 0 ? f.area : 0), 0) / properties.area,
    maxAxialStress: Math.max(...fibers.map((f) => Math.abs(f.stress[0]!))),
    stored: response.elastic,
    dissipated: response.dissipation,
  });
}
