[PhysJS Reference](../../index.md) / [World](index.md) / setDamping

# setDamping

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:181`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L181)

**Usage**

```ts
setDamping(world, body, linear, angular)
```

`setDamping(world, body, linear, angular)` sets the linear and angular damping coefficients of the body that `body` names, in units of 1/s, which `step` applies to the body's velocities once per step.

## Import

```ts
import { setDamping } from '@danielsimonjr/physjs';
```

## Details

- Both coefficients are per-body scalars in reciprocal seconds (1/s), at least 0 and finite. Values are stored per slot in `world.bodies.fields.linearDamping` and `world.bodies.fields.angularDamping`; new bodies start at 0 and 0.
- Under the default `semi-implicit-euler` integrator, each `step` of size `dt` multiplies the velocities by `1 / (1 + dt * damping)` after the acceleration sample: `v <- (v + a dt) / (1 + c dt)`, linear velocity by the linear coefficient and angular velocity by the angular one. The pose then moves with the damped (and solved) velocities. Under the `gyroscopic-euler` integrator the same factors are applied once to the final velocities, after the relaxation solve.
- The implicit form keeps the update stable for any step size: the factor never exceeds 1 and never amplifies velocity. Under constant acceleration `a`, repeated steps converge to the terminal velocity `a / damping`, so damping `2` (1/s) caps a fall under gravity `10` (m/s^2) at `5` (m/s) asymptotically.
- In a 2-D world the call and storage are the same scalars; the angular coefficient applies to the single planar spin component.
- Only dynamic bodies integrate, so static and kinematic bodies accept the call without their motion changing.
- The call wakes a sleeping body and resets its sleep timer to zero. Note that `sleepBody` itself zeroes the body's velocities, so a body slept at the call resumes from zero velocity, not the velocity it had before sleeping.
- The body is checked before either value. Both values are validated before either is written, so a failing call leaves both coefficients unchanged. Throws `TypeError` when an argument is not a number, and `RangeError` when a value is negative or not finite (which includes `NaN` and `Infinity`), or when the handle is stale or is not from this world.
- There is no dedicated getter; coefficients are read back from `world.bodies.fields.linearDamping[slot]` and `world.bodies.fields.angularDamping[slot]` for the body's slot.
- Related: `setGravityScale` (per-body gravity multiplier), `setMassProperties` (inertia override that shapes the angular response), `sleepBody` / `isSleeping` (the sleep state this call clears), `step`.

### TypeScript signatures

```ts
function setDamping(world: World, body: BodyHandle, linear: number, angular: number): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getAngularVelocity, getLinearVelocity, isSleeping, removeBody, setDamping, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Set linear damping 4 (1/s) and step 0.25 s: the factor 1/(1 + 0.25*4) halves the velocity from 2 m/s to 1 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [2, 0] });
setDamping(world, body, 4, 0);
step(world, 0.25);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[1]=**
```text
[1,0]
```

Set angular damping 2 (1/s) on a 3-D body spinning about a principal axis: the same factor takes the spin from 2 rad/s to 1 rad/s over 0.5 s.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2, 2, 2], angularVelocity: [2, 0, 0] });
setDamping(world, body, 0, 2);
step(world, 0.5);
console.log(JSON.stringify(getAngularVelocity(world, body)));
```
**Out[2]=**
```text
[1,0,0]
```

### Scope

New bodies carry zero damping, and with zero damping a step leaves velocity untouched.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1, 0] });
const { linearDamping, angularDamping } = world.bodies.fields;
const defaults = [linearDamping[0], angularDamping[0]];
step(world, 0.5);
console.log(JSON.stringify({ defaults, v: getLinearVelocity(world, body) }));
```
**Out[3]=**
```text
{"defaults":[0,0],"v":[1,0]}
```

Each body keeps its own pair of coefficients, stored per slot in the body fields.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
setDamping(world, a, 3, 0);
setDamping(world, b, 0.25, 5);
const { linearDamping, angularDamping } = world.bodies.fields;
console.log(JSON.stringify([linearDamping[0], angularDamping[0], linearDamping[1], angularDamping[1]]));
```
**Out[4]=**
```text
[3,0,0.25,5]
```

### Properties and Relations

Damping divides the post-acceleration velocity: gravity -10 m/s^2 for 0.5 s with damping 2 gives (-10 * 0.5) / (1 + 0.5 * 2) = -2.5 m/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setDamping(world, body, 2, 0);
step(world, 0.5);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[5]=**
```text
[0,-2.5]
```

Static and kinematic bodies accept the call, but only dynamic bodies integrate, so nothing moves.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const s = addBody(world, { type: 'static' });
const k = addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 0] });
setDamping(world, s, 5, 5);
setDamping(world, k, 5, 5);
step(world, 0.5);
console.log(JSON.stringify([getLinearVelocity(world, s), getLinearVelocity(world, k)]));
```
**Out[6]=**
```text
[[0,0],[1,0]]
```

### Possible Issues

Negative, `NaN` or `Infinity` coefficients throw before any write, leaving the previous pair intact; a removed body has a stale handle.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setDamping(world, body, 1, 0);
const attempt = (linear, angular) => {
  try {
    setDamping(world, body, linear, angular);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(-0.5, 0);
attempt(0, NaN);
const { linearDamping, angularDamping } = world.bodies.fields;
console.log(JSON.stringify([linearDamping[0], angularDamping[0]]));
removeBody(world, body);
try {
  setDamping(world, body, 1, 0);
} catch (e) {
  console.log(e.name);
}
```
**Out[7]=**
```text
RangeError: linearDamping must be a finite number >= 0; got -0.5
RangeError: angularDamping must be a finite number >= 0; got NaN
[1,0]
RangeError
```

`sleepBody` zeroes the body's velocities, so a body slept at the call resumes from zero velocity: `setDamping` wakes it, and the next step integrates the damped zero velocity unchanged.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [2, 0] });
sleepBody(world, body);
console.log(isSleeping(world, body));
setDamping(world, body, 4, 0);
console.log(isSleeping(world, body) + ' ' + JSON.stringify(getLinearVelocity(world, body)));
step(world, 0.25);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[8]=**
```text
true
false [0,0]
[0,0]
```

## See Also

See [`step`](step.md) for when the damping factors act, [`setGravityScale`](setGravityScale.md) for the per-body gravity multiplier, [`setMassProperties`](setMassProperties.md) for the inertia that shapes the angular response, and [`sleepBody`](sleepBody.md) for the sleep state this call clears.

[`step`](step.md) · [`setGravityScale`](setGravityScale.md) · [`setMassProperties`](setMassProperties.md) · [`sleepBody`](sleepBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L181`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L181)

<!-- END GENERATED -->
