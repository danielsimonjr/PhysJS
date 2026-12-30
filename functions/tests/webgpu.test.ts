import { expect, it } from 'bun:test';
import {
  addBody,
  applyForce,
  checksum,
  createWorld,
  createFluidCoupling,
  createWebGPUCoupledFluidStepper,
  getLinearVelocity,
  step,
  stepCoupledFluid,
  createFluid,
  createGranular,
  createWebGPUParticleStepper,
  type ParticleDevice,
} from '../src/index';

// Exercise the host command protocol without a GPU. The numerical shader
// comparison lives in examples/webgpu-particles.mjs and runs on a real device.
function recorder() {
  const calls: string[] = [];
  const destroyed: number[] = [];
  const storage: ArrayBuffer[] = [];
  let scopes = 0,
    flag = 0;
  let error: string | undefined;
  let mapFailure = false;
  let grids = 0;
  const device: ParticleDevice = {
    limits: {
      maxBufferSize: 2 ** 24,
      maxStorageBufferBindingSize: 2 ** 23,
      maxComputeWorkgroupsPerDimension: 65535,
    },
    pushErrorScope() {
      scopes++;
    },
    async popErrorScope() {
      scopes--;
      return error ? { message: error } : null;
    },
    createBindGroupLayout() {
      return { label: 'binding' };
    },
    createPipelineLayout() {
      return { label: 'layout' };
    },
    createShaderModule() {
      return { label: 'shader', getCompilationInfo: async () => ({}) };
    },
    async createComputePipelineAsync({ compute }) {
      return { name: compute.entryPoint };
    },
    createBindGroup() {
      return { label: 'group' };
    },
    createBuffer({ size, usage }) {
      const bytes = new ArrayBuffer(size),
        id = storage.push(bytes) - 1;
      return {
        label: String(id),
        size,
        usage,
        mapState: 'unmapped',
        destroy() {
          destroyed.push(id);
        },
        async mapAsync() {
          if (mapFailure) throw new Error('device lost');
        },
        getMappedRange() {
          const values = new Float32Array(bytes);
          // One particle. Deliberately different from either input.
          values.set([2, 3, 4, 0, 5, 6, 7, 0, 8, 9, 10, 0]);
          if (size === 116) {
            // One fluid point, one boundary marker. Simulated marker
            // reaction occupies the spin channel in the first readback.
            values.set([0, 0, 0, 0, 1, 2, 3, 0, 2, -3, 4, 0], 12);
            values.set([777, 23, 801, 9], 24);
          } else if (size > 52) values.set([777, 23], 12);
          new Uint32Array(bytes, size - 4)[0] = grids * 4 + flag;
          return bytes;
        },
        unmap() {},
      };
    },
    queue: {
      writeBuffer() {},
      submit() {
        calls.push('submit');
      },
    },
    createCommandEncoder() {
      grids = 0;
      return {
        clearBuffer() {
          calls.push('clear');
        },
        copyBufferToBuffer() {
          calls.push('read');
        },
        beginComputePass() {
          let name = '';
          return {
            setBindGroup() {},
            setPipeline(pipeline) {
              name = (pipeline as { name: string }).name;
            },
            dispatchWorkgroups(n) {
              expect(n).toBe(1);
              if (name === 'buildGrid') grids++;
              calls.push(name);
            },
            end() {},
          };
        },
        finish() {
          return {};
        },
      };
    },
  };
  return {
    device,
    calls,
    fail: (x?: string) => {
      error = x;
    },
    setFlag: (v: number) => {
      flag = v;
    },
    failMap: () => {
      mapFailure = true;
    },
    check() {
      expect(scopes).toBe(0);
      expect(destroyed).toEqual(storage.map((_, i) => i));
    },
  };
}
const options = { positions: [[0, 0, 0]], particleMass: 1, radius: 0.2, stiffness: 10 };

it('encodes a new grid each pass, reads final fluid samples and preserves buffer identities', async () => {
  const mock = recorder();
  const advance = await createWebGPUParticleStepper(mock.device);
  const s = createFluid({ ...options, restDensity: 1000 });
  const v = s.velocity;
  await advance(s, 0.04, 2);
  expect(mock.calls).toEqual([
    'clear',
    'buildGrid',
    'sampleFluid',
    'advanceFluid',
    'clear',
    'buildGrid',
    'sampleFluid',
    'advanceFluid',
    'clear',
    'buildGrid',
    'sampleFluid',
    'read',
    'read',
    'read',
    'submit',
  ]);
  expect(s.velocity).toBe(v);
  expect([...s.velocity]).toEqual([5, 6, 7]);
  expect([...s.position]).toEqual([2, 3, 4]);
  expect([s.density[0], s.pressure[0], s.time]).toEqual([777, 23, 0.04]);
  mock.check();
});
it('reads angular state with no density pass on a granular dispatch', async () => {
  const mock = recorder(),
    s = createGranular(options);
  const advance = await createWebGPUParticleStepper(mock.device);
  await advance(s, 0.01);
  expect(mock.calls).toEqual(['clear', 'buildGrid', 'advanceGranular', 'read', 'read', 'submit']);
  expect([...s.spin]).toEqual([8, 9, 10]);
  mock.check();
});
it('rejects concurrent advances and never overwrites intervening particle or parameter edits', async () => {
  const mock = recorder(),
    s = createGranular(options);
  const advance = await createWebGPUParticleStepper(mock.device);
  const pending = advance(s, 0.01);
  const competing = advance(s, 0.02);
  s.position[0] = 0.25;
  await expect(competing).rejects.toThrow('pending');
  await expect(pending).rejects.toThrow('changed');
  expect(s.position[0]).toBe(0.25);
  const edit = advance(s, 0.01);
  Object.assign(s, { friction: 0.2 });
  await expect(edit).rejects.toThrow('changed');
  expect(s.time).toBe(0);
  await advance(s, 0.01);
  expect(s.time).toBe(0.01);
  mock.check();
});
it('preserves state on a lost device, validation errors, missing passes and shader failures', async () => {
  const mock = recorder(),
    s = createGranular(options),
    saved = structuredClone(s);
  const advance = await createWebGPUParticleStepper(mock.device);
  mock.fail('buffer allocation');
  await expect(advance(s, 0.01)).rejects.toThrow('buffer allocation');
  mock.fail();
  for (const [flag, text] of [
    [1, 'Coincident'],
    [2, 'numeric'],
    [4, 'incomplete'],
  ] as const) {
    mock.setFlag(flag);
    await expect(advance(s, 0.01)).rejects.toThrow(text);
  }
  mock.failMap();
  await expect(advance(s, 0.01)).rejects.toThrow('device lost');
  expect(s).toEqual(saved);
  mock.check();
});
it('rejects unrepresentable input scales and limits before allocating buffers', async () => {
  const mock = recorder(),
    s = createGranular(options);
  const advance = await createWebGPUParticleStepper(mock.device);
  for (const dt of [0, -1, NaN, 1e-60, 1e40]) await expect(advance(s, dt)).rejects.toThrow();
  for (const n of [0, 1.5, 2 ** 30]) await expect(advance(s, 0.01, n)).rejects.toThrow();
  s.position[0] = 1e8;
  await expect(advance(s, 0.01)).rejects.toThrow('grid');
  s.position[0] = 0;
  Object.assign(mock.device.limits, { maxBufferSize: 30 });
  await expect(advance(s, 0.01)).rejects.toThrow('limits');
  expect(mock.calls).toHaveLength(0);
  mock.check();
});

it('rejects edits that round to exactly the same shader constants', async () => {
  const mock = recorder();
  const s = createGranular(options);
  const advance = await createWebGPUParticleStepper(mock.device);
  const pending = advance(s, 0.01);
  const stiffness = s.stiffness + 1e-8;
  expect(Math.fround(stiffness)).toBe(Math.fround(s.stiffness));
  Object.assign(s, { stiffness });
  await expect(pending).rejects.toThrow('changed');
  expect(s.time).toBe(0);
  expect(s.stiffness).toBe(stiffness);
  expect([...s.velocity]).toEqual([0, 0, 0]);
  mock.check();
});

it('checks the uniform size, buffer lengths and grain diameter after rounding before dispatch', async () => {
  const mock = recorder();
  const advance = await createWebGPUParticleStepper(mock.device);
  const narrow = createGranular({
    ...options,
    positions: [[100000.104, 0, 0]],
    radius: 0.1,
    // True width is 0.2001 m. Float32 endpoints leave only 0.1953125 m.
    bounds: { min: [100000.004, -1, -1], max: [100000.2041, 1, 1] },
  });
  await expect(advance(narrow, 0.01)).rejects.toThrow('bounds');
  const fluid = createFluid({ ...options, restDensity: 1000 });
  Object.assign(fluid, { density: new Float64Array(0) });
  await expect(advance(fluid, 0.01)).rejects.toThrow('lengths');
  const grain = createGranular(options);
  Object.assign(mock.device.limits, { maxBufferSize: 80 });
  await expect(advance(grain, 0.01)).rejects.toThrow('limits');
  expect(mock.calls).toHaveLength(0);
  mock.check();
});

function withBoundary() {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 1, 1] });
  const fluid = createFluid({ ...options, restDensity: 1000 });
  const coupling = createFluidCoupling(world, fluid, [
    { body, markers: { type: 'points', points: [[0, 0.1, 0]] } },
  ]);
  return { world, body, fluid, coupling };
}

it('commits two-way device forces and samples the fluid again after the rigid step', async () => {
  const mock = recorder();
  const advance = await createWebGPUCoupledFluidStepper(mock.device);
  const { coupling, world, body, fluid } = withBoundary();
  const result = await advance(coupling, 0.01);
  expect(mock.calls.filter((c) => !['clear', 'read', 'submit'].includes(c))).toEqual([
    'buildGrid',
    'sampleFluid',
    'extrapolateBoundary',
    'advanceBoundaryFluid',
    'buildGrid',
    'sampleFluid',
  ]);
  expect(mock.calls.filter((c) => c === 'submit')).toHaveLength(2);
  expect(result.loads[0]!.force).toEqual([2, -3, 4]);
  expect(result.loads[0]!.torque).toEqual([0.4, 0, -0.2]);
  expect([...result.velocity]).toEqual([1, 2, 3]);
  expect([...result.density]).toEqual([801]);
  expect([...result.pressure]).toEqual([9]);
  expect([...fluid.position]).toEqual([2, 3, 4]);
  expect([...fluid.velocity]).toEqual([5, 6, 7]);
  expect(getLinearVelocity(world, body)).toEqual([0.01, -0.015, 0.02]);
  expect([world.time, fluid.time, fluid.density[0], fluid.pressure[0]]).toEqual([
    0.01, 0.01, 777, 23,
  ]);
  mock.check();
});

it('rejects stale world edits, overlapping GPU steps and a failed final readback atomically', async () => {
  const mock = recorder();
  const advance = await createWebGPUCoupledFluidStepper(mock.device);
  const alone = await createWebGPUParticleStepper(mock.device);
  const { coupling, world, body, fluid } = withBoundary();
  const saved = structuredClone(fluid);
  const pending = advance(coupling, 0.01);
  const competing = Promise.allSettled([pending, alone(fluid, 0.01)]);
  applyForce(world, body, [5, 0, 0]);
  const withLoad = checksum(world);
  expect(() => stepCoupledFluid(coupling, 0.01)).toThrow('pending');
  const failures = await competing;
  expect(failures.map((x) => (x.status === 'rejected' ? String(x.reason) : 'fulfilled'))).toEqual([
    expect.stringContaining('changed'),
    expect.stringContaining('pending'),
  ]);
  expect(checksum(world)).toEqual(withLoad);
  expect(fluid).toEqual(saved);
  const other = advance(coupling, 0.01);
  coupling.acceleration[0] = 1e-15;
  await expect(other).rejects.toThrow('changed');
  await expect(
    advance(coupling, 0.01, (w, h) => {
      step(w, h);
      mock.failMap();
    })
  ).rejects.toThrow('device lost');
  expect(checksum(world)).toEqual(withLoad);
  expect(fluid).toEqual(saved);
  expect(coupling.acceleration[0]).toBe(1e-15);
  mock.check();
});
