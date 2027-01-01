[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointSpring

# setJointSpring

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:773`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L773)

**Usage**

```ts
setJointSpring(world, handle, settings?)
```

`setJointSpring(world, handle, settings?)` updates spring stiffness/damping/restLength (for `spring` joints) or frequency-based axial/linear/angular springs (for `hinge`, `revolute`, `prismatic`, `distance`, `cylindrical`, `screw`, `planar`, `pointOnLine`, `fixed`, `motor` and `parallel`) while preserving any independent velocity drive.

## Import

```ts
import { setJointSpring } from '@danielsimonjr/physjs';
```

## Details

- For `spring` joints, updates only the supplied fields among `stiffness`, `damping`, `restLength`, and `springModel` (`"explicit"`, `"force"` or `"acceleration"`).
- For other spring-capable joints, replaces `axisSpring`, `linearSpring`, and/or `angularSpring` via `checkedSpringSettings` (omitting `settings` or passing `{}` clears frequency springs while keeping any independent velocity motor).

### TypeScript signatures

```ts
function setJointSpring(world: World, handle: JointHandle, settings?: JointSpring): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, setJointSpring } from '@danielsimonjr/physjs';
```

### Basic Examples

Retune a `spring` joint's `stiffness`, `damping`, and `restLength`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static', position: [0, 0, 0] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [0, 2, 0] });
const j = addJoint(world, { type: 'spring', bodyA: a, bodyB: b, anchorA: [0, 0, 0], anchorB: [0, 2, 0], stiffness: 50 });
setJointSpring(world, j, { stiffness: 120, damping: 4, restLength: 1.5 });
const rec = getJoint(world, j);
assert.equal(rec.stiffness, 120);
assert.equal(rec.damping, 4);
assert.equal(rec.restLength, 1.5);
console.log(rec.stiffness, rec.damping, rec.restLength);
```
**Out[1]=**
```text
120 4 1.5
```

### Scope

Install and then clear a frequency-based spring (`hertz`, `dampingRatio`, `targetAngle`) on a hinge joint.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 0, 1] });
setJointSpring(world, j, { hertz: 4, dampingRatio: 0.7, targetAngle: 0.5 });
const setHz = getJoint(world, j).axisSpring.hertz;
setJointSpring(world, j, {});
const cleared = getJoint(world, j).axisSpring;
assert.equal(setHz, 4);
assert.equal(cleared, undefined);
console.log(setHz, cleared);
```
**Out[2]=**
```text
4 undefined
```

### Properties and Relations

Updating a hinge spring preserves an independent velocity motor already set on the joint.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 0, 1], motorSpeed: 2, maxMotorTorque: 15 });
setJointSpring(world, j, { hertz: 2, dampingRatio: 0.5 });
const rec = getJoint(world, j);
assert.equal(rec.motor.speed, 2);
assert.equal(rec.axisSpring.hertz, 2);
console.log(rec.motor.speed, rec.axisSpring.hertz);
```
**Out[3]=**
```text
2 2
```

### Possible Issues

Negative `stiffness` or unknown spring setting keys throw.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [0, 1, 0] });
const j = addJoint(world, { type: 'spring', bodyA: a, bodyB: b, anchorA: [0, 0, 0], anchorB: [0, 1, 0], stiffness: 50 });
const errs = [];
for (const s of [{ stiffness: -10 }, { bogus: 1 }]) {
  try { setJointSpring(world, j, s); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError"]
```

## See Also

See [`setJointServo`](setJointServo.md) for force-capped PD servos and [`setPogoSpring`](setPogoSpring.md) for pogo joints.

[`setJointServo`](setJointServo.md) · [`setPogoSpring`](setPogoSpring.md) · [`setWheelSuspension`](setWheelSuspension.md) · [`addJoint`](addJoint.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L773`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L773)

<!-- END GENERATED -->
