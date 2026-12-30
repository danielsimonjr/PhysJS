import {
  createSparseSpatialBeam,
  sparseSpatialBeamResponse,
  spatialBeamDamping,
  stepSparseSpatialBeam,
} from '@danielsimonjr/physjs';

// Strike a clamped quadratic beam with a short axial and torsional pulse.
// Report the mechanical energy and the instantaneous loss in the material.
for (const damped of [false, true]) {
  const beam = createSparseSpatialBeam({
    nodes: [0, 0.5, 1].map((x) => ({
      position: [x, 0, 0],
      fixed: Array<boolean>(6).fill(x === 0),
    })),
    elements: [
      {
        nodes: [0, 1, 2],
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
          spline: { degree: 2, massRule: 'consistent' },
          ...(damped && {
            damping: { beta: 0.012, linear: [14, 1.4, 0.9, 0.021, 0.032, 0.058] },
          }),
        },
      },
    ],
  });
  const rows = [];
  for (let step = 1; step <= 60; step++) {
    if (step === 1) beam.load.set([0.85, 0, 0, 0.021], 12);
    if (step === 11) beam.load.fill(0);
    stepSparseSpatialBeam(beam, 0.002);
    if (step % 10 !== 0) continue;
    const { kinetic, elastic } = sparseSpatialBeamResponse(beam);
    const { power } = spatialBeamDamping(beam);
    rows.push({
      timeMs: step * 2,
      tipMm: 1000 * beam.displacement[6]!,
      energyMicroJ: 1e6 * (kinetic + elastic),
      lossMilliW: 1000 * power,
    });
  }
  console.log(damped ? 'With material damping' : 'Baseline');
  console.table(rows);
}
