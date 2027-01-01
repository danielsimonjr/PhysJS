[PhysJS Reference](../../index.md) / [Joints](index.md) / removeJoint

# removeJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:402`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L402)

**Usage**

```ts
removeJoint(world, handle)
```

`removeJoint(world, handle)` deletes the live joint `handle` from `world`, clears its `userData` and any dependent shaft couplings, and wakes both formerly connected bodies.

## Import

```ts
import { removeJoint } from '@danielsimonjr/physjs';
```

## Details

- Removes the joint and its stored `userData`. Wakes `bodyA` and `bodyB` so sleeping bodies can respond to the release.
- Throws `RangeError` if `handle` is not a live joint in `world`.

### TypeScript signatures

```ts
function removeJoint(world: World, handle: JointHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getBodyJoints, getBodyType, getJoint, removeJoint } from '@danielsimonjr/physjs';
```

### Basic Examples

Remove a joint and verify `getJoint` returns `undefined`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [1, 0, 0] });
const j = addJoint(world, { type: 'distance', bodyA: a, bodyB: b, anchorA: [0, 0, 0], anchorB: [1, 0, 0] });
removeJoint(world, j);
assert.equal(getJoint(world, j), undefined);
console.log(getJoint(world, j));
```
**Out[1]=**
```text
undefined
```

### Scope

Removing a joint keeps both bodies alive in the world.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -9.81] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [1, 0] });
const j = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, 0] });
removeJoint(world, j);
const types = [getBodyType(world, a), getBodyType(world, b)];
assert.deepEqual(types, ['static', 'dynamic']);
assert.equal(getJoint(world, j), undefined);
console.log(...types);
```
**Out[2]=**
```text
static dynamic
```

### Properties and Relations

After removal, neither body lists the joint among its attached joints.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 1, 0] });
assert.deepEqual(getBodyJoints(world, a), [j]);
assert.deepEqual(getBodyJoints(world, b), [j]);
removeJoint(world, j);
const attachedA = getBodyJoints(world, a);
const attachedB = getBodyJoints(world, b);
assert.deepEqual(attachedA, []);
assert.deepEqual(attachedB, []);
console.log(attachedA.length, attachedB.length);
```
**Out[3]=**
```text
0 0
```

### Possible Issues

Removing the same joint handle twice throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const j = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, 0] });
removeJoint(world, j);
let errName = '';
try { removeJoint(world, j); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addJoint`](addJoint.md) to create joints and [`getJoint`](getJoint.md) to inspect live handles.

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`setJointCollideConnected`](setJointCollideConnected.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L402`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L402)

<!-- END GENERATED -->
