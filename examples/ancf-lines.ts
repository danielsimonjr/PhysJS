import {
  createSparseAncfCable,
  discoverAncfCablePairs,
  sampleAncfCablePairs,
  stepSparseAncfCable,
  type AncfCableNode,
  type AncfCableElement,
} from '@danielsimonjr/physjs';

// Approach two parallel cables with different meshes. Each strand has
// mass 5 kg. No pairs or contact stations are supplied by the application.
const nodes: AncfCableNode[] = [],
  elements: AncfCableElement[] = [];
for (const upper of [false, true]) {
  const spans = upper ? 3 : 2;
  for (let i = 0; i <= spans; i++) {
    const id = nodes.length;
    nodes.push({
      position: [i / spans, 0, upper ? 0.051 : 0],
      slope: [1, 0, 0],
      velocity: [upper ? 0.5 : 0, 0, upper ? -1 : 0, 0, 0, 0],
    });
    if (i)
      elements.push({ nodes: [id - 1, id], young: 1e5, area: 0.01, inertia: 0.0001, density: 500 });
  }
}
const s = createSparseAncfCable({
  nodes,
  elements,
  selfContact: {
    cableRadius: 0.025,
    normalStiffness: 5000,
    normalDamping: 20,
    friction: 0.25,
    shearDamping: 5,
    automatic: { scope: 'between', maxSpacing: 0.125 },
  },
});
const dt = 0.002;
const trial = s.displacement.map((x, i) => x + dt * s.velocity[i]!);
console.log('Current candidates', discoverAncfCablePairs(s).candidates);
console.log('Swept candidates', discoverAncfCablePairs(s, trial).candidates);
console.log('Initial active stations', sampleAncfCablePairs(s, dt).points.length);
stepSparseAncfCable(s, dt);
const report = s.lastSelfContact!;
const xyz = [0, 1, 2].map((k) => {
  let value = 0;
  for (let i = 3; i < nodes.length; i++) value += report.load[6 * i + k]!;
  return value;
});
console.log({
  time: s.time,
  upperResultantN: xyz,
  activeStations: report.points.length,
  pressureEnergyJ: report.pressureEnergy,
  frictionLossW: report.frictionPower,
});
