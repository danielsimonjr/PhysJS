[PhysJS Reference](../../index.md) / [World](index.md) / getNextBodyOriginPose

# getNextBodyOriginPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/targets.ts#L55)

**Usage**

```ts
getNextBodyOriginPose(world, body)
```

`getNextBodyOriginPose(world, body)` returns the pose that the origin of a `kinematic-position` body will have after the next step, as `{ position, rotation }`.

## Import

```ts
import { getNextBodyOriginPose } from '@danielsimonjr/physjs';
```

## Details

- The result is the pending target from `setKinematicTarget` or `setKinematicOriginTarget`. When no target is pending, the result is the current origin pose, the same as `getBodyOriginPose`.
- `position` is in world coordinates, in metres, with 3 components in 3-D and 2 components in 2-D.
- `rotation` is a unit quaternion `[w, x, y, z]` in 3-D, and `[angle]` about +z in radians in 2-D. The 2-D angle is between -pi and pi.
- The pose is that of the body origin, not of the centre of mass. The two are different when the body has an automatic mass frame.
- The function returns new arrays and does not change the world.
- A step uses the target and removes it. The function then gives the pose that the body reached.
- The step does not use the target of a disabled body. The target waits until the body is enabled again.
- The body must have the type `kinematic-position`. Any other type throws a `RangeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getNextBodyOriginPose(world: World, body: BodyHandle): { position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getBodyOriginPose, getNextBodyOriginPose, getPosition, setKinematicOriginTarget, setKinematicTarget, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Before a target the result is the current pose at `[0, 0]`. After a target it is the future pose at `[2, 1]`, but the body has not moved.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const lift = addBody(world, { type: 'kinematic-position' });
const before = getNextBodyOriginPose(world, lift).position;
setKinematicOriginTarget(world, lift, { position: [2, 1] });
const next = getNextBodyOriginPose(world, lift).position;
assert.deepEqual([before, next], [[0, 0], [2, 1]]);
assert.deepEqual(getPosition(world, lift), [0, 0]);
console.log(before, next);
```
**Out[1]=**
```text
[0,0] [2,1]
```

### Scope

In 3-D the rotation is a quaternion `[w, x, y, z]`. A turn of 1 rad about y gives `w = cos(0.5)` and `y = sin(0.5)`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
setKinematicOriginTarget(world, body, { rotation: [Math.cos(0.5), 0, Math.sin(0.5), 0] });
const { rotation } = getNextBodyOriginPose(world, body);
assert.ok(Math.abs(rotation[0] - Math.cos(0.5)) < 1e-12);
assert.ok(Math.abs(rotation[2] - Math.sin(0.5)) < 1e-12);
console.log(rotation.map((x) => x.toFixed(6)));
```
**Out[2]=**
```text
["0.877583","0.000000","0.479426","0.000000"]
```

### Properties and Relations

The step reaches the pose that the function announced: `[2, 1]` with an angle of 0.5 rad.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const near = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
const body = addBody(world, { type: 'kinematic-position' });
setKinematicOriginTarget(world, body, { position: [2, 1], rotation: [0.5] });
const next = getNextBodyOriginPose(world, body);
step(world, 0.1);
const reached = getBodyOriginPose(world, body);
assert.ok(near(next.position, [2, 1]) && near(next.rotation, [0.5]));
assert.ok(near(reached.position, next.position) && near(reached.rotation, next.rotation));
console.log(reached.position, reached.rotation.map((x) => x.toFixed(6)));
```
**Out[3]=**
```text
[2,1] ["0.500000"]
```

`setKinematicTarget` gives the pose of the mass centre, and this function converts it to the origin. The centre target `[3, 0]` gives the origin `[2, 0]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, offset: [1, 0] });
setKinematicTarget(world, body, [3, 0]);
const origin = getNextBodyOriginPose(world, body).position;
assert.deepEqual(origin, [2, 0]);
console.log(origin);
```
**Out[4]=**
```text
[2,0]
```

### Possible Issues

A 2-D angle comes back between -pi and pi. A target of 3.5 rad is read as about -2.783185 rad, which is the same orientation.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
setKinematicOriginTarget(world, body, { rotation: [3.5] });
const angle = getNextBodyOriginPose(world, body).rotation[0];
assert.ok(Math.abs(angle - (3.5 - 2 * Math.PI)) < 1e-9);
assert.ok(Math.abs(angle + 2.783185) < 1e-6);
console.log(angle.toFixed(6));
```
**Out[5]=**
```text
-2.783185
```

A handle carries no world identity. A handle from world `a` reads the pose `[4, 0]` of an unrelated body of world `b`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'kinematic-position' });
addBody(b, { type: 'kinematic-position', position: [4, 0] });
const p = getNextBodyOriginPose(b, fromA).position;
assert.deepEqual(p, [4, 0]);
console.log(p);
```
**Out[6]=**
```text
[4,0]
```

## See Also

See [`setKinematicOriginTarget`](setKinematicOriginTarget.md) and [`setKinematicTarget`](setKinematicTarget.md) to set the target, [`getBodyOriginPose`](getBodyOriginPose.md) for the current pose, [`getKinematicMotion`](getKinematicMotion.md) for the velocity of the last command, and [`step`](step.md).

[`setKinematicOriginTarget`](setKinematicOriginTarget.md) · [`setKinematicTarget`](setKinematicTarget.md) · [`getBodyOriginPose`](getBodyOriginPose.md) · [`getKinematicMotion`](getKinematicMotion.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/targets.ts#L55)

<!-- END GENERATED -->
