[PhysJS Reference](../../index.md) / [Dynamics](index.md) / worldPoint

# worldPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L19)

**Usage**

```ts
worldPoint(world, body, local)
```

`worldPoint(world, body, local)` maps one point from the body-local frame of the body that the handle names into world coordinates, in metres, returning `world = R * local + position` where `R` is the body rotation; it is the inverse of [`localPoint`](localPoint.md).

## Import

```ts
import { worldPoint } from '@danielsimonjr/physjs';
```

## Details

- The transform composes the body pose: the local offset is rotated by the body's unit quaternion and then translated by the body position, so `world = R * local + position`. A point at the local origin always maps to the body position itself. The unit throughout is the metre.
- In a 3-D world the body rotation is the unit quaternion `[w, x, y, z]`, `local` is `[x, y, z]`, and the returned array has three components. In a 2-D world the rotation is the angle about +z, `local` is `[x, y]` on the plane z = 0, and the returned array has two components. `local` may be an array or a typed array such as `Float64Array`.
- In 2-D the angle is about +z with the right-hand rule: a positive angle carries the +x axis toward +y, so the local point `[1, 0]` of a body at angle pi / 2 lands on world `[0, 1]` plus the body position.
- The call is a read: it computes against the current live pose, touches no velocity, runs no step and consults no collider, so a point far outside every shape still transforms. It works on dynamic, static and kinematic bodies alike.
- `worldPoint` and [`localPoint`](localPoint.md) are an inverse pair: `world = R * local + position` and `local = R^-1 * (world - position)`. Round trips are exact in the identity case and within floating-point rounding otherwise.
- Checks run before any arithmetic, and the call writes nothing to the world even when it throws. The handle is checked first: throws `RangeError` naming a stale handle before the point is read. Throws `TypeError` when `local` is not an array of the right length for the world dimension and `RangeError` when a component is not a finite number; with several invalid parts the last offending index is the one named in the message.
- Related: [`localPoint`](localPoint.md) maps world back into the body frame; joint anchors stored in body coordinates, such as a joint's `localAnchorA` / `localAnchorB`, are placed in world coordinates with this call before being handed to world-frame loads like [`applyForceAtPoint`](applyForceAtPoint.md) and [`applyImpulse`](applyImpulse.md), and [`velocityAtPoint`](velocityAtPoint.md) measures the speed of that material point in world space.

### TypeScript signatures

```ts
function worldPoint(world: World, body: BodyHandle, local: NumericInput): number[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyImpulse, createWorld, getAngularVelocity, getLinearVelocity, localPoint, removeBody, velocityAtPoint, worldPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

A quarter turn about +z points the body x axis along world +y, so the local point [1, 0] is two metres ahead of the body position [2, 0] and one metre up.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', rotation: [Math.PI / 2], position: [2, 0] });
const round12 = (v) => Array.from(v, (x) => Math.round(x * 1e12) / 1e12);
console.log(JSON.stringify(round12(worldPoint(world, body, [1, 0]))));
```
**Out[1]=**
```text
[2,1]
```

In 3-D with an unrotated body the transform is a plain translation of the offset.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', position: [1, 2, 3] });
console.log(JSON.stringify(worldPoint(world, body, [4, 5, 3])));
```
**Out[2]=**
```text
[5,7,6]
```

### Scope

In 3-D the rotation is the unit quaternion [w, x, y, z]; here a quarter turn about +z, cos(pi/4) on w and sin(pi/4) on z, maps the local point [1, 0, 2] onto [0, 1, 2].

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, {
  type: 'dynamic',
  position: [0, 0, 0],
  rotation: [Math.cos(Math.PI / 4), 0, 0, Math.sin(Math.PI / 4)],
});
const round12 = (v) => Array.from(v, (x) => Math.round(x * 1e12) / 1e12);
console.log(JSON.stringify(round12(worldPoint(world, body, [1, 0, 2]))));
```
**Out[3]=**
```text
[0,1,2]
```

The call is a pure read of the live pose: a static body transforms just the same and every velocity component stays zero behind it.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [4, 0] });
const worldAt = worldPoint(world, body, [1, 2]);
const still = Array.from(world.bodies.fields.linearVelocity.slice(0, 3)).every((v) => v === 0);
console.log(JSON.stringify([worldAt, still]));
```
**Out[4]=**
```text
[[5,2],true]
```

### Properties and Relations

[`localPoint`](localPoint.md) composed with `worldPoint` is the identity up to floating-point rounding.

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

A body-local anchor placed with `worldPoint` feeds a world-frame load directly: the impulse J through that point gives v = J / m and the moment r x J / I, and the material point then moves at v + w x r.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, {
  type: 'dynamic',
  mass: 2,
  inertia: [4],
  rotation: [Math.PI / 2],
  position: [2, 0],
});
const anchor = worldPoint(world, body, [1, 0]);
applyImpulse(world, body, [4, 0], anchor);
const round12 = (rows) => JSON.stringify(rows.map((v) => Array.from(v, (x) => Math.round(x * 1e12) / 1e12)));
console.log(round12([anchor, getLinearVelocity(world, body), getAngularVelocity(world, body), velocityAtPoint(world, body, anchor)]));
```
**Out[6]=**
```text
[[2,1],[2,0],[-1],[3,0]]
```

### Possible Issues

Wrong type or length, non-finite components and a stale handle all throw; the handle is checked before the point is read, the last offending component index is the one named, and nothing in the world changes on a failed call.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic' });
const attempt = (local) => {
  try {
    worldPoint(world, body, local);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1, 2, 3]);
attempt([1, NaN]);
attempt(1);
removeBody(world, body);
try {
  worldPoint(world, body, [0, 0]);
} catch (e) {
  console.log(e.name);
}
```
**Out[7]=**
```text
TypeError: local must be an array of 2 numbers; got [1,2,3]
RangeError: local[1] must be a finite number; got NaN
TypeError: local must be an array of 2 numbers; got 1
RangeError
```

## See Also

See [`localPoint`](localPoint.md) for the inverse transform from world coordinates into the body frame, [`velocityAtPoint`](velocityAtPoint.md) for the speed of a material point, and [`applyForceAtPoint`](applyForceAtPoint.md) and [`applyImpulse`](applyImpulse.md) for the loads that take their application point in world coordinates.

[`localPoint`](localPoint.md) · [`velocityAtPoint`](velocityAtPoint.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyImpulse`](applyImpulse.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L19)

<!-- END GENERATED -->
