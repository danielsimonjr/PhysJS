[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointLimits

# setJointLimits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1449`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L1449)

**Usage**

```ts
setJointLimits(world, handle, limits?)
```

`setJointLimits(world, handle, limits?)` sets or replaces the `[lower, upper]` travel or angular stops on a driven single-axis joint (`hinge`, `revolute`, `prismatic`, `distance`, `wheel`, `cylindrical`, `screw`, `planar`, `pointOnLine`), or removes both stops when `limits` is omitted.

## Import

```ts
import { setJointLimits } from '@danielsimonjr/physjs';
```

## Details

- Requires a live driven joint (`RangeError` for `fixed`, `spring`, `rope`, etc.). Bounds are ordered. Angular bounds are in radians, strictly between `-pi` and `pi` unless the joint tracks a continuous angle (`continuousAngle: true`, or `screw`); linear bounds are in metres, and a `distance` joint needs a non-negative lower bound.
- Wakes both connected bodies and preserves any active motor, servo, or spring.

### TypeScript signatures

```ts
function setJointLimits(world: World, handle: JointHandle, limits?: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, setJointLimits } from '@danielsimonjr/physjs';
```

### Basic Examples

Set and then remove angular limits on a 3-D hinge joint.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 1, 0] });
setJointLimits(world, j, [-1, 1]);
const set = getJoint(world, j).limits;
setJointLimits(world, j);
const cleared = getJoint(world, j).limits;
assert.deepEqual(set, [-1, 1]);
assert.equal(cleared, undefined);
console.log(JSON.stringify(set), cleared);
```
**Out[1]=**
```text
[-1,1] undefined
```

### Scope

Set linear travel limits in metres on a `prismatic` joint.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'prismatic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
setJointLimits(world, j, [-0.5, 1.5]);
assert.deepEqual(getJoint(world, j).limits, [-0.5, 1.5]);
console.log(JSON.stringify(getJoint(world, j).limits));
```
**Out[2]=**
```text
[-0.5,1.5]
```

### Properties and Relations

With `continuousAngle: true`, hinge limits can exceed `+-pi` radians.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
setJointLimits(world, j, [-6, 6]);
assert.deepEqual(getJoint(world, j).limits, [-6, 6]);
console.log(JSON.stringify(getJoint(world, j).limits));
```
**Out[3]=**
```text
[-6,6]
```

### Possible Issues

Inverted bounds or calling on a non-driven `fixed` joint throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const h = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 1, 0] });
const f = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const errs = [];
for (const fn of [
  () => setJointLimits(world, h, [1, -1]),
  () => setJointLimits(world, f, [-1, 1])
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

See [`setJointAxisLimits`](setJointAxisLimits.md) for `generic`/`spherical` axes and [`setJointMotor`](setJointMotor.md) for drives.

[`setJointAxisLimits`](setJointAxisLimits.md) · [`setJointMotor`](setJointMotor.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1449`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L1449)

<!-- END GENERATED -->
