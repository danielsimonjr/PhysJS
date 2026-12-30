import {
  createSparseSpatialBeam,
  solveSparseSpatialBeam,
  sparseSpatialBeamResponse,
  spatialBeamSplineFrame,
  spatialBeamSplineLoad,
  type SpatialBeamOptions,
} from '@danielsimonjr/physjs';

// A one-metre cubic beam with a knot at 0.4. The five control points
// are Greville abscissae, so the undeformed beam has unit parameter speed.
const options: SpatialBeamOptions = {
  nodes: [0, 0.4 / 3, 1.4 / 3, 2.4 / 3, 1].map((x, i) => ({
    position: [x, 0, 0],
    fixed: Array<boolean>(6).fill(i === 0),
  })),
  elements: [
    {
      nodes: [0, 1, 2, 3, 4],
      up: [0, 1, 0],
      young: 1000,
      shear: 400,
      density: 1.25,
      area: 0.8,
      iy: 0.001,
      iz: 0.002,
      torsion: 0.003,
      shearRigidity: [40, 24],
      cosserat: {
        spline: { degree: 3, knots: [0, 0, 0, 0, 0.4, 1, 1, 1, 1] },
        plasticity: {
          yield: [8, 0.8, 0.72, 0.048, 0.05, 0.12],
          hardening: [160, 4.4, 2.88, 0.168, 0.17, 0.3],
        },
      },
    },
  ],
};
const beam = createSparseSpatialBeam(options);
// A transverse force at x = 0.7, midway through the second span.
// This dead point force has the same basis weights at every step.
const load = spatialBeamSplineLoad(beam, 1, 0.5, [0, 0.26, 0, 0, 0, 0]);
for (const [j, i] of beam.elements[1]!.nodes.entries())
  beam.load.set(load.slice(j * 6, j * 6 + 6), 6 * i);
for (const stage of ['loaded', 'released']) {
  if (stage === 'released') beam.load.fill(0);
  const solve = solveSparseSpatialBeam(beam, { steps: 4 });
  const response = sparseSpatialBeamResponse(beam);
  const tip = spatialBeamSplineFrame(beam, 1, 1);
  console.log(stage, {
    tip: tip.position,
    residual: solve.residual,
    dissipation: response.dissipation,
  });
  for (const [span, e] of response.elements.entries())
    for (const point of e.stations!)
      console.log({
        span,
        t: point.t,
        Mz: point.cosserat.stress[5],
        residualCurvature: point.cosserat.plasticStrain[5],
      });
}
