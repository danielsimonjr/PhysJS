[PhysJS Reference](../../index.md) / [Dynamics](index.md) / clearPersistentLoad

# clearPersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:100`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/persistent-loads.ts#L100)

**Usage**

```ts
clearPersistentLoad(world, body, component?, wake?)
```

`clearPersistentLoad(world, body, component?, wake?)` sets the held persistent load's `component` — `'force'`, `'torque'` or `'both'` by default — to zero, in newtons (N) and newton metres (N m) in the world frame, without consuming the one-step accumulators that `applyForce` and `applyTorque` fill.

## Import

```ts
import { clearPersistentLoad } from '@danielsimonjr/physjs';
```

## Details

- The persistent load is a world-frame force in N and torque in N m that `step` applies on every step until cleared or overwritten. `component` defaults to `'both'`; any other string throws `TypeError` ('invalid load component'), and the check runs before the dynamic-body check in `setPersistentLoad`.
- Internally the call reads the current components with `getPersistentLoad` and rewrites them through `setPersistentLoad`, keeping the retained component's value and zeroing the cleared one. If the net force and torque both end up zero, the stored entry is removed, so `snapshot` no longer carries load state for the body.
- Persistent loads are independent of the one-step accumulators: `clearPersistentLoad` does not consume or alter what `applyForce` and `applyTorque` staged for the next step.
- `wake` defaults to `true`, which wakes a sleeping body and restarts its sleep timer. `wake: false` clears the load and leaves the body asleep. A non-boolean `wake` throws `TypeError` ('wake must be boolean').
- The body must be dynamic while the retained write is made: after the body's type changes to static or kinematic its stored load is dropped, so a later `clearPersistentLoad` throws `RangeError` ('expected dynamic body'). A handle that no longer names a body throws from the slot lookup before the component is checked.
- Clearing a component the body does not hold is a no-op on the load (it stays zero) but still validates the arguments and honours `wake`.
- Related: `setPersistentLoad` replaces both components, `addPersistentLoad` sums into them, `getPersistentLoad` reads them.

### TypeScript signatures

```ts
function clearPersistentLoad(world: World, body: BodyHandle, component?: "force" | "torque" | "both", wake?: boolean): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyForce, applyTorque, clearPersistentLoad, createWorld, getAngularVelocity, getLinearVelocity, getPersistentLoad, isSleeping, removeBody, setBodyType, setPersistentLoad, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Clear the torque component: the (0, 4) N force survives and accelerates the 2 kg body to 1 m/s over 0.5 s, while the torque reads as zero.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
setPersistentLoad(world, body, { force: [0, 4], torque: [1] });
clearPersistentLoad(world, body, 'torque');
console.log(JSON.stringify(getPersistentLoad(world, body)));
step(world, 0.5);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[1]=**
```text
{"force":[0,4],"torque":[0]}
[0,1]
```

Clear both components: the held load reads as zeros and the body coasts with unchanged velocity.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, linearVelocity: [1, 0] });
setPersistentLoad(world, body, { force: [2, 0], torque: [1] });
clearPersistentLoad(world, body);
console.log(JSON.stringify(getPersistentLoad(world, body)));
step(world, 1);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[2]=**
```text
{"force":[0,0],"torque":[0]}
[1,0]
```

### Scope

The default component is 'both': clearing with and without the explicit argument leaves the same zeros.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, a, { force: [1, 0], torque: [1] });
setPersistentLoad(world, b, { force: [1, 0], torque: [1] });
clearPersistentLoad(world, a);
clearPersistentLoad(world, b, 'both');
console.log(JSON.stringify([getPersistentLoad(world, a), getPersistentLoad(world, b)]));
```
**Out[3]=**
```text
[{"force":[0,0],"torque":[0]},{"force":[0,0],"torque":[0]}]
```

In a 3-D world clearing 'torque' keeps the full 3-vector force: clearing the load on the body holding (1, 0, 0) N and (0, 2, -1) N m leaves (1, 0, 0) N held.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
setPersistentLoad(world, body, { force: [1, 0, 0], torque: [0, 2, -1] });
clearPersistentLoad(world, body, 'torque');
console.log(JSON.stringify(getPersistentLoad(world, body)));
```
**Out[4]=**
```text
{"force":[1,0,0],"torque":[0,0,0]}
```

### Properties and Relations

One-step accumulators survive the clear: with the persistent (0, 4) N force and 2 N m torque cleared, the staged applyForce of (0, 2) N on mass 2 gives v_y = 1 m/s and the staged applyTorque of 4 N m on inertia 2 gives omega = 2 rad/s after 1 s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [2] });
setPersistentLoad(world, body, { force: [0, 4], torque: [2] });
applyForce(world, body, [0, 2]);
applyTorque(world, body, [4]);
clearPersistentLoad(world, body, 'both');
step(world, 1);
console.log(JSON.stringify(getLinearVelocity(world, body)));
console.log(JSON.stringify(getAngularVelocity(world, body)));
```
**Out[5]=**
```text
[0,1]
[2]
```

The wake flag: clearing with the default wakes a sleeping body, while `wake: false` clears the load and leaves it asleep.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, a);
sleepBody(world, b);
setPersistentLoad(world, a, { force: [1, 0, 0] }, false);
setPersistentLoad(world, b, { force: [1, 0, 0] }, false);
clearPersistentLoad(world, a);
clearPersistentLoad(world, b, 'both', false);
console.log(JSON.stringify([isSleeping(world, a), isSleeping(world, b)]));
```
**Out[6]=**
```text
[false,true]
```

### Possible Issues

A `component` other than 'force', 'torque' or 'both' throws before anything is written, and a non-dynamic body throws on the retained write.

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
attempt(() => clearPersistentLoad(world, body, 'velocity'));
attempt(() => clearPersistentLoad(world, wall, 'both'));
```
**Out[7]=**
```text
TypeError: invalid load component
RangeError: expected dynamic body
```

Stale load state: the stored load is dropped when the body stops being dynamic, so a later clear throws, and a re-used body slot reads no leftover load.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [1, 0] });
setBodyType(world, body, 'static');
console.log(JSON.stringify(getPersistentLoad(world, body).force));
try {
  clearPersistentLoad(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
removeBody(world, body);
const next = addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify(getPersistentLoad(world, next).force));
```
**Out[8]=**
```text
[0,0]
RangeError: expected dynamic body
[0,0]
```

## See Also

See [`setPersistentLoad`](setPersistentLoad.md) to replace both components, [`addPersistentLoad`](addPersistentLoad.md) to sum into them, [`getPersistentLoad`](getPersistentLoad.md) to read them, and [`applyForce`](applyForce.md) for a one-step force that `step` consumes.

[`setPersistentLoad`](setPersistentLoad.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`getPersistentLoad`](getPersistentLoad.md) · [`applyForce`](applyForce.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L100`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/persistent-loads.ts#L100)

<!-- END GENERATED -->
