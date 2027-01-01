[PhysJS Reference](../../index.md) / [World](index.md) / createWorld

# createWorld

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/create-world.ts:134`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/create-world.ts#L134)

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
- `solver` overrides solver settings, for example `iterations` (10), `sleeping` (true), `sleepTime` (0.5 s), `contactMargin` (0.02 m), `broadphase` (`"sweep"` or `"tree"`) and `frictionModel`. A setting with the value `undefined` keeps its default.
- `solver.maxLinearSpeed` (m/s, greater than 0) limits the speed of each moving body in each step. `solver.hitSpeedThreshold` (m/s, 0 or more) is the threshold for hit events of the colliders that have no threshold of their own. Without these settings there is no limit and no default threshold.
- `solver.contactForceModel` (`"hertz"`, `"hooke"` or `"flores"`), `tangentialDisplacementModel` (`"none"`, `"oneStep"` or `"multiStep"`), `adhesionModel` (`"constant"` or `"dmt"`), `characteristicImpactVelocity` (m/s) and `characteristicRadius` (m) apply only to the smooth contacts of colliders with a finite `youngModulus`.
- `initialBodyCapacity` is the number of body slots at the start. The default is 16. The store grows when it is full.
- The world is a plain object with `time` and `steps` at 0. Change it only through the functions of the package.
- An unknown option, a gravity of the wrong length or type, a solver switch that is not a boolean, and a solver speed, distance or time that is not a number throw a `TypeError`. A dimension, integrator or capacity that is not valid, an unknown name for a solver model, and a solver number outside its range throw a `RangeError`. `contactDamping` without `contactStiffness` also throws a `RangeError`.
- Handles from one world must not be used in another world. They hold no world identity, so the other world can accept them and use an unrelated object.

### TypeScript signatures

```ts
function createWorld(options: WorldOptions): World
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, bodyCount, createWorld, getBodyType, getLinearVelocity, step } from '@danielsimonjr/physjs';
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

Limit the speed in the world to 5 m/s. A body that starts at `[6, 8]` m/s, which is a speed of 10 m/s, keeps its direction and has `[3, 4]` m/s after the step.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0], solver: { maxLinearSpeed: 5 } });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [6, 8] });
step(world, 1);
const v = getLinearVelocity(world, body);
assert.ok(Math.abs(v[0] - 3) < 1e-12 && Math.abs(v[1] - 4) < 1e-12);
console.log(v.map((x) => x.toFixed(6)));
```
**Out[4]=**
```text
["3.000000","4.000000"]
```

### Properties and Relations

A new world has 0 bodies. `step` advances its time by `dt` and its step count by 1.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const count = bodyCount(world);
step(world, 0.5);
assert.deepEqual([count, world.time, world.steps], [0, 0.5, 1]);
console.log(count, world.time, world.steps);
```
**Out[5]=**
```text
0 0.5 1
```

### Possible Issues

A 3-D gravity vector in a 2-D world throws.

**In[6]:=**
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
**Out[6]=**
```text
TypeError: gravity must be an array of 2 numbers; got [0,-10,0]
```

A solver number outside its range throws. The limit `maxLinearSpeed` must be greater than 0.

**In[7]:=**
```ts
let message = '';
try {
  createWorld({ dims: 2, solver: { maxLinearSpeed: 0 } });
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: maxLinearSpeed must be a finite number > 0; got 0');
console.log(message);
```
**Out[7]=**
```text
RangeError: maxLinearSpeed must be a finite number > 0; got 0
```

Handles carry no world identity. The first body of each world has the handle 0, so each of the two worlds accepts the handle of the other.

**In[8]:=**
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
**Out[8]=**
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
- Source [`functions/src/world/create-world.ts#L134`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/create-world.ts#L134)

<!-- END GENERATED -->
