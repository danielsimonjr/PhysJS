import {
  createSparseSpatialBeam,
  spatialBeamMass,
  spatialBeamSplineFrame,
  stepSparseSpatialBeam,
  type BeamSpline,
} from '@danielsimonjr/physjs';

// Compare a centered spar to one with the same mass, shifted 25 mm
// along local Y and 37 mm opposite local Z. Apply an axial pulse.
for (const massRule of ['equal', 'consistent'] as const)
  for (const offset of [0, 1]) {
    const spline: BeamSpline = { degree: 2, massRule, integration: 'full' };
    const m = createSparseSpatialBeam({
      nodes: [0, 0.25, 0.75, 1].map((x, i) => ({
        position: [x, 0, 0],
        fixed: Array<boolean>(6).fill(i === 0),
      })),
      elements: [
        {
          nodes: [0, 1, 2, 3],
          up: [0, 1, 0],
          young: 1000,
          shear: 400,
          density: 1.25,
          area: 0.8,
          iy: 0.001,
          iz: 0.002,
          torsion: 0.003,
          shearRigidity: [40, 24],
          massCenter: [offset * 0.025, -offset * 0.037],
          massInertia: [0.0018, 0.0036],
          massProduct: 0.0004,
          cosserat: { spline },
        },
      ],
    });
    m.load[18] = 0.8;
    stepSparseSpatialBeam(m, 0.018, { steps: 9 });
    m.load[18] = 0;
    stepSparseSpatialBeam(m, 0.012, { steps: 6 });
    const { matrix, kinetic, momentum } = spatialBeamMass(m);
    const tip = spatialBeamSplineFrame(m, 1, 1);
    console.log({
      massRule,
      offset,
      nonzeros: matrix.nnz,
      tip: tip.position,
      tipMomentum: momentum.slice(-6),
      kinetic,
    });
  }
