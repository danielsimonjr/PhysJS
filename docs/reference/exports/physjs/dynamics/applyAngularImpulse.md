[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyAngularImpulse

# applyAngularImpulse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:133`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/actions.ts#L133)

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

- The unit is the angular impulse kg m^2/s (a torque impulse, N m s). In a 3-D world `value` is a world-frame 3-vector `[Lx, Ly, Lz]`; in a 2-D world it is the single z component `[Lz]`, lifted to the stored 3-vector `[0, 0, Lz]`. Positive components follow the right-hand rule.
- The angular velocity change is `v_w = R I^-1 R^T value`, where `R` is the body's current orientation, `I` holds the principal moments of inertia in the body frame, and both the input and the output are projected onto the free world axes. A tilted asymmetric body therefore does not map `value` to `value / I` componentwise.
- Only the angular velocity changes. No linear velocity is added, no force or torque accumulator is touched, and no load waits for the next `step`; the change is immediate and calls add on top of each other.
- Axis locks interact with the map: a body whose rotation is fully locked gets exactly zero change. With a per-axis mask, the call removes the locked components from the world-frame input before the transform and zeroes the locked components of the result. An impulse about a locked world axis therefore cannot spin the body about a free axis, even when the body is tilted and asymmetric. The call applies the locks itself; no further call is necessary.
- A dynamic body with infinite inertia does not spin. A body that has an explicit `mass`, no `inertia` and no mass-bearing collider keeps the default infinite moments, so the call leaves its angular velocity unchanged. A singular `inertiaTensor`, or a moment of 0 from `setMassProperties`, has the same effect about its axis: the impulse about that axis gives no spin.
- Only dynamic bodies respond. Static, kinematic-position and kinematic-velocity bodies accept the call and are untouched, with no error.
- A sleeping body is woken: its sleep timer resets to zero and a `wake` event is emitted.
- The value is validated before the handle. Throws `TypeError` when `value` is not an array of the right length for the world dimension (3 numbers in 3-D, 1 in 2-D) or a component is not a number, and `RangeError` when a component is `NaN` or infinite. Then throws `RangeError: body handle <h> is not a live body in this world` when the handle names no live body in `world`, such as the handle of a removed body.
- A body handle carries a slot index and a generation, but no world identity. A handle from another world is not detected when `world` holds a live body with the same number: the impulse then goes to that unrelated body.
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
import assert from 'node:assert/strict';
import { addBody, applyAngularImpulse, applyTorque, createWorld, getAngularVelocity, getLinearVelocity, isSleeping, removeBody, setAxisLocks, setMassProperties, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Spin a 2-D body by an axial impulse: v_w = Lz / Iz. The linear velocity stays zero.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [4] });
applyAngularImpulse(world, body, [4]);
const omega = getAngularVelocity(world, body);
const v = getLinearVelocity(world, body);
assert.ok(Math.abs(omega[0] - 4 / 4) < 1e-6);
assert.ok(v.every((x) => Math.abs(x) < 1e-6));
console.log(JSON.stringify({ omega, v }));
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
const omega = getAngularVelocity(world, body);
assert.equal(omega.length, 3);
assert.ok(omega.every((x) => Math.abs(x - 2) < 1e-6));
console.log(JSON.stringify(omega));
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
const afterSteps = getAngularVelocity(world, body);
assert.ok(Math.abs(afterCalls[0] - 1.5) < 1e-6);
assert.ok(Math.abs(afterSteps[0] - 1.5) < 1e-6);
console.log(JSON.stringify({ afterCalls, afterSteps }));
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
const awakeAfter = !isSleeping(world, body);
const omega = getAngularVelocity(world, body);
assert.equal(asleep, true);
assert.equal(awakeAfter, true);
assert.ok(Math.abs(omega[0] - 2.5) < 1e-6);
console.log(JSON.stringify({ asleep, awakeAfter, omega }));
```
**Out[4]=**
```text
{"asleep":true,"awakeAfter":true,"omega":[2.5]}
```

### Properties and Relations

One second of a constant torque equals the same angular impulse: applyTorque(world, b, L) and step(world, 1) give the change applyAngularImpulse applies at once. The spin [2,2,2] of body `a` stays constant through the step because the default `semi-implicit-euler` integrator has no gyroscopic term. The spin of a real torque-free body with unequal moments changes; use the `angular-momentum` or `gyroscopic-euler` integrator to model that.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
assert.equal(world.integrator, 'semi-implicit-euler');
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
applyAngularImpulse(world, a, [2, 4, 8]);
applyTorque(world, b, [2, 4, 8]);
step(world, 1);
const spins = [getAngularVelocity(world, a), getAngularVelocity(world, b)];
assert.ok(spins.flat().every((x) => Math.abs(x - 2) < 1e-6));
console.log(JSON.stringify(spins));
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
const near = (actual, expected) => actual.every((x, k) => Math.abs(x - expected[k]) < 1e-6);
const spins = [getAngularVelocity(world, locked), getAngularVelocity(world, free)];
assert.ok(near(spins[0], [10, 0, 7.5]));
assert.ok(near(spins[1], [10, 10, 7.5]));
console.log(JSON.stringify(spins));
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
const spins = [getAngularVelocity(world, s), getAngularVelocity(world, k)];
assert.equal(spins[0][0], 0);
assert.equal(spins[1][0], 1);
console.log(JSON.stringify(spins));
```
**Out[7]=**
```text
[[0],[1]]
```

A moment of 0 is not a light axis. After `setMassProperties` with the moments `[1, 0, 4]`, the impulse `[2, 2, 2]` gives the spin `[2, 0, 0.5]` rad/s: the y axis does not respond.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
setMassProperties(world, body, 1, [1, 0, 4]);
applyAngularImpulse(world, body, [2, 2, 2]);
const omega = getAngularVelocity(world, body);
assert.ok([2, 0, 0.5].every((x, k) => Math.abs(omega[k] - x) < 1e-12));
console.log(omega);
```
**Out[8]=**
```text
[2,0,0.5]
```

Wrong length and non-finite components throw before any velocity is written, and a removed body has a stale handle.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
const errorOf = (value) => {
  try {
    applyAngularImpulse(world, body, value);
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const errors = [errorOf([1, 2]), errorOf([NaN])];
assert.equal(getAngularVelocity(world, body)[0], 0);
removeBody(world, body);
errors.push(errorOf([1]));
assert.deepEqual(errors, [
  'TypeError: angularImpulse must be an array of 1 numbers; got [1,2]',
  'RangeError: angularImpulse[0] must be a finite number; got NaN',
  'RangeError: body handle 0 is not a live body in this world',
]);
console.log(errors.join('\n'));
```
**Out[9]=**
```text
TypeError: angularImpulse must be an array of 1 numbers; got [1,2]
RangeError: angularImpulse[0] must be a finite number; got NaN
RangeError: body handle 0 is not a live body in this world
```

A handle from another world is not always rejected. The first body of every new world has the same handle number, so an impulse of 4 kg m^2/s sent to the wrong world spins the unrelated body there at 1 rad/s and leaves the intended body at rest.

**In[10]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const spinner = addBody(a, { type: 'dynamic', mass: 1, inertia: [2] });
const other = addBody(b, { type: 'dynamic', mass: 2, inertia: [4] });
assert.equal(spinner, other);
applyAngularImpulse(b, spinner, [4]);
const result = { unrelated: getAngularVelocity(b, other), intended: getAngularVelocity(a, spinner) };
assert.ok(Math.abs(result.unrelated[0] - 1) < 1e-6);
assert.equal(result.intended[0], 0);
console.log(JSON.stringify(result));
```
**Out[10]=**
```text
{"unrelated":[1],"intended":[0]}
```

## See Also

See [`applyImpulse`](applyImpulse.md) for an impulse that also changes linear velocity and can act at an offset point, [`applyTorque`](applyTorque.md) for a moment that `step` applies once, [`applyForce`](applyForce.md) for a centre-of-mass force, and [`setAxisLocks`](../world/setAxisLocks.md) for the rotation locks the change respects.

[`applyImpulse`](applyImpulse.md) · [`applyTorque`](applyTorque.md) · [`applyForce`](applyForce.md) · [`setAxisLocks`](../world/setAxisLocks.md) · [`step`](../world/step.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L133`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/actions.ts#L133)

<!-- END GENERATED -->
