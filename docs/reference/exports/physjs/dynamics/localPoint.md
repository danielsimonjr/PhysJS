[PhysJS Reference](../../index.md) / [Dynamics](index.md) / localPoint

# localPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:26`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L26)

**Usage**

```ts
localPoint(world, body, point)
```

`localPoint(world, body, point)` maps one world point, in metres, into the frame of the body that the handle names, returning `local = R^-1 * (point - position)` where `R` is the body rotation.

## Import

```ts
import { localPoint } from '@danielsimonjr/physjs';
```

## Details

- The body frame is carried by the body pose: `position` is the origin of the frame in world coordinates and `rotation` is the orientation. The result is the world offset of `point` from that origin, rotated by the inverse of the body rotation, so a point sitting on the body origin always maps to the local origin for any rotation. The unit throughout is the metre.
- In a 3-D world `R` is the unit quaternion `[w, x, y, z]` of the body, given as an array of 4 numbers, and `point` is `[x, y, z]`. In a 2-D world the rotation is the angle about +z, given as an array of 1 number, `point` is `[x, y]` on the plane z = 0, and the returned array has two components. `point` may be an array or a typed array such as `Float64Array`.
- `localPoint` and [`worldPoint`](worldPoint.md) are an inverse pair: `world = R * local + position` and `local = R^-1 * (world - position)`. Round trips are exact in the identity case and within floating-point rounding otherwise.
- The call is a read: it computes against the current live pose, touches no velocity, runs no step and consults no collider, so a point far outside the body's shapes still transforms. It works on dynamic, static and kinematic bodies alike.
- Checks run before any arithmetic. The handle is checked first: throws `RangeError` naming a stale handle before the point is read. Throws `TypeError` when `point` is not an array of the right length for the world dimension and `RangeError` when a component is not a finite number.
- Related: [`applyForceAtPoint`](applyForceAtPoint.md) and [`applyImpulse`](applyImpulse.md) take their point in world coordinates, so an anchor stored in body-local coordinates is placed with [`worldPoint`](worldPoint.md) first, and a world contact point is read back into the frame with this call. [`velocityAtPoint`](velocityAtPoint.md) measures the speed of such a material point in world space.

### TypeScript signatures

```ts
function localPoint(world: World, body: BodyHandle, point: NumericInput): number[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, localPoint, removeBody, setPosition, worldPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

A quarter turn about +z points the body x axis along world +y, so the world point [3, 1] has local coordinates [1, -1].

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', rotation: [Math.PI / 2], position: [2, 0] });
const local = localPoint(world, body, [3, 1]).map(x => Math.round(x * 1e12) / 1e12);
console.log(JSON.stringify(local));
```
**Out[1]=**
```text
[1,-1]
```

In 3-D with an unrotated body the transform is a plain translation of the offset.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', position: [1, 2, 3] });
console.log(JSON.stringify(localPoint(world, body, [4, 5, 3])));
```
**Out[2]=**
```text
[3,3,0]
```

### Scope

In a 2-D world the point is [x, y] and the result has two components; typed arrays are accepted and static bodies transform just the same.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [4, 0] });
console.log(JSON.stringify(localPoint(world, body, new Float64Array([6, 0]))));
```
**Out[3]=**
```text
[2,0]
```

The transform follows the live pose: the same world point maps elsewhere after the body moves.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', position: [2, 0] });
const before = localPoint(world, body, [5, 3]);
setPosition(world, body, [-2, 0]);
const after = localPoint(world, body, [5, 3]);
console.log(JSON.stringify([before, after]));
```
**Out[4]=**
```text
[[3,3],[7,3]]
```

### Properties and Relations

[`worldPoint`](worldPoint.md) composed with `localPoint` is the identity up to floating-point rounding.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', rotation: [Math.PI / 2], position: [2, 0] });
const worldAt = worldPoint(world, body, [1, 0]);
const back = localPoint(world, body, worldAt);
const round12 = (v) => Array.from(v, (x) => Math.round(x * 1e12) / 1e12);
console.log(JSON.stringify([round12(worldAt), round12(back)]));
```
**Out[5]=**
```text
[[2,1],[1,0]]
```

The body origin maps to the local origin for any rotation, here a 60 degree turn about +z given as the quaternion [cos(30 deg), 0, 0, sin(30 deg)], because the offset inside the transform is the zero vector.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', position: [2, -3, 5], rotation: [Math.cos(Math.PI / 6), 0, 0, Math.sin(Math.PI / 6)] });
console.log(JSON.stringify(localPoint(world, body, [2, -3, 5])));
```
**Out[6]=**
```text
[0,0,0]
```

### Possible Issues

Wrong type or length, non-finite components and a stale handle all throw; the handle is checked before the point is read.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic' });
const attempt = (point) => {
  try {
    localPoint(world, body, point);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1, 2, 3]);
attempt([1, NaN]);
attempt([Infinity, 0]);
attempt(1);
removeBody(world, body);
try {
  localPoint(world, body, [0, 0]);
} catch (e) {
  console.log(e.name);
}
```
**Out[7]=**
```text
TypeError: point must be an array of 2 numbers; got [1,2,3]
RangeError: point[1] must be a finite number; got NaN
RangeError: point[0] must be a finite number; got Infinity
TypeError: point must be an array of 2 numbers; got 1
RangeError
```

## See Also

See [`worldPoint`](worldPoint.md) for the inverse transform from a body-local point into world coordinates, [`velocityAtPoint`](velocityAtPoint.md) for the speed of a material point, and [`applyForceAtPoint`](applyForceAtPoint.md) and [`applyImpulse`](applyImpulse.md) for the loads that take their application point in world coordinates.

[`worldPoint`](worldPoint.md) · [`velocityAtPoint`](velocityAtPoint.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyImpulse`](applyImpulse.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L26`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L26)

<!-- END GENERATED -->
