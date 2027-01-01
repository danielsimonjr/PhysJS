[PhysJS Reference](../../index.md) / [World](index.md) / getKinematicMotion

# getKinematicMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:87`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/targets.ts#L87)

**Usage**

```ts
getKinematicMotion(world, body, point?)
```

`getKinematicMotion(world, body, point?)` returns the velocity that a `kinematic-position` body had in the last step, when that step used a target from `setKinematicOriginTarget`.

## Import

```ts
import { getKinematicMotion } from '@danielsimonjr/physjs';
```

## Details

- The result has `linearVelocity` in m/s and `angularVelocity` in rad/s, in world coordinates. In 2-D `angularVelocity` has one component, the rate about +z.
- `linearVelocity` is the velocity of the centre of mass: the straight displacement of the step divided by `dt`.
- `angularVelocity` is the turn of the step divided by `dt`, after the reduction by `angularStepLimit`. A limit of pi/4 is the default.
- With `point`, the result also has `pointVelocity`: `linearVelocity + angularVelocity x (point - centre)`. `point` is a world point, and `centre` is the current centre of mass.
- The step sets the usual velocities of the body to 0 at its end. `getLinearVelocity` therefore gives 0, and only this function gives the velocity of the command.
- The record is valid for one step. The next step without a new target removes it, and the result is then zeros. A disabled body keeps its record.
- A call of `setBodyType` that changes the type removes the record.
- `setKinematicTarget` makes no record, so the result after such a step is zeros.
- The function returns new arrays. A change to them does not change the world.
- The body must have the type `kinematic-position`. Any other type throws a `RangeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws `RangeError: body handle <h> is not a live body in this world`.

### TypeScript signatures

```ts
function getKinematicMotion(world: World, body: BodyHandle, point?: NumericInput): { linearVelocity: number[]; angularVelocity: number[]; pointVelocity?: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getKinematicMotion, getLinearVelocity, getPosition, setKinematicOriginTarget, setKinematicTarget, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A platform moves 2 m along x and turns 0.3 rad in 0.5 s. The result is 4 m/s and 0.6 rad/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const lift = addBody(world, { type: 'kinematic-position' });
setKinematicOriginTarget(world, lift, { position: [2, 0], rotation: [0.3] });
step(world, 0.5);
const { linearVelocity, angularVelocity } = getKinematicMotion(world, lift);
assert.deepEqual(linearVelocity, [4, 0]);
assert.ok(Math.abs(angularVelocity[0] - 0.6) < 1e-9);
console.log(linearVelocity, angularVelocity.map((x) => x.toFixed(6)));
```
**Out[1]=**
```text
[4,0] ["0.600000"]
```

### Scope

In 3-D the spin is a world vector, right-handed about its axis. A table that turns 0.6 rad/s about z moves the point `[1, 0, 0]` at 0.6 m/s along +y.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const table = addBody(world, { type: 'kinematic-position' });
const angle = 0.3;
const rotation = [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)];
setKinematicOriginTarget(world, table, { rotation });
step(world, 0.5);
const motion = getKinematicMotion(world, table, [1, 0, 0]);
assert.ok(Math.abs(motion.angularVelocity[2] - 0.6) < 1e-9);
assert.ok(Math.abs(motion.pointVelocity[1] - 0.6) < 1e-9);
console.log(motion.angularVelocity.map((x) => x.toFixed(6)), motion.pointVelocity.map((x) => x.toFixed(6)));
```
**Out[2]=**
```text
["0.000000","0.000000","0.600000"] ["0.000000","0.600000","0.000000"]
```

### Properties and Relations

The record is for one step. After a second step without a target the velocity is 0.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const lift = addBody(world, { type: 'kinematic-position' });
setKinematicOriginTarget(world, lift, { position: [1, 0] });
step(world, 1);
const during = getKinematicMotion(world, lift).linearVelocity;
step(world, 1);
const after = getKinematicMotion(world, lift).linearVelocity;
assert.deepEqual([during, after], [[1, 0], [0, 0]]);
console.log(during, after);
```
**Out[3]=**
```text
[1,0] [0,0]
```

`getLinearVelocity` gives 0 after the step, because the body is at rest again. The record gives 1 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const lift = addBody(world, { type: 'kinematic-position' });
setKinematicOriginTarget(world, lift, { position: [1, 0] });
step(world, 1);
const stored = getLinearVelocity(world, lift);
const command = getKinematicMotion(world, lift).linearVelocity;
assert.deepEqual([stored, command], [[0, 0], [1, 0]]);
console.log({ stored, command });
```
**Out[4]=**
```text
{"stored":[0,0],"command":[1,0]}
```

### Possible Issues

The linear velocity is for the mass centre. A body that turns pi/2 about its fixed origin in 1 s has a mass centre that moves from `[1, 0]` to `[0, 1]`, so the result is `[-1, 1]` m/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, offset: [1, 0] });
setKinematicOriginTarget(world, body, { rotation: [Math.PI / 2] });
step(world, 1);
const v = getKinematicMotion(world, body).linearVelocity;
assert.ok(Math.abs(v[0] + 1) < 1e-9 && Math.abs(v[1] - 1) < 1e-9);
console.log(v.map((x) => x.toFixed(6)));
```
**Out[5]=**
```text
["-1.000000","1.000000"]
```

`setKinematicTarget` leaves no record. The body moves 2 m, and the result is still 0 m/s.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const lift = addBody(world, { type: 'kinematic-position' });
setKinematicTarget(world, lift, [2, 0]);
step(world, 1);
const v = getKinematicMotion(world, lift).linearVelocity;
assert.deepEqual(getPosition(world, lift), [2, 0]);
assert.deepEqual(v, [0, 0]);
console.log(v);
```
**Out[6]=**
```text
[0,0]
```

A handle carries no world identity. A handle from world `a` reads the 3 m/s of an unrelated body of world `b`.

**In[7]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'kinematic-position' });
const other = addBody(b, { type: 'kinematic-position' });
setKinematicOriginTarget(b, other, { position: [3, 0] });
step(b, 1);
const v = getKinematicMotion(b, fromA).linearVelocity;
assert.deepEqual(v, [3, 0]);
console.log(v);
```
**Out[7]=**
```text
[3,0]
```

## See Also

See [`setKinematicOriginTarget`](setKinematicOriginTarget.md) for the command, [`getNextBodyOriginPose`](getNextBodyOriginPose.md) for the pending pose, [`setKinematicTarget`](setKinematicTarget.md), [`velocityAtPoint`](../dynamics/velocityAtPoint.md) for bodies with a stored velocity, and [`step`](step.md).

[`setKinematicOriginTarget`](setKinematicOriginTarget.md) · [`getNextBodyOriginPose`](getNextBodyOriginPose.md) · [`setKinematicTarget`](setKinematicTarget.md) · [`velocityAtPoint`](../dynamics/velocityAtPoint.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L87`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/targets.ts#L87)

<!-- END GENERATED -->
