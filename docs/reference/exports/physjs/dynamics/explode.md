[PhysJS Reference](../../index.md) / [Dynamics](index.md) / explode

# explode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:143`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/actions.ts#L143)

**Usage**

```ts
explode(world, center, radius, peakImpulse, occlusion?)
```

`explode(world, center, radius, peakImpulse, occlusion?)` applies an outward impulse to each enabled dynamic body whose centre of mass is nearer than `radius` to `center`. It returns the handles of the bodies that got an impulse, in slot order.

## Import

```ts
import { explode } from '@danielsimonjr/physjs';
```

## Details

- For a distance `d` in metres, the impulse is `peakImpulse * (1 - d / radius)`, in N s, along the line from `center` to the centre of mass. It decreases linearly to zero at `radius`.
- The impulse acts at the centre of mass, so it does not change the spin. The velocity changes at the call.
- With `occlusion` true, which is the default, a solid collider of a static body between `center` and the centre of mass stops the impulse. Sensors, disabled colliders, disabled bodies and bodies of other types do not stop it.
- A body whose centre of mass is exactly at `center` gets no impulse, because the direction is not defined. A body at a distance equal to `radius` gets no impulse.
- A negative `peakImpulse` pulls the bodies toward `center`.
- Static, kinematic and disabled bodies are skipped. A sleeping body gets the impulse and wakes.
- `center` has 3 components in a 3-D world and 2 components in a 2-D world. Only the centre of mass counts; the size and shape of the body do not change the impulse.
- A `radius` that is not finite and positive, or a `peakImpulse` that is not finite, throws a `RangeError` (`invalid explosion parameters`).

### TypeScript signatures

```ts
function explode(world: World, center: NumericInput, radius: number, peakImpulse: number, occlusion?: boolean): BodyHandle[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, explode, getLinearVelocity } from '@danielsimonjr/physjs';
```

### Basic Examples

A body at 1 m from the centre, with a radius of 2 m, gets half of the peak impulse: 5 N s on 1 kg.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [1, 0] });
const hit = explode(world, [0, 0], 2, 10);
const v = getLinearVelocity(world, body);
assert.deepEqual(hit, [body]);
assert.deepEqual(v, [5, 0]);
console.log(v);
```
**Out[1]=**
```text
[5,0]
```

### Scope

A negative peak pulls the body: the velocity is -5 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [1, 0] });
explode(world, [0, 0], 2, -10);
const v = getLinearVelocity(world, body).map((x) => x + 0);
assert.deepEqual(v, [-5, 0]);
console.log(v);
```
**Out[2]=**
```text
[-5,0]
```

A static wall protects the body behind it. With `occlusion` false the body gets the impulse, so 0 and then 1 bodies are affected.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.1, 1] }, density: 1 });
addBody(world, { type: 'dynamic', mass: 1, position: [4, 0] });
const counts = [explode(world, [0, 0], 10, 1).length, explode(world, [0, 0], 10, 1, false).length];
assert.deepEqual(counts, [0, 1]);
console.log(counts);
```
**Out[3]=**
```text
[0,1]
```

### Properties and Relations

Bodies at equal distances get opposite impulses, so the total momentum along x is 0.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic', mass: 1, position: [-1, 0] });
const right = addBody(world, { type: 'dynamic', mass: 2, position: [1, 0] });
explode(world, [0, 0], 4, 8);
const momentum = 1 * getLinearVelocity(world, left)[0] + 2 * getLinearVelocity(world, right)[0];
assert.equal(momentum, 0);
console.log(momentum);
```
**Out[4]=**
```text
0
```

### Possible Issues

A dynamic crate does not stop the impulse. Both bodies on the line are affected: 2.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const crate = addBody(world, { type: 'dynamic', position: [1, 0] });
addCollider(world, crate, { shape: { type: 'rectangle', halfExtents: [0.2, 0.2] }, density: 1 });
addBody(world, { type: 'dynamic', mass: 1, position: [3, 0] });
const count = explode(world, [0, 0], 5, 1).length;
assert.equal(count, 2);
console.log(count);
```
**Out[5]=**
```text
2
```

A body with its centre of mass at the blast centre gets nothing: 0 bodies are affected.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'dynamic', mass: 1 });
const count = explode(world, [0, 0], 5, 100).length;
assert.equal(count, 0);
console.log(count);
```
**Out[6]=**
```text
0
```

## See Also

See [`applyImpulse`](applyImpulse.md) for one body, [`raycast`](../collision/raycast.md) for the occlusion test, and [`bodyHandles`](bodyHandles.md) for all bodies.

[`applyImpulse`](applyImpulse.md) · [`raycast`](../collision/raycast.md) · [`bodyHandles`](bodyHandles.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L143`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/actions.ts#L143)

<!-- END GENERATED -->
