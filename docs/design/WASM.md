# AssemblyScript integration

```ts
import { createWasmStepper, createWorld, addBody } from '@danielsimonjr/physjs';

const advance = createWasmStepper();
const world = createWorld({ dims: 3 });
addBody(world, { type: 'dynamic', mass: 1 });
for (let i = 0; i < 120; i++) advance(world, 1 / 120);
```

Create the stepper once per worker and reuse it across worlds. Compilation is synchronous and only runs on explicit request. In environments without WebAssembly or with a policy that blocks compilation, use the existing TypeScript `step`. The embedded module has no host imports, network requests or runtime dependencies.

## Numerical contract

The default `createWasmStepper({ simd: 'auto' })` validates the SIMD binary with the runtime and falls back to scalar WASM if needed. Set `simd: 'off'` for the scalar build or `simd: 'required'` to reject runtimes without WASM SIMD. The returned function has a boolean `simd` property. The SIMD path processes X and Y together using two binary64 lanes. Z uses scalar operations. Multiplications and additions remain separate, with the same per-component order. No relaxed SIMD operations are used.

All paths run the same spring, contact, joint, projection, sleep, load reset and clock operations. For each awake dynamic body with zero torque, the kernel computes

```
a = g * gravityScale + force * inverseMass
v = (v + a * dt) * (1 / (1 + dt * linearDamping))
w = (w + 0) * (1 / (1 + dt * angularDamping))
```

The constraint solver acts on these velocities. The host scans again because the solver may have woken bodies. For bodies with zero resulting angular velocity that integrate, the kernel computes `x = x + v * dt`. Torque and kinematic velocity updates and spinning pose updates retain the reference MathTS path. Both phases operate on three internal components even for planar worlds. Acceleration is in m/s², time in seconds and angular velocity in rad/s. This is the same first-order semi-implicit Euler approximation as `step`.

## ABI and verification

One 64 KiB memory page holds up to 256 scratch rows starting at `__heap_base`. The host packs velocity rows of 13 binary64 values and position rows of six, as listed in `assembly/integrate.ts`. Each call writes results into its inputs. No managed AssemblyScript allocation uses this page. A host slot map scatters results back to live bodies. The optimized build preserves floating-point evaluation order without fast math.

Run `bun run build:wasm` after kernel edits and commit both byte arrays. `bun run check:wasm` recompiles with the locked compiler and compares the generated source. The WASM tests compare free fall to the discrete recurrence and compare snapshot bytes and contact events to TypeScript.

After `bun run build`, run `node assembly/bench.mjs` for a local comparison with 2,000 freely falling bodies. It discards two warmups and reports the median of seven 100-step trials with rotating order and a final checksum check. It times TypeScript, scalar WASM and automatic selection separately. Measure representative scenes before selecting a backend. Copy costs, contact solving and the number of rotating bodies affect the result.

## Independent constraint pairs

The rigid stepper can project two adjacent constraints in one call. Read `advance.constraintPairs` after the step for the number of pairs evaluated, including repeat sweeps. The count resets on every call. A zero count is expected for a single stack with no independent adjacent rows. To distinguish scalar and SIMD execution, check `advance.simd`.

Pairing is local to the existing solver order. Both lanes see the entering velocities. A shared static support is safe. A shared body that responds in either row requires sequential execution, even if the other row sees a one-way infinite-mass view. Coupled Jacobians, three-row anchor blocks, friction cones, shared patch friction and rolling blocks retain their existing paths. The ordered planar solver also excludes rows with a separate joint bias gain. Friction, inertia transforms, impulse application and the separate restitution passes remain in TypeScript. Separate worker jobs retain the serial projection routine.

The kernel reuses the integration buffer during the solve. It receives two interleaved rows of 27 binary64 fields. Each row stores the target, current impulse, effective mass, softness, lower and upper limits, three Jacobian vectors and both linear and angular velocities. The SIMD build computes the two relative velocities, three dot products per lane and both bounded corrections with independent lanes. The scalar build processes each lane separately. Column 1 receives the new impulses. The host applies the two differences in the original row order.

[The constraint tests](../../functions/tests/wasm-constraints.test.ts) replay three independent copies of [Box2D's first distance-joint impact](MOTION.md#box2d-320-impact-measurements) on the scalar and selected builds. They check all ten frames for the two disk positions and speeds, event thresholds, restoration and TypeScript checksums. Additional tests compare 2D and 3D frictional impacts on a shared floor, force a fallback on a joint chain and compare 1,024 randomized projected impulses per build. Packing costs can outweigh the arithmetic saved. These checks establish the tested numerical behavior without a speed guarantee.

After building, run `node assembly/bench-constraints.mjs` to compare the full step for 32 disks on a fixed plane. It rotates the order of the three steppers over nine blocks of five steps and compares the world checksums and WASM projection counts after each block. The first two blocks warm up the runtime. Remaining timings include collision detection, data movement and friction.
