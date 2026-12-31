[PhysJS Reference](../../index.md) / [World](index.md) / getKinematicMotion

# getKinematicMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:87`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/targets.ts#L87)

**Usage**

```ts
getKinematicMotion(world, body, point?)
```

`getKinematicMotion(world, body, point?)` reads the world-frame velocity a `kinematic-position` body had while applying its last kinematic-origin command: linear velocity in m/s, angular velocity in rad/s, and, when a world-frame `point` is given, the rigid-body velocity of that point.

## Import

```ts
import { getKinematicMotion } from '@danielsimonjr/physjs';
```

## Details

- The units are m/s for `linearVelocity` and `pointVelocity`, and rad/s for `angularVelocity`. All values are in world coordinates.
- In a 2-D world `angularVelocity` has one component, the z-axis rate `[wz]`. In a 3-D world it is the full axial vector `[wx, wy, wz]`.
- `pointVelocity` is present only when `point` is given. It is the rigid-body point velocity `linearVelocity + w x (point - c)`, where `c` is the body centre of mass after the step, so a point on the spin axis gains nothing from the spin.
- The read reports the last accepted kinematic-origin command: linear velocity `(target - pose) / dt` and spin `2 / dt * quaternionLog(delta)`, where `delta` is the commanded orientation change. `angularStepLimit` caps `|w|` at `angularStepLimit / dt` per step; the linear part has no limit. A command velocity that is not finite throws `RangeError: kinematic target velocity overflow` before the step runs.
- Ordinary solver velocities are zeroed at the end of the command step, so an enabled body with no accepted command reads `[0, ...]`. The motion record is deleted at the end of every step in which the body is enabled but commands no motion; a step in which the body is disabled leaves an existing record in place and does not apply its pending command. Moving the body out of and back into `kinematic-position` with `setBodyType` also clears the record.
- The returned arrays are fresh copies. Mutating them never writes the world.
- Throws `RangeError: expected kinematic-position body` for static, dynamic and `kinematic-velocity` bodies, and for stale or foreign handles.
- A plain pose command stored by `setKinematicTarget` carries no `angularStepLimit`, so it leaves no motion record and the read reports zeros. Use `setKinematicOriginTarget` when the motion must be readable afterwards.
- Related: `setKinematicOriginTarget` (the command that produces the motion), `getNextBodyOriginPose` (the pending command pose), `getBodyOriginPose` (the pose reached), `setKinematicTarget` (plain pose target), `step`.

### TypeScript signatures

```ts
function getKinematicMotion(world: World, body: BodyHandle, point?: NumericInput): { pointVelocity: number[]; linearVelocity: number[]; angularVelocity: number[]; }
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getBodyOriginPose, getKinematicMotion, setKinematicOriginTarget, setKinematicTarget, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Drive a 2-D platform 2 m along x and command a 1.5 rad turn: the read reports the command velocities, with the spin clamped to 0.4 rad over 0.5 s = 0.8 rad/s.

**In[1]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicOriginTarget(world, body, { position: [2, 0], rotation: [-1.5], angularStepLimit: 0.4 });
step(world, 0.5);
const motion = getKinematicMotion(world, body);
console.log(JSON.stringify({
  linearVelocity: motion.linearVelocity.map(round),
  angularVelocity: motion.angularVelocity.map(round)
}));
```
**Out[1]=**
```text
{"linearVelocity":[4,0],"angularVelocity":[-0.8]}
```

In a 3-D world the spin is a full axial vector and a world-frame point query adds the rigid-body spin term about the centre of mass.

**In[2]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'sphere', radius: 0.5 } });
setKinematicOriginTarget(world, body, { position: [0, 2, 0], rotation: [Math.cos(0.15), 0, 0, Math.sin(0.15)] });
step(world, 0.5);
const motion = getKinematicMotion(world, body, [1, 0, 0]);
console.log(JSON.stringify({
  linearVelocity: motion.linearVelocity.map(round),
  angularVelocity: motion.angularVelocity.map(round),
  pointVelocity: motion.pointVelocity.map(round)
}));
```
**Out[2]=**
```text
{"linearVelocity":[0,4,0],"angularVelocity":[0,0,0.6],"pointVelocity":[1.2,4.6,0]}
```

### Scope

A platform with no accepted command reads still: the ordinary solver velocities are zeroed at the endpoint.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
console.log(JSON.stringify(getKinematicMotion(world, body)));
```
**Out[3]=**
```text
{"linearVelocity":[0,0],"angularVelocity":[0]}
```

The read applies to kinematic-position bodies only; every other body type throws.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
try {
  getKinematicMotion(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[4]=**
```text
RangeError: expected kinematic-position body
```

### Properties and Relations

The motion belongs to one step: a second step with no new command reads zeros.

**In[5]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicOriginTarget(world, body, { position: [2, 0], rotation: [-1.5], angularStepLimit: 0.4 });
step(world, 0.5);
const during = getKinematicMotion(world, body);
step(world, 0.5);
console.log(JSON.stringify({
  during: { linearVelocity: during.linearVelocity.map(round), angularVelocity: during.angularVelocity.map(round) },
  after: getKinematicMotion(world, body)
}));
```
**Out[5]=**
```text
{"during":{"linearVelocity":[4,0],"angularVelocity":[-0.8]},"after":{"linearVelocity":[0,0],"angularVelocity":[0]}}
```

The returned arrays are fresh copies, so editing a result never writes the world.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicOriginTarget(world, body, { position: [2, 0], rotation: [-1.5], angularStepLimit: 0.4 });
step(world, 0.5);
const motion = getKinematicMotion(world, body);
motion.linearVelocity[0] = 123;
console.log(JSON.stringify({ returned: motion.linearVelocity, stored: getKinematicMotion(world, body).linearVelocity }));
```
**Out[6]=**
```text
{"returned":[123,0],"stored":[4,0]}
```

### Possible Issues

The default angularStepLimit of pi / 4 caps the reported spin below the commanded rate, even though the orientation snaps to the target at the end of the step.

**In[7]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicOriginTarget(world, body, { rotation: [1] });
step(world, 0.5);
const motion = getKinematicMotion(world, body);
console.log(JSON.stringify({
  angularVelocity: motion.angularVelocity.map(round),
  rotation: getBodyOriginPose(world, body).rotation.map(round)
}));
```
**Out[7]=**
```text
{"angularVelocity":[1.570796327],"rotation":[1]}
```

A plain pose command from setKinematicTarget moves the body but leaves no motion record, so the read reports zeros.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicTarget(world, body, [2, 0]);
step(world, 0.5);
console.log(JSON.stringify({ motion: getKinematicMotion(world, body), origin: getBodyOriginPose(world, body).position }));
```
**Out[8]=**
```text
{"motion":{"linearVelocity":[0,0],"angularVelocity":[0]},"origin":[2,0]}
```

## See Also

See [`setKinematicOriginTarget`](setKinematicOriginTarget.md) for the command that produces the motion, [`getNextBodyOriginPose`](getNextBodyOriginPose.md) for the pending command pose, [`getBodyOriginPose`](getBodyOriginPose.md) for the pose reached, [`setKinematicTarget`](setKinematicTarget.md) for a plain pose target, and [`step`](step.md) for when the motion applies.

[`setKinematicOriginTarget`](setKinematicOriginTarget.md) · [`getNextBodyOriginPose`](getNextBodyOriginPose.md) · [`getBodyOriginPose`](getBodyOriginPose.md) · [`setKinematicTarget`](setKinematicTarget.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L87`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/targets.ts#L87)

<!-- END GENERATED -->
