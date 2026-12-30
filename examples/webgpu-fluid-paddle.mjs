import {
  createWasmStepper,
  createWebGPUCoupledFluidStepper,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  loadScenario,
  restoreScenario,
  snapshotScenario,
  stepCoupledFluid,
} from '@danielsimonjr/physjs';

// Pass an application-owned WebGPU device and the text of fluid-paddle.yaml.
// This also works with an offscreen Dawn device in Node.
export async function verifyWebGPUFluidPaddle(device, yaml) {
  const run = await createWebGPUCoupledFluidStepper(device);
  const wasm = createWasmStepper();
  const cpu = loadScenario(yaml, 'yaml');
  let gpu = restoreScenario(snapshotScenario(cpu));
  const dt = 0.0001;
  const worst = {};
  function compare(key, reference, result, bound) {
    if (reference.length !== result.length) throw Error('Missing ' + key);
    for (let k = 0; k < reference.length; k++) {
      const error = Math.abs(reference[k] - result[k]);
      worst[key] = Math.max(worst[key] ?? 0, error);
      if (!(error <= bound)) throw Error(key + ' difference ' + error + ' exceeds ' + bound);
    }
  }
  for (let i = 0; i < 32; i++) {
    const a = stepCoupledFluid(cpu.fluid, dt);
    const b = await run(gpu.fluid, dt, wasm);
    for (const field of ['position', 'velocity', 'density', 'pressure']) {
      const bound = { position: 2e-6, velocity: 2e-5, density: 0.005, pressure: 0.08 }[field];
      compare(field, cpu.fluid.fluid[field], gpu.fluid.fluid[field], bound);
    }
    compare('force', a.loads[0].force, b.loads[0].force, 0.002);
    compare('torque', a.loads[0].torque, b.loads[0].torque, 0.0002);
    compare('markerForce', a.force, b.force, 0.002);
    const body = (scene) => scene.bodies.get('rotor');
    for (const get of [getPosition, getLinearVelocity, getAngularVelocity]) {
      compare('rigid', get(cpu.world, body(cpu)), get(gpu.world, body(gpu)), 1e-5);
    }
    if (i === 15) gpu = restoreScenario(snapshotScenario(gpu));
  }
  if (cpu.world.time !== gpu.world.time || cpu.world.time !== gpu.fluid.fluid.time)
    throw Error('Asynchronous fluid and body clocks');
  return worst;
}
