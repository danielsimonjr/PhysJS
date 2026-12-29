# PhysJS 0.6 specification, design and validation plan

## Scope and invariants

The 0.5 [rigid-body engine](PHYSICS_ENGINE_PLAN.md) owns authoritative state. A world advances in fixed increments chosen by the application. Inputs use metres, kilograms, seconds and radians. Three-dimensional orientations are unit quaternions in wxyz order. Planar bodies rotate about +z. All adapters use live generation-checked handles. Handles are local to one world, so exchange stable instance IDs across applications.

1. Resolve [scenario v1](SCENARIOS.md) into a fresh world, keeping authored assets independent of simulation state. Use snapshots for exact local restart.
2. Choose the reference TypeScript step or [AssemblyScript backend](WASM.md) once per run. Keep ordering of loads, velocity integration, contact generation, constraints, position integration, sleep and load clearing common to both.
3. Sample [UPT and Physlib](TENSOR.md) from binary64 state before any rendering conversion. Record the solver version, scenario, timestep, step count and applied inputs with an experiment.
4. Publish presentation state to the APIs below. A dropped frame must never alter the solver clock.

## fourJS

For fourJS-owned worlds use the [existing solver package](https://github.com/danielsimonjr/fourJS/tree/main/packages/physics-physjs). Version 0.1.4 pins PhysJS 0.5.0. Updating that pin belongs in fourJS. For PhysJS-owned scenarios, call
`syncFourTransform(world, body, node.transform)` after each step on a root-level object with zero pivot, automatic matrix updates and no competing transform writer. This invokes the fourJS setters and reorders wxyz to xyzw. Parent transforms must be identity because these are world coordinates.

## Graphics and transport

Choose a fixed ordered list of instance IDs for a stream. Resolve those IDs once and call `packPoses(world, handles, scratch)` with an optional reusable Float32Array of length 8N. Each 32-byte instance has two vec4 values, position (x,y,z,1) and orientation (x,y,z,w). WebGL2 uses two FLOAT attributes at offsets 0 and 16 with stride 32 and divisor 1. WebGPU can use an instance vertex buffer of two float32x4 attributes or a storage array of paired vec4f. These uploads leave shader choice, buffer ownership and drawing to the renderer.

```ts
const poses = packPoses(world, handles);
gl.bindBuffer(gl.ARRAY_BUFFER, instances); // allocate 32N bytes once before updates
uploadWebGL(gl, poses);
uploadWebGPU(device.queue, gpuInstances, poses); // include GPUBufferUsage.COPY_DST
sendPoses(channel, world.steps, poses);
```

Use an application-negotiated RTCDataChannel with binaryType set to arraybuffer. Agree on IDs and units before sending. Each little-endian message has bytes PJS1, uint32 count, binary64 nonnegative safe integer sequence and the packed floats. The default 16 KiB queue budget allows up to 511 poses on an empty channel. A closed channel or exceeded budget returns false. Select a budget below the negotiated message limit. Transport errors propagate. The receiver must use its locally agreed count, reject malformed frames and retain the last accepted sequence.

```ts
let last = -1;
channel.onmessage = ({ data }) => {
  if (!(data instanceof ArrayBuffer)) return;
  try {
    const frame = receivePoses(data, handles.length, last);
    if (!frame) return;
    last = frame.sequence;
    uploadWebGPU(device.queue, gpuInstances, frame.poses);
  } catch (error) {
    console.warn('Rejected pose frame', error);
  }
};
```

Begin a new stream on topology change or rewind. Signalling, authentication, correction of divergent simulations and GPU physics are outside this protocol.

## Acceptance and follow-up

- Run the build, type checks, tests, lint and formatting. The test command rebuilds the embedded kernel for comparison. Exercise both example files and invalid references.
- In the drop fixture before contact, halve the timestep twice. Position error relative to continuous free fall should halve each time. Check energy against the sphere mass and analytic velocity, then compare backend checksums through impact. Finite time steps, iterative constraints and sleeping limit accuracy. Repeat convergence checks for each new physical regime.
- Benchmark with the intended workload. Keep the reference backend available for environments without WebAssembly. No guarantee of bitwise identity across engines.
- For broader validation, compile exported modules against a pinned Physlib checkout, compare [rotational observations](TENSOR.md#spin-and-orbital-motion) with additional measured trajectories and test real GPU and peer connections across browsers. Require separate error budgets for any new integrator or GPU solver.
