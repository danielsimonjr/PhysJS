[PhysJS Reference](../../index.md) / [Joints](index.md) / addJoint

# addJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:178`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/joints.ts#L178)

**Usage**

```ts
addJoint(world, descriptor)
```

`addJoint(world, descriptor)` validates a `JointDescriptor`, inserts the live joint connecting two distinct bodies (`bodyA` and `bodyB`) from their current poses, wakes both bodies, and returns its new `JointHandle`.

## Import

```ts
import { addJoint } from '@danielsimonjr/physjs';
```

## Details

- Validates `descriptor.type` against `JOINT_TYPES` and `world.dims` (`2` or `3`), rejects unknown descriptor keys (`TypeError`), requires two distinct live body handles (`RangeError("a joint needs two different bodies")`), and reads `anchorA` (and optional `anchorB`, defaulting to `anchorA`) in world coordinates.
- Unless `collideConnected: true` is passed, contacts between `bodyA` and `bodyB` are suppressed while the joint is enabled. Optional `userData` is stored on the joint handle.
- Initializes the relative reference orientation `conj(qA) * qB` from the bodies' current poses, stored as a scalar-first quaternion `[w, x, y, z]` in both 2-D and 3-D, and wakes both connected bodies.

### TypeScript signatures

```ts
function addJoint(world: World, descriptor: JointDescriptor): JointHandle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, getJointUserData } from '@danielsimonjr/physjs';
```

### Basic Examples

Add a 3-D hinge joint between a static frame and a dynamic door.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const frame = addBody(world, { type: 'static' });
const door = addBody(world, { type: 'dynamic', mass: 5, inertia: [1, 1, 1], position: [0.5, 0, 0] });
const j = addJoint(world, { type: 'hinge', bodyA: frame, bodyB: door, anchorA: [0, 0, 0], axis: [0, 1, 0] });
const rec = getJoint(world, j);
assert.equal(rec.type, 'hinge');
assert.equal(rec.bodyA, frame);
assert.equal(rec.bodyB, door);
assert.equal(rec.collideConnected, false);
console.log(rec.type, rec.collideConnected);
```
**Out[1]=**
```text
hinge false
```

### Scope

Create a 2-D spring joint with `collideConnected: true` and custom `userData`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -9.81] });
const a = addBody(world, { type: 'static', position: [0, 2] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [0.1], position: [0, 0] });
const j = addJoint(world, {
  type: 'spring', bodyA: a, bodyB: b, anchorA: [0, 2], anchorB: [0, 0],
  stiffness: 100, damping: 2, collideConnected: true, userData: { tag: 'coil' }
});
const rec = getJoint(world, j);
assert.equal(rec.type, 'spring');
assert.equal(rec.restLength, 2);
assert.equal(rec.collideConnected, true);
assert.deepEqual(getJointUserData(world, j), { tag: 'coil' });
console.log(rec.type, rec.restLength, rec.collideConnected);
```
**Out[2]=**
```text
spring 2 true
```

### Properties and Relations

When `anchorB` is omitted, it defaults to `anchorA` in world coordinates.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static', position: [0, 0, 0] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [2, 0, 0] });
const j = addJoint(world, { type: 'distance', bodyA: a, bodyB: b, anchorA: [1, 0, 0] });
const rec = getJoint(world, j);
assert.deepEqual(rec.localAnchorA, [1, 0, 0]);
assert.deepEqual(rec.localAnchorB, [-1, 0, 0]);
console.log(JSON.stringify(rec.localAnchorA), JSON.stringify(rec.localAnchorB));
```
**Out[3]=**
```text
[1,0,0] [-1,0,0]
```

### Possible Issues

Connecting a body to itself, requesting an unknown joint type, or using a 3-D-only joint in 2-D throws `RangeError`.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(w2, { type: 'static' });
const b = addBody(w2, { type: 'dynamic', mass: 1, inertia: [1] });
const errs = [];
for (const desc of [
  { type: 'distance', bodyA: a, bodyB: a, anchorA: [0, 0] },
  { type: 'bogus', bodyA: a, bodyB: b, anchorA: [0, 0] },
  { type: 'universal', bodyA: a, bodyB: b, anchorA: [0, 0], axis: [1, 0], secondaryAxis: [0, 1] }
]) {
  try { addJoint(w2, desc); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`getJoint`](getJoint.md), [`removeJoint`](removeJoint.md), and [`getJointCoordinate`](getJointCoordinate.md) to inspect and manage joints.

[`getJoint`](getJoint.md) · [`removeJoint`](removeJoint.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L178`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/joints.ts#L178)

<!-- END GENERATED -->
