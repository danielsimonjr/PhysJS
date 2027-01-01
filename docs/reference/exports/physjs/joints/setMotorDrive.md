[PhysJS Reference](../../index.md) / [Joints](index.md) / setMotorDrive

# setMotorDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:808`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L808)

**Usage**

```ts
setMotorDrive(world, handle, drive?)
```

`setMotorDrive(world, handle, drive?)` replaces the linear and/or angular velocity drive commands on a `motor` joint independently of its linear/angular springs, or clears both drives when `drive` is omitted.

## Import

```ts
import { setMotorDrive } from '@danielsimonjr/physjs';
```

## Details

- Requires a live `motor` joint (`RangeError("expected a motor joint")` otherwise).
- Accepts `drive = { linearVelocity?, angularVelocity?, maxMotorForce?, maxMotorTorque? }` (rejecting unknown keys with `TypeError`), matching `world.dims` (`2` or `3`).
- Supply a matching effort limit with each velocity. In 2-D, linear velocity has two components and angular velocity has one component.

### TypeScript signatures

```ts
function setMotorDrive(world: World, handle: JointHandle, drive?: MotorDrive): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, getLinearVelocity, setMotorDrive, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Command a 3-D `motor` joint to drive `bodyB` at `[2, 0, 0] m/s`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'motor', bodyA: a, bodyB: b, anchorA: [0, 0, 0], linearVelocity: [0, 0, 0], maxMotorForce: 50 });
setMotorDrive(world, j, { linearVelocity: [2, 0, 0], maxMotorForce: 50 });
step(world, 0.1);
const v = getLinearVelocity(world, b);
assert.ok(v.every((value, i) => Math.abs(value - [2, 0, 0][i]) < 1e-6));
console.log(Number(v[0].toFixed(4)));
```
**Out[1]=**
```text
2
```

### Scope

Omitting `drive` clears both linear and angular velocity drives.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const j = addJoint(world, { type: 'motor', bodyA: a, bodyB: b, anchorA: [0, 0], linearVelocity: [1, 0], maxMotorForce: 10 });
setMotorDrive(world, j);
const rec = getJoint(world, j);
assert.equal(rec.linearDrive, undefined);
assert.equal(rec.angularDrive, undefined);
console.log(rec.linearDrive, rec.angularDrive);
```
**Out[2]=**
```text
undefined undefined
```

### Properties and Relations

Changing `setMotorDrive` preserves any linear/angular springs configured on the motor joint.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'motor', bodyA: a, bodyB: b, anchorA: [0, 0, 0], linearHertz: 3, linearDampingRatio: 0.7, maxSpringForce: 50 });
setMotorDrive(world, j, { angularVelocity: [0, 1, 0], maxMotorTorque: 10 });
const rec = getJoint(world, j);
assert.equal(rec.linearSpring.hertz, 3);
assert.deepEqual(rec.angularDrive.velocity, [0, 1, 0]);
console.log(rec.linearSpring.hertz, JSON.stringify(rec.angularDrive.velocity));
```
**Out[3]=**
```text
3 [0,1,0]
```

### Possible Issues

Passing a non-motor joint throws `RangeError`, and unknown drive keys throw `TypeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const h = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 1, 0] });
const m = addJoint(world, { type: 'motor', bodyA: a, bodyB: b, anchorA: [0, 0, 0], linearVelocity: [0, 0, 0], maxMotorForce: 50 });
const errs = [];
for (const fn of [
  () => setMotorDrive(world, h, {}),
  () => setMotorDrive(world, m, { speed: 1 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError"]
```

## See Also

See [`setJointSpring`](setJointSpring.md) to configure motor-joint springs and [`setJointMotor`](setJointMotor.md) for scalar joints.

[`setJointSpring`](setJointSpring.md) · [`setJointMotor`](setJointMotor.md) · [`setMoverDrive`](setMoverDrive.md) · [`addJoint`](addJoint.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L808`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L808)

<!-- END GENERATED -->
