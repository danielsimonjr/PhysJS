[PhysJS Reference](../../index.md) / [World](index.md) / setDamping

# setDamping

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:320`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mobility.ts#L320)

**Usage**

```ts
setDamping(world, body, linear, angular)
```

`setDamping(world, body, linear, angular)` sets the linear and the angular damping of a body, in 1/s. In each step of `dt`, damping divides the velocity by `1 + c dt`.

## Import

```ts
import { setDamping } from '@danielsimonjr/physjs';
```

## Details

- For small steps the speed decreases as `exp(-c t)`. The division form is stable for each step size and cannot change the sign of the velocity.
- The default integrator applies the factor after gravity and loads. A falling body then has the limit speed `g / c`.
- The `"gyroscopic-euler"` integrator applies the same factors after the position update.
- Damping acts on dynamic bodies only. The call is accepted for the other types and has no effect.
- The factor does not depend on the mass or on the shape. For a drag that does, use `applyDrag`.
- The body wakes. A negative or non-finite value throws a `RangeError`, and a value that is not a number throws a `TypeError`. Nothing changes in these cases.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setDamping(world: World, body: BodyHandle, linear: number, angular: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getAngularVelocity, getLinearVelocity, setDamping, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A damping of 1 1/s and a step of 1 s divide the speed by 2: 8 m/s becomes 4 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [8, 0] });
setDamping(world, body, 1, 0);
step(world, 1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [4, 0]);
console.log(v);
```
**Out[1]=**
```text
[4,0]
```

### Scope

Angular damping acts on the spin only. The spin changes from 9 to 3 rad/s, and the speed stays 1 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1, 0], angularVelocity: [9] });
setDamping(world, body, 0, 2);
step(world, 1);
const motion = { v: getLinearVelocity(world, body), w: getAngularVelocity(world, body) };
assert.deepEqual(motion, { v: [1, 0], w: [3] });
console.log(motion);
```
**Out[2]=**
```text
{"v":[1,0],"w":[3]}
```

### Properties and Relations

The limit speed of a falling body is g / c = 10 / 2 = 5 m/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setDamping(world, body, 2, 0);
for (let i = 0; i < 1000; i++) step(world, 0.01);
const speed = -getLinearVelocity(world, body)[1];
assert.ok(Math.abs(speed - 5) < 1e-6);
console.log(speed.toFixed(6));
```
**Out[3]=**
```text
5.000000
```

### Possible Issues

The result depends on the step size. For c = 1 1/s, one step of 1 s gives a factor of 0.5, and 100 steps of 0.01 s give 0.369711. The exact value is exp(-1) = 0.367879.

**In[4]:=**
```ts
const factor = (steps) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1, 0] });
  setDamping(world, body, 1, 0);
  for (let i = 0; i < steps; i++) step(world, 1 / steps);
  return getLinearVelocity(world, body)[0];
};
const values = [factor(1), factor(100), Math.exp(-1)];
assert.ok([0.5, 0.369711, 0.367879].every((x, i) => Math.abs(values[i] - x) < 1e-6));
console.log(values.map((x) => x.toFixed(6)));
```
**Out[4]=**
```text
["0.500000","0.369711","0.367879"]
```

A handle carries no world identity. The handle from world `a` damps the unrelated first body of world `b` from 8 m/s to 4 m/s.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1, linearVelocity: [8, 0] });
setDamping(b, fromA, 1, 0);
step(b, 1);
const v = getLinearVelocity(b, other);
assert.deepEqual(v, [4, 0]);
console.log(v);
```
**Out[5]=**
```text
[4,0]
```

## See Also

See [`applyDrag`](../dynamics/applyDrag.md) for a quadratic drag, [`addBody`](addBody.md) for the first values, and [`step`](step.md).

[`applyDrag`](../dynamics/applyDrag.md) · [`addBody`](addBody.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L320`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mobility.ts#L320)

<!-- END GENERATED -->
