import {
  createWorld,
  addBody,
  createSparseAncfCable,
  createAncfCableFrameCoupling,
  stepCoupledAncfCable,
  snapshotAncfCableCoupling,
  restoreAncfCableCoupling,
  getPosition,
  createWasmStepper,
  type AncfCableOptions,
  type AncfCableFrameBinding,
  type AncfCableCouplingOptions,
} from '@danielsimonjr/physjs';

// End fitting attached off centre to the payload. The other end is pinned.
const blank = () => createWorld({ dims: 3, gravity: [0, 0, -9.81], solver: { sleeping: false } });
const world = blank();
const body = addBody(world, {
  type: 'dynamic',
  mass: 3,
  inertia: [0.08, 0.08, 0.08],
  position: [1, 0.12, -0.04],
});
const model: AncfCableOptions = {
  nodes: [0, 0.5, 1].map((x) => ({ position: [x, 0, 0], slope: [1, 0, 0] })),
  elements: [0, 1].map((i) => ({
    nodes: [i, i + 1],
    young: 1e5,
    density: 500,
    area: 0.01,
    inertia: 0.0001,
  })),
  frames: [{ node: 0, position: [0, 0, 0] }],
  gravity: [0, 0, -9.81],
};
const cable = createSparseAncfCable(model);
const links: AncfCableFrameBinding[] = [{ node: 2, body, mode: 'both' }];
const pair = createAncfCableFrameCoupling(world, cable, links);
const options: AncfCableCouplingOptions = { advance: createWasmStepper() };
for (let i = 0; i < 10; i++) stepCoupledAncfCable(pair, 0.002, options);

// Reconstruct the reference model, including its mass matrix, before restoring.
const saved = snapshotAncfCableCoupling(pair);
const replay = restoreAncfCableCoupling(blank(), createSparseAncfCable(model), saved);
const report = stepCoupledAncfCable(replay, 0.002, options);
console.log({
  seconds: replay.world.time,
  payload: getPosition(replay.world, body),
  fittingForceOnCable: report.frameReactions![0]!.force,
  torqueOnPayload: report.loads[0]!.torque,
  iterations: report.iterations,
});
