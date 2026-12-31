import type { Fluid } from './fluid';
import { isUniformHookeGranular, type Granular } from './granular';
import { prepareCoupling, type FluidCoupling, type MarkerState } from './fluid-boundary';
import { step } from '../world/step';
import { boundaryShader, particleShader } from './particle-shader';
import { scalar } from './common';

/** Structural subset of WebGPU. Headless TypeScript clients need no DOM typings. */
interface Labelled {
  label: string;
}
interface ShaderHandle extends Labelled {
  getCompilationInfo(): Promise<unknown>;
}
interface BufferHandle extends Labelled {
  readonly mapState: 'unmapped' | 'pending' | 'mapped';
  readonly size: number;
  readonly usage: number;
  destroy(): void;
  mapAsync(mode: number): Promise<void>;
  getMappedRange(): ArrayBuffer;
  unmap(): void;
}
interface Encoder {
  clearBuffer(buffer: BufferHandle, offset?: number): void;
  copyBufferToBuffer(
    from: BufferHandle,
    offset: number,
    to: BufferHandle,
    start: number,
    size: number
  ): void;
  beginComputePass(): {
    setPipeline(pipeline: object): void;
    setBindGroup(i: number, group: Labelled): void;
    dispatchWorkgroups(count: number): void;
    end(): void;
  };
  finish(): object;
}
/** Device contract for the WebGPU particle stepper. */
export interface ParticleDevice {
  readonly limits: {
    readonly maxBufferSize: number;
    readonly maxStorageBufferBindingSize: number;
    readonly maxComputeWorkgroupsPerDimension: number;
  };
  readonly queue: {
    writeBuffer(buffer: BufferHandle, offset: number, data: Float32Array<ArrayBuffer>): void;
    submit(buffers: object[]): void;
  };
  createBuffer(desc: { size: number; usage: number }): BufferHandle;
  createBindGroupLayout(desc: {
    entries: {
      binding: number;
      visibility: number;
      buffer: { type: 'uniform' | 'read-only-storage' | 'storage' };
    }[];
  }): Labelled;
  createPipelineLayout(desc: { bindGroupLayouts: Labelled[] }): Labelled;
  createShaderModule(desc: { code: string }): ShaderHandle;
  createComputePipelineAsync(desc: {
    layout: Labelled | 'auto';
    compute: { module: ShaderHandle; entryPoint?: string };
  }): Promise<object>;
  createBindGroup(desc: {
    layout: Labelled;
    entries: { binding: number; resource: { buffer: BufferHandle } }[];
  }): Labelled;
  createCommandEncoder(): Encoder;
  pushErrorScope(filter: 'validation' | 'out-of-memory' | 'internal'): void;
  popErrorScope(): Promise<{ message: string } | null>;
}

// WebGPU constants are stable bit flags. They need not be present on globalThis.
const MAP_READ = 1,
  COPY_SRC = 4,
  COPY_DST = 8,
  UNIFORM = 64,
  STORAGE = 128,
  COMPUTE = 4;
type State = Fluid | Granular;
const busy = new WeakSet<State>();

/** Portable, normal binary32 values. Reject scales the shader can't resolve. */
function float(value: number): number {
  const f = Math.fround(value);
  if (!Number.isFinite(f) || (value !== 0 && Math.abs(f) < 2 ** -126))
    throw new RangeError('value outside normal WebGPU float32 range');
  return f;
}

function parameters(state: State, dt: number) {
  const { radius: r, particleMass: m, bounds } = state;
  const fluid = state.type === 'fluid';
  const factor = fluid ? (45 * m) / (Math.PI * r ** 4) : 0;
  return [
    ...state.gravity,
    dt,
    r,
    m,
    state.stiffness,
    fluid ? state.viscosity : state.damping,
    fluid ? state.restDensity : 0,
    fluid ? (state.bounds?.restitution ?? 0) : 0,
    fluid ? 0 : state.friction,
    fluid ? 0 : state.inertia,
    ...(bounds?.min ?? [0, 0, 0]),
    bounds ? 1 : 0,
    ...(bounds?.max ?? [0, 0, 0]),
    0,
    fluid ? r : 2 * r,
    fluid ? (315 * m) / (64 * Math.PI * r ** 3) : 0,
    factor,
    fluid ? (factor * state.viscosity) / r : 0,
  ];
}

function encodeParameters(values: number[], granular: boolean) {
  if (values.length !== 24) throw new RangeError('Expected xyz gravity and bounds');
  const constants = new Float32Array(values.map(float));
  if (constants[15])
    for (let d = 0; d < 3; d++) {
      const width = Math.fround(constants[16 + d]! - constants[12 + d]!);
      if (!(width > 0) || (granular && width < constants[20]!))
        throw new RangeError('bounds collapse at GPU precision');
    }
  return constants;
}

function arrays(state: State) {
  return state.type === 'fluid'
    ? [state.position, state.velocity, state.density, state.pressure]
    : [state.position, state.velocity, state.spin];
}

function pack(state: State, support: number) {
  const count = state.position.length / 3;
  const data = new Float32Array(count * 12);
  for (let i = 0; i < count; i++)
    for (let k = 0; k < 3; k++) {
      const j = i * 3 + k;
      const x = float(state.position[j]!);
      if (Math.abs(x / support) > 1048576)
        throw new RangeError('position outside WebGPU grid range');
      data[i * 12 + k] = x;
      data[i * 12 + 4 + k] = float(state.velocity[j]!);
      if (state.type === 'granular') data[i * 12 + 8 + k] = float(state.spin[j]!);
    }
  return data;
}

/** Keep error scopes on the synchronous part of the command stream. */
async function checked<T>(device: ParticleDevice, encode: () => T): Promise<T> {
  device.pushErrorScope('internal');
  device.pushErrorScope('out-of-memory');
  device.pushErrorScope('validation');
  let result: T;
  let errors: Promise<({ message: string } | null)[]>;
  try {
    result = encode();
  } finally {
    errors = Promise.all([device.popErrorScope(), device.popErrorScope(), device.popErrorScope()]);
  }
  const [value, issues] = await Promise.all([result, errors]);
  const first = issues.find((x) => x !== null);
  if (first) throw new Error('WebGPU particle simulation failed: ' + first.message);
  return value;
}

/** Compile once per application-owned device. All substeps execute on WebGPU
 * with a single final readback. The original state is updated only on success. */
export async function createWebGPUParticleStepper(device: ParticleDevice) {
  const run = await compile(device, false);
  return (state: State, dt: number, substeps = 1) => run(state, dt, substeps);
}

/** Compile an asynchronous two-way SPH stepper. The device computes marker
 * reactions and fluid motion, the supplied synchronous stepper advances the
 * rigid world. Final density is evaluated at the new poses before committing. */
export async function createWebGPUCoupledFluidStepper(device: ParticleDevice) {
  const run = await compile(device, true);
  return async function advance(s: FluidCoupling, dt: number, rigid: typeof step = step) {
    if (busy.has(s.fluid)) throw new Error('particle step already pending');
    const trial = prepareCoupling(s, dt, rigid);
    busy.add(s.fluid);
    try {
      const force = new Float64Array(trial.input.acceleration.length);
      await run(trial.input.state, dt, 1, { frame: trial.input, force });
      const { output, report } = trial.move(force);
      await run(output.state, dt, 0, { frame: output, force });
      trial.commit(output);
      return report;
    } finally {
      busy.delete(s.fluid);
      trial.close();
    }
  };
}

async function compile(device: ParticleDevice, coupled: boolean) {
  const types = [
    'uniform',
    'read-only-storage',
    'storage',
    'storage',
    'storage',
    'storage',
    ...(coupled ? ['storage' as const] : []),
  ] as const;
  const { layout, grid, sample, fluid, grains, boundary } = await checked(device, () => {
    const layout = device.createBindGroupLayout({
      entries: types.map((type, binding) => ({ binding, visibility: COMPUTE, buffer: { type } })),
    });
    const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] });
    const module = device.createShaderModule({
      code: coupled ? particleShader + boundaryShader : particleShader,
    });
    const make = (entryPoint: string) =>
      device.createComputePipelineAsync({
        layout: pipelineLayout,
        compute: { module, entryPoint },
      });
    return Promise.all([
      make('buildGrid'),
      make('sampleFluid'),
      make(coupled ? 'advanceBoundaryFluid' : 'advanceFluid'),
      coupled ? undefined : make('advanceGranular'),
      coupled ? make('extrapolateBoundary') : undefined,
    ]).then(([grid, sample, fluid, grains, boundary]) => ({
      layout,
      grid,
      sample,
      fluid,
      grains,
      boundary,
    }));
  });
  return async function advance(
    state: State,
    dt: number,
    substeps: number,
    markers?: { frame: MarkerState; force: Float64Array }
  ): Promise<void> {
    if (busy.has(state)) throw new Error('particle step already pending');
    if (state.type !== 'fluid' && state.type !== 'granular')
      throw new TypeError('expected fluid or granular particles');
    if (state.type === 'granular' && !isUniformHookeGranular(state))
      throw new RangeError(
        'WebGPU granular stepper supports uniform Hooke grains without cohesion or rolling friction'
      );
    scalar('dt', dt);
    const time = state.time,
      kind = state.type;
    scalar('time', time + dt);
    if (!Number.isSafeInteger(substeps) || substeps < (markers ? 0 : 1))
      throw new RangeError('expected a positive integer substep count');
    const count = state.position.length / 3;
    const workgroups = Math.ceil(count / 64);
    const size = 48 * count;
    const total = size + (state.type === 'fluid' ? 8 * count : 0) + 4;
    if (
      !Number.isInteger(count) ||
      count < 1 ||
      size > device.limits.maxStorageBufferBindingSize ||
      total > device.limits.maxBufferSize ||
      workgroups > device.limits.maxComputeWorkgroupsPerDimension
    )
      throw new RangeError('particle count exceeds device limits');
    const passes = markers ? 1 : substeps + (state.type === 'fluid' ? 1 : 0);
    if (passes >= 2 ** 30) throw new RangeError('too many WebGPU grid builds for status counter');
    const h = scalar('substep dt', dt / (substeps || 1));
    // Keep the unrounded values for the stale-input check. Distinct caller
    // values can produce identical binary32 constants.
    const inputs = parameters(state, h);
    const constants = encodeParameters(inputs, kind === 'granular');
    if (constants.byteLength > device.limits.maxBufferSize)
      throw new RangeError('particle uniform exceeds device limits');
    const fields = arrays(state);
    if (fields.some((v, i) => v.length !== (i < 2 || kind === 'granular' ? 3 * count : count)))
      throw new RangeError('Invalid particle buffer lengths');
    const data = pack(state, constants[20]!);
    if (markers) {
      const { count: n, acceleration } = markers.frame;
      for (let i = n; i < count; i++) {
        data[12 * i + 3] = 1;
        for (let d = 0; d < 3; d++) data[12 * i + 8 + d] = float(acceleration[(i - n) * 3 + d]!);
      }
    }
    const initial = fields.map((v) => v.slice());
    const buffers: BufferHandle[] = [];
    function allocate(size: number, usage: number) {
      const buffer = device.createBuffer({ size, usage });
      buffers.push(buffer);
      return buffer;
    }
    busy.add(state);
    try {
      const result = await checked(device, () => {
        const uniform = allocate(constants.byteLength, UNIFORM | COPY_DST);
        const a = allocate(size, STORAGE | COPY_SRC | COPY_DST);
        const b = allocate(size, STORAGE | COPY_SRC);
        const samples = allocate(8 * count, STORAGE | COPY_SRC);
        const heads = allocate(4 * (2 * count + 2), STORAGE | COPY_SRC | COPY_DST);
        const links = allocate(4 * count, STORAGE);
        const result = allocate(total, MAP_READ | COPY_DST);
        const extra = markers ? [allocate(16 * count, STORAGE)] : [];
        const group = (src: BufferHandle, dst: BufferHandle) =>
          device.createBindGroup({
            layout,
            entries: [uniform, src, dst, samples, heads, links, ...extra].map(
              (buffer, binding) => ({
                binding,
                resource: { buffer },
              })
            ),
          });
        const groups = [group(a, b), group(b, a)] as const;
        device.queue.writeBuffer(uniform, 0, constants);
        device.queue.writeBuffer(a, 0, data);
        const encoder = device.createCommandEncoder();
        // Rebuild the spatial grid on each new set of positions. Re-sample
        // SPH at the final positions so observables describe the committed state.
        const isFluid = state.type === 'fluid';
        for (let k = 0; k < passes; k++) {
          encoder.clearBuffer(heads, 4);
          const pass = encoder.beginComputePass();
          pass.setBindGroup(0, groups[k % 2]!);
          function dispatch(pipeline: object) {
            pass.setPipeline(pipeline);
            pass.dispatchWorkgroups(workgroups);
          }
          dispatch(grid);
          if (isFluid) dispatch(sample);
          if (k < substeps && boundary) dispatch(boundary);
          if (k < substeps) dispatch(isFluid ? fluid : grains!);
          pass.end();
        }
        encoder.copyBufferToBuffer(substeps % 2 ? b : a, 0, result, 0, size);
        if (isFluid) encoder.copyBufferToBuffer(samples, 0, result, size, 8 * count);
        encoder.copyBufferToBuffer(heads, 0, result, total - 4, 4);
        device.queue.submit([encoder.finish()]);
        return result;
      });
      await result.mapAsync(MAP_READ);
      const bytes = result.getMappedRange();
      const flags = new Uint32Array(bytes, total - 4, 1)[0]!;
      if (flags & 1) throw new RangeError('Coincident grain centres at GPU precision');
      if (flags >>> 2 !== passes) throw new Error('incomplete WebGPU particle dispatch');
      if (flags & 2) throw new RangeError('particle result outside WebGPU numeric range');
      const out = new Float32Array(bytes, 0, total / 4 - 1);
      if (!out.every(Number.isFinite)) throw new RangeError('non-finite WebGPU particle result');
      const current = parameters(state, h);
      if (
        time !== state.time ||
        kind !== state.type ||
        current.length !== inputs.length ||
        !current.every((x, i) => Object.is(x, inputs[i])) ||
        fields.some((v, i) => v.length !== initial[i]!.length) ||
        arrays(state).some(
          (v, k) => v !== fields[k] || !v.every((x, j) => Object.is(x, initial[k]![j]))
        )
      )
        throw new Error('particle state changed during WebGPU step');
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < 3; k++) {
          const j = 3 * i + k;
          if (markers && !substeps) continue; // Only final density and pressure.
          if (markers && i >= markers.frame.count) {
            markers.force[3 * (i - markers.frame.count) + k] = out[i * 12 + 8 + k]!;
          } else state.position[j] = out[i * 12 + k]!;
          state.velocity[j] = out[i * 12 + 4 + k]!;
          if (state.type === 'granular') state.spin[j] = out[i * 12 + 8 + k]!;
        }
        if (state.type === 'fluid') {
          state.density[i] = out[12 * count + 2 * i]!;
          state.pressure[i] = out[12 * count + 2 * i + 1]!;
        }
      }
      if (!markers) state.time = time + dt;
    } finally {
      for (const buffer of buffers) {
        if (buffer.mapState === 'mapped') buffer.unmap();
        buffer.destroy();
      }
      busy.delete(state);
    }
  };
}
