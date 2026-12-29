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
