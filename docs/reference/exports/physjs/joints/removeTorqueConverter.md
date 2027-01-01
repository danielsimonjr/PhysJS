[PhysJS Reference](../../index.md) / [Joints](index.md) / removeTorqueConverter

# removeTorqueConverter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/torque-converter.ts:355`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/torque-converter.ts#L355)

**Usage**

```ts
removeTorqueConverter(world, id)
```

`removeTorqueConverter(world, id)` removes the named torque converter from `world` and wakes its connected shafts.

## Import

```ts
import { removeTorqueConverter } from '@danielsimonjr/physjs';
```

## Details

- Deletes `id` from `world.joints.torqueConverters` (cleaning up the map when empty) and wakes connected bodies.
- Throws `RangeError("unknown torque converter <id>")` if `id` is not registered.

### TypeScript signatures

```ts
function removeTorqueConverter(world: World, id: string): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addTorqueConverter, createWorld, getTorqueConverterState, removeTorqueConverter } from '@danielsimonjr/physjs';
```

### Basic Examples

Add and remove a torque converter cleanly.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const tcMap = {
  capacityFactor: [[0, 0.1], [0.9, 0.1], [1.0, 0.05]],
  torqueRatio: [[0, 2.0], [0.85, 1.0], [1.0, 1.0]]
};
addTorqueConverter(world, { id: 'tc', ports: [s1, s2, { fixed: true }], ...tcMap });
removeTorqueConverter(world, 'tc');
assert.equal(world.joints.torqueConverters, undefined);
let errName = '';
try { getTorqueConverterState(world, 'tc'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(world.joints.torqueConverters, errName);
```
**Out[1]=**
```text
undefined RangeError
```

### Scope

Keeps all connected rotary joints alive after removing the converter.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const tcMap = {
  capacityFactor: [[0, 0.1], [0.9, 0.1], [1.0, 0.05]],
  torqueRatio: [[0, 2.0], [0.85, 1.0], [1.0, 1.0]]
};
addTorqueConverter(world, { id: 'tc', ports: [s1, s2, { fixed: true }], ...tcMap });
removeTorqueConverter(world, 'tc');
assert.equal(world.joints.byHandle.size, 2);
console.log(world.joints.byHandle.size);
```
**Out[2]=**
```text
2
```

### Properties and Relations

Permits re-adding a torque converter with the same `id`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const tcMap = {
  capacityFactor: [[0, 0.1], [0.9, 0.1], [1.0, 0.05]],
  torqueRatio: [[0, 2.0], [0.85, 1.0], [1.0, 1.0]]
};
addTorqueConverter(world, { id: 'tc', ports: [s1, s2, { fixed: true }], ...tcMap });
removeTorqueConverter(world, 'tc');
addTorqueConverter(world, { id: 'tc', ports: [s1, s2, { fixed: true }], ...tcMap });
assert.equal(getTorqueConverterState(world, 'tc').enabled, true);
console.log(getTorqueConverterState(world, 'tc').enabled);
```
**Out[3]=**
```text
true
```

### Possible Issues

Removing an unknown converter ID throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { removeTorqueConverter(world, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addTorqueConverter`](addTorqueConverter.md) and [`getTorqueConverterState`](getTorqueConverterState.md).

[`addTorqueConverter`](addTorqueConverter.md) · [`getTorqueConverterState`](getTorqueConverterState.md) · [`evaluateTorqueConverter`](evaluateTorqueConverter.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/torque-converter.ts#L355`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/torque-converter.ts#L355)

<!-- END GENERATED -->
