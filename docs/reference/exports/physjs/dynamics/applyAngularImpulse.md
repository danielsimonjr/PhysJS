[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyAngularImpulse

# applyAngularImpulse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:100`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L100)

**Usage**

```ts
applyAngularImpulse(world, body, value)
```

`applyAngularImpulse(world, body, value)` adds an angular impulse to the dynamic body that `body` names and changes its angular velocity immediately at the call, by `v_w = R I^-1 R^T value`, without waiting for `step`.

## Import

```ts
import { applyAngularImpulse } from '@danielsimonjr/physjs';
```

## Details

- The unit is the angular impulse kg m^2/s (a torque impulse, N m s). In a 3-D world `value` is a world-frame 3-vector `[Lx, Ly, Lz]`; in a 2-D world it is the single z component `[Lz]`, lifted to the stored 3-vector `[0, 0, Lz]`.
- The angular velocity change is `v_w = R I^-1 R^T value`, where `R` is the body's current orientation, `I` holds the principal moments of inertia in the body frame, and both the input and the output are projected onto the free world axes. A tilted asymmetric body therefore does not map `value` to `value / I` componentwise.
- Only the angular velocity changes. No linear velocity is added, no force or torque accumulator is touched, and no load waits for the next `step`; the change is immediate and calls add on top of each other.
- Axis locks interact with the map: a body whose rotation is fully locked gets exactly zero change. With a per-axis mask the locked components are removed from the world-frame input before the transform, and the locked components of the result are zeroed, so a locked-axis load cannot spin an axis another load unlocked elsewhere. Apply the change through `constrainVelocity` after the write.
- Only dynamic bodies respond. Static, kinematic and other non-dynamic bodies accept the call and are untouched, with no error.
- A sleeping body is woken: its sleep timer resets to zero and a `wake` event is emitted.
- The value is validated before the handle. Throws `TypeError` when `value` is not an array of the right length for the world dimension (3 numbers in 3-D, 1 in 2-D), and `RangeError` when a component is not a finite number or when the handle is stale or is not from this world.
- For a dynamic body, throws `RangeError` with the message `impulse overflow` when the resulting angular or linear velocity is not finite, and nothing is written then.
- Compare: `applyTorque` accumulates a moment in N m that `step` applies once and clears, and `applyImpulse` (`applyImpulse(world, body, value, point?)`) also changes the linear velocity and can add a moment `r x J` from an offset point. `applyAngularImpulse` changes only the spin.
- Related: `applyImpulse`, `applyTorque`, `applyForce`, `getAngularVelocity`, `setAxisLocks`, `step`.

### TypeScript signatures

```ts
function applyAngularImpulse(world: World, body: BodyHandle, value: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyAngularImpulse, applyTorque, createWorld, getAngularVelocity, getLinearVelocity, isSleeping, removeBody, setAxisLocks, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Spin a 2-D body by an axial impulse: v_w = Lz / Iz. The linear velocity stays zero.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [4] });
applyAngularImpulse(world, body, [4]);
console.log(JSON.stringify({ omega: getAngularVelocity(world, body), v: getLinearVelocity(world, body) }));
```
**Out[1]=**
```text
{"omega":[1],"v":[0,0]}
```

In a 3-D world the impulse is a 3-vector and typed arrays are accepted.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
applyAngularImpulse(world, body, new Float64Array([2, 4, 8]));
console.log(JSON.stringify(getAngularVelocity(world, body)));
```
**Out[2]=**
```text
[2,2,2]
```

### Scope

Calls add immediately, independent of step: two impulses sum to one velocity change that later steps do not undo.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
applyAngularImpulse(world, body, [1]);
applyAngularImpulse(world, body, [2]);
const afterCalls = getAngularVelocity(world, body);
step(world, 0.5);
step(world, 0.5);
console.log(JSON.stringify({ afterCalls, afterSteps: getAngularVelocity(world, body) }));
```
**Out[3]=**
```text
{"afterCalls":[1.5],"afterSteps":[1.5]}
```

A sleeping body is woken by the call and receives the spin.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
sleepBody(world, body);
const asleep = isSleeping(world, body);
applyAngularImpulse(world, body, [5]);
console.log(JSON.stringify({ asleep, awakeAfter: isSleeping(world, body), omega: getAngularVelocity(world, body) }));
```
**Out[4]=**
```text
{"asleep":true,"awakeAfter":false,"omega":[2.5]}
```

### Properties and Relations

One second of a constant torque equals the same angular impulse: applyTorque(world, b, L) and step(world, 1) give the change applyAngularImpulse applies at once.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
applyAngularImpulse(world, a, [2, 4, 8]);
applyTorque(world, b, [2, 4, 8]);
step(world, 1);
console.log(JSON.stringify([getAngularVelocity(world, a), getAngularVelocity(world, b)]));
```
**Out[5]=**
```text
[[2,2,2],[2,2,2]]
```

A rotation lock on one world axis removes that component of the world-frame impulse.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const locked = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
setAxisLocks(world, locked, { rotation: [false, true, false] });
applyAngularImpulse(world, locked, [10, 20, 30]);
const free = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
applyAngularImpulse(world, free, [10, 20, 30]);
console.log(JSON.stringify([getAngularVelocity(world, locked), getAngularVelocity(world, free)]));
```
**Out[6]=**
```text
[[10,0,7.5],[10,10,7.5]]
```

### Possible Issues

Static and kinematic bodies accept the call and do not spin.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const s = addBody(world, { type: 'static' });
const k = addBody(world, { type: 'kinematic-velocity', angularVelocity: [1] });
applyAngularImpulse(world, s, [100]);
applyAngularImpulse(world, k, [100]);
console.log(JSON.stringify([getAngularVelocity(world, s), getAngularVelocity(world, k)]));
```
**Out[7]=**
```text
[[0],[1]]
```

Wrong length and non-finite components throw before any velocity is written, and a removed body has a stale handle.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
const attempt = (value) => {
  try {
    applyAngularImpulse(world, body, value);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1, 2]);
attempt([NaN]);
removeBody(world, body);
attempt([1]);
```
**Out[8]=**
```text
TypeError: angularImpulse must be an array of 1 numbers; got [1,2]
RangeError: angularImpulse[0] must be a finite number; got NaN
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`applyImpulse`](applyImpulse.md) for an impulse that also changes linear velocity and can act at an offset point, [`applyTorque`](applyTorque.md) for a moment that `step` applies once, [`applyForce`](applyForce.md) for a centre-of-mass force, and [`setAxisLocks`](setAxisLocks.md) for the rotation locks the change respects.

[`applyImpulse`](applyImpulse.md) · [`applyTorque`](applyTorque.md) · [`applyForce`](applyForce.md) · [`setAxisLocks`](../world/setAxisLocks.md) · [`step`](../world/step.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L100`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L100)

<!-- END GENERATED -->
