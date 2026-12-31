[PhysJS Reference](../../index.md) / [World](index.md) / getNextBodyOriginPose

# getNextBodyOriginPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/targets.ts#L55)

**Usage**

```ts
getNextBodyOriginPose(world, body)
```

`getNextBodyOriginPose(world, body)` returns the world pose the authored origin frame of a `kinematic-position` body will have at the end of the step - the queued kinematic target converted back to author coordinates - or, when no target is queued, the body's current authored pose as `getBodyOriginPose` reports it.

## Import

```ts
import { getNextBodyOriginPose } from '@danielsimonjr/physjs';
```

## Details

- The call accepts only a `kinematic-position` body. A `static`, `dynamic` or `kinematic-velocity` body throws `RangeError: expected kinematic-position body`. The handle is resolved through `requireSlot` before the type check, so a removed or foreign handle throws `RangeError: body handle <n> is stale or not from this world`.
- The return is `{ position, rotation }` in world (author) coordinates: `position` in m, `[x, y]` in a 2D world or `[x, y, z]` in 3D; `rotation` one angle in radians about +z, wrapped to (-pi, pi], in 2D, or a `[w, x, y, z]` unit quaternion in 3D.
- With no entry in the world's target map the call returns exactly `getBodyOriginPose`: the current authored pose recovered from the solver pose and the recorded mass frame, or the solver pose itself when the body has no frame.
- With a queued target the call converts the solver-frame target back to author coordinates without any mutation: the returned rotation is the target rotation composed with the inverse of the recorded mass-frame rotation, and the returned position is the target position minus that rotation applied to the frame position. A `setKinematicOriginTarget` edit therefore reads back the authored values it was given, while a solver-frame `setKinematicTarget` position reads back offset by the centre-of-mass arm measured in the rotated frame.
- A `setKinematicOriginTarget` edit that gives only one component MERGES with the queued entry: the given `position` or `rotation` replaces that queued component and the other keeps its previously queued (or current) value. A rotation-only edit therefore reads back with the position queued earlier, and vice versa.
- The preview does not consume the target: repeated calls return the same pose, and only a step applies the target (its finalization clears the queue entry), after which the call falls back to the new current pose.
- A queued target is retained while the body is paused with `setBodyEnabled(world, body, false)` (disabled bodies' targets are skipped by every step and kept queued) and survives recentering edits such as `setColliderPoses` that move the centre of mass under a pending command. A `kinematicTarget` on a `loadScenario` asset or instance queues through the same path.
- Pure inspection: the call writes no field, wakes no body and leaves a `checksum` comparison unchanged; the returned arrays are fresh copies, so writing into them does not affect the world.
- Related: `setKinematicOriginTarget` edits the queued pose in author coordinates, `setKinematicTarget` queues it in solver coordinates, `getKinematicMotion` reads the velocity of the last accepted command, `getBodyOriginPose` reads the current authored pose, and `step` drains the queue.

### TypeScript signatures

```ts
function getNextBodyOriginPose(world: World, body: BodyHandle): { position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, createWorld, getBodyOriginPose, getNextBodyOriginPose, getPosition, removeBody, setKinematicOriginTarget, setKinematicTarget, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Query the pose a queued origin command will leave the body at, before any step. The [1, 0] centre-of-mass arm swings with the quarter turn, so the queued solver target [4, 1] reads back as the authored pose [3, 0]. Arrays round to 1e-6.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 }, offset: [1, 0] });
setKinematicOriginTarget(world, body, { position: [3, 0], rotation: [Math.PI / 2] });
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const pending = getNextBodyOriginPose(world, body);
console.log(
  JSON.stringify({
    currentOrigin: r(getBodyOriginPose(world, body).position),
    currentCom: r(getPosition(world, body)),
    pending: r(pending.position),
    pendingRotation: r(pending.rotation),
  })
);
```
**Out[1]=**
```text
{"currentOrigin":[0,0],"currentCom":[1,0],"pending":[3,0],"pendingRotation":[1.570796]}
```

In a 3D world with no mass frame the pending pose is the queued target itself: `[x, y, z]` plus the queued `[w, x, y, z]` quaternion. Arrays round to 1e-6.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'kinematic-position', position: [1, 2, 0] });
setKinematicOriginTarget(world, body, {
  position: [4, 2, 1],
  rotation: [Math.cos(0.25), 0, 0, Math.sin(0.25)],
});
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const pending = getNextBodyOriginPose(world, body);
console.log(JSON.stringify({ current: r(getBodyOriginPose(world, body).position), pending: r(pending.position), rotation: r(pending.rotation) }));
```
**Out[2]=**
```text
{"current":[1,2,0],"pending":[4,2,1],"rotation":[0.968912,0,0,0.247404]}
```

### Scope

A partial edit merges with the queued entry: a position-only edit queues [1, 2], then a rotation-only edit replaces only the rotation, so the second read keeps the queued position [1, 2]. Arrays round to 1e-6.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
setKinematicOriginTarget(world, body, { position: [1, 2] });
const first = getNextBodyOriginPose(world, body);
setKinematicOriginTarget(world, body, { rotation: [0.25] });
const second = getNextBodyOriginPose(world, body);
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const s = (p) => ({ position: r(p.position), rotation: r(p.rotation) });
console.log(JSON.stringify({ first: s(first), second: s(second) }));
```
**Out[3]=**
```text
{"first":{"position":[1,2],"rotation":[0]},"second":{"position":[1,2],"rotation":[0.25]}}
```

One step consumes the queue: after `step` the call falls back to the new current pose, which equals the previously pending [3, 0]. Arrays round to 1e-6.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 }, offset: [1, 0] });
setKinematicOriginTarget(world, body, { position: [3, 0] });
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const read = () => ({ origin: r(getBodyOriginPose(world, body).position), pending: r(getNextBodyOriginPose(world, body).position), com: r(getPosition(world, body)) });
const before = read();
step(world, 0.5);
const after = read();
console.log(JSON.stringify({ before, after }));
```
**Out[4]=**
```text
{"before":{"origin":[0,0],"pending":[3,0],"com":[1,0]},"after":{"origin":[3,0],"pending":[3,0],"com":[4,0]}}
```

### Properties and Relations

A solver-frame `setKinematicTarget` to [3, 0] reads back as [2, 0] in author coordinates: the pending conversion undoes the [1, 0] centre-of-mass arm. Arrays round to 1e-6.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 }, offset: [1, 0] });
setKinematicTarget(world, body, [3, 0]);
const r = (a) => a.map((x) => Number(x.toFixed(6)));
console.log(JSON.stringify({ com: r(getPosition(world, body)), pending: r(getNextBodyOriginPose(world, body).position) }));
```
**Out[5]=**
```text
{"com":[1,0],"pending":[2,0]}
```

With no target queued the call has no view of its own: it matches `getBodyOriginPose` exactly and changes nothing in the world.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { density: 1, shape: { type: 'sphere', radius: 0.5 }, offset: [0.5, 0.5, 0] });
const before = checksum(world);
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const pending = getNextBodyOriginPose(world, body);
const same = JSON.stringify(r(pending.position)) === JSON.stringify(r(getBodyOriginPose(world, body).position))
  && JSON.stringify(r(pending.rotation)) === JSON.stringify(r(getBodyOriginPose(world, body).rotation));
console.log(JSON.stringify({ matchesBodyOriginPose: same, worldUnchanged: checksum(world) === before }));
```
**Out[6]=**
```text
{"matchesBodyOriginPose":true,"worldUnchanged":true}
```

### Possible Issues

Only a kinematic-position body has an origin target: dynamic and kinematic-velocity bodies throw instead.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const dynamic = addBody(world, { type: 'dynamic' });
try {
  getNextBodyOriginPose(world, dynamic);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
const velocity = addBody(world, { type: 'kinematic-velocity' });
try {
  getNextBodyOriginPose(world, velocity);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: expected kinematic-position body
RangeError: expected kinematic-position body
```

The handle is verified before the type check, so a removed body throws the stale-handle error of `requireSlot`.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
removeBody(world, body);
try {
  getNextBodyOriginPose(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`setKinematicOriginTarget`](setKinematicOriginTarget.md) for the authoring edit that queues the pose this call previews, [`setKinematicTarget`](setKinematicTarget.md) for the solver-frame variant, [`getBodyOriginPose`](getBodyOriginPose.md) for the current authored pose, [`getKinematicMotion`](getKinematicMotion.md) for the commanded velocities, and [`step`](step.md) for when the queue drains.

[`setKinematicOriginTarget`](setKinematicOriginTarget.md) · [`setKinematicTarget`](setKinematicTarget.md) · [`getBodyOriginPose`](getBodyOriginPose.md) · [`getKinematicMotion`](getKinematicMotion.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/targets.ts#L55)

<!-- END GENERATED -->
