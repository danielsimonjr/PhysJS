[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyTorque

# applyTorque

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/loads.ts:37`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/loads.ts#L37)

**Usage**

```ts
applyTorque(world, handle, load)
```

`applyTorque(world, handle, load)` adds a world-frame torque in newton metres (N m) to the accumulator of the body that `handle` names; `step` applies the accumulated sum to the body's angular velocity once and then resets the accumulator to zero.

## Import

```ts
import { applyTorque } from '@danielsimonjr/physjs';
```

## Details

- The unit is the newton metre (N m), a moment by the right-hand rule about the world axes. In a 3-D world `load` is `[tx, ty, tz]`; in a 2-D world it is the scalar `[tz]` about +z, stored as the lifted 3-vector `[0, 0, tz]`.
- The torque is a pure moment: it adds no force. Use `applyForce` for a force through the centre of mass, and `applyForceAtPoint` for a force whose line of action misses the centre, which contributes the moment `r x F` on top of the force.
- Calls sum into the body's `torque` accumulator column. `step` applies the angular acceleration `alpha = R I^-1 R^T tau`, where `I^-1` is the principal inverse inertia in the body frame and `R` the body's orientation, as `dw = alpha * dt`, and then resets the accumulator to zero. A load added after a step waits for the next one.
- In a 2-D world `inertia` is the scalar moment about z, and the update reduces to `w_z <- (w_z + tau / I * dt) / (1 + dt * angularDamping)`; the implicit damping divisor comes from the body's `angularDamping` coefficient.
- In a 3-D world with identity rotation the update is elementwise `dw_k = tau_k / I_k`; a rotated body couples the components through `R I^-1 R^T`. The default `semi-implicit-euler` integrator carries no gyroscopic term.
- Only dynamic bodies respond to the load. Static bodies and kinematic bodies accept the call, but their motion is unaffected.
- The call wakes a sleeping body and resets its sleep timer to zero.
- The handle is checked before the load. Throws `TypeError` when `load` is not an array of the right length for the world dimension, and `RangeError` when a component is not a finite number or when the handle is stale or is not from this world. Nothing is written when a check fails.
- The accumulated sum is not range-checked: many large calls can grow the accumulator to `Infinity`.
- Related: `applyForce` (force, N), `applyAngularImpulse` (instantaneous angular velocity change, N m s), `setPersistentLoad` / `addPersistentLoad` (loads that survive steps without being consumed), `step`.

### TypeScript signatures

```ts
function applyTorque(world: World, handle: BodyHandle, load: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyAngularImpulse, applyTorque, createWorld, getAngularVelocity, isSleeping, removeBody, setPersistentLoad, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Spin a 2-D body and step once: dw = tau / I * dt.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
applyTorque(world, body, [4]);
step(world, 0.5);
console.log(JSON.stringify(getAngularVelocity(world, body)));
```
**Out[1]=**
```text
[1]
```

In a 3-D world the torque is a 3-vector and typed arrays are accepted.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 4 });
applyTorque(world, body, new Float64Array([8, 0, 0]));
applyTorque(world, body, [4, 1, 2]);
const { torque } = world.bodies.fields;
console.log(JSON.stringify(Array.from(torque.slice(0, 3))));
```
**Out[2]=**
```text
[12,1,2]
```

The load wakes a body put to sleep with sleepBody.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
sleepBody(world, body);
applyTorque(world, body, [4]);
step(world, 0.25);
console.log(JSON.stringify({ sleeping: isSleeping(world, body), omega: getAngularVelocity(world, body) }));
```
**Out[3]=**
```text
{"sleeping":false,"omega":[0.5]}
```

### Scope

Cumulative torque tau = 4 N m on a body of inertia 4 gives dw = 0.5 rad/s for the one step, and the accumulator clears.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [4] });
applyTorque(world, body, [6]);
applyTorque(world, body, [-2]);
const read = () => Array.from(world.bodies.fields.torque.slice(0, 3));
const before = read();
step(world, 0.5);
console.log(JSON.stringify({ before, after: read(), velocity: getAngularVelocity(world, body) }));
```
**Out[4]=**
```text
{"before":[0,0,4],"after":[0,0,0],"velocity":[0.5]}
```

A 2-D call takes one number and stores the lifted 3-vector with zero x and y components.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
applyTorque(world, body, [3]);
const { torque } = world.bodies.fields;
console.log(JSON.stringify(Array.from(torque.slice(0, 3))));
```
**Out[5]=**
```text
[0,0,3]
```

### Properties and Relations

A torque of tau over dt and an angular impulse of tau * dt change the angular velocity by the same amount.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
applyTorque(world, a, [4]);
step(world, 0.5);
applyAngularImpulse(world, b, [2]);
console.log(JSON.stringify([getAngularVelocity(world, a), getAngularVelocity(world, b)]));
```
**Out[6]=**
```text
[[1],[1]]
```

An applyTorque load is consumed by one step, while a setPersistentLoad torque keeps accelerating every step.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
applyTorque(world, a, [2]);
setPersistentLoad(world, b, { torque: [2] });
step(world, 1);
step(world, 1);
console.log(JSON.stringify([getAngularVelocity(world, a), getAngularVelocity(world, b)]));
```
**Out[7]=**
```text
[[2],[4]]
```

### Possible Issues

Static and kinematic bodies accept the call but do not spin.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const s = addBody(world, { type: 'static' });
const k = addBody(world, { type: 'kinematic-velocity', angularVelocity: [1] });
applyTorque(world, s, [4]);
applyTorque(world, k, [100]);
step(world, 0.2);
console.log(JSON.stringify([getAngularVelocity(world, s), getAngularVelocity(world, k)]));
```
**Out[8]=**
```text
[[0],[1]]
```

Wrong length and non-finite components throw before any load is written, and a removed body has a stale handle.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const attempt = (load) => {
  try {
    applyTorque(world, body, load);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1, 0]);
attempt([NaN]);
console.log(String(world.bodies.fields.torque[0]));
removeBody(world, body);
try {
  applyTorque(world, body, [1]);
} catch (e) {
  console.log(e.name);
}
```
**Out[9]=**
```text
TypeError: torque must be an array of 1 numbers; got [1,0]
RangeError: torque[0] must be a finite number; got NaN
0
RangeError
```

## See Also

See [`applyForce`](applyForce.md) for a force in N through the centre of mass, [`applyForceAtPoint`](applyForceAtPoint.md) for a force at an offset point, [`applyAngularImpulse`](applyAngularImpulse.md) for an instantaneous spin change, [`setPersistentLoad`](setPersistentLoad.md) for loads that survive steps, and [`step`](step.md) for when loads act.

[`applyForce`](applyForce.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`setPersistentLoad`](setPersistentLoad.md) · [`step`](../world/step.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/loads.ts#L37`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/loads.ts#L37)

<!-- END GENERATED -->
