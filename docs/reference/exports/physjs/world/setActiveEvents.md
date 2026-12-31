[PhysJS Reference](../../index.md) / [World](index.md) / setActiveEvents

# setActiveEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:906`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L906)

**Usage**

```ts
setActiveEvents(world, handle, mask)
```

`setActiveEvents(world, handle, mask)` replaces the collision and force event subscriptions of one collider with a mask from `ActiveEvents`, and `mask: undefined` deletes the stored mask again so the legacy reporting rule applies.

## Import

```ts
import { setActiveEvents } from '@danielsimonjr/physjs';
```

## Details

- Masks use the Rapier event encoding: `ActiveEvents` holds `NONE` 0, `COLLISION_EVENTS` 1, `CONTACT_FORCE_EVENTS` 2 and `ALL` 3. Values combine with bitwise OR.
- The subscription gate is per pair, and either endpoint can request the report. When neither collider of a pair stores a mask, every begin/end transition reports for that pair (the legacy rule). When any endpoint stores a mask, transitions report only when the bitwise OR of the two masks includes `COLLISION_EVENTS`; an unmasked endpoint contributes 0, so one explicit `NONE` silences the pair until another endpoint subscribes.
- Force reports read the same way. A collider without a mask contributes its `contactForceThreshold` (`Infinity` by default). A collider with a mask contributes its threshold only when the mask includes `CONTACT_FORCE_EVENTS`; without the bit it contributes `Infinity`, and with the bit but no threshold it contributes `0`, so every touching step reports `contactForce` while the pair force stays above 0. The pair reports when the combined force exceeds the smaller contributed threshold.
- `hit` is independent of the mask: only `hitSpeedThreshold` enables it, so a subscription without `CONTACT_FORCE_EVENTS` still leaves `hit` reports in place where a threshold was set.
- Validation happens before any state changes: `mask` must be an integer, at least 0, at most 3 (`ALL`), with no bit set outside `ALL`. Rejected values raise `RangeError: activeEvents contains an invalid mask`; verified rejections include 4 (a bit outside the encoding), -1, 0.5 and NaN. The stored mask is unchanged after a rejected call. A call whose value equals the stored mask returns without touching state.
- `mask: undefined` deletes the stored field and returns every pair of the collider to the legacy rule. The handle is checked first: a handle that is not live raises `RangeError: collider handle <h> is not live in this world`, and the packed child collider inside a voxel grid raises `RangeError: edit the parent voxel grid instead of its packed collider`; route voxel edits through `setVoxelGridSettings`.
- Unlike `setActiveCollisionTypes` and `setActiveHooks`, the call wakes no body and retires no contact caches: existing contacts, sleep states and solver caches survive, and the change applies on the next detection step. A pair that began while the subscriptions kept it silent records that silence, so subscribing mid-overlap does not replay its begin. A pair that is still touching reports its end transition under the current flags after a later separation; a pair whose partner is disabled or removed reports an end only when the pair had announced before.
- Read the stored mask back with `getCollider`; it is `undefined` when no explicit mask is stored. The field survives `snapshot`/`restore` and JSON or YAML scenario round trips. `addCollider` accepts the same `activeEvents` field in its descriptor, and `setColliderEventThresholds` edits the thresholds without touching the flag bits.

### TypeScript signatures

```ts
function setActiveEvents(world: World, handle: ColliderHandle, mask: number | undefined): void
```

## Examples

Additional imports for these examples

```ts
import { ActiveEvents, addBody, addCollider, addVoxelGrid, createWorld, drainEvents, getCollider, getVoxelColliders, isSleeping, removeCollider, restore, setPosition, setActiveEvents, setVoxelGridSettings, sleepBody, snapshot, step } from '@danielsimonjr/physjs';
```

### Basic Examples

An overlapping pair with explicit `NONE` masks on both endpoints reports nothing; the subscription reaches the next end transition, and a fresh touch reports the begin.

**In[1]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(w, { type: 'dynamic' });
const cb = addCollider(w, ball, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  friction: 0,
  activeEvents: ActiveEvents.NONE,
});
const wall = addBody(w, { type: 'static', position: [0.8, 0] });
const cw = addCollider(w, wall, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  friction: 0,
  activeEvents: ActiveEvents.NONE,
});
const tick = () => {
  step(w, 0.01);
  return drainEvents(w).map((e) => e.type);
};
const setup = tick();
setActiveEvents(w, cw, ActiveEvents.COLLISION_EVENTS);
const continued = tick();
setPosition(w, ball, [-2, 0]);
const separated = tick();
setPosition(w, ball, [0, 0]);
const retouched = tick();
console.log(JSON.stringify([setup, continued, separated, retouched]));
```
**Out[1]=**
```text
[[],[],["contactEnd"],["contactBegin"]]
```

A fresh collider stores no mask; `setActiveEvents` replaces it later and `undefined` removes it again.

**In[2]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(w, { type: 'dynamic' });
const cb = addCollider(w, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(getCollider(w, cb).activeEvents);
setActiveEvents(w, cb, ActiveEvents.CONTACT_FORCE_EVENTS);
console.log(getCollider(w, cb).activeEvents);
setActiveEvents(w, cb, ActiveEvents.NONE);
console.log(getCollider(w, cb).activeEvents);
setActiveEvents(w, cb, undefined);
console.log(getCollider(w, cb).activeEvents);
```
**Out[2]=**
```text
undefined
2
0
undefined
```

### Scope

Three pairs touch in one step: the unmasked pair reports, the pair with one explicit `NONE` stays silent, and the pair with `NONE` on both endpoints stays silent.

**In[3]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const pair = (y, maskA, maskB) => {
  const a = addBody(w, { type: 'dynamic', position: [-0.4, y] });
  addCollider(w, a, {
    shape: { type: 'circle', radius: 0.5 },
    density: 1,
    friction: 0,
    ...(maskA !== null && { activeEvents: maskA }),
  });
  const b = addBody(w, { type: 'static', position: [0.4, y] });
  addCollider(w, b, {
    shape: { type: 'circle', radius: 0.5 },
    density: 1,
    friction: 0,
    ...(maskB !== null && { activeEvents: maskB }),
  });
};
pair(0, null, null);
pair(4, ActiveEvents.NONE, null);
pair(8, ActiveEvents.NONE, ActiveEvents.NONE);
step(w, 0.01);
console.log(JSON.stringify(drainEvents(w).map((e) => e.bodyA)));
```
**Out[3]=**
```text
[0]
```

The mask decides which report kinds follow: an unmasked pair queues only the legacy begin, while a collider subscribed with `CONTACT_FORCE_EVENTS` turns transitions off and turns contact-force reports on.

**In[4]:=**
```ts
const impact = (mask) => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const a = addBody(w, { type: 'dynamic', position: [-0.4, 0], linearVelocity: [2, 0] });
  addCollider(w, a, {
    shape: { type: 'circle', radius: 0.5 },
    density: 1,
    friction: 0,
    restitution: 0.75,
    ...(mask !== null && { activeEvents: mask }),
  });
  const b = addBody(w, { type: 'dynamic', position: [0.4, 0], linearVelocity: [-2, 0] });
  addCollider(w, b, {
    shape: { type: 'circle', radius: 0.5 },
    density: 1,
    friction: 0,
    restitution: 0.75,
  });
  step(w, 1 / 120);
  return drainEvents(w).map((e) => e.type);
};
console.log(JSON.stringify([impact(null), impact(ActiveEvents.CONTACT_FORCE_EVENTS)]));
```
**Out[4]=**
```text
[["contactBegin"],["contactForce"]]
```

### Properties and Relations

The mask is part of the state that `snapshot` captures, so `restore` removes the stored mask again.

**In[5]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(w, { type: 'dynamic' });
const cb = addCollider(w, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const saved = snapshot(w);
setActiveEvents(w, cb, ActiveEvents.ALL);
console.log(getCollider(w, cb).activeEvents);
restore(w, saved);
console.log(getCollider(w, cb).activeEvents);
```
**Out[5]=**
```text
3
undefined
```

The call wakes no body and retires no contact caches: the sleeping partner stays asleep and the solver caches keep their one contact entry.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0], solver: { recycleContacts: true } });
const ball = addBody(w, { type: 'dynamic' });
addCollider(w, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const wall = addBody(w, { type: 'static', position: [0.8, 0] });
const cw = addCollider(w, wall, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(w, 0.01);
sleepBody(w, ball);
const before = [isSleeping(w, ball), w.solver.cache.size, w.solver.manifolds?.size];
setActiveEvents(w, cw, ActiveEvents.COLLISION_EVENTS);
const after = [isSleeping(w, ball), w.solver.cache.size, w.solver.manifolds?.size];
console.log(JSON.stringify([before, after]));
```
**Out[6]=**
```text
[[true,1,1],[true,1,1]]
```

### Possible Issues

Every value outside the four-value encoding raises the same `RangeError` and leaves the stored mask unchanged.

**In[7]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(w, { type: 'dynamic' });
const cb = addCollider(w, ball, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  activeEvents: ActiveEvents.COLLISION_EVENTS,
});
for (const mask of [4, -1, 0.5, NaN]) {
  try {
    setActiveEvents(w, cb, mask);
    console.log('accepted ' + mask);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
console.log(getCollider(w, cb).activeEvents);
```
**Out[7]=**
```text
RangeError: activeEvents contains an invalid mask
RangeError: activeEvents contains an invalid mask
RangeError: activeEvents contains an invalid mask
RangeError: activeEvents contains an invalid mask
1
```

The handle is checked before the mask, so a removed collider raises `RangeError` even though the value itself is valid. The collider handle counts slots shared with bodies, so the first collider in a fresh world is handle 1.

**In[8]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(w, { type: 'dynamic' });
const cb = addCollider(w, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
removeCollider(w, cb);
try {
  setActiveEvents(w, cb, ActiveEvents.COLLISION_EVENTS);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: collider handle 1 is not live in this world
```

The packed child collider inside a voxel grid rejects the edit; route it through `setVoxelGridSettings` on the parent grid.

**In[9]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'static' });
const grid = addVoxelGrid(w, body, [[0, 0]], [1, 1], {
  activeEvents: ActiveEvents.COLLISION_EVENTS,
});
const packed = getVoxelColliders(w, grid)[0];
try {
  setActiveEvents(w, packed, ActiveEvents.NONE);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: edit the parent voxel grid instead of its packed collider
```

## See Also

See [`getCollider`](getCollider.md) to read the stored mask back, [`setActiveCollisionTypes`](setActiveCollisionTypes.md) and [`setActiveHooks`](setActiveHooks.md) for the pair masks that wake on edit, [`drainEvents`](drainEvents.md) for the queue the transitions and force reports land in, and [`setVoxelGridSettings`](setVoxelGridSettings.md) for the parent-level edit route.

[`getCollider`](getCollider.md) · [`setActiveCollisionTypes`](setActiveCollisionTypes.md) · [`setActiveHooks`](setActiveHooks.md) · [`drainEvents`](drainEvents.md) · [`setVoxelGridSettings`](setVoxelGridSettings.md) · [`setColliderEventThresholds`](setColliderEventThresholds.md) · [`addCollider`](addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L906`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L906)

<!-- END GENERATED -->
