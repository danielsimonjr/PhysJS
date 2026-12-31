[PhysJS Reference](../../index.md) / [World](index.md) / setGravity

# setGravity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:107`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L107)

**Usage**

```ts
setGravity(world, gravity, wake?)
```

`setGravity(world, gravity, wake?)` replaces the world's uniform gravity vector, a world-frame acceleration in m/s^2, and by default wakes every sleeping body so the new vector takes effect at the next step.

## Import

```ts
import { setGravity } from '@danielsimonjr/physjs';
```

## Details

- Gravity is an acceleration, not a force: at every step each dynamic body receives `a = gravity * gravityScale` exactly, independent of mass. The velocity phase integrates it as `v <- (v + a dt) / (1 + c dt)` with the body's linear damping `c`; the position then moves with the new velocity.
- Units are m/s^2. The default vector set by `createWorld` is the MathTS standard gravity 9.80665 m/s^2 pointing along the negative up axis, `[0, -9.80665, 0]` in a 3-D world with up `[0, 1, 0]`; `setGravity` is how callers replace it.
- In a 3-D world `gravity` is `[x, y, z]`. In a 2-D world it is `[x, y]`, lifted to the stored `[x, y, 0]` on the plane z = 0. The vector replaces the old one component-wise; nothing is merged or accumulated.
- Every component must be a finite number. A wrong type or length throws `TypeError` (`gravity must be an array of N numbers; got ...`) and a non-finite component throws `RangeError` (`gravity[k] must be a finite number; got ...`), both naming `gravity`. The checks run before any write, so a rejected input leaves the stored vector untouched.
- `wake` defaults to true: each sleeping body wakes and a `wake` event queues for it. With `wake: false` sleeping bodies stay asleep, and because `step` skips sleeping bodies they do not fall under the new vector until a setter, contact or `wakeBody` wakes them.
- Only dynamic bodies respond. Static bodies hold pose, and kinematic bodies move by their own stored velocities; the acceleration sample carries gravity only for dynamic bodies.
- The acceleration composes linearly with one-step and persistent force loads, `a = gravity * gravityScale + F / m`. `setGravityScale` scales the gravity term per body, and `applyBuoyancy` derives its opposing load from the same vector, `-gravity * density * volume`.

### TypeScript signatures

```ts
function setGravity(world: World, gravity: NumericInput, wake?: boolean): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyForce, createWorld, getLinearVelocity, getPosition, isSleeping, setGravityScale, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A new world falls at the standard 9.80665 m/s^2; `setGravity` replaces the vector with a cleaner -10 m/s^2.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const defaultBody = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 1);
console.log(JSON.stringify(getLinearVelocity(world, defaultBody)));
setGravity(world, [0, -10, 0]);
const custom = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 1);
console.log(JSON.stringify(getLinearVelocity(world, custom)));
```
**Out[1]=**
```text
[0,-9.80665,0]
[0,-10,0]
```

One step of 0.5 s under gravity -10 m/s^2 gives velocity -5 m/s and, by the semi-implicit Euler pose update, position -2.5 m.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setGravity(world, [0, -10, 0]);
step(world, 0.5);
console.log(JSON.stringify([getLinearVelocity(world, body), getPosition(world, body)]));
```
**Out[2]=**
```text
[[0,-5,0],[0,-2.5,0]]
```

### Scope

In a 2-D world gravity takes two components and is stored lifted onto the plane z = 0.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
setGravity(world, [0, -10]);
console.log(JSON.stringify(Array.from(world.gravity)));
const body = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 0.5);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[3]=**
```text
[0,-10,0]
[0,-5]
```

Gravity is an acceleration: bodies of any mass accelerate identically.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
setGravity(world, [0, -10]);
const light = addBody(world, { type: 'dynamic', mass: 1 });
const heavy = addBody(world, { type: 'dynamic', mass: 50 });
step(world, 0.5);
console.log(JSON.stringify([getLinearVelocity(world, light), getLinearVelocity(world, heavy)]));
```
**Out[4]=**
```text
[[0,-5],[0,-5]]
```

With `wake` false the sleeping body never feels the change; the default wake of a second call releases it.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
setGravity(world, [0, -10, 0], false);
step(world, 0.5);
const sleepy = isSleeping(world, body);
const sleepyV = getLinearVelocity(world, body);
setGravity(world, [0, -10, 0]);
step(world, 0.5);
console.log(JSON.stringify({ sleepy, sleepyV, awake: isSleeping(world, body), awakeV: getLinearVelocity(world, body) }));
```
**Out[5]=**
```text
{"sleepy":true,"sleepyV":[0,0,0],"awake":false,"awakeV":[0,-5,0]}
```

### Properties and Relations

Gravity and a force load compose linearly in the acceleration sample, `a = gravity + F / m`.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
setGravity(world, [0, -10]);
const body = addBody(world, { type: 'dynamic', mass: 1 });
applyForce(world, body, [10, 0]);
step(world, 0.5);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[6]=**
```text
[5,-5]
```

The per-body gravity scale multiplies the world vector: `a = gravity * gravityScale`.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
setGravity(world, [0, -10]);
const full = addBody(world, { type: 'dynamic', mass: 1 });
const half = addBody(world, { type: 'dynamic', mass: 1 });
setGravityScale(world, half, 0.5);
step(world, 0.5);
console.log(JSON.stringify([getLinearVelocity(world, full), getLinearVelocity(world, half)]));
```
**Out[7]=**
```text
[[0,-5],[0,-2.5]]
```

### Possible Issues

Wrong length, wrong type and non-finite components throw before any write, leaving the stored vector untouched.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const attempt = (gravity) => {
  try {
    setGravity(world, gravity);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([0, -10, 0]);
attempt('down');
attempt([0, NaN]);
attempt([Infinity, 0]);
console.log(JSON.stringify(Array.from(world.gravity)));
```
**Out[8]=**
```text
TypeError: gravity must be an array of 2 numbers; got [0,-10,0]
TypeError: gravity must be an array of 2 numbers; got string
RangeError: gravity[1] must be a finite number; got NaN
RangeError: gravity[0] must be a finite number; got Infinity
[0,0,0]
```

Static and kinematic bodies ignore the gravity vector: only dynamic bodies carry it in their acceleration sample.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
setGravity(world, [0, -10, 0]);
const fixed = addBody(world, { type: 'static' });
const moving = addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 0, 0] });
step(world, 0.5);
console.log(JSON.stringify({ fixed: getLinearVelocity(world, fixed), moving: getLinearVelocity(world, moving) }));
```
**Out[9]=**
```text
{"fixed":[0,0,0],"moving":[1,0,0]}
```

## See Also

See [`applyBuoyancy`](applyBuoyancy.md) for a load derived from the same gravity vector, [`wakeBody`](wakeBody.md) for waking a sleeping body that `wake: false` left down, [`applyForce`](applyForce.md) for a load that composes with gravity in the acceleration sample, and [`createWorld`](createWorld.md) for the default vector `setGravity` replaces.

[`applyBuoyancy`](../dynamics/applyBuoyancy.md) · [`wakeBody`](../dynamics/wakeBody.md) · [`applyForce`](../dynamics/applyForce.md) · [`createWorld`](createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L107`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L107)

<!-- END GENERATED -->
