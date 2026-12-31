[PhysJS Reference](../../index.md) / [World](index.md) / getPosition

# getPosition

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:291`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L291)

**Usage**

```ts
getPosition(world, handle, out?)
```

`getPosition(world, handle, out?)` reads the world-frame position of the body that `handle` names, in metres: `[x, y]` in a 2-D world, `[x, y, z]` in a 3-D world. With `out`, the components are written into `out` and returned, so a loop can reuse one buffer instead of allocating a new array per read.

## Import

```ts
import { getPosition } from '@danielsimonjr/physjs';
```

## Details

- The unit is the metre (m) and the frame is world: the stored 3-vector `[x, y, z]` of the body's centre of mass. In a 2-D world the `vector` view returns `[x, y]`; the z component is stored as 0 in a 2-D world.
- Two call forms. Without `out` the getter allocates a new array of the component count for the world dimension (2 in a 2-D world, 3 in a 3-D world). With `out`, an array or typed array (`Float64Array`, any object with numeric indices and a `length`), the components are written into `out` starting at index 0 and `out` is returned.
- The length check on `out` is a floor: only `out.length < components` throws `TypeError` (`position needs an out array of length 2` in a 2-D world, `length 3` in a 3-D world). Entries of a longer `out` beyond the component count are left untouched.
- The handle is checked before the array: `requireSlot` throws `RangeError` (`body handle <n> is stale or not from this world`) when the handle names no live slot, that is after `removeBody`, a stale generation, or a negative or non-safe-integer handle.
- Read-only: the call does not wake a sleeping body and does not validate stored values. Writes are validated instead, at `addBody` and `setPosition`, so stored position components are always finite.
- Works for every body type, static and kinematic included, sleeping or awake; the integrator gives a non-dynamic body zero acceleration, so a static body reads the same position it was posed at.
- Under the default `semi-implicit-euler` integrator, one `step(world, dt)` moves a body by exactly the solved velocity times `dt`: `x <- x + v dt`.
- Related: `setPosition` (writes the field, lifting a 2-D pair to `[x, y, 0]`), `getRotation` (orientation, `[angle]` in 2-D), `getLinearVelocity` (m/s), `step` (when the pose moves).

### TypeScript signatures

```ts
function getPosition(world: World, handle: BodyHandle): number[]
function getPosition<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getLinearVelocity, getPosition, removeBody, setLinearVelocity, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

The world position of a 2-D body, in metres.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [1.5, -2] });
console.log(JSON.stringify(getPosition(world, body)));
```
**Out[1]=**
```text
[1.5,-2]
```

In a 3-D world the getter fills a typed-array `out` buffer and returns it.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [1, -2, 0.5] });
const out = new Float64Array(3);
const p = getPosition(world, body, out);
console.log(JSON.stringify(Array.from(p)), p === out);
```
**Out[2]=**
```text
[1,-2,0.5] true
```

### Scope

One step of free fall: the velocity takes a dt first, then the pose moves by the solved velocity times dt.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 5] });
step(world, 0.5);
console.log(JSON.stringify({ position: getPosition(world, body), velocity: getLinearVelocity(world, body) }));
```
**Out[3]=**
```text
{"position":[0,2.5],"velocity":[0,-5]}
```

A static body takes zero acceleration from the integrator, so getPosition reads back the posed position and a zero velocity after a step, gravity included.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const ground = addBody(world, { type: 'static', position: [3, 0] });
step(world, 0.5);
console.log(JSON.stringify([getPosition(world, ground), getLinearVelocity(world, ground)]));
```
**Out[4]=**
```text
[[3,0],[0,0]]
```

### Properties and Relations

setPosition writes the field: the 2-D pair is stored as [x, y, 0] and reads back as the same pair.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPosition(world, body, [4, 5]);
const { position } = world.bodies.fields;
console.log(JSON.stringify([getPosition(world, body), Array.from(position.slice(0, 3))]));
```
**Out[5]=**
```text
[[4,5],[4,5,0]]
```

With gravity off, the one-step displacement is exactly the stored velocity times dt.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [4, -6]);
step(world, 0.5);
console.log(JSON.stringify([getPosition(world, body), getLinearVelocity(world, body)]));
const { linearVelocity } = world.bodies.fields;
console.log(JSON.stringify(Array.from(linearVelocity.slice(0, 2))));
```
**Out[6]=**
```text
[[2,-3],[4,-6]]
[4,-6]
```

One out buffer is reused in place: the second read overwrites the shared buffer, so both views show the second body after the loop.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, position: [1, 2] });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [3, 4] });
const out = new Float64Array(2);
const pa = getPosition(world, a, out);
const pb = getPosition(world, b, out);
console.log(JSON.stringify([Array.from(pa), Array.from(pb), pa === out && pb === out]));
```
**Out[7]=**
```text
[[3,4],[3,4],true]
```

### Possible Issues

The out array must be at least the component count: 2 in a 2-D world, 3 in a 3-D world.

**In[8]:=**
```ts
const two = createWorld({ dims: 2, gravity: [0, 0] });
const bt = addBody(two, { type: 'dynamic', mass: 1 });
const three = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b3 = addBody(three, { type: 'dynamic', mass: 1 });
const attempt = (world, body, out) => {
  try {
    getPosition(world, body, out);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(two, bt, [0]);
attempt(three, b3, [0, 0]);
const filled = getPosition(three, b3, new Float64Array(3));
console.log(JSON.stringify(Array.from(filled)));
```
**Out[8]=**
```text
TypeError: position needs an out array of length 2
TypeError: position needs an out array of length 3
[0,0,0]
```

A handle to a removed body throws RangeError; the read is checked first.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [3, 0] });
console.log(JSON.stringify(getPosition(world, body)));
removeBody(world, body);
try {
  getPosition(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
[3,0]
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`setPosition`](setPosition.md) to pose the body, [`getRotation`](getRotation.md) for the orientation, [`getLinearVelocity`](getLinearVelocity.md) for m/s, and [`step`](step.md) for when the pose moves.

[`setPosition`](setPosition.md) · [`getRotation`](getRotation.md) · [`getLinearVelocity`](getLinearVelocity.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L291`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L291)

<!-- END GENERATED -->
