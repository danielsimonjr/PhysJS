[PhysJS Reference](../../index.md) / [Dynamics](index.md) / setPersistentLoad

# setPersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/persistent-loads.ts#L80)

**Usage**

```ts
setPersistentLoad(world, body, load, wake?)
```

`setPersistentLoad(world, body, load, wake?)` replaces the world-frame load a body holds across simulation steps — a force in newtons (N) and/or a torque in newton metres (N m) — with the given values, so it keeps acting on every `step` until cleared or overwritten.

## Import

```ts
import { setPersistentLoad } from '@danielsimonjr/physjs';
```

## Details

- The force is in N and the torque in N m, both in the world frame. In a 3-D world each is a 3-vector; in a 2-D world `force` is `[fx, fy]` and `torque` is the scalar `[tz]` about +z.
- Both components are replaced: a component missing from `load` becomes zero, so `setPersistentLoad(world, body, { force })` also resets the torque, and `setPersistentLoad(world, body, {})` removes the held load entirely.
- Persistent loads are independent of gravity and of the one-step accumulators that `applyForce` and `applyTorque` fill: they are not consumed by `step` and stay until replaced by `setPersistentLoad` or removed by `clearPersistentLoad`.
- `load.point` is an optional application point in world coordinates. It adds the moment `r x F` about the current centre of mass, with `r = point - centre` and the cross product following the right-hand rule, evaluated once when the call is made — not re-evaluated as the body moves. `point` without `force` throws `TypeError`.
- `wake` defaults to `true`, which wakes a sleeping body and restarts its sleep timer. `wake: false` stores the load and leaves the body asleep; the load applies once the body is awake again.
- The body must be dynamic: a static or kinematic body throws `RangeError` ('expected dynamic body'). The whole load is validated before anything is stored or the body woken, so a failed call leaves the held load and sleep state untouched. A vector of the wrong length for the world's dimensionality throws `TypeError`, and values must be finite.
- A call whose net force and torque are both zero removes the stored entry, so replacing a held load with an all-zero load clears it exactly like `clearPersistentLoad`.
- Read the held load with `getPersistentLoad` and sum into it with `addPersistentLoad` instead of replacing it.

### TypeScript signatures

```ts
function setPersistentLoad(world: World, body: BodyHandle, load: PersistentLoad, wake?: boolean): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addPersistentLoad, createWorld, getLinearVelocity, getPersistentLoad, isSleeping, setPersistentLoad, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Hold a constant force: a 2 N load on a 2 kg body for 0.5 s gives dv = F / m * dt.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
setPersistentLoad(world, body, { force: [2, 0] });
step(world, 0.5);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[1]=**
```text
[0.5,0]
```

A `point` offset from the centre of mass adds the moment r x F: r = (0, 1) m and F = (2, 0) N give a -2 N m moment about +z.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [1, 0], inertia: [2] });
setPersistentLoad(world, body, { force: [2, 0], point: [1, 1] });
console.log(JSON.stringify(getPersistentLoad(world, body)));
```
**Out[2]=**
```text
{"force":[2,0],"torque":[-2]}
```

### Scope

Missing components become zero: after setting only a torque, the force the body held is gone.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
setPersistentLoad(world, body, { force: [1, 0] });
setPersistentLoad(world, body, { torque: [2] });
console.log(JSON.stringify(getPersistentLoad(world, body)));
```
**Out[3]=**
```text
{"force":[0,0],"torque":[2]}
```

In a 3-D world both components are 3-vectors and set together in one call.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
setPersistentLoad(world, body, { force: [1, 2, 3], torque: [0.5, -1, 0] });
console.log(JSON.stringify(getPersistentLoad(world, body)));
```
**Out[4]=**
```text
{"force":[1,2,3],"torque":[0.5,-1,0]}
```

### Properties and Relations

addPersistentLoad sums into the held load, while setPersistentLoad replaces both components.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [1, 0] });
addPersistentLoad(world, body, { force: [1, 0] });
console.log(JSON.stringify(getPersistentLoad(world, body).force));
setPersistentLoad(world, body, { force: [3, 0] });
console.log(JSON.stringify(getPersistentLoad(world, body).force));
```
**Out[5]=**
```text
[2,0]
[3,0]
```

The wake flag controls sleep: the default wakes a sleeping body, while `wake: false` stores the load and leaves it asleep.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, a);
sleepBody(world, b);
setPersistentLoad(world, a, { force: [1, 0, 0] }, false);
setPersistentLoad(world, b, { force: [1, 0, 0] });
console.log(JSON.stringify([isSleeping(world, a), isSleeping(world, b)]));
```
**Out[6]=**
```text
[true,false]
```

An all-zero load removes the stored entry, so `setPersistentLoad(world, body, {})` matches `clearPersistentLoad` on a held 2 N load.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
setPersistentLoad(world, body, { force: [2, 0] });
setPersistentLoad(world, body, {});
console.log(JSON.stringify(getPersistentLoad(world, body)));
```
**Out[7]=**
```text
{"force":[0,0],"torque":[0]}
```

### Possible Issues

Only dynamic bodies accept a load, and `point` requires a force.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const wall = addBody(world, { type: 'static' });
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => setPersistentLoad(world, wall, { force: [1, 0] }));
attempt(() => setPersistentLoad(world, body, { point: [1, 1] }));
```
**Out[8]=**
```text
RangeError: expected dynamic body
TypeError: point requires a force
```

The whole load is validated before anything is written: a failing call stores nothing and does not wake a sleeping body.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
setPersistentLoad(world, body, { force: [1, 0] });
sleepBody(world, body);
try {
  setPersistentLoad(world, body, { force: [1, 0], torque: [1, 2] });
} catch (e) {
  console.log(e.name);
}
console.log(JSON.stringify([isSleeping(world, body), getPersistentLoad(world, body).force]));
```
**Out[9]=**
```text
TypeError
[true,[1,0]]
```

## See Also

See [`addPersistentLoad`](addPersistentLoad.md) to sum into the held load, [`getPersistentLoad`](getPersistentLoad.md) to read it, [`clearPersistentLoad`](clearPersistentLoad.md) to remove one or both components, and [`applyForce`](applyForce.md) for a one-step force that `step` consumes.

[`addPersistentLoad`](addPersistentLoad.md) · [`getPersistentLoad`](getPersistentLoad.md) · [`clearPersistentLoad`](clearPersistentLoad.md) · [`applyForce`](applyForce.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/persistent-loads.ts#L80)

<!-- END GENERATED -->
