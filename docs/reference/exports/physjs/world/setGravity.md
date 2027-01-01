[PhysJS Reference](../../index.md) / [World](index.md) / setGravity

# setGravity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:149`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/mobility.ts#L149)

**Usage**

```ts
setGravity(world, gravity, wake?)
```

`setGravity(world, gravity, wake?)` sets the gravity of a world, in m/s^2. The next `step` uses the new value.

## Import

```ts
import { setGravity } from '@danielsimonjr/physjs';
```

## Details

- `gravity` is `[gx, gy, gz]` in a 3-D world and `[gx, gy]` in a 2-D world.
- With `wake` true, which is the default, all sleeping bodies wake. With `false`, a sleeping body stays asleep and does not feel the change until it wakes.
- Gravity acts on dynamic bodies only. The gravity scale of each body multiplies it.
- The world stores 3 components. In 2-D the z component is 0.
- A vector of the wrong length throws a `TypeError`. A component that is not finite throws a `RangeError`. The gravity does not change in these cases.

### TypeScript signatures

```ts
function setGravity(world: World, gravity: NumericInput, wake?: boolean): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getLinearVelocity, getPosition, isSleeping, setGravity, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Set a gravity of 1.6 m/s^2 downward. After 1 s a body falls at -1.6 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setGravity(world, [0, -1.6]);
step(world, 1);
const v = getLinearVelocity(world, body)[1];
assert.ok(Math.abs(v + 1.6) < 1e-12);
console.log(v.toFixed(6));
```
**Out[1]=**
```text
-1.600000
```

### Scope

In 3-D the vector has 3 components and can have each direction.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
setGravity(world, [0, 0, -9.81]);
const g = [...world.gravity];
assert.deepEqual(g, [0, 0, -9.81]);
console.log(g);
```
**Out[2]=**
```text
[0,0,-9.81]
```

### Properties and Relations

The gravity scale multiplies the new value. With a scale of 0.5 the body gets -5 m/s after 1 s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, gravityScale: 0.5 });
setGravity(world, [0, -10]);
step(world, 1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [0, -5]);
console.log(v);
```
**Out[3]=**
```text
[0,-5]
```

### Possible Issues

With `wake` false, a sleeping body stays in the air. Its height is 5 m after 1 s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 5] });
sleepBody(world, body);
setGravity(world, [0, -10], false);
step(world, 1);
const y = getPosition(world, body)[1];
assert.equal(y, 5);
assert.equal(isSleeping(world, body), true);
console.log(y);
```
**Out[4]=**
```text
5
```

A 3-D vector in a 2-D world throws.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
let message = '';
try {
  setGravity(world, [0, -10, 0]);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'TypeError: gravity must be an array of 2 numbers; got [0,-10,0]');
console.log(message);
```
**Out[5]=**
```text
TypeError: gravity must be an array of 2 numbers; got [0,-10,0]
```

## See Also

See [`setGravityScale`](setGravityScale.md) for one body, [`createWorld`](createWorld.md) for the first value, and [`setPersistentLoad`](../dynamics/setPersistentLoad.md) for a constant force on one body.

[`setGravityScale`](setGravityScale.md) · [`createWorld`](createWorld.md) · [`setPersistentLoad`](../dynamics/setPersistentLoad.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L149`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/mobility.ts#L149)

<!-- END GENERATED -->
