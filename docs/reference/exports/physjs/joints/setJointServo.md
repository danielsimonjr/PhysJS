[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointServo

# setJointServo

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:749`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L749)

**Usage**

```ts
setJointServo(world, handle, target, stiffness, damping, maxEffort)
```

`setJointServo(world, handle, target, stiffness, damping, maxEffort)` replaces any velocity motor on a driven single-axis joint with a force- or torque-limited PD position servo toward `target`.

## Import

```ts
import { setJointServo } from '@danielsimonjr/physjs';
```

## Details

- Applies to `hinge`, `revolute`, `prismatic`, `distance`, `cylindrical` (linear axis), `screw`, `planar` and `pointOnLine`. A `wheel` has no position drive and throws `RangeError`. Angular `target` is in radians, strictly between `-pi` and `pi` unless the joint tracks a continuous angle (`continuousAngle: true`, or `screw`); linear `target` is in metres.
- `stiffness` must be positive and `damping` non-negative. A `distance` joint also allows zero `stiffness` with positive `damping`, and needs a non-negative `target`. `maxEffort` is non-negative N m or N. Clears any velocity `motor` and wakes both connected bodies.

### TypeScript signatures

```ts
function setJointServo(world: World, handle: JointHandle, target: number, stiffness: number, damping: number, maxEffort: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJointCoordinate, setJointServo, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Drive a hinge joint toward `0.5 rad` with a PD position servo.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 0, 1] });
setJointServo(world, j, 0.5, 40, 12, 100);
for (let i = 0; i < 40; i++) step(world, 0.02);
const c = getJointCoordinate(world, j);
assert.ok(Math.abs(c.position - 0.5) < 0.05);
console.log(Math.abs(c.position - 0.5) < 0.05);
```
**Out[1]=**
```text
true
```

### Scope

Works on prismatic joints with linear target in metres.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'prismatic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
setJointServo(world, j, 1.0, 50, 14, 100);
for (let i = 0; i < 40; i++) step(world, 0.02);
const c = getJointCoordinate(world, j);
assert.ok(Math.abs(c.position - 1.0) < 0.05);
console.log(Math.abs(c.position - 1.0) < 0.05);
```
**Out[2]=**
```text
true
```

### Properties and Relations

A `continuousAngle: true` hinge accepts angular targets beyond `+-pi` radians.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
setJointServo(world, j, 4.5, 20, 5, 50);
step(world, 0.05);
const c = getJointCoordinate(world, j);
assert.ok(c.position > 0 && c.speed > 0);
console.log(c.position > 0, c.speed > 0);
```
**Out[3]=**
```text
true true
```

### Possible Issues

Negative `stiffness` or calling on a non-driven `fixed` joint throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const h = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 0, 1] });
const f = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const errs = [];
for (const fn of [
  () => setJointServo(world, h, 0.5, -1, 1, 10),
  () => setJointServo(world, f, 0.5, 10, 1, 10)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError"]
```

## See Also

See [`setJointMotor`](setJointMotor.md) to switch back to velocity control or disengage the servo, and [`setJointSpring`](setJointSpring.md) for frequency-parameterized springs.

[`setJointMotor`](setJointMotor.md) · [`setJointSpring`](setJointSpring.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L749`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L749)

<!-- END GENERATED -->
