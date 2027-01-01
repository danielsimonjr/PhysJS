[PhysJS Reference](../../index.md) / [Dynamics](index.md) / localPoint

# localPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:32`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/actions.ts#L32)

**Usage**

```ts
localPoint(world, body, point)
```

`localPoint(world, body, point)` transforms the world point `point` to the frame of `body`: `R^T (point - position)`. It returns a new array, in metres.

## Import

```ts
import { localPoint } from '@danielsimonjr/physjs';
```

## Details

- `R^T` is the inverse of the body orientation. The orientation is a unit quaternion `[w, x, y, z]`, or an angle about +z in a 2-D world.
- The body frame here is the solver frame: `getPosition` and `getRotation` give its pose. For a dynamic body, its origin is the centre of mass. For a body with `massFrame: "automatic"` this frame can differ from the authored frame, which `getBodyOriginPose` returns.
- `point` and the result have 3 components in a 3-D world and 2 components in a 2-D world.
- The function reads the current pose and does not change the world. It accepts every body type.
- A value of the wrong length or type throws a `TypeError`. A component that is not finite throws a `RangeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function localPoint(world: World, body: BodyHandle, point: NumericInput): number[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, localPoint, setPosition, setRotation, worldPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

The body is at `[5, 0]` with a turn of pi/2 about +z. The world point `[5, 1]` is the body point `[1, 0]`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [5, 0], rotation: [Math.PI / 2] });
const p = localPoint(world, body, [5, 1]);
assert.ok(Math.abs(p[0] - 1) < 1e-12 && Math.abs(p[1]) < 1e-12);
console.log(p.map((x) => Math.abs(x).toFixed(6)));
```
**Out[1]=**
```text
["1.000000","0.000000"]
```

### Scope

In 3-D the quaternion `[cos(pi/4), 0, 0, sin(pi/4)]` is a turn of pi/2 about z. The world point `[0, 2, 0]` is the body point `[2, 0, 0]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const half = Math.PI / 4;
const body = addBody(world, { type: 'static', rotation: [Math.cos(half), 0, 0, Math.sin(half)] });
const p = localPoint(world, body, [0, 2, 0]);
assert.ok(Math.abs(p[0] - 2) < 1e-12 && Math.abs(p[1]) < 1e-12 && Math.abs(p[2]) < 1e-12);
console.log(p.map((x) => Math.abs(x).toFixed(6)));
```
**Out[2]=**
```text
["2.000000","0.000000","0.000000"]
```

### Properties and Relations

A point that is fixed to the body keeps its body coordinates while the body moves. The body point stays `[1, 0]` after a move and a turn.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPosition(world, body, [4, 2]);
setRotation(world, body, [1.2]);
const p = localPoint(world, body, worldPoint(world, body, [1, 0]));
assert.ok(Math.abs(p[0] - 1) < 1e-12 && Math.abs(p[1]) < 1e-12);
console.log(p.map((x) => Math.abs(x).toFixed(6)));
```
**Out[3]=**
```text
["1.000000","0.000000"]
```

### Possible Issues

The input is a point, not a direction. The position is subtracted, so the world vector `[1, 0]` becomes `[-9, 0]` for a body at `[10, 0]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [10, 0] });
const p = localPoint(world, body, [1, 0]);
assert.deepEqual(p, [-9, 0]);
console.log(p);
```
**Out[4]=**
```text
[-9,0]
```

A handle carries no world identity. The handle from world `a` reads the unrelated body of world `b` at `[7, 7]`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'static' });
addBody(b, { type: 'static', position: [7, 7] });
const p = localPoint(b, fromA, [8, 7]);
assert.deepEqual(p, [1, 0]);
console.log(p);
```
**Out[5]=**
```text
[1,0]
```

## See Also

See [`worldPoint`](worldPoint.md) for the inverse, [`velocityAtPoint`](velocityAtPoint.md) for the velocity at a world point, and [`getBodyOriginPose`](../world/getBodyOriginPose.md) for the authored frame.

[`worldPoint`](worldPoint.md) · [`velocityAtPoint`](velocityAtPoint.md) · [`getBodyOriginPose`](../world/getBodyOriginPose.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L32`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/actions.ts#L32)

<!-- END GENERATED -->
