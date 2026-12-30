// Same elastic cantilever, two consistent kinetic interpolations.
import { createFrame, stepFrame, type FrameBeamElement } from '@danielsimonjr/physjs';
for (const massInterpolation of ['elastic', 'chrono-10'] as const) {
  const member: FrameBeamElement = {
    nodes: [0, 1],
    up: [0, 1, 0],
    young: 1000,
    shear: 400,
    density: 1.25,
    area: 0.8,
    iy: 0.002,
    iz: 0.001,
    torsion: 0.003,
    shearRigidity: [8, 12],
    massInterpolation,
  };
  const cantilever = createFrame({
    nodes: [
      { position: [0, 0, 0], fixed: [true, true, true, true, true, true] },
      { position: [1, 0, 0] },
    ],
    elements: [member],
  });
  cantilever.load.set([0, -0.002, 0.0015], 6);
  for (let j = 0; j < 10; j++) {
    if (j === 6) cantilever.load.fill(0);
    stepFrame(cantilever, 0.002, 'backward-euler');
  }
  console.log({
    massInterpolation,
    kineticParameters: cantilever.elements[0]!.massInterpolation?.parameters,
    tip: cantilever.displacement.slice(6, 9),
  });
}
