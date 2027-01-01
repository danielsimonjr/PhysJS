[PhysJS Reference](../../index.md) / [Tensors](index.md) / uptMechanics

# uptMechanics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tensor.ts:31`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/tensor.ts#L31)

**Usage**

```ts
uptMechanics(world, body)
```

`uptMechanics(world, body)` binds the current mass and linear velocity of `body` in `world` to Universal Physics Tensor (UPT) classical mechanics scalar observations, returning one `CE-momentum` row per world axis followed by one `CE-kinetic-energy` row.

## Import

```ts
import { uptMechanics } from '@danielsimonjr/physjs';
```

## Details

- Returns an array of `UptObservation` objects of length `world.dims + 1`: indices `0` through `world.dims - 1` have `id: 'CE-momentum'`, `axis` equal to the zero-based world axis, `prefactor: 1`, `inputs.tensors` containing `'mass'` and `'velocity'`, and `target = mass * velocity[axis]`.
- The final entry has `id: 'CE-kinetic-energy'`, `axis: null`, `prefactor: 0.5`, `inputs.tensors` containing `'mass'`, `'speed'` (`Math.hypot(...velocity)`), and `'2': 2` (the dimensionless exponent symbol in UPT), and `target = 0.5 * mass * speed^2` (computed as `mass * speed * (speed / 2)` when `speed >= 1` to avoid intermediate overflow).
- Each row's `inputs` object contains `dimension: world.dims` and a `Map<string, number>` of SI values.
- Throws a `RangeError` (`'expected finite positive mass and finite linear velocity'`) if `body` is static/kinematic (infinite or non-positive mass) or has non-finite linear velocity, and throws a `RangeError` (`'mechanics observation overflow'`) if any computed `target` is non-finite.

### TypeScript signatures

```ts
function uptMechanics(world: World, body: BodyHandle): UptObservation[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, uptMechanics } from '@danielsimonjr/physjs';
```

### Basic Examples

Bind a moving 2-D dynamic body to UPT momentum and translational kinetic energy rows.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, linearVelocity: [3, 4] });
const rows = uptMechanics(world, body);
assert.equal(rows.length, 3);
assert.equal(rows[0].id, 'CE-momentum');
assert.equal(rows[0].axis, 0);
assert.equal(rows[0].target, 6);
assert.equal(rows[1].id, 'CE-momentum');
assert.equal(rows[1].axis, 1);
assert.equal(rows[1].target, 8);
assert.equal(rows[2].id, 'CE-kinetic-energy');
assert.equal(rows[2].axis, null);
assert.equal(rows[2].prefactor, 0.5);
assert.equal(rows[2].target, 25);
assert.equal(rows[2].inputs.tensors.get('speed'), 5);
console.log(rows.map((r) => [r.id, r.axis, r.target]));
```
**Out[1]=**
```text
[["CE-momentum",0,6],["CE-momentum",1,8],["CE-kinetic-energy",null,25]]
```

### Scope

In 3-D, `uptMechanics` emits four rows: three signed momentum rows (axes `0`, `1`, `2`) and one kinetic energy row.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 4, linearVelocity: [1, -2, 2] });
const rows = uptMechanics(world, body);
assert.equal(rows.length, 4);
assert.equal(rows[0].inputs.dimension, 3);
assert.deepEqual(rows.map((r) => r.target), [4, -8, 8, 18]);
assert.equal(rows[3].inputs.tensors.get('2'), 2);
console.log(rows.length, rows.map((r) => r.target));
```
**Out[2]=**
```text
4 [4,-8,8,18]
```

### Properties and Relations

The kinetic energy target equals the sum of squared momentum components divided by `2 * mass`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const mass = 2.5;
const body = addBody(world, { type: 'dynamic', mass, linearVelocity: [2, -3, 6] });
const rows = uptMechanics(world, body);
const pSq = rows.slice(0, 3).reduce((acc, r) => acc + r.target * r.target, 0);
const ke = rows[3].target;
assert.ok(Math.abs(ke - pSq / (2 * mass)) < 1e-12);
assert.equal(ke, 61.25);
console.log(ke, pSq / (2 * mass));
```
**Out[3]=**
```text
61.25 61.25
```

### Possible Issues

Static bodies have infinite mass, so `uptMechanics` rejects them with a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
let threw = false;
try {
  uptMechanics(world, wall);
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

See [`uptRotation`](uptRotation.md) for rotational and orbital UPT observations, [`physlibLean`](physlibLean.md) for Lean 4 momentum theorem generation, and [`UptObservation`](UptObservation.md).

[`uptRotation`](uptRotation.md) · [`physlibLean`](physlibLean.md) · [`UptObservation`](UptObservation.md)

## Reference

- [Public API index](../../../API.md)
- [Tensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tensor.ts#L31`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/tensor.ts#L31)

<!-- END GENERATED -->
