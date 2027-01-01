[PhysJS Reference](../../index.md) / [World](index.md) / setKinematicOriginTarget

# setKinematicOriginTarget

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/targets.ts#L64)

**Usage**

```ts
setKinematicOriginTarget(world, body, edit)
```

`setKinematicOriginTarget(world, body, edit)` sets the pose that the origin of a `kinematic-position` body reaches at the end of the next step. `edit` holds a `position`, a `rotation` or both.

## Import

```ts
import { setKinematicOriginTarget } from '@danielsimonjr/physjs';
```

## Details

- `position` is the target of the body origin in world coordinates, in metres. `rotation` is a quaternion `[w, x, y, z]` in 3-D, and `[angle]` about +z in radians in 2-D. The function normalizes the quaternion.
- A component that is not in `edit` keeps its pending value. Without a pending target it keeps the current value. Two calls can thus set the position and the rotation separately.
- The step moves the body with a velocity and puts it at the target pose at the end. Contacts do not stop the body.
- `angularStepLimit` is the largest turn, in radians, that the step uses for the contact velocity. It must be more than 0 and not more than pi. The default is the pending limit, or pi/4 when there is none.
- The limit changes only the spin that contacts see. The body still reaches the full target orientation.
- In 3-D the sign of the quaternion selects the direction of the turn. `q` and `-q` are the same orientation, but the body can turn the long way round. In 2-D the turn is always the shortest one.
- After the step, `getKinematicMotion` gives the velocity of the command.
- `edit` without a position and without a rotation throws a `TypeError`. An unknown field also throws a `TypeError`. A limit out of range throws a `RangeError`. The pending target does not change in these cases.
- The body must have the type `kinematic-position`. Any other type throws a `RangeError`.
- The step does not use the target of a disabled body. The target waits until the body is enabled again.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setKinematicOriginTarget(world: World, body: BodyHandle, edit: KinematicOriginTarget): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getBodyOriginPose, getKinematicMotion, getNextBodyOriginPose, getPosition, setKinematicOriginTarget, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Set the position and the angle of a platform. After one step the origin is at `[2, 1]` with an angle of 0.5 rad.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const near = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
const lift = addBody(world, { type: 'kinematic-position' });
setKinematicOriginTarget(world, lift, { position: [2, 1], rotation: [0.5] });
step(world, 0.1);
const pose = getBodyOriginPose(world, lift);
assert.ok(near(pose.position, [2, 1]) && near(pose.rotation, [0.5]));
console.log(pose.position, pose.rotation.map((x) => x.toFixed(6)));
```
**Out[1]=**
```text
[2,1] ["0.500000"]
```

### Scope

Two calls are combined. The second call sets only the angle and keeps the pending position `[2, 1]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const near = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
const lift = addBody(world, { type: 'kinematic-position' });
setKinematicOriginTarget(world, lift, { position: [2, 1] });
setKinematicOriginTarget(world, lift, { rotation: [0.5] });
const next = getNextBodyOriginPose(world, lift);
assert.ok(near(next.position, [2, 1]) && near(next.rotation, [0.5]));
console.log(next.position, next.rotation.map((x) => x.toFixed(6)));
```
**Out[2]=**
```text
[2,1] ["0.500000"]
```

### Properties and Relations

The body turns about its origin and not about its mass centre. A turn of pi/2 moves a mass centre at `[1, 0]` to `[0, 1]`, and the origin stays at `[0, 0]`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, offset: [1, 0] });
const near = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
setKinematicOriginTarget(world, body, { rotation: [Math.PI / 2] });
step(world, 1);
const centre = getPosition(world, body);
const origin = getBodyOriginPose(world, body).position;
assert.ok(near(centre, [0, 1]) && near(origin, [0, 0]));
console.log(centre.map((x) => Math.abs(x).toFixed(6)), origin.map((x) => Math.abs(x).toFixed(6)));
```
**Out[3]=**
```text
["0.000000","1.000000"] ["0.000000","0.000000"]
```

`angularStepLimit` limits the contact spin. A turn of 1.5 rad in 0.5 s with a limit of 0.4 rad gives 0.8 rad/s, and the body still reaches 1.5 rad.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const table = addBody(world, { type: 'kinematic-position' });
setKinematicOriginTarget(world, table, { rotation: [1.5], angularStepLimit: 0.4 });
step(world, 0.5);
const spin = getKinematicMotion(world, table).angularVelocity[0];
const angle = getBodyOriginPose(world, table).rotation[0];
assert.ok(Math.abs(spin - 0.8) < 1e-9 && Math.abs(angle - 1.5) < 1e-9);
console.log(spin.toFixed(6), angle.toFixed(6));
```
**Out[4]=**
```text
0.800000 1.500000
```

### Possible Issues

The two signs of a quaternion are different commands. For a turn of pi/2 about z, `q` gives a spin of pi/2 rad/s. `-q` turns the other way, and the limit of pi rad holds the spin at -pi rad/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const half = Math.PI / 4;
const spins = [1, -1].map((sign) => {
  const body = addBody(world, { type: 'kinematic-position' });
  const rotation = [Math.cos(half), 0, 0, Math.sin(half)].map((x) => sign * x);
  setKinematicOriginTarget(world, body, { rotation, angularStepLimit: Math.PI });
  step(world, 1);
  return getKinematicMotion(world, body).angularVelocity[2];
});
assert.ok(Math.abs(spins[0] - Math.PI / 2) < 1e-9);
assert.ok(Math.abs(spins[1] + Math.PI) < 1e-9);
console.log(spins.map((x) => x.toFixed(6)));
```
**Out[5]=**
```text
["1.570796","-3.141593"]
```

A target that is too far for a finite velocity makes `step` throw. The target stays pending and the step count stays 0, so give a new target.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
setKinematicOriginTarget(world, body, { position: [1e308, 0] });
let message = '';
try {
  step(world, 1e-3);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: kinematic target velocity overflow');
assert.equal(world.steps, 0);
assert.equal(getNextBodyOriginPose(world, body).position[0], 1e308);
console.log(message);
```
**Out[6]=**
```text
RangeError: kinematic target velocity overflow
```

A handle carries no world identity. A handle from world `a` moves an unrelated body of world `b` to `[7, 0]`.

**In[7]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'kinematic-position' });
const other = addBody(b, { type: 'kinematic-position' });
setKinematicOriginTarget(b, fromA, { position: [7, 0] });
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

See [`setKinematicTarget`](setKinematicTarget.md) for a target of the mass centre, [`getNextBodyOriginPose`](getNextBodyOriginPose.md) to read the pending target, [`getKinematicMotion`](getKinematicMotion.md) for the velocity after the step, [`setBodyOriginPose`](setBodyOriginPose.md) for a move without a velocity, and [`step`](step.md).

[`setKinematicTarget`](setKinematicTarget.md) · [`getNextBodyOriginPose`](getNextBodyOriginPose.md) · [`getKinematicMotion`](getKinematicMotion.md) · [`setBodyOriginPose`](setBodyOriginPose.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/targets.ts#L64)

<!-- END GENERATED -->
