// Call from a WebGPU application with an existing device. This example
// exercises actual shader compilation, dispatch and readback.
import {
  createWebGPUParticleStepper,
  createFluid,
  createGranular,
  stepFluid,
  stepGranular,
} from '@danielsimonjr/physjs';

function compare(actual, expected, minimumScale = 1) {
  const errors = {};
  for (const key of Object.keys(expected)) {
    if (!(expected[key] instanceof Float64Array)) continue;
    let absolute = 0,
      peak = 0;
    for (let i = 0; i < expected[key].length; i++) {
      absolute = Math.max(absolute, Math.abs(actual[key][i] - expected[key][i]));
      peak = Math.max(peak, Math.abs(expected[key][i]));
    }
    if (!(absolute <= 0.00005 * Math.max(minimumScale, peak)))
      throw Error(key + ' error ' + absolute + ' at peak ' + peak);
    errors[key] = absolute;
  }
  if (actual.time !== expected.time) throw Error('clock mismatch');
  return errors;
}

/** Run the particle stepper on the supplied WebGPU device and verify the result. */
export async function verifyWebGPUParticles(device) {
  const advance = await createWebGPUParticleStepper(device);
  const positions = Array.from({ length: 192 }, (_, i) => [
    0.094 * ((i % 8) - 3.5),
    0.094 * ((Math.floor(i / 8) % 6) - 2.5),
    0.094 * (Math.floor(i / 48) - 1.5),
  ]);
  const velocities = positions.map(([x, y, z]) => [z + 0.07, y - 0.17, -x]);
  const walls = { min: [-0.37, -0.28, -0.19], max: [0.37, 0.28, 0.19] };
  const fluid = createFluid({
    positions,
    velocities,
    particleMass: 0.85,
    radius: 0.16,
    restDensity: 760,
    stiffness: 7.2,
    viscosity: 0.05,
    bounds: { ...walls, restitution: 0.35 },
  });
  const grains = createGranular({
    positions,
    velocities,
    spins: positions,
    radius: 0.049,
    particleMass: 0.1,
    stiffness: 210,
    damping: 0.02,
    friction: 0.33,
    bounds: walls,
  });
  const wall = createFluid({
    positions: [[0.36, 0, 0]],
    velocities: [[30, 0, 0]],
    radius: 0.15,
    particleMass: 1,
    restDensity: 1000,
    stiffness: 10,
    bounds: { ...walls, restitution: 0.25 },
  });
  const results = [];
  for (const state of [fluid, grains, wall]) {
    const cpu = structuredClone(state);
    const step = state.type === 'fluid' ? stepFluid : stepGranular;
    for (const substeps of [1, 4, 7]) {
      const dt = 0.0005 * substeps;
      step(cpu, dt, substeps);
      await advance(state, dt, substeps);
      results.push({
        type: state.type,
        count: state.position.length / 3,
        substeps,
        ...compare(state, cpu),
      });
    }
  }
  // Length squared can overflow or flush to zero for representable particle
  // separations. Use relative tolerances here, including on tiny spin rates.
  for (const [radius, particleMass, stiffness, dt] of [
    [1e20, 1e-8, 1e-23, 0.001],
    [1e-20, 1e10, 1e30, 1e-11],
  ]) {
    const scaled = createGranular({
      positions: [
        [0, 0, 0],
        [radius, 0, 0],
      ],
      velocities: [
        [0, radius > 1 ? 1 : 0, 0],
        [0, 0, 0],
      ],
      radius,
      particleMass,
      stiffness,
      friction: 0.25,
      gravity: [0, 0, 0],
    });
    const cpu = structuredClone(scaled);
    stepGranular(cpu, dt);
    await advance(scaled, dt);
    compare(scaled, cpu, 0);
  }
  // Dividing pressure by density twice before applying the kernel factor
  // overflows in binary32 even though the resulting acceleration is modest.
  const dilute = createFluid({
    positions: [
      [0, 0, 0],
      [1.9e19, 0, 0],
    ],
    radius: 2e19,
    particleMass: 2e38,
    restDensity: 1e-20,
    stiffness: 1e20,
    gravity: [0, 0, 0],
  });
  const cpu = structuredClone(dilute);
  stepFluid(cpu, 0.1);
  await advance(dilute, 0.1);
  compare(dilute, cpu, 0);

  // A device-side error must leave the state and clock intact.
  const bad = createGranular({
    positions: [
      [0, 0, 0],
      [0, 0, 0],
    ],
    radius: 1,
    particleMass: 1,
    stiffness: 1,
  });
  const saved = structuredClone(bad);
  let rejected = false;
  try {
    await advance(bad, 0.01, 3);
  } catch (error) {
    if (!String(error).includes('Coincident')) throw error;
    rejected = true;
  }
  if (!rejected) throw Error('expected grain overlap failure');
  compare(bad, saved);
  return results;
}
