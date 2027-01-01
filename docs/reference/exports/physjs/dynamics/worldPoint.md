[PhysJS Reference](../../index.md) / [Dynamics](index.md) / worldPoint

# worldPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/actions.ts#L25)

**Usage**

```ts
worldPoint(world, body, local)
```

`worldPoint(world, body, local)` transforms the point `local` from the frame of `body` to world coordinates: `position + R local`. It returns a new array, in metres.

## Import

```ts
import { worldPoint } from '@danielsimonjr/physjs';
```

## Details

- `R` is the orientation of the body, from its unit quaternion `[w, x, y, z]`. In a 2-D world it is the turn about +z.
- The body frame here is the solver frame: `getPosition` and `getRotation` give its pose. For a dynamic body, its origin is the centre of mass. For a body with `massFrame: "automatic"` this frame can differ from the authored frame, which `getBodyOriginPose` returns.
- `local` and the result have 3 components in a 3-D world and 2 components in a 2-D world.
- The function reads the current pose and does not change the world. It accepts every body type.
- A value of the wrong length or type throws a `TypeError`. A component that is not finite throws a `RangeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function worldPoint(world: World, body: BodyHandle, local: NumericInput): number[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getPosition, localPoint, worldPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

A turn of pi/2 about +z moves the body point `[1, 0]` to `[0, 1]` from the centre. The body is at `[5, 0]`, so the world point is `[5, 1]`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [5, 0], rotation: [Math.PI / 2] });
const p = worldPoint(world, body, [1, 0]);
assert.ok(Math.abs(p[0] - 5) < 1e-12 && Math.abs(p[1] - 1) < 1e-12);
console.log(p.map((x) => x.toFixed(6)));
```
**Out[1]=**
```text
["5.000000","1.000000"]
```

### Scope

In 3-D the quaternion `[cos(pi/4), sin(pi/4), 0, 0]` is a turn of pi/2 about x. It moves `[0, 1, 0]` to `[0, 0, 1]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const half = Math.PI / 4;
const body = addBody(world, { type: 'static', rotation: [Math.cos(half), Math.sin(half), 0, 0] });
const p = worldPoint(world, body, [0, 1, 0]);
assert.ok(Math.abs(p[0]) < 1e-12 && Math.abs(p[1]) < 1e-12 && Math.abs(p[2] - 1) < 1e-12);
console.log(p.map((x) => Math.abs(x).toFixed(6)));
```
**Out[2]=**
```text
["0.000000","0.000000","1.000000"]
```

### Properties and Relations

`localPoint` is the inverse. The round trip returns `[1, 2]`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [3, -4], rotation: [0.7] });
const back = localPoint(world, body, worldPoint(world, body, [1, 2]));
assert.ok(Math.abs(back[0] - 1) < 1e-12 && Math.abs(back[1] - 2) < 1e-12);
console.log(back.map((x) => x.toFixed(6)));
```
**Out[3]=**
```text
["1.000000","2.000000"]
```

The body point `[0, 0]` is the body position `[3, -4]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [3, -4], rotation: [0.7] });
const p = worldPoint(world, body, [0, 0]);
assert.deepEqual(p, getPosition(world, body));
assert.deepEqual(p, [3, -4]);
console.log(p);
```
**Out[4]=**
```text
[3,-4]
```

### Possible Issues

A handle carries no world identity. The handle from world `a` reads the unrelated body of world `b` at `[7, 7]`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'static' });
addBody(b, { type: 'static', position: [7, 7] });
const p = worldPoint(b, fromA, [0, 0]);
assert.deepEqual(p, [7, 7]);
console.log(p);
```
**Out[5]=**
```text
[7,7]
```

## See Also

See [`localPoint`](localPoint.md) for the inverse, [`velocityAtPoint`](velocityAtPoint.md) for the velocity at a world point, [`getPosition`](../world/getPosition.md) for the origin, and [`getBodyOriginPose`](../world/getBodyOriginPose.md) for the authored frame.

[`localPoint`](localPoint.md) · [`velocityAtPoint`](velocityAtPoint.md) · [`getPosition`](../world/getPosition.md) · [`getBodyOriginPose`](../world/getBodyOriginPose.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/actions.ts#L25)

<!-- END GENERATED -->
