[PhysJS Reference](../../index.md) / [Joints](index.md) / removeClutch

# removeClutch

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/clutch.ts:152`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/clutch.ts#L152)

**Usage**

```ts
removeClutch(world, id)
```

`removeClutch(world, id)` removes the named clutch from `world` and wakes its connected shaft bodies when active.

## Import

```ts
import { removeClutch } from '@danielsimonjr/physjs';
```

## Details

- Deletes `id` from `world.joints.clutches` (cleaning up the map when empty) and wakes connected bodies if the clutch was active.
- Throws `RangeError("unknown clutch <id>")` if no clutch with `id` exists.

### TypeScript signatures

```ts
function removeClutch(world: World, id: string): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addClutch, addJoint, createWorld, getClutchState, removeClutch } from '@danielsimonjr/physjs';
```

### Basic Examples

Add and remove a clutch and verify subsequent lookup throws `RangeError`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 30 });
removeClutch(world, 'c1');
assert.equal(world.joints.clutches, undefined);
let errName = '';
try { getClutchState(world, 'c1'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(world.joints.clutches, errName);
```
**Out[1]=**
```text
undefined RangeError
```

### Scope

Removing one clutch preserves other clutches in the same world.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'c1', ports: [s1, { fixed: true }], torqueLimit: 10 });
addClutch(world, { id: 'c2', ports: [s2, { fixed: true }], torqueLimit: 20 });
removeClutch(world, 'c1');
assert.equal(world.joints.clutches.size, 1);
assert.equal(getClutchState(world, 'c2').limits[1], 20);
console.log(world.joints.clutches.size, getClutchState(world, 'c2').limits[1]);
```
**Out[2]=**
```text
1 20
```

### Properties and Relations

Allows reusing the same clutch `id` after removal.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 10 });
removeClutch(world, 'c1');
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 50 });
assert.equal(getClutchState(world, 'c1').limits[1], 50);
console.log(getClutchState(world, 'c1').limits[1]);
```
**Out[3]=**
```text
50
```

### Possible Issues

Removing an unknown clutch ID throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { removeClutch(world, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addClutch`](addClutch.md), [`setClutch`](setClutch.md), and [`getClutchState`](getClutchState.md).

[`addClutch`](addClutch.md) · [`setClutch`](setClutch.md) · [`getClutchState`](getClutchState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/clutch.ts#L152`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/clutch.ts#L152)

<!-- END GENERATED -->
