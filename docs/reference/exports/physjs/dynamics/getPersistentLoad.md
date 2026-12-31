[PhysJS Reference](../../index.md) / [Dynamics](index.md) / getPersistentLoad

# getPersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:33`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/persistent-loads.ts#L33)

**Usage**

```ts
getPersistentLoad(world, body)
```

`getPersistentLoad(world, body)` reads the persistent load a body holds — the world-frame force in newtons (N) and torque in newton metres (N m) that act on every `step` — as `{ force, torque }` copies, excluding gravity and one-step loads.

## Import

```ts
import { getPersistentLoad } from '@danielsimonjr/physjs';
```

## Details

- The force is in N and the torque in N m, both in the world frame. In a 3-D world each is a 3-vector; in a 2-D world `force` is `[fx, fy]` and `torque` is the scalar `[tz]` about +z, matching the shape `setPersistentLoad` and `addPersistentLoad` accept.
- The result holds freshly allocated copies of the stored components, so mutating the returned arrays leaves the held load untouched; integration keeps using the stored values.
- With no load held the result is the zero vectors of the right shape — `force` with `world.dims` components and torque `[0]` in 2-D or `[0, 0, 0]` in 3-D. Writers delete the stored entry when both components are zero, so a body after `clearPersistentLoad` also reads as zeros.
- Only the persistent components are reported: gravity and the one-step accumulators filled by `applyForce` and `applyTorque` (and consumed by `step`) never appear in the result.
- The read is read-only: any live body works, including static, kinematic (always zeros) and sleeping bodies (a held load still applies once the body is awake). Unlike its writers, no dynamic-body check runs.
- The body is resolved with `requireSlot`, so a removed, stale or foreign handle throws `RangeError: body handle N is stale or not from this world`; for a live handle the return value is always a non-empty `{ force, torque }` record.
- The held load survives `step`, `snapshot`/`restore` checkpoints and scenario serialization (`loadScenario`, `serializeScenario`, `restoreScenario`), which store and replay the per-body persistent-load entries.

### TypeScript signatures

```ts
function getPersistentLoad(world: World, body: BodyHandle): { force: number[]; torque: number[]; }
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyForce, clearPersistentLoad, createWorld, getLinearVelocity, getPersistentLoad, isSleeping, removeBody, setPersistentLoad, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read back the held load: a (3, 4) N load on a 2 kg body survives the step and gives dv = F / m * dt.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
setPersistentLoad(world, body, { force: [3, 4] });
step(world, 0.25);
console.log(JSON.stringify([getPersistentLoad(world, body).force, getLinearVelocity(world, body)]));
```
**Out[1]=**
```text
[[3,4],[0.375,0.5]]
```

A body with no held load reads as the zero vectors of the right shape; in 2-D the torque is the scalar z component.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
console.log(JSON.stringify(getPersistentLoad(world, body)));
```
**Out[2]=**
```text
{"force":[0,0],"torque":[0]}
```

### Scope

In a 3-D world both components are 3-vectors, and the held force still drives the body one or more steps later.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [4, 4, 4] });
setPersistentLoad(world, body, { force: [2, 0, 0], torque: [0, 2, -1] });
step(world, 0.5);
console.log(JSON.stringify(getPersistentLoad(world, body)));
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[3]=**
```text
{"force":[2,0,0],"torque":[0,2,-1]}
[0.5,0,0]
```

The result is a copy: mutating the returned force leaves the held load and the motion unchanged.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
setPersistentLoad(world, body, { force: [3, 4] });
const load = getPersistentLoad(world, body);
load.force[1] = 100;
step(world, 0.5);
console.log(JSON.stringify([getPersistentLoad(world, body).force, getLinearVelocity(world, body)]));
```
**Out[4]=**
```text
[[3,4],[0.75,1]]
```

### Properties and Relations

The read shows only the held load, never gravity or a one-step force from applyForce that step consumes.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 4] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
setPersistentLoad(world, body, { force: [1, 0] });
applyForce(world, body, [0, 8]);
console.log(JSON.stringify(getPersistentLoad(world, body).force));
step(world, 1);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[5]=**
```text
[1,0]
[0.5,8]
```

A load stored with `wake: false` holds while the body sleeps: the read reports it, and the body stays asleep.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
setPersistentLoad(world, body, { force: [1, 0, 0] }, false);
step(world, 0.5);
console.log(JSON.stringify([isSleeping(world, body), getLinearVelocity(world, body), getPersistentLoad(world, body).force]));
```
**Out[6]=**
```text
[true,[0,0,0],[1,0,0]]
```

### Possible Issues

A removed or foreign body handle throws; the message names the handle.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  getPersistentLoad(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  getPersistentLoad(world, 123456);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: body handle 0 is stale or not from this world
RangeError: body handle 123456 is stale or not from this world
```

Reading is read-only, so it reports zeros for a static body where the writers throw `RangeError` ('expected dynamic body').

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
console.log(JSON.stringify(getPersistentLoad(world, wall)));
try {
  setPersistentLoad(world, wall, { force: [1, 0] });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
{"force":[0,0],"torque":[0]}
RangeError: expected dynamic body
```

## See Also

See [`setPersistentLoad`](setPersistentLoad.md) to replace both components, [`addPersistentLoad`](addPersistentLoad.md) to sum into them, [`clearPersistentLoad`](clearPersistentLoad.md) to remove them, and [`applyForce`](applyForce.md) for a one-step force that `step` consumes.

[`setPersistentLoad`](setPersistentLoad.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`clearPersistentLoad`](clearPersistentLoad.md) · [`applyForce`](applyForce.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L33`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/persistent-loads.ts#L33)

<!-- END GENERATED -->
