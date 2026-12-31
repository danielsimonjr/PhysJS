[PhysJS Reference](../../index.md) / [World](index.md) / setPosition

# setPosition

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:299`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L299)

**Usage**

```ts
setPosition(world, handle, value)
```

`setPosition(world, handle, value)` teleports the body that `handle` names to the world position `value` in metres, waking it if it sleeps and leaving its velocity untouched.

## Import

```ts
import { setPosition } from '@danielsimonjr/physjs';
```

## Details

- The unit is the metre (m). In a 3-D world `value` is `[x, y, z]`; in a 2-D world it is `[x, y]`, lifted to the stored 3-vector `[x, y, 0]`.
- Every body type accepts the call: static, dynamic, kinematic-position and kinematic-velocity. Position is a pose field, so only velocity setters are restricted to integrating types (see `setLinearVelocity`).
- The handle is checked first through `requireSlot`: a stale handle or one from another world throws `RangeError: body handle N is stale or not from this world`. Then the whole value is checked before anything is written: a wrong shape throws `TypeError: position must be an array of 2 numbers; got ...` (3 in a 3-D world), and a non-finite component throws `RangeError: position[k] must be a finite number; got ...`. A rejected value leaves the stored column unchanged.
- `value` may be a plain array or any array-like of numbers such as a `Float64Array`.
- The call wakes a sleeping body: `isSleeping` flips to false, the sleep timer resets to zero, and a `wake` event is queued.
- One side effect touches velocity: `constrainVelocity` re-applies the axis locks, so components of the linear velocity along locked translation axes are re-zeroed.
- The write is a teleport, not a target: velocity is not cleared or redirected, and the body keeps integrating from the new position. For pose changes the integrator interpolates over steps, use `setKinematicOriginTarget`; to place colliders without touching the body, use `setColliderPoses`.
- Related: `getPosition` (read back), `setRotation` (the other pose setter), `addBody` (`position` descriptor fields), `step`.

### TypeScript signatures

```ts
function setPosition(world: World, handle: BodyHandle, value: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, drainEvents, getLinearVelocity, getPosition, isSleeping, removeBody, setAxisLocks, setLinearVelocity, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Teleport a 2-D body and read the position back.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPosition(world, body, [2.5, -3]);
console.log(JSON.stringify(getPosition(world, body)));
```
**Out[1]=**
```text
[2.5,-3]
```

In a 3-D world the value is a 3-vector and typed arrays are accepted.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPosition(world, body, new Float64Array([4, -1, 0.5]));
console.log(JSON.stringify(getPosition(world, body)));
```
**Out[2]=**
```text
[4,-1,0.5]
```

### Scope

Static and kinematic-position bodies move too; only velocity setters are type-restricted.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const s = addBody(world, { type: 'static' });
const d = addBody(world, { type: 'dynamic', mass: 1 });
const k = addBody(world, { type: 'kinematic-position' });
setPosition(world, s, [5, 1]);
setPosition(world, d, [6, 2]);
setPosition(world, k, [7, 3]);
step(world, 0.2);
console.log(JSON.stringify([getPosition(world, s), getPosition(world, d), getPosition(world, k)]));
```
**Out[3]=**
```text
[[5,1],[6,2],[7,3]]
```

A 2-D call takes two numbers and stores the lifted 3-vector with a zero z component.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPosition(world, body, [2, -3]);
const { position } = world.bodies.fields;
console.log(JSON.stringify(Array.from(position.slice(0, 3))));
```
**Out[4]=**
```text
[2,-3,0]
```

### Properties and Relations

A teleport changes the pose only: the velocity survives, and the body then integrates from the new spot.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [3, -1]);
setPosition(world, body, [2, 2]);
const read = () => getPosition(world, body);
console.log(JSON.stringify([read(), getLinearVelocity(world, body)]));
step(world, 0.5);
console.log(JSON.stringify(read()));
```
**Out[5]=**
```text
[[2,2],[3,-1]]
[3.5,1.5]
```

Setting the position wakes a sleeping body and queues a `wake` event.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
let steps = 0;
while (!isSleeping(world, body) && steps < 100) { step(world, 0.2); steps++; }
console.log(JSON.stringify(isSleeping(world, body)));
setPosition(world, body, [1, 2]);
console.log(JSON.stringify([isSleeping(world, body), drainEvents(world).filter((e) => e.type === 'wake').length]));
```
**Out[6]=**
```text
true
[false,1]
```

Axis locks: the re-applied constraint zeroes locked velocity components.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { translation: [true, false] });
setLinearVelocity(world, body, [2, 4]);
setPosition(world, body, [0, 5]);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[7]=**
```text
[0,4]
```

### Possible Issues

A rejected value writes nothing, and a removed body has a stale handle, checked before the value.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const attempt = (value) => {
  try {
    setPosition(world, body, value);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1, 2, 3]);
attempt([1, Infinity]);
console.log(JSON.stringify(Array.from(world.bodies.fields.position.slice(0, 3))));
removeBody(world, body);
try {
  setPosition(world, body, [1, 2]);
} catch (e) {
  console.log(e.name);
}
```
**Out[8]=**
```text
TypeError: position must be an array of 2 numbers; got [1,2,3]
RangeError: position[1] must be a finite number; got Infinity
[0,0,0]
RangeError
```

## See Also

See [`getPosition`](getPosition.md) to read the position back, [`setRotation`](setRotation.md) for the other pose setter, [`setLinearVelocity`](setLinearVelocity.md) for the type-restricted velocity setter, [`setKinematicOriginTarget`](setKinematicOriginTarget.md) for pose targets the integrator interpolates, and [`setColliderPoses`](setColliderPoses.md) to place colliders without the body.

[`getPosition`](getPosition.md) · [`setRotation`](setRotation.md) · [`setLinearVelocity`](setLinearVelocity.md) · [`setKinematicOriginTarget`](setKinematicOriginTarget.md) · [`setColliderPoses`](setColliderPoses.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L299`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L299)

<!-- END GENERATED -->
