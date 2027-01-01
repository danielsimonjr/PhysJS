[PhysJS Reference](../../index.md) / [Joints](index.md) / getTorqueConverterState

# getTorqueConverterState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/torque-converter.ts:363`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/torque-converter.ts#L363)

**Usage**

```ts
getTorqueConverterState(world, id)
```

`getTorqueConverterState(world, id)` reads the live hydrodynamic map evaluation (`speedRatio`, `slippage`, `capacityFactor`, `torqueRatio`, `flowTorques`, `powerLoss`) alongside live port `positions`/`speeds`, last-step applied `impulses`/`torques`, `enabled`, and optional oil `thermal` telemetry.

## Import

```ts
import { getTorqueConverterState } from '@danielsimonjr/physjs';
```

## Details

- Separates instantaneous map `flowTorques` (evaluated at current shaft speeds) from the last step's solver-applied `torques` and `impulses`.
- Throws `RangeError("unknown torque converter <id>")` if `id` is not registered on `world`.

### TypeScript signatures

```ts
function getTorqueConverterState(world: World, id: string): TorqueConverterState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addTorqueConverter, createWorld, getTorqueConverterState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect initial `flowTorques` before stepping and applied `torques` after stepping.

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
const before = getTorqueConverterState(world, 'tc');
step(world, 0.1);
const after = getTorqueConverterState(world, 'tc');
assert.equal(before.enabled, true);
assert.equal(before.speedRatio, 0);
assert.equal(before.torques[1], 0);
assert.ok(before.flowTorques[1] > 0 && after.torques[1] > 0);
console.log(before.speedRatio, before.flowTorques[1] > 0, after.torques[1] > 0);
```
**Out[1]=**
```text
0 true true
```

### Scope

Exposes `positions` and `speeds` for all three ports (`[pump, turbine, stator]`), with `{ fixed: true }` reported as `0`.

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
const st = getTorqueConverterState(world, 'tc');
assert.deepEqual(st.speeds, [10, 0, 0]);
assert.equal(st.positions.length, 3);
assert.equal(st.positions[2], 0);
console.log(JSON.stringify(st.speeds));
```
**Out[2]=**
```text
[10,0,0]
```

### Properties and Relations

`slippage` equals `1 - speedRatio` and `powerLoss >= 0`.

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
assert.ok(Math.abs(st.slippage - (1 - st.speedRatio)) < 1e-12);
assert.ok(st.powerLoss >= 0);
console.log(Math.abs(st.slippage - (1 - st.speedRatio)) < 1e-12, st.powerLoss >= 0);
```
**Out[3]=**
```text
true true
```

### Possible Issues

Querying an unknown converter ID throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { getTorqueConverterState(world, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addTorqueConverter`](addTorqueConverter.md), [`evaluateTorqueConverter`](evaluateTorqueConverter.md), and [`removeTorqueConverter`](removeTorqueConverter.md).

[`addTorqueConverter`](addTorqueConverter.md) · [`evaluateTorqueConverter`](evaluateTorqueConverter.md) · [`removeTorqueConverter`](removeTorqueConverter.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/torque-converter.ts#L363`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/torque-converter.ts#L363)

<!-- END GENERATED -->
