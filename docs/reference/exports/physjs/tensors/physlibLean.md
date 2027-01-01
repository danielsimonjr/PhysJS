[PhysJS Reference](../../index.md) / [Tensors](index.md) / physlibLean

# physlibLean

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tensor.ts:176`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tensor.ts#L176)

**Usage**

```ts
physlibLean(world, body, axis)
```

`physlibLean(world, body, axis)` emits a standalone Lean 4 source file specializing Physlib's free-particle linear-momentum conservation theorem to the exact IEEE-754 binary64 mass and `axis` velocity component of `body` in `world`.

## Import

```ts
import { physlibLean } from '@danielsimonjr/physjs';
```

## Details

- Imports `Physlib.ClassicalMechanics.FreeParticle.Basic` and `Mathlib.Tactic.NormNum`, opens `ClassicalMechanics`, and defines `PhysJS.particle`, `PhysJS.sampledVelocity`, and `PhysJS.momentum` inside `namespace PhysJS`.
- Decodes IEEE-754 binary64 numbers directly into exact dyadic rationals (`0`, `(n)`, or `(n / 2^k)` in lowest power-of-two terms), preserving subnormal and non-integer floating-point values without decimal rounding.
- `axis` must be a zero-based integer index in `0 <= axis < world.dims`; otherwise a `RangeError` (`'axis outside world dimensions'`) is thrown.
- Throws a `RangeError` (`'expected finite positive mass and finite linear velocity'`) if `body` is static/kinematic or has non-finite velocity.

### TypeScript signatures

```ts
function physlibLean(world: World, body: BodyHandle, axis: number): string
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, physlibLean } from '@danielsimonjr/physjs';
```

### Basic Examples

Generate a Lean 4 free-particle momentum conservation module for a 2-D body along axis `0`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2.5, linearVelocity: [-1.25, 3] });
const lean = physlibLean(world, body, 0);
const lines = lean.split('\n').length;
assert.ok(lean.includes('import Physlib.ClassicalMechanics.FreeParticle.Basic'));
assert.ok(lean.includes('⟨(5 / 2), by norm_num⟩'));
assert.ok(lean.includes('sampledVelocity : ℝ := (-5 / 4)'));
assert.ok(lean.includes('theorem momentum'));
assert.equal(lines, 26);
console.log(lean.includes('(5 / 2)'), lean.includes('(-5 / 4)'), lines);
```
**Out[1]=**
```text
true true 26
```

### Scope

Sample the `z` axis (`axis = 2`) of a 3-D body at rest, encoding exact integer mass and `0` velocity.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 4, linearVelocity: [1, 2, 0] });
const lean = physlibLean(world, body, 2);
assert.ok(lean.includes('⟨(4), by norm_num⟩'));
assert.ok(lean.includes('sampledVelocity : ℝ := 0'));
console.log(lean.includes('(4)'), lean.includes(':= 0'));
```
**Out[2]=**
```text
true true
```

### Properties and Relations

Exact IEEE-754 decoding preserves non-dyadic decimals like `0.1` as an exact rational `(p / 2^k)` whose value equals `0.1` in binary64.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [0.1, 0] });
const lean = physlibLean(world, body, 0);
const m = lean.match(/sampledVelocity : ℝ := \((-?\d+) \/ (\d+)\)/);
assert.ok(m !== null);
const ratio = Number(BigInt(m[1])) / Number(BigInt(m[2]));
assert.equal(ratio, 0.1);
console.log(m[0], ratio === 0.1);
```
**Out[3]=**
```text
sampledVelocity : ℝ := (3602879701896397 / 36028797018963968) true
```

### Possible Issues

Passing an out-of-range or non-integer `axis` throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1, 0] });
let outOfRange = false;
let nonInteger = false;
try {
  physlibLean(world, body, 2);
} catch (err) {
  outOfRange = err instanceof RangeError;
}
try {
  physlibLean(world, body, 0.5);
} catch (err) {
  nonInteger = err instanceof RangeError;
}
assert.equal(outOfRange, true);
assert.equal(nonInteger, true);
console.log(outOfRange, nonInteger);
```
**Out[4]=**
```text
true true
```

## See Also

See [`uptMechanics`](uptMechanics.md) and [`uptRotation`](uptRotation.md) for UPT classical mechanics bindings.

[`uptMechanics`](uptMechanics.md) · [`uptRotation`](uptRotation.md)

## Reference

- [Public API index](../../../API.md)
- [Tensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tensor.ts#L176`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tensor.ts#L176)

<!-- END GENERATED -->
