[PhysJS Reference](../../index.md) / [Joints](index.md) / addTorqueConverter

# addTorqueConverter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/torque-converter.ts:337`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/torque-converter.ts#L337)

**Usage**

```ts
addTorqueConverter(world, spec)
```

`addTorqueConverter(world, spec)` attaches a hydrodynamic torque converter (`capacityFactor` and `torqueRatio` curves, optional oil `thermal` model) to three continuous-angle rotary joints `[pump, turbine, stator]` (at most one `{ fixed: true }`, typically the stator).

## Import

```ts
import { addTorqueConverter } from '@danielsimonjr/physjs';
```

## Details

- Accepts `spec = { id, ports: [pump, turbine, stator], capacityFactor, torqueRatio, speedReference?, thermal? }`.
- Registers the converter on `world.joints.torqueConverters` (throwing `RangeError("duplicate torque converter id")` on duplicates) and wakes connected shafts.

### TypeScript signatures

```ts
function addTorqueConverter(world: World, spec: TorqueConverterDescriptor<JointHandle>): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addTorqueConverter, createWorld, getTorqueConverterState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Attach a torque converter between a spinning pump and stationary turbine on a fixed stator, and step once.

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
step(world, 0.1);
const st = getTorqueConverterState(world, 'tc');
assert.ok(st.speeds[1] > 0 && st.speeds[0] < 10);
assert.ok(st.torques[1] > 0);
console.log(st.speeds[1] > 0, st.speeds[0] < 10);
```
**Out[1]=**
```text
true true
```

### Scope

Supports a live third shaft for a rotating stator, which receives the reaction torque.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const b3 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s3 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b3, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const tcMap = {
  capacityFactor: [[0, 0.1], [0.9, 0.1], [1.0, 0.05]],
  torqueRatio: [[0, 2.0], [0.85, 1.0], [1.0, 1.0]]
};
addTorqueConverter(world, { id: 'tc', ports: [s1, s2, s3], ...tcMap });
step(world, 0.1);
const st = getTorqueConverterState(world, 'tc');
assert.equal(st.speeds.length, 3);
assert.ok(st.speeds[1] > 0);
assert.ok(st.speeds[2] < 0 && st.torques[2] < 0);
console.log(st.speeds.length, st.speeds[1] > 0);
```
**Out[2]=**
```text
3 true
```

### Properties and Relations

Applied converter torques on pump, turbine, and stator sum to zero.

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
step(world, 0.1);
const st = getTorqueConverterState(world, 'tc');
const sum = st.torques[0] + st.torques[1] + st.torques[2];
assert.ok(Math.abs(sum) < 1e-9);
console.log(Number(sum.toFixed(6)));
```
**Out[3]=**
```text
0
```

### Possible Issues

Duplicate converter IDs or unknown keys throw immediately.

**In[4]:=**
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
const errs = [];
for (const fn of [
  () => addTorqueConverter(world, { id: 'tc', ports: [s1, s2, { fixed: true }], ...tcMap }),
  () => addTorqueConverter(world, { id: 'tc2', ports: [s1, s2, { fixed: true }], ...tcMap, extra: 1 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError"]
```

## See Also

See [`evaluateTorqueConverter`](evaluateTorqueConverter.md), [`getTorqueConverterState`](getTorqueConverterState.md), and [`removeTorqueConverter`](removeTorqueConverter.md).

[`evaluateTorqueConverter`](evaluateTorqueConverter.md) · [`getTorqueConverterState`](getTorqueConverterState.md) · [`removeTorqueConverter`](removeTorqueConverter.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/torque-converter.ts#L337`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/torque-converter.ts#L337)

<!-- END GENERATED -->
