[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointMotor

# setJointMotor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:615`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L615)

**Usage**

```ts
setJointMotor(world, handle, speed?, maxEffort?)
```

`setJointMotor(world, handle, speed?, maxEffort?)` installs a velocity motor on a single-axis driven joint (clearing any existing position servo), or disables the motor/servo when both `speed` and `maxEffort` are omitted.

## Import

```ts
import { setJointMotor } from '@danielsimonjr/physjs';
```

## Details

- Applies to joints with a driven scalar axis (`hinge`, `revolute`, `prismatic`, `distance`, `wheel`, `cylindrical` linear axis, `screw`, `planar`, `pointOnLine`). Pass both `speed` and `maxEffort`, or neither. Throws `RangeError` for non-driven joints such as `fixed`, `spring`, or `rope`.
- `speed` is in rad/s (angular) or m/s (linear); `maxEffort` is non-negative N m or N. Setting a velocity motor replaces any active `setJointServo` on the same axis and wakes both bodies.

### TypeScript signatures

```ts
function setJointMotor(world: World, handle: JointHandle, speed?: number, maxEffort?: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, setJointMotor } from '@danielsimonjr/physjs';
```

### Basic Examples

Set a 3-D hinge motor target speed of 3 rad/s and a torque limit of 20 N·m.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 0, 1] });
setJointMotor(world, j, 3, 20);
const { speed, maxEffort } = getJoint(world, j).motor;
assert.equal(speed, 3);
assert.equal(maxEffort, 20);
console.log(speed, maxEffort);
```
**Out[1]=**
```text
3 20
```

### Scope

Omitting `speed` and `maxEffort` turns the motor off.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'prismatic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
setJointMotor(world, j, 2, 50);
setJointMotor(world, j);
assert.equal(getJoint(world, j).motor, undefined);
console.log(getJoint(world, j).motor);
```
**Out[2]=**
```text
undefined
```

### Properties and Relations

Installing a velocity motor automatically replaces any active `servo` on the joint.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 0, 1],
  motorTarget: 1, motorStiffness: 50, motorDamping: 5, maxMotorTorque: 20
});
setJointMotor(world, j, 1.5, 10);
const rec = getJoint(world, j);
assert.equal(rec.servo, undefined);
assert.equal(rec.motor.speed, 1.5);
console.log(rec.servo, rec.motor.speed);
```
**Out[3]=**
```text
undefined 1.5
```

### Possible Issues

Calling `setJointMotor` on a `fixed` joint or with negative `maxEffort` throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const fix = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const h = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 1, 0] });
const errs = [];
for (const fn of [
  () => setJointMotor(world, fix, 1, 10),
  () => setJointMotor(world, h, 1, -5)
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

See [`setJointServo`](setJointServo.md) for position servos and [`getJointCoordinate`](getJointCoordinate.md) / [`getJointReaction`](getJointReaction.md) for readback.

[`setJointServo`](setJointServo.md) · [`setJointLimits`](setJointLimits.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L615`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L615)

<!-- END GENERATED -->
