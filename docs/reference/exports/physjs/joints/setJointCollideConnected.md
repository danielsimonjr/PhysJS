[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointCollideConnected

# setJointCollideConnected

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:623`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L623)

**Usage**

```ts
setJointCollideConnected(world, handle, collideConnected)
```

`setJointCollideConnected(world, handle, collideConnected)` updates whether `bodyA` and `bodyB` may collide with each other across `handle`, waking both bodies whenever the flag changes.

## Import

```ts
import { setJointCollideConnected } from '@danielsimonjr/physjs';
```

## Details

- Requires a live joint handle (`RangeError` otherwise) and a boolean `collideConnected` (`TypeError("collideConnected must be a boolean")` otherwise).
- If another enabled joint between the same pair has `collideConnected: false`, that other joint still suppresses pair contacts. No-op if the flag already matches.

### TypeScript signatures

```ts
function setJointCollideConnected(world: World, handle: JointHandle, collideConnected: boolean): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, setJointCollideConnected } from '@danielsimonjr/physjs';
```

### Basic Examples

Enable collisions between two hinge-connected bodies.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 1, 0] });
assert.equal(getJoint(world, j).collideConnected, false);
setJointCollideConnected(world, j, true);
assert.equal(getJoint(world, j).collideConnected, true);
console.log(getJoint(world, j).collideConnected);
```
**Out[1]=**
```text
true
```

### Scope

Can be toggled back to `false` to re-suppress contacts.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const j = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, 0], collideConnected: true });
setJointCollideConnected(world, j, false);
assert.equal(getJoint(world, j).collideConnected, false);
console.log(getJoint(world, j).collideConnected);
```
**Out[2]=**
```text
false
```

### Properties and Relations

Calling with the existing boolean value leaves the joint record unchanged.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'distance', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const before = getJoint(world, j);
setJointCollideConnected(world, j, false);
assert.equal(getJoint(world, j), before);
console.log(getJoint(world, j) === before);
```
**Out[3]=**
```text
true
```

### Possible Issues

Non-boolean `collideConnected` throws `TypeError`, and an invalid joint handle throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'distance', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const errs = [];
for (const fn of [
  () => setJointCollideConnected(world, j, 1),
  () => setJointCollideConnected(world, 999, true)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","RangeError"]
```

## See Also

See [`addJoint`](addJoint.md) and [`getJoint`](getJoint.md) for joint setup and inspection.

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`removeJoint`](removeJoint.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L623`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L623)

<!-- END GENERATED -->
