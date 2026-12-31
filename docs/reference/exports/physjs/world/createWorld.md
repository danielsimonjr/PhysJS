[PhysJS Reference](../../index.md) / [World](index.md) / createWorld

# createWorld

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/create-world.ts:95`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/create-world.ts#L95)

**Usage**

```ts
createWorld(options)
```

`createWorld(options)` creates an empty world with the given dimension, gravity and solver settings.

## Import

```ts
import { createWorld } from '@danielsimonjr/physjs';
```

## Details

- `dims` is required: 3, or 2 for the plane z = 0. A 2-D world uses `[x, y]` vectors and one angle about +z.
- `gravity` is in m/s^2. The default is standard gravity along -y: 9.80665 m/s^2.
- `integrator` is `"semi-implicit-euler"` (the default), `"angular-momentum"` or `"gyroscopic-euler"`. The last two include the gyroscopic effect in 3-D.
- `solver` overrides solver settings, for example `iterations` (10), `sleeping` (true), `sleepTime` (0.5 s), `contactMargin` (0.02 m), `broadphase` (`"sweep"` or `"tree"`) and `frictionModel`.
- `initialBodyCapacity` is the number of body slots at the start. The default is 16. The store grows when it is full.
- The world is a plain object with `time` and `steps` at 0. Change it only through the functions of the package.
- An unknown option, a gravity of the wrong length or type, and a solver switch that is not a boolean throw a `TypeError`. A dimension, integrator or capacity that is not valid, and a solver number outside its range, throw a `RangeError`.
- Handles from one world must not be used in another world. They hold no world identity, so the other world can accept them and use an unrelated object.

### TypeScript signatures

```ts
function createWorld(options: WorldOptions): World
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, bodyCount, createWorld, getBodyType, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a 3-D world. The default gravity is 9.80665 m/s^2 along -y.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const g = [...world.gravity];
assert.deepEqual(g, [0, -9.80665, 0]);
console.log(g);
```
**Out[1]=**
```text
[0,-9.80665,0]
```

### Scope

Create a 2-D world with its own gravity. The stored vector has 3 components.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -1.6] });
const g = [...world.gravity];
assert.equal(world.dims, 2);
assert.deepEqual(g, [0, -1.6, 0]);
console.log(world.dims, g);
```
**Out[2]=**
```text
2 [0,-1.6,0]
```

Change solver settings. The other settings keep their defaults.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, solver: { iterations: 20, sleeping: false } });
const { iterations, sleeping, sleepTime } = world.solver.options;
assert.deepEqual([iterations, sleeping, sleepTime], [20, false, 0.5]);
console.log(iterations, sleeping, sleepTime);
```
**Out[3]=**
```text
20 false 0.5
```

### Properties and Relations

A new world has 0 bodies. `step` advances its time by `dt` and its step count by 1.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const count = bodyCount(world);
step(world, 0.5);
assert.deepEqual([count, world.time, world.steps], [0, 0.5, 1]);
console.log(count, world.time, world.steps);
```
**Out[4]=**
```text
0 0.5 1
```

### Possible Issues

A 3-D gravity vector in a 2-D world throws.

**In[5]:=**
```ts
let message = '';
try {
  createWorld({ dims: 2, gravity: [0, -10, 0] });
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

Handles carry no world identity. The first body of each world has the handle 0, so each of the two worlds accepts the handle of the other.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ha = addBody(a, { type: 'static' });
const hb = addBody(b, { type: 'dynamic', mass: 1 });
const types = [getBodyType(a, hb), getBodyType(b, ha)];
assert.deepEqual([ha, hb], [0, 0]);
assert.deepEqual(types, ['static', 'dynamic']);
console.log(types);
```
**Out[6]=**
```text
["static","dynamic"]
```

## See Also

See [`addBody`](addBody.md) to fill the world, [`step`](step.md) to advance it, [`setGravity`](setGravity.md), and [`snapshot`](snapshot.md) to save it.

[`addBody`](addBody.md) · [`step`](step.md) · [`setGravity`](setGravity.md) · [`snapshot`](snapshot.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/create-world.ts#L95`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/create-world.ts#L95)

<!-- END GENERATED -->
