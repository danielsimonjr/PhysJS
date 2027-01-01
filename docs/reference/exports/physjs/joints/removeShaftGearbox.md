[PhysJS Reference](../../index.md) / [Joints](index.md) / removeShaftGearbox

# removeShaftGearbox

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/shaft-gearbox.ts:439`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/shaft-gearbox.ts#L439)

**Usage**

```ts
removeShaftGearbox(world, id)
```

`removeShaftGearbox(world, id)` removes the named shaft gearbox from `world` and wakes its connected shafts.

## Import

```ts
import { removeShaftGearbox } from '@danielsimonjr/physjs';
```

## Details

- Deletes `id` from `world.joints.shaftGearboxes` (deleting the map when empty) and wakes connected shaft bodies.
- Throws `RangeError("unknown shaft gearbox <id>")` if `id` does not exist.

### TypeScript signatures

```ts
function removeShaftGearbox(world: World, id: string): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addShaftGearbox, createWorld, getShaftGearboxState, removeShaftGearbox } from '@danielsimonjr/physjs';
```

### Basic Examples

Add and remove a shaft gearbox cleanly.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftGearbox(world, { id: 'gb', ports: [s1, s2, { fixed: true }], gears: [3, 1.5], torqueLimit: 80, synchronizerTorque: 30 });
removeShaftGearbox(world, 'gb');
assert.equal(world.joints.shaftGearboxes, undefined);
let errName = '';
try { getShaftGearboxState(world, 'gb'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(world.joints.shaftGearboxes, errName);
```
**Out[1]=**
```text
undefined RangeError
```

### Scope

Preserves the underlying input and output rotary joints.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftGearbox(world, { id: 'gb', ports: [s1, s2, { fixed: true }], gears: [3, 1.5], torqueLimit: 80, synchronizerTorque: 30 });
removeShaftGearbox(world, 'gb');
assert.equal(world.joints.byHandle.size, 2);
console.log(world.joints.byHandle.size);
```
**Out[2]=**
```text
2
```

### Properties and Relations

Allows adding a replacement gearbox under the same `id`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftGearbox(world, { id: 'gb', ports: [s1, s2, { fixed: true }], gears: [3, 1.5], torqueLimit: 80, synchronizerTorque: 30 });
removeShaftGearbox(world, 'gb');
addShaftGearbox(world, { id: 'gb', ports: [s1, s2, { fixed: true }], gears: [4, 2], torqueLimit: 90, synchronizerTorque: 30 });
assert.equal(getShaftGearboxState(world, 'gb').ratio, 4);
console.log(getShaftGearboxState(world, 'gb').ratio);
```
**Out[3]=**
```text
4
```

### Possible Issues

Removing an unknown gearbox ID throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { removeShaftGearbox(world, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addShaftGearbox`](addShaftGearbox.md), [`setShaftGearbox`](setShaftGearbox.md), and [`getShaftGearboxState`](getShaftGearboxState.md).

[`addShaftGearbox`](addShaftGearbox.md) · [`setShaftGearbox`](setShaftGearbox.md) · [`getShaftGearboxState`](getShaftGearboxState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/shaft-gearbox.ts#L439`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/shaft-gearbox.ts#L439)

<!-- END GENERATED -->
