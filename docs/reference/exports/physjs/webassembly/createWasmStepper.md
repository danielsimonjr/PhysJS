[PhysJS Reference](../../index.md) / [WebAssembly](index.md) / createWasmStepper

# createWasmStepper

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/wasm.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/wasm.ts#L60)

**Usage**

```ts
createWasmStepper(options?)
```

`createWasmStepper(options?)` compiles the embedded WebAssembly rigid-body integration and constraint-pair projection kernel once and returns a reusable `WasmStepper` function with the same call signature as `step(world, dt, hooks?)`.

## Import

```ts
import { createWasmStepper } from '@danielsimonjr/physjs';
```

## Details

- `options.simd` selects the WebAssembly SIMD policy: `'auto'` (default, uses SIMD when `WebAssembly.validate` accepts the embedded SIMD kernel), `'required'` (throws an `Error` if SIMD is unavailable), or `'off'` (forces the scalar WebAssembly kernel). Any other value throws a `RangeError` (`'invalid SIMD option'`).
- The returned `WasmStepper` exposes two read-only enumerable properties: `simd` (`boolean`, whether the SIMD kernel is active) and `constraintPairs` (`number`, count of independent constraint pairs projected by the WebAssembly pair projector during the most recent step, reset to `0` at the start of each call).
- Dynamic body velocity integration and position advancement of integrating (dynamic and kinematic) bodies run in WebAssembly memory in batches of `256` bodies, and independent solver constraint pairs are projected by the same kernel. Kinematic velocity updates and orientation updates (for nonzero angular velocity, on PhysJS `[w, x, y, z]` unit quaternions with rates in radians per second) use the reference TypeScript integrators.
- The returned stepper is registered internally, so `stepMultibodyScene` and `stepMultibodyScenes` accept it as `options.rigidStepper` (they throw a `TypeError` for any function other than `step` or a PhysJS WebAssembly stepper). `stepScenarioHydraulics` takes it as an ordinary step function in `options.advance`.

### TypeScript signatures

```ts
function createWasmStepper(options?: WasmOptions): WasmStepper
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWasmStepper, createWorld, getPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a WebAssembly stepper and advance a falling dynamic body for one step.

**In[1]:=**
```ts
const wasmStep = createWasmStepper();
const world = createWorld({ dims: 2, gravity: [0, -10] });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [0, 10] });
wasmStep(world, 0.1);
const pos = getPosition(world, b);
assert.equal(typeof wasmStep.simd, 'boolean');
assert.equal(wasmStep.constraintPairs, 0);
assert.ok(Math.abs(pos[1] - 9.9) < 1e-12);
console.log(typeof wasmStep.simd, wasmStep.constraintPairs, Number(pos[1].toFixed(4)));
```
**Out[1]=**
```text
boolean 0 9.9
```

### Scope

Select the scalar WebAssembly kernel explicitly with `{ simd: 'off' }` and inspect `constraintPairs` on two independent colliding pairs.

**In[2]:=**
```ts
const scalarStep = createWasmStepper({ simd: 'off' });
assert.equal(scalarStep.simd, false);
const world = createWorld({ dims: 2, gravity: [0, -10] });
const ground = addBody(world, { type: 'static', position: [0, 0] });
addCollider(world, ground, { shape: { type: 'rectangle', halfExtents: [20, 0.5] }, density: 1 });
for (const x of [-5, 5]) {
  const b = addBody(world, { type: 'dynamic', mass: 1, position: [x, 0.95] });
  addCollider(world, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
scalarStep(world, 1 / 60);
assert.ok(scalarStep.constraintPairs > 0);
console.log(scalarStep.simd, scalarStep.constraintPairs > 0);
```
**Out[2]=**
```text
false true
```

### Properties and Relations

Stepping with `createWasmStepper({ simd: 'off' })` matches the TypeScript `step` function to machine precision on free-body motion.

**In[3]:=**
```ts
const wasmStep = createWasmStepper({ simd: 'off' });
const w1 = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const w2 = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const desc = { type: 'dynamic', mass: 2, position: [1, 5, -2], linearVelocity: [3, 0, -1], angularVelocity: [0, 1, 0] };
const b1 = addBody(w1, desc);
const b2 = addBody(w2, desc);
for (let i = 0; i < 10; i++) {
  step(w1, 1 / 60);
  wasmStep(w2, 1 / 60);
}
const p1 = getPosition(w1, b1);
const p2 = getPosition(w2, b2);
const maxDiff = Math.max(...p1.map((v, i) => Math.abs(v - p2[i])));
assert.ok(maxDiff < 1e-12);
assert.deepEqual(p2.map((v) => Number(v.toFixed(4))), [1.5, 4.8501, -2.1667]);
console.log(maxDiff < 1e-12, p2.map((v) => Number(v.toFixed(4))));
```
**Out[3]=**
```text
true [1.5,4.8501,-2.1667]
```

### Possible Issues

Passing an unrecognized `simd` mode throws a `RangeError`.

**In[4]:=**
```ts
let threw = false;
try {
  createWasmStepper({ simd: 'invalid' });
} catch (err) {
  threw = err instanceof RangeError;
}
assert.equal(threw, true);
console.log(threw);
```
**Out[4]=**
```text
true
```

## See Also

See [`step`](../world/step.md) for the pure TypeScript stepper, [`WasmOptions`](WasmOptions.md), and [`WasmStepper`](WasmStepper.md).

[`step`](../world/step.md) · [`WasmOptions`](WasmOptions.md) · [`WasmStepper`](WasmStepper.md)

## Reference

- [Public API index](../../../API.md)
- [WebAssembly category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/wasm.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/wasm.ts#L60)

<!-- END GENERATED -->
