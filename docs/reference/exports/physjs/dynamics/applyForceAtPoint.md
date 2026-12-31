[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyForceAtPoint

# applyForceAtPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:43`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/actions.ts#L43)

**Usage**

```ts
applyForceAtPoint(world, body, force, point)
```

`applyForceAtPoint(world, body, force, point)` applies the world-frame force `force` (N) at the world-space point `point` (m) on `body`, accumulating the force and its moment about the body position for the next step.

## Import

```ts
import { applyForceAtPoint } from '@danielsimonjr/physjs';
```

## Details

- The moment is `r x force` (N m), with `r = point - p` and `p` the current body position, which is the center of mass of a dynamic body. The right-hand rule applies.
- In a 3-D world, `force` and `point` hold three numbers and the moment is a 3-vector. In a 2-D world they hold two numbers, and only `tau_z = r_x F_y - r_y F_x` is accumulated; positive values turn counterclockwise about +z.
- The loads add to the `force` and `torque` accumulators. `step` applies them to dynamic bodies and then resets them; static and kinematic bodies do not respond. The call wakes a sleeping body.
- The arm is measured when the call is made. If an edit moves the center of mass of a `massFrame: 'automatic'` body before the next step, the stored torque is adjusted so that the moment about each fixed world point is unchanged.
- Throws `TypeError` for a wrong array type or length, and `RangeError` for a non-finite component, a stale body handle, or a non-finite moment (`torque overflow`). These errors occur before any accumulator changes.
- The accumulated sum over several calls is not checked and can overflow to `Infinity`.
- Use `applyForce` for a force through the center of mass, `applyTorque` for a pure moment, and `applyImpulse` for an instantaneous velocity change.

### TypeScript signatures

```ts
function applyForceAtPoint(world: World, body: BodyHandle, force: NumericInput, point: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyForceAtPoint, createWorld, applyForce, applyTorque, getAngularVelocity, getLinearVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Push a 2-D body 1 m to the right of its center and step once: v = F dt / m and omega = tau dt / I.

**In[1]:=**
```ts
import { addBody, applyForceAtPoint, createWorld, getAngularVelocity, getLinearVelocity, step } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [4] });
applyForceAtPoint(world, body, [0, 4], [1, 0]);
step(world, 0.5);
console.log(JSON.stringify([getLinearVelocity(world, body), getAngularVelocity(world, body)]));
```
**Out[1]=**
```text
[[0,1],[0.5]]
```

### Scope

In 3-D the force, point and moment are 3-vectors. The moment arm is measured from the body position, and typed arrays are accepted.

**In[2]:=**
```ts
import { addBody, applyForceAtPoint, createWorld } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [1, 2, 3] });
applyForceAtPoint(world, body, new Float64Array([0, 0, 2]), new Float64Array([1, 3, 3]));
const { force, torque } = world.bodies.fields;
console.log(JSON.stringify({ force: Array.from(force.slice(0, 3)), torque: Array.from(torque.slice(0, 3)) }));
```
**Out[2]=**
```text
{"force":[0,0,2],"torque":[2,0,0]}
```

Loads accumulate until the next step, which clears them. Opposite forces at different points form a pure couple.

**In[3]:=**
```ts
import { addBody, applyForceAtPoint, createWorld, step } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
applyForceAtPoint(world, body, [0, 3], [1, 0]);
applyForceAtPoint(world, body, [0, -3], [-1, 0]);
const read = () => [Array.from(world.bodies.fields.force.slice(0, 2)), world.bodies.fields.torque[2]];
const before = read();
step(world, 0.1);
console.log(JSON.stringify({ before, after: read() }));
```
**Out[3]=**
```text
{"before":[[0,0],6],"after":[[0,0],0]}
```

### Properties and Relations

The call equals applyForce plus applyTorque with tau = r x F, where r is the point minus the body position.

**In[4]:=**
```ts
import { addBody, applyForceAtPoint, createWorld, applyForce, applyTorque } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [2, 1] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [2, 1] });
const F = [3, 4];
const P = [4, 6];
applyForceAtPoint(world, a, F, P);
const r = [P[0] - 2, P[1] - 1];
applyForce(world, b, F);
applyTorque(world, b, [r[0] * F[1] - r[1] * F[0]]);
const { force, torque } = world.bodies.fields;
const read = (i) => [force[3 * i], force[3 * i + 1], torque[3 * i + 2]];
console.log(JSON.stringify([read(0), read(1)]));
```
**Out[4]=**
```text
[[3,4,-7],[3,4,-7]]
```

A force whose line of action passes through the body position produces no moment.

**In[5]:=**
```ts
import { addBody, applyForceAtPoint, createWorld } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [1, 1] });
applyForceAtPoint(world, body, [2, 2], [4, 4]);
console.log(world.bodies.fields.torque[2]);
```
**Out[5]=**
```text
0
```

### Possible Issues

Static bodies accept the call but do not move.

**In[6]:=**
```ts
import { addBody, applyForceAtPoint, createWorld, getAngularVelocity, getLinearVelocity, step } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
applyForceAtPoint(world, body, [0, 4], [1, 0]);
step(world, 0.5);
console.log(JSON.stringify([getLinearVelocity(world, body), getAngularVelocity(world, body)]));
```
**Out[6]=**
```text
[[0,0],[0]]
```

Invalid input and moment overflow throw before any load is written. The running sum of accepted loads is not checked for overflow.

**In[7]:=**
```ts
import { addBody, applyForceAtPoint, createWorld } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const attempt = (force, point) => {
  try {
    applyForceAtPoint(world, body, force, point);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1, 2, 3], [0, 0]);
attempt([1, Infinity], [0, 0]);
attempt([1e308, 0], [0, 1e308]);
console.log(String(world.bodies.fields.force[0]));
attempt([1e308, 0], [0, 0]);
attempt([1e308, 0], [0, 0]);
console.log(String(world.bodies.fields.force[0]));
```
**Out[7]=**
```text
TypeError: force must be an array of 2 numbers; got [1,2,3]
RangeError: force[1] must be a finite number; got Infinity
RangeError: torque overflow
0
Infinity
```

## See Also

See [`applyForce`](applyForce.md) and [`applyTorque`](applyTorque.md) for separate linear and angular loads, [`applyImpulse`](applyImpulse.md) for impulses, and [`velocityAtPoint`](velocityAtPoint.md) for the velocity of a material point.

[`applyForce`](applyForce.md) · [`applyTorque`](applyTorque.md) · [`applyImpulse`](applyImpulse.md) · [`velocityAtPoint`](velocityAtPoint.md) · [`step`](../world/step.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L43`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/actions.ts#L43)

<!-- END GENERATED -->
