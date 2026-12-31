[PhysJS Reference](../../index.md) / [World](index.md) / setKinematicTarget

# setKinematicTarget

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/targets.ts#L27)

**Usage**

```ts
setKinematicTarget(world, body, position, rotation?)
```

`setKinematicTarget(world, body, position, rotation?)` queues the pose a `kinematic-position` body must reach during the next step: during that step the body moves at the velocity that reaches the target exactly at the end, transferring contact momentum to touching bodies, then the pose snaps to the target and the velocity is zeroed.

## Import

```ts
import { setKinematicTarget } from '@danielsimonjr/physjs';
```

## Details

- `position` is the world-frame position of the body's solver frame (centre of mass), in metres: `[x, y, z]` in a 3-D world and `[x, y]` in a 2-D world. `rotation` is the world-frame orientation: a quaternion `[w, x, y, z]` in 3-D (normalized before storage) and an angle `[rad]` about +z in 2-D.
- Omitting `rotation` retains the body's current orientation: the target rotation is read from the live pose at call time. The target stays pending until the next `step` applies it; the last call for a body wins.
- During the next step the body is temporarily promoted to the `kinematic-velocity` type with linear velocity `(target - pose) / dt` and spin `2 / dt * quaternionLog(delta)`, where `delta` is the commanded orientation change. The contact solver sees those velocities, so momentum is transferred to touching dynamic bodies. At the end of the step the pose is set to the target exactly, both velocities are zeroed, the body returns to `kinematic-position`, and the pending target is cleared.
- Unlike [`setKinematicOriginTarget`](setKinematicOriginTarget.md), this function takes solver coordinates and carries no `angularStepLimit`: the spin is not capped, and no motion record is written, so [`getKinematicMotion`](getKinematicMotion.md) reads zeros for a body commanded this way. Use `setKinematicTarget` for snap commands, `setKinematicOriginTarget` when the command velocity must be readable.
- The pending target is expressed in solver coordinates, so with an automatic mass frame the authored origin lands offset from `position`. [`getNextBodyOriginPose`](getNextBodyOriginPose.md) converts it back to the authored frame; [`snapshot`](snapshot.md) / [`restore`](restore.md) carry pending targets.
- A disabled body keeps its pending target queued, applies nothing while disabled, and moves on the first step after it is re-enabled.
- Throws before recording anything: `RangeError: expected kinematic-position body` for static, dynamic and `kinematic-velocity` bodies, and `RangeError: body handle N is stale or not from this world` for stale or foreign handles. `TypeError` for a wrong-length `position` or `rotation` and `RangeError` naming `position[k]` / `rotation[k]` for a non-finite number.
- The velocity check happens at step time, not here: a target that makes `(target - pose) / dt` non-finite (for example a position near 1e308 with `dt` 0.1) throws `RangeError: kinematic target velocity overflow` from `step`, before any body moves.

### TypeScript signatures

```ts
function setKinematicTarget(world: World, body: BodyHandle, position: NumericInput, rotation?: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getNextBodyOriginPose, getLinearVelocity, getPosition, getRotation, restore, setBodyEnabled, setKinematicTarget, snapshot, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Command a 2-D platform to move to [5, 2] and turn 1 rad: at the end of the step the pose is exactly the target and the velocity is zeroed.

**In[1]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicTarget(world, body, [5, 2], [1]);
step(world, 0.1);
console.log(JSON.stringify({
  position: getPosition(world, body),
  rotation: getRotation(world, body).map(round),
  linearVelocity: getLinearVelocity(world, body)
}));
```
**Out[1]=**
```text
{"position":[5,2],"rotation":[1],"linearVelocity":[0,0]}
```

In a 3-D world the target rotation is a quaternion: move 2 m along y and turn 0.15 rad about x.

**In[2]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'sphere', radius: 0.5 } });
setKinematicTarget(world, body, [0, 2, 0], [Math.cos(0.15), 0, 0, Math.sin(0.15)]);
step(world, 0.5);
console.log(JSON.stringify({
  position: getPosition(world, body),
  rotation: getRotation(world, body).map(round)
}));
```
**Out[2]=**
```text
{"position":[0,2,0],"rotation":[0.988771078,0,0,0.149438132]}
```

### Scope

The target position refers to the solver's centre of mass, not the authored origin: with an automatic mass frame and a collider offset [1, 0], the target [3, 0] puts the authored origin at [2, 0].

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 }, offset: [1, 0] });
setKinematicTarget(world, body, [3, 0]);
console.log(JSON.stringify(getNextBodyOriginPose(world, body).position));
```
**Out[3]=**
```text
[2,0]
```

The command applies to kinematic-position bodies only; every other body type throws.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
try {
  setKinematicTarget(world, body, [2, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[4]=**
```text
RangeError: expected kinematic-position body
```

### Properties and Relations

The last call for a body wins, and the pending target is readable in authored coordinates through getNextBodyOriginPose before the step runs.

**In[5]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicTarget(world, body, [2, 0]);
setKinematicTarget(world, body, [4, 0], [0.5]);
const pending = getNextBodyOriginPose(world, body);
step(world, 0.1);
console.log(JSON.stringify({
  pending: { position: pending.position, rotation: pending.rotation.map(round) },
  position: getPosition(world, body),
  rotation: getRotation(world, body).map(round)
}));
```
**Out[5]=**
```text
{"pending":{"position":[4,0],"rotation":[0.5]},"position":[4,0],"rotation":[0.5]}
```

Omitting rotation retains the current orientation; only the position changes.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicTarget(world, body, [2, 0]);
step(world, 0.1);
console.log(JSON.stringify({ position: getPosition(world, body), rotation: getRotation(world, body) }));
```
**Out[6]=**
```text
{"position":[2,0],"rotation":[0]}
```

A pending target is part of the snapshot: restoring a snapshot taken after the command still moves the body; restoring the earlier one cancels it.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
const before = snapshot(world);
setKinematicTarget(world, body, [5, 2], [1]);
const after = snapshot(world);
restore(world, before);
step(world, 0.1);
const cancelled = getPosition(world, body);
restore(world, after);
step(world, 0.1);
const replayed = getPosition(world, body);
console.log(JSON.stringify({ cancelled, replayed }));
```
**Out[7]=**
```text
{"cancelled":[0,0],"replayed":[5,2]}
```

### Possible Issues

A disabled body keeps its pending target: it does not move while disabled and moves on the first step after it is re-enabled.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', enabled: false });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicTarget(world, body, [4, 0]);
step(world, 0.1);
const paused = getPosition(world, body);
setBodyEnabled(world, body, true);
step(world, 0.1);
const moved = getPosition(world, body);
console.log(JSON.stringify({ paused, moved }));
```
**Out[8]=**
```text
{"paused":[0,0],"moved":[4,0]}
```

The velocity check is at step time: a target whose required velocity overflows throws from step, not from this call.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicTarget(world, body, [1e308, 0]);
try {
  step(world, 0.1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: kinematic target velocity overflow
```

In a 2-D world the rotation is an angle about +z, not a quaternion: passing four components is a TypeError.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
try {
  setKinematicTarget(world, body, [2, 0], [1, 0, 0, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[10]=**
```text
TypeError: rotation must be an array of 1 numbers; got [1,0,0,0]
```

## See Also

See [`setKinematicOriginTarget`](setKinematicOriginTarget.md) for authored-coordinate commands with a readable motion record and spin limit, [`getNextBodyOriginPose`](getNextBodyOriginPose.md) for the pending target in authored coordinates, [`getKinematicMotion`](getKinematicMotion.md) for the command velocity of the origin command, and [`step`](step.md) for when the target is applied.

[`setKinematicOriginTarget`](setKinematicOriginTarget.md) · [`getNextBodyOriginPose`](getNextBodyOriginPose.md) · [`getKinematicMotion`](getKinematicMotion.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/targets.ts#L27)

<!-- END GENERATED -->
