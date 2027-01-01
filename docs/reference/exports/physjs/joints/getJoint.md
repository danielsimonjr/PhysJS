[PhysJS Reference](../../index.md) / [Joints](index.md) / getJoint

# getJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:452`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L452)

**Usage**

```ts
getJoint(world, handle)
```

`getJoint(world, handle)` returns the stored `JointRecord` for a live `JointHandle` in `world`, or `undefined` if the handle is invalid or has been removed.

## Import

```ts
import { getJoint } from '@danielsimonjr/physjs';
```

## Details

- Performs a direct `world.joints.byHandle.get(handle)` lookup without throwing on stale handles.
- The returned record exposes `type`, `bodyA`, `bodyB`, local anchors/axes, `collideConnected`, `enabled` (present only when `false`), limits, motors/servos/springs, and last-step `reaction` when available.

### TypeScript signatures

```ts
function getJoint(world: World, handle: JointHandle): JointRecord | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, removeJoint, setJointLimits, setJointMotor } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a live joint record and confirm its `type` and body handles.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'prismatic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
const rec = getJoint(world, j);
assert.equal(rec.type, 'prismatic');
assert.equal(rec.bodyA, a);
assert.equal(rec.bodyB, b);
console.log(rec.type, rec.bodyA === a, rec.bodyB === b);
```
**Out[1]=**
```text
prismatic true true
```

### Scope

Returns `undefined` after `removeJoint` or for an unknown handle.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const j = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, 0] });
removeJoint(world, j);
assert.equal(getJoint(world, j), undefined);
assert.equal(getJoint(world, 9999), undefined);
console.log(getJoint(world, j), getJoint(world, 9999));
```
**Out[2]=**
```text
undefined undefined
```

### Properties and Relations

A new `getJoint` call reflects later changes from setters such as `setJointMotor` and `setJointLimits`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 0, 1] });
setJointLimits(world, j, [-1, 1]);
setJointMotor(world, j, 2, 10);
const rec = getJoint(world, j);
assert.deepEqual(rec.limits, [-1, 1]);
assert.equal(rec.motor.speed, 2);
console.log(JSON.stringify(rec.limits), rec.motor.speed);
```
**Out[3]=**
```text
[-1,1] 2
```

### Possible Issues

Unlike setter functions, `getJoint` never throws on a missing handle—check for `undefined` before accessing fields.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const missing = getJoint(world, 42);
assert.equal(missing, undefined);
console.log(missing === undefined);
```
**Out[4]=**
```text
true
```

## See Also

See [`addJoint`](addJoint.md) to create joints and [`removeJoint`](removeJoint.md) to delete them.

[`addJoint`](addJoint.md) · [`removeJoint`](removeJoint.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L452`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L452)

<!-- END GENERATED -->
