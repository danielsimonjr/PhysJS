import {
  createSparseSolid,
  hexaFaceForces,
  hexaPoint,
  mooneyRivlin,
  solidStressAt,
  solveSparseSolid,
  stepSparseSolid,
} from '@danielsimonjr/physjs';

// A 0.5 m long rubber strip with a 0.1 m square cross section. Normal
// restraints on the three symmetry planes leave lateral contraction free.
const nodes = [
  [0, 0, 0],
  [0.5, 0, 0],
  [0.5, 0.1, 0],
  [0, 0.1, 0],
  [0, 0, 0.1],
  [0.5, 0, 0.1],
  [0.5, 0.1, 0.1],
  [0, 0.1, 0.1],
].map((position) => ({ position, fixed: position.map((v) => v === 0) }));
const model = createSparseSolid({
  material: 'mooney-rivlin',
  massModel: 'consistent',
  nodes,
  elements: [
    {
      type: 'hexa',
      nodes: [0, 1, 2, 3, 4, 5, 6, 7],
      density: 1000,
      enhancedStrain: 'eas9',
      ...mooneyRivlin(56000, 14000, 7000000),
    },
  ],
});

// Nominal end traction in Pa, integrated on the original cross section.
model.load.set(hexaFaceForces(model, 0, 1, [116383.2340288163, 0, 0]));
const tol = { absoluteTolerance: 1e-8, relativeTolerance: 1e-10 };
solveSparseSolid(model, { ...tol, steps: 6 });
function observe() {
  const q = solidStressAt(model, 0, [0, 0, 0]);
  const tip = hexaPoint(model, 0, [1, 1, 1]);
  console.log({
    time: model.time,
    length: tip.position[0],
    width: tip.position[1],
    axialStressPa: q.stress[0]![0],
    volumeRatio: q.jacobian,
    referenceEnergyDensity: q.mooneyRivlin!.energyDensity,
  });
}
observe();
// Release the load, then follow the first four milliseconds of recoil.
model.load.fill(0);
for (let i = 0; i < 4; i++) {
  stepSparseSolid(model, 0.001, tol);
  observe();
}
