[PhysJS Reference](../../index.md) / [Dynamics](index.md) / addPersistentLoad

# addPersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:90`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/persistent-loads.ts#L90)

**Usage**

```ts
addPersistentLoad(world, body, load, wake?)
```

`addPersistentLoad(world, body, load, wake?)` sums a world-frame load — a force in newtons (N) and/or a torque in newton metres (N m) — into the load the body already holds, so it keeps acting on every `step` until cleared or overwritten.

## Import

```ts
import { addPersistentLoad } from '@danielsimonjr/physjs';
```

## Details

- The force is in N and the torque in N m, both in the world frame. In a 3-D world each is a 3-vector; in a 2-D world `force` is `[fx, fy]` and `torque` is the scalar `[tz]` about +z.
- With no load yet held this behaves like `setPersistentLoad`. With one held, each component sums into the stored value, so repeated calls accumulate: two calls of `force: [1, 0]` hold a net 2 N.
- Persistent loads are independent of gravity and of the one-step accumulators that `applyForce` and `applyTorque` fill: they are not consumed by `step` and stay until `setPersistentLoad` replaces them or `clearPersistentLoad` removes them.
- `load.point` is an optional application point in world coordinates. It adds the moment `r x F` about the current centre of mass, with `r = point - centre` and the cross product following the right-hand rule, evaluated once when the call is made — not re-evaluated as the body moves. `point` without `force` throws `TypeError`.
- `wake` defaults to `true`, which wakes a sleeping body and restarts its sleep timer. `wake: false` stores the load and leaves the body asleep; the load applies once the body is awake again.
- The body must be dynamic: a static or kinematic body throws `RangeError` ('expected dynamic body'). The whole load is validated before anything is stored or the body woken, so a failed call leaves the held load and sleep state untouched. A vector of the wrong length for the world's dimensionality throws `TypeError`, values must be finite, and the summed result must stay finite: summing past `Number.MAX_VALUE` throws `RangeError` ('persistent load overflow').
- A call whose net force and torque are both zero removes the stored entry, so cancelling a held load with an equal and opposite `addPersistentLoad` clears it.
- Read the held load with `getPersistentLoad`, replace both components with `setPersistentLoad`, and clear with `clearPersistentLoad`.

### TypeScript signatures

```ts
function addPersistentLoad(world: World, body: BodyHandle, load: PersistentLoad, wake?: boolean): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addPersistentLoad, createWorld, getLinearVelocity, getPersistentLoad, isSleeping, setPersistentLoad, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Hold a constant force: a 3 N x 4 N load on a 2 kg body for 0.5 s gives dv = F / m * dt.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
addPersistentLoad(world, body, { force: [3, 4] });
step(world, 0.5);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[1]=**
```text
[0.75,1]
```

A `point` offset from the centre of mass adds the moment r x F: r = (0, 1) m and F = (2, 0) N give a -2 N m moment about +z.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [1, 0], inertia: [2] });
addPersistentLoad(world, body, { force: [2, 0], point: [1, 1] });
console.log(JSON.stringify(getPersistentLoad(world, body)));
```
**Out[2]=**
```text
{"force":[2,0],"torque":[-2]}
```

### Scope

Calls accumulate: (1, 3) N plus (2, -1) N holds (3, 2) N, which accelerates the 2 kg body by (0.75, 0.5) m/s over 0.5 s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
addPersistentLoad(world, body, { force: [1, 3] });
addPersistentLoad(world, body, { force: [2, -1] });
console.log(JSON.stringify(getPersistentLoad(world, body).force));
step(world, 0.25);
step(world, 0.25);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[3]=**
```text
[3,2]
[0.75,0.5]
```

In a 3-D world torque is a 3-vector and calls sum componentwise: (1, 0.5, -2) N m plus (0.5, 0.5, 0) N m holds (1.5, 1, -2) N m.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [4, 4, 4] });
addPersistentLoad(world, body, { torque: [1, 0.5, -2] });
addPersistentLoad(world, body, { torque: [0.5, 0.5, 0] });
console.log(JSON.stringify(getPersistentLoad(world, body)));
```
**Out[4]=**
```text
{"force":[0,0,0],"torque":[1.5,1,-2]}
```

### Properties and Relations

addPersistentLoad sums into the held load, while setPersistentLoad replaces both components.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, a, { force: [1, 0] });
addPersistentLoad(world, a, { force: [1, 0] });
setPersistentLoad(world, b, { force: [1, 0] });
setPersistentLoad(world, b, { force: [1, 0] });
console.log(JSON.stringify([getPersistentLoad(world, a).force, getPersistentLoad(world, b).force]));
```
**Out[5]=**
```text
[[2,0],[1,0]]
```

The wake flag controls sleep: the default wakes a sleeping body, while `wake: false` stores the load and leaves it asleep.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, a);
sleepBody(world, b);
addPersistentLoad(world, a, { force: [1, 0, 0] }, false);
addPersistentLoad(world, b, { force: [1, 0, 0] });
console.log(JSON.stringify([isSleeping(world, a), isSleeping(world, b)]));
```
**Out[6]=**
```text
[true,false]
```

### Possible Issues

Only dynamic bodies accept a load, `point` requires a force, and summing past finite range overflows.

**In[7]:=**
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
attempt(() => addPersistentLoad(world, wall, { force: [1, 0] }));
attempt(() => addPersistentLoad(world, body, { point: [1, 1] }));
setPersistentLoad(world, body, { force: [Number.MAX_VALUE, 0] });
attempt(() => addPersistentLoad(world, body, { force: [Number.MAX_VALUE, 0] }));
```
**Out[7]=**
```text
RangeError: expected dynamic body
TypeError: point requires a force
RangeError: persistent load overflow
```

The whole load is validated before anything is written: a failing call stores nothing and does not wake a sleeping body.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
setPersistentLoad(world, body, { force: [1, 0] });
sleepBody(world, body);
try {
  addPersistentLoad(world, body, { force: [1, 2, 3] });
} catch (e) {
  console.log(e.name);
}
console.log(JSON.stringify([isSleeping(world, body), getPersistentLoad(world, body).force]));
```
**Out[8]=**
```text
TypeError
[true,[1,0]]
```

## See Also

See [`setPersistentLoad`](setPersistentLoad.md) to replace both components, [`getPersistentLoad`](getPersistentLoad.md) to read them, [`clearPersistentLoad`](clearPersistentLoad.md) to remove them, and [`applyForce`](applyForce.md) for a one-step force that `step` consumes.

[`setPersistentLoad`](setPersistentLoad.md) · [`getPersistentLoad`](getPersistentLoad.md) · [`clearPersistentLoad`](clearPersistentLoad.md) · [`applyForce`](applyForce.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L90`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/persistent-loads.ts#L90)

<!-- END GENERATED -->
