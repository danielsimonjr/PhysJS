[PhysJS Reference](../../index.md) / [World](index.md) / setKinematicTarget

# setKinematicTarget

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/targets.ts#L27)

**Usage**

```ts
setKinematicTarget(world, body, position, rotation?)
```

`setKinematicTarget(world, body, position, rotation?)` sets the pose that a `kinematic-position` body reaches at the end of the next step. The step moves the body with a velocity, so the body pushes the bodies that it touches.

## Import

```ts
import { setKinematicTarget } from '@danielsimonjr/physjs';
```

## Details

- `position` is the target of the centre of mass in world coordinates, in metres: `[x, y, z]` in 3-D and `[x, y]` in 2-D. `getPosition` reads the same point.
- `rotation` is a quaternion `[w, x, y, z]` in 3-D, and `[angle]` about +z in radians in 2-D. The function normalizes the quaternion. Without `rotation`, the target keeps the current orientation of the body.
- During the step the body has the linear velocity `(target - position) / dt` in m/s and a spin in rad/s. The spin is the shortest turn to the target divided by `dt`.
- At the end of the step the body has the target pose, and its velocities are 0. The target is then removed, so the body stays at rest in the next step.
- A second call before the step replaces the complete target.
- Contacts do not stop the body. The solver gives a body of this type an infinite mass.
- The function stores no motion record. `getKinematicMotion` gives zeros after the step. Use `setKinematicOriginTarget` when the velocity is necessary later.
- The body must have the type `kinematic-position`. Any other type throws a `RangeError`.
- The step does not use the target of a disabled body. The target waits until the body is enabled again.
- A `position` or `rotation` with a wrong length throws a `TypeError`. A component that is not finite throws a `RangeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setKinematicTarget(world: World, body: BodyHandle, position: NumericInput, rotation?: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getBodyOriginPose, getLinearVelocity, getPosition, getRotation, setKinematicTarget, step, worldPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

A platform moves 1 m along x in one step of 0.5 s. In the next step it stays at `[1, 0]`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const lift = addBody(world, { type: 'kinematic-position' });
setKinematicTarget(world, lift, [1, 0]);
step(world, 0.5);
const first = getPosition(world, lift);
step(world, 0.5);
const second = getPosition(world, lift);
assert.deepEqual([first, second], [[1, 0], [1, 0]]);
console.log(first, second);
```
**Out[1]=**
```text
[1,0] [1,0]
```

### Scope

A 3-D target can include a turn. The quaternion `[cos(a/2), 0, 0, sin(a/2)]` with `a = pi/2` moves the body point `[1, 0, 0]` to `[0, 1, 0]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const table = addBody(world, { type: 'kinematic-position' });
const half = Math.PI / 4;
setKinematicTarget(world, table, [0, 0, 0], [Math.cos(half), 0, 0, Math.sin(half)]);
step(world, 1);
const p = worldPoint(world, table, [1, 0, 0]);
assert.ok(Math.hypot(p[0] - 0, p[1] - 1, p[2] - 0) < 1e-9);
console.log(p.map((x) => Math.abs(x).toFixed(6)));
```
**Out[2]=**
```text
["0.000000","1.000000","0.000000"]
```

The body transfers its velocity in a contact. A wall that moves 0.1 m in 0.1 s pushes a ball to 1 m/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'kinematic-position' });
addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 1] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1, 0] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setKinematicTarget(world, wall, [0.1, 0]);
step(world, 0.1);
const v = getLinearVelocity(world, ball);
assert.ok(Math.abs(v[0] - 1) < 1e-9);
console.log(v[0].toFixed(6));
```
**Out[3]=**
```text
1.000000
```

### Properties and Relations

The target is the centre of mass. When the mass centre is 1 m from the body origin, a target of `[3, 0]` puts the origin at `[2, 0]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, offset: [1, 0] });
setKinematicTarget(world, body, [3, 0]);
step(world, 0.1);
const centre = getPosition(world, body);
const origin = getBodyOriginPose(world, body).position;
assert.deepEqual([centre, origin], [[3, 0], [2, 0]]);
console.log({ centre, origin });
```
**Out[4]=**
```text
{"centre":[3,0],"origin":[2,0]}
```

### Possible Issues

A call without `rotation` replaces an earlier pending turn. The final angle is 0 rad, not 0.5 rad.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
setKinematicTarget(world, body, [0, 0], [0.5]);
setKinematicTarget(world, body, [1, 0]);
step(world, 0.1);
const angle = getRotation(world, body)[0];
assert.ok(Math.abs(angle) < 1e-12);
console.log(Math.abs(angle));
```
**Out[5]=**
```text
0
```

A `kinematic-velocity` body is not accepted. Set the velocity of that body instead.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-velocity' });
let message = '';
try {
  setKinematicTarget(world, body, [1, 0]);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: expected kinematic-position body');
console.log(message);
```
**Out[6]=**
```text
RangeError: expected kinematic-position body
```

A handle carries no world identity. A handle from world `a` moves an unrelated body of world `b` to `[7, 0]`.

**In[7]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'kinematic-position' });
const other = addBody(b, { type: 'kinematic-position' });
setKinematicTarget(b, fromA, [7, 0]);
step(b, 0.1);
const p = getPosition(b, other);
assert.deepEqual(p, [7, 0]);
console.log(p);
```
**Out[7]=**
```text
[7,0]
```

## See Also

See [`setKinematicOriginTarget`](setKinematicOriginTarget.md) for a target of the body origin, [`getNextBodyOriginPose`](getNextBodyOriginPose.md) to read the pending target, [`setPosition`](setPosition.md) for a move without a velocity, [`setLinearVelocity`](setLinearVelocity.md) for a `kinematic-velocity` body, and [`step`](step.md).

[`setKinematicOriginTarget`](setKinematicOriginTarget.md) · [`getNextBodyOriginPose`](getNextBodyOriginPose.md) · [`setPosition`](setPosition.md) · [`setLinearVelocity`](setLinearVelocity.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/targets.ts#L27)

<!-- END GENERATED -->
