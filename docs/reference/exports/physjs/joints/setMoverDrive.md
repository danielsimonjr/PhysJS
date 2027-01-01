[PhysJS Reference](../../index.md) / [Joints](index.md) / setMoverDrive

# setMoverDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1043`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L1043)

**Usage**

```ts
setMoverDrive(world, handle, linearVelocity, maxVelocityForce)
```

`setMoverDrive(world, handle, linearVelocity, maxVelocityForce)` updates the relative center velocity target (`m/s`) and independent per-axis force caps (`N`) on a 2-D `mover` joint and wakes both bodies.

## Import

```ts
import { setMoverDrive } from '@danielsimonjr/physjs';
```

## Details

- Requires a live `mover` joint (`joint.mover` present; throws `RangeError("mover drive requires a mover")` otherwise).
- Supply two finite velocity components and two non-negative force caps. Each cap limits the force along its world axis.

### TypeScript signatures

```ts
function setMoverDrive(world: World, handle: JointHandle, linearVelocity: NumericInput, maxVelocityForce: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getLinearVelocity, setMoverDrive, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Update a 2-D `mover` joint to drive a body along `+X` with an independent per-axis force cap.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const carrier = addBody(world, { type: 'dynamic', mass: 2, inertia: [1] });
const j = addJoint(world, {
  type: 'mover', bodyA: ground, bodyB: carrier, anchorA: [0, 0],
  linearVelocity: [0, 0], maxVelocityForce: [100, 0]
});
setMoverDrive(world, j, [3, 0], [100, 0]);
step(world, 0.1);
const v = getLinearVelocity(world, carrier);
assert.ok(Math.abs(v[0] - 3) < 1e-6);
console.log(Number(v[0].toFixed(4)));
```
**Out[1]=**
```text
3
```

### Scope

Zero force cap along an axis leaves that axis free under gravity while driving the horizontal axis.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const ground = addBody(world, { type: 'static' });
const carrier = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const j = addJoint(world, {
  type: 'mover', bodyA: ground, bodyB: carrier, anchorA: [0, 0],
  linearVelocity: [0, 0], maxVelocityForce: [50, 0]
});
setMoverDrive(world, j, [2, 0], [50, 0]);
step(world, 0.1);
const v = getLinearVelocity(world, carrier);
assert.ok(Math.abs(v[0] - 2) < 1e-6 && v[1] < -0.5);
console.log(Number(v[0].toFixed(2)), v[1] < -0.5);
```
**Out[2]=**
```text
2 true
```

### Properties and Relations

Setting `linearVelocity` to `[0, 0]` brakes the carrier back to rest.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const carrier = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], linearVelocity: [4, 0] });
const j = addJoint(world, {
  type: 'mover', bodyA: ground, bodyB: carrier, anchorA: [0, 0],
  linearVelocity: [4, 0], maxVelocityForce: [100, 100]
});
setMoverDrive(world, j, [0, 0], [100, 100]);
step(world, 0.1);
const v = getLinearVelocity(world, carrier);
assert.ok(Math.abs(v[0]) < 1e-6);
console.log(Number(v[0].toFixed(4)));
```
**Out[3]=**
```text
0
```

### Possible Issues

Passing a non-mover joint or negative `maxVelocityForce` throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const m = addJoint(world, { type: 'mover', bodyA: a, bodyB: b, anchorA: [0, 0], linearVelocity: [0, 0], maxVelocityForce: [10, 10] });
const h = addJoint(world, { type: 'revolute', bodyA: a, bodyB: b, anchorA: [0, 0] });
const errs = [];
for (const fn of [
  () => setMoverDrive(world, h, [0, 0], [10, 10]),
  () => setMoverDrive(world, m, [0, 0], [-1, 0])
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

See [`setMotorDrive`](setMotorDrive.md) for `motor` joints and [`addJoint`](addJoint.md) for creating `mover` joints.

[`setMotorDrive`](setMotorDrive.md) · [`addJoint`](addJoint.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1043`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L1043)

<!-- END GENERATED -->
