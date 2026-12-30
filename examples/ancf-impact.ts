import {
  createAncfCable,
  createWorld,
  addBody,
  createAncfCableCoupling,
  stepCoupledAncfCable,
  getPosition,
  getLinearVelocity,
  ancfCableSection,
} from '@danielsimonjr/physjs';

// bun examples/ancf-impact.ts [elements] [steps per millisecond]
const n = Number(process.argv[2] ?? 2),
  rate = Number(process.argv[3] ?? 1);
if (![1, 2, 4].includes(n) || ![1, 2, 4].includes(rate))
  throw new RangeError('Use 1, 2 or 4 for each argument');
const center = [0.72, 0, 0.076],
  radius = 0.05;
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ball = addBody(world, {
  type: 'dynamic',
  position: center,
  mass: 0.25,
  inertia: [0.00025, 0.00025, 0.00025],
  linearVelocity: [0, 0, -1],
});
const cable = createAncfCable({
  nodes: Array.from({ length: n + 1 }, (_, i) => ({
    position: [i / n, 0, 0],
    slope: [1, 0, 0],
    fixed: [i === 0, i === 0, i === 0, false, false, false],
  })),
  elements: Array.from({ length: n }, (_, i) => ({
    nodes: [i, i + 1],
    young: 1e5,
    density: 500,
    area: 0.01,
    inertia: 0.0001,
    reference: 'chrono-10',
  })),
  sphereContact: {
    cableRadius: 0.025,
    normalStiffness: 5000,
    normalDamping: 8,
    friction: 0.25,
    shearStiffness: 2500,
    shearDamping: 2,
    spheres: [{ center, radius }],
  },
});
const interaction = createAncfCableCoupling(world, cable, [{ body: ball, sphere: 0 }]);
for (let step = 1; step <= 25 * rate; step++) {
  const report = stepCoupledAncfCable(interaction, 0.001 / rate);
  if (step % rate || (step / rate > 3 && (step / rate) % 5)) continue;
  console.log(
    JSON.stringify({
      n,
      rate,
      step,
      time: world.time,
      position: getPosition(world, ball),
      velocity: getLinearVelocity(world, ball),
      force: report.loads[0]!.force,
      torque: report.loads[0]!.torque,
      tip: ancfCableSection(cable, n - 1, 1).position,
    })
  );
}
