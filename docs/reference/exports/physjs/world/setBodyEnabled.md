[PhysJS Reference](../../index.md) / [World](index.md) / setBodyEnabled

# setBodyEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:171`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L171)

**Usage**

```ts
setBodyEnabled(world, body, enabled)
```

`setBodyEnabled(world, body, enabled)` pauses one rigid body when `enabled` is `false` and resumes it when `true`, keeping the body, its colliders, its joints and its motion intact.

## Import

```ts
import { setBodyEnabled } from '@danielsimonjr/physjs';
```

## Details

- Pausing is logical, not destructive. Colliders, joints, poses and linear and angular velocity are kept verbatim; the body only stops participating in steps, collision detection (including CCD), scene queries, explosions and island splitting.
- A disabled body does not sleep and does not advance: `isSleeping` reads `false`, and any number of steps leaves its pose and velocities exactly as they were.
- `addBody` creates an already paused body with the descriptor key `enabled: false`; `setBodyEnabled(world, body, true)` is the only way to resume it.
- A call that matches the current state returns immediately without touching the world: re-disabling a disabled body, or re-enabling an enabled one, changes nothing, not even the `checksum`.
- Loads queued while paused are not lost. `applyForce`, `applyTorque` and a queued `setKinematicTarget` are retained and act on the first step after the body is resumed.
- Enabling wakes the body itself and every non-disabled joint partner. Disabling a support body wakes the sleepers resting on it; re-enabling it wakes sleepers that overlap the restored colliders.
- Disabling strips the stored reactions of every joint attached to the body, so `getJointReaction` reads zeros afterwards; the values are lost, not paused. The exported `changeBodyEnabled` has a `retainReaction` flag used by native replay to keep them.
- Shaft-style joints (planetary, clutch, torque converter, shaft engine, shaft gearbox) get their shaft state reset on every enable or disable of an attached body.
- Throws `TypeError: body enabled must be boolean` before any state is read when `enabled` is not a boolean, and `RangeError` for a stale handle or one from another world. Nothing is written when a check fails.
- Enabling the last disabled body, or removing it, deletes the world's `disabled` map entirely.
- Companions: `isBodyEnabled` reads the state; `sleepBody` parks a body that still participates in collision detection; `setColliderEnabled` hides one collider instead of the whole body; `removeBody` destroys instead of pauses.

### TypeScript signatures

```ts
function setBodyEnabled(world: World, body: BodyHandle, enabled: boolean): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addJoint, applyForce, checksum, createWorld, drainEvents, getCollider, getJointReaction, getPosition, getLinearVelocity, isBodyEnabled, isSleeping, pointQuery, raycast, removeBody, setBodyEnabled, setColliderEnabled, setKinematicTarget, setPosition, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Pause a falling body: steps leave its velocity untouched, and resuming lets gravity act again.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', position: [0, 5], linearVelocity: [3, 0] });
setBodyEnabled(world, body, false);
step(world, 0.5);
step(world, 0.5);
console.log(JSON.stringify([isBodyEnabled(world, body), getLinearVelocity(world, body)]));
setBodyEnabled(world, body, true);
step(world, 0.5);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[1]=**
```text
[false,[3,0]]
[3,-5]
```

Queries see a paused body's colliders the moment it is disabled, and again the moment it is enabled.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
const c = addCollider(world, wall, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const hit = () => raycast(world, [-2, 0], [1, 0]) !== undefined;
console.log(hit());
setBodyEnabled(world, wall, false);
console.log(JSON.stringify([hit(), getCollider(world, c) !== undefined]));
setBodyEnabled(world, wall, true);
console.log(hit());
```
**Out[2]=**
```text
true
[false,true]
true
```

### Scope

A kinematic-position body created paused queues its target and consumes it on the first step after resuming.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const platform = addBody(world, { type: 'kinematic-position', enabled: false });
setKinematicTarget(world, platform, [12, 2]);
step(world, 0.1);
console.log(JSON.stringify(getPosition(world, platform)));
setBodyEnabled(world, platform, true);
step(world, 0.1);
console.log(JSON.stringify(getPosition(world, platform)));
```
**Out[3]=**
```text
[0,0]
[12,2]
```

Calls matching the current state are exact no-ops: the checksum is unchanged and nothing is stored.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, enabled: false });
const b = addBody(world, { type: 'dynamic', mass: 1 });
const initial = checksum(world);
setBodyEnabled(world, b, true);
setBodyEnabled(world, a, false);
console.log(JSON.stringify([checksum(world) === initial, isBodyEnabled(world, a), isBodyEnabled(world, b)]));
setBodyEnabled(world, a, true);
console.log(JSON.stringify([world.bodies.disabled, isBodyEnabled(world, a)]));
```
**Out[4]=**
```text
[true,false,true]
[null,true]
```

### Properties and Relations

A force queued while paused is not consumed by paused steps; it acts on the first step after resuming.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, enabled: false });
applyForce(world, body, [4, 0]);
step(world, 0.5);
console.log(JSON.stringify([isBodyEnabled(world, body), getLinearVelocity(world, body)]));
setBodyEnabled(world, body, true);
step(world, 0.5);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[5]=**
```text
[false,[0,0]]
[1,0]
```

Disabling one partner of a motorised revolute joint clears the stored reaction to zeros.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const base = addBody(world, { type: 'static' });
const wheel = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const joint = addJoint(world, { type: 'revolute', bodyA: base, bodyB: wheel, anchorA: [0, 0], motorSpeed: 2, maxMotorTorque: 10 });
step(world, 0.01);
const before = getJointReaction(world, joint).torque[0] > 0;
setBodyEnabled(world, base, false);
const after = getJointReaction(world, joint).torque[0];
console.log(JSON.stringify([before, after]));
```
**Out[6]=**
```text
[true,0]
```

Dropping a paused support out of the scene closes its sensor pair and emits one sensorEnd event on the next step.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const base = addBody(world, { type: 'static' });
addCollider(world, base, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const probe = addBody(world, { type: 'dynamic', position: [0, 0.95] });
addCollider(world, probe, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
step(world, 0.01);
drainEvents(world);
setBodyEnabled(world, base, false);
step(world, 0.01);
console.log(JSON.stringify(drainEvents(world).map((e) => e.type)));
```
**Out[7]=**
```text
["sensorEnd"]
```

Disabling a support wakes the sleeper resting on it, and re-enabling it wakes the newly overlapping sleeper.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0, 1] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 1 / 120);
sleepBody(world, ball);
setBodyEnabled(world, ground, false);
console.log(isSleeping(world, ball));
step(world, 1 / 120);
sleepBody(world, ball);
setPosition(world, ground, [0, 0.1]);
setBodyEnabled(world, ground, true);
console.log(isSleeping(world, ball));
```
**Out[8]=**
```text
false
false
```

### Possible Issues

A non-boolean flag throws before state is read, and a removed body has a stale handle; removal also clears the disabled map.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, enabled: false });
try {
  setBodyEnabled(world, body, 1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
removeBody(world, body);
try {
  setBodyEnabled(world, body, true);
} catch (e) {
  console.log(e.name);
}
console.log(world.bodies.disabled);
```
**Out[9]=**
```text
TypeError: body enabled must be boolean
RangeError
undefined
```

setBodyEnabled hides every collider of the body at once; setColliderEnabled hides one collider at a time.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const c = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const hits = () => pointQuery(world, [0, 0]).length;
const before = hits();
setBodyEnabled(world, body, false);
const paused = hits();
setBodyEnabled(world, body, true);
const resumed = hits();
setColliderEnabled(world, c, false);
const hidden = hits();
setColliderEnabled(world, c, true);
const shown = hits();
console.log(JSON.stringify([before, paused, resumed, hidden, shown]));
```
**Out[10]=**
```text
[1,0,1,0,1]
```

## See Also

See [`isBodyEnabled`](isBodyEnabled.md) to read the state, [`sleepBody`](sleepBody.md) for the sleeping counterpoint, [`setColliderEnabled`](setColliderEnabled.md) for per-collider hiding, [`removeBody`](removeBody.md) for destroying a body, and [`applyForce`](applyForce.md) and [`getJointReaction`](getJointReaction.md) for the queued-load and reaction behaviours.

[`isBodyEnabled`](isBodyEnabled.md) · [`sleepBody`](sleepBody.md) · [`setColliderEnabled`](setColliderEnabled.md) · [`removeBody`](removeBody.md) · [`applyForce`](../dynamics/applyForce.md) · [`getJointReaction`](../joints/getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L171`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L171)

<!-- END GENERATED -->
