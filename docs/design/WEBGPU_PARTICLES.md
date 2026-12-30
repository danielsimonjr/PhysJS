# WebGPU particle simulation

Use `createWebGPUParticleStepper(device)` with an application-owned WebGPU device. It compiles the compute pipelines once and returns an asynchronous stepper. The [CPU particle solvers](CONTINUUM.md) and their JSON or YAML inputs share the same state objects. There is no implicit device request or CPU fallback.

```ts
import { createWebGPUParticleStepper, loadContinuum } from '@danielsimonjr/physjs';

const adapter = await navigator.gpu?.requestAdapter();
if (!adapter) throw Error('WebGPU unavailable');
const device = await adapter.requestDevice();
const advance = await createWebGPUParticleStepper(device);
const state = loadContinuum(await (await fetch('/examples/fluid.json')).text());
if (state.type !== 'fluid') throw Error('Expected fluid particles');
await advance(state, 0.001, 4);
console.log(state.time, state.density[0]);
```

## Execution model

Each call uploads the current xyz positions, velocities and any grain spins. One thread per particle inserts the index in a hashed grid using atomic integer exchanges. The cell width is the support radius for fluid and the diameter for grains. The force kernels inspect the 27 adjacent cells including the particle's own cell, comparing the complete cell coordinates to reject hash collisions. Each thread gathers its own particle's contributions from immutable input. This computes pair interactions twice and avoids atomic floating-point additions.

The SPH path computes Poly6 density, clamped pressure, Spiky pressure gradients, dynamic viscosity and wall restitution. A final sampling pass updates pressure and density after the last move. DEM uses sphere normal springs and damping, shared-point tangential friction, angular momentum and six optional boundary planes. Both use semi-implicit Euler. Position and velocity buffers alternate between substeps in a single queue submission. The result returns through one mapped buffer. Scratch buffers are destroyed after the call. The device remains with the caller.

Do not modify the state until the promise settles. The stepper compares input parameters at their original precision, including edits smaller than one binary32 rounding unit. Concurrent submissions for one state are rejected. The stepper validates the device limits, dispatch count, status word, numerical range and source buffers before updating state in place. Device loss, a failed map or a detected intervening edit prevents the step from committing. Use only validated `createFluid`, `createGranular` or `loadContinuum` states.

## Precision and scope

GPU storage and arithmetic use 32-bit floats. Returning to a Float64Array does not recover precision lost on upload. Each nonzero uploaded value must fit a normal finite binary32 number. Keep coordinates within 2²⁰ cell widths of the origin. Grain centres that collapse to the same point are rejected. Each rounded wall interval must still accommodate the rounded grain diameter. Avoid extreme stiffness, scale ratios and time increments. WebGPU floating-point overflow is implementation dependent and can escape detection. Thread order can change the order of a sum. Expect small numerical differences between runs, especially over long trajectories. Use CPU stepping for reproducible binary64 work.

The kernels run equal-mass, uniform-radius particles and axis-aligned walls on a single device. Use [createWebGPUCoupledFluidStepper](FLUID_BOUNDARIES.md) for two-way boundary marker forces and a host rigid solver. Discrete sphere projection via `coupleFluid` remains a separate host operation. Multiple devices, distributed domains, viscous boundary layers and GPU rigid contacts are outside this implementation. Queueing, packing and readback can dominate small workloads.

## Reproducible comparison

After building the workspace, run [verifyWebGPUParticles](../../examples/webgpu-particles.mjs) in a WebGPU application with the same device you intend to use. The example imports the public package and accepts a browser or headless device.

```js
import { verifyWebGPUParticles } from './examples/webgpu-particles.mjs';
console.table(await verifyWebGPUParticles(device));
```

The example compares one, four and seven consecutive substeps of 0.5 ms each. The first two cases use 192 particles on an 8 × 6 × 4 grid with 94 mm spacing. Other cases check a single wall impact and rejection of coincident grain centres. Each component must agree to within 5e−5 times the larger of one and the peak absolute CPU field value in SI units. One Linux x86-64 run used Node 24.22.3 with Dawn 0.6.2 and the SwiftShader 5.0.0 software Vulkan adapter in a separate validation installation. The following values are the largest observed absolute differences, rounded up.

| Model | Position (m) | Velocity (m/s) | Density (kg/m³) | Pressure (Pa) | Spin (rad/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| SPH | 6.19e−8 | 1.67e−7 | 4.43e−4 | 0.00316 | — |
| DEM | 6.29e−8 | 1.06e−6 | — | — | 1.11e−5 |

The example also checks two grain pairs with separations of 10²⁰ m and 10⁻²⁰ m and a low-density SPH pair whose intermediate pressure divided by squared density would overflow binary32. These numerical stress cases use a relative bound of 5e−5 times the peak CPU magnitude of each field, including the small angular velocities.

These measurements verify shader execution on a software adapter. Physical GPU performance and long-run convergence require separate measurements. The automated [host protocol tests](../../functions/tests/webgpu.test.ts) also cover submission order, error scopes, stale input, invalid ranges and resource cleanup without requiring a WebGPU adapter in CI.
