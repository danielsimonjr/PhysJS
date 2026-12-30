import {
  createSparseAncfBeam,
  solveSparseAncfBeam,
  stepSparseAncfBeam,
  ancfBeamPointLoad,
  ancfBeamPoint,
  ancfBeamMoment,
  sparseAncfBeamResponse,
} from '@danielsimonjr/physjs';

// Twist a one-metre clamped strip by loading its four edge midpoints.
// Then remove both force couples and follow the free torsional motion.
const n = 4;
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
    height: 0.08,
    young: 1e6,
    poisson: 0.3,
    density: 500,
    shearFactorY: 0.76,
    shearFactorZ: 0.83,
    alphaDamp: 0.003,
  })),
});
for (const sign of [-1, 1]) {
  const edgeY = ancfBeamPointLoad(beam, n - 1, 1, sign, 0, [0, 0, sign * 2]);
  const edgeZ = ancfBeamPointLoad(beam, n - 1, 1, 0, sign, [0, -sign * 2.5, 0]);
  for (let j = 0; j < beam.load.length; j++) beam.load[j]! += edgeY[j]! + edgeZ[j]!;
}
function sample() {
  const a = ancfBeamPoint(beam, n - 1, 1, -1),
    b = ancfBeamPoint(beam, n - 1, 1, 1);
  const angle = Math.atan2(b.position[2]! - a.position[2]!, b.position[1]! - a.position[1]!);
  const state = sparseAncfBeamResponse(beam);
  console.log(
    JSON.stringify({
      time: beam.time,
      angle,
      appliedMoment: ancfBeamMoment(beam, n)[0],
      rootReaction: ancfBeamMoment(beam, 0, beam.reaction)[0],
      energy: state.kinetic + state.strainEnergy,
      lossRate: state.materialPower,
      edgeVonMises: b.vonMises,
    })
  );
}
solveSparseAncfBeam(beam, { steps: 4 });
sample();
beam.load.fill(0);
for (let i = 0; i < 8; i++) {
  stepSparseAncfBeam(beam, 0.005, { steps: 5 });
  sample();
}
