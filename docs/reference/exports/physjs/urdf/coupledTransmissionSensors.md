[PhysJS Reference](../../index.md) / [URDF](index.md) / coupledTransmissionSensors

# coupledTransmissionSensors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:125`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/urdf-coupled.ts#L125)

**Usage**

```ts
coupledTransmissionSensors(tx, absolutePosition, torqueSensor)
```

`coupledTransmissionSensors(tx, absolutePosition, torqueSensor)` maps actuator-side ROS Control absolute encoder positions and torque-sensor readings into joint-space `{ absolutePosition, torqueSensor }`.

## Import

```ts
import { coupledTransmissionSensors } from '@danielsimonjr/physjs';
```

## Details

- Calls `coupledTransmissionToJoints(tx, ports(p, [0, 0], t), "ros")` internally, so torque-sensor mapping always follows the ROS Control 0.20.0 effort convention. Without the encoder bypass, `absolutePosition` is the transformed pair including the joint `offsets`.
- When `tx.ignoreTransmissionAbsoluteEncoder` is `true` (valid only for `"differential"` transmissions), `absolutePosition` bypasses the differential transform and returns the swapped input channels `[absolutePosition[1], absolutePosition[0]]`, matching ROS Control's differential absolute encoder bypass, while `torqueSensor` still transforms through the differential.
- Throws `TypeError` if `absolutePosition` or `torqueSensor` is not a 2-element numeric pair, and `RangeError` for non-finite values, zero reductions, or enabling `ignoreTransmissionAbsoluteEncoder` on `"fourBar"`.

### TypeScript signatures

```ts
function coupledTransmissionSensors(tx: CoupledTransmission, absolutePosition: Pair, torqueSensor: Pair): { absolutePosition: readonly [number, number]; torqueSensor: readonly [number, number]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { coupledTransmissionSensors } from '@danielsimonjr/physjs';
```

### Basic Examples

Map differential absolute encoders and torque sensors to joint space.

**In[1]:=**
```ts
const diff = { type: 'differential', actuatorReduction: [2, 2], jointReduction: [1, 1], offsets: [0, 0] };
const out = coupledTransmissionSensors(diff, [4, 2], [5, 3]);
assert.deepEqual(out.absolutePosition, [1.5, 0.5]);
assert.deepEqual(out.torqueSensor, [16, 4]);
console.log(JSON.stringify(out));
```
**Out[1]=**
```text
{"absolutePosition":[1.5,0.5],"torqueSensor":[16,4]}
```

### Scope

With `ignoreTransmissionAbsoluteEncoder: true` on a differential, absolute encoder channels swap without applying reductions while torque sensors still transform.

**In[2]:=**
```ts
const diff = {
  type: 'differential', actuatorReduction: [2, 2], jointReduction: [1, 1],
  offsets: [0.5, -0.5], ignoreTransmissionAbsoluteEncoder: true
};
const out = coupledTransmissionSensors(diff, [1.2, 3.4], [5, 3]);
assert.deepEqual(out.absolutePosition, [3.4, 1.2]);
assert.deepEqual(out.torqueSensor, [16, 4]);
console.log(JSON.stringify(out));
```
**Out[2]=**
```text
{"absolutePosition":[3.4,1.2],"torqueSensor":[16,4]}
```

### Properties and Relations

For a four-bar linkage, `torqueSensor` follows the `"ros"` effort convention (`[u*s, v*(t - u*s)]`).

**In[3]:=**
```ts
const fourBar = { type: 'fourBar', actuatorReduction: [2, 3], jointReduction: [1, 2], offsets: [0, 0] };
const out = coupledTransmissionSensors(fourBar, [2, 9], [5, 4]);
assert.deepEqual(out.absolutePosition, [1, 1]);
assert.deepEqual(out.torqueSensor, [10, 4]);
console.log(JSON.stringify(out));
```
**Out[3]=**
```text
{"absolutePosition":[1,1],"torqueSensor":[10,4]}
```

### Possible Issues

Enabling `ignoreTransmissionAbsoluteEncoder` on a `fourBar` transmission or passing wrong pair lengths throws immediately.

**In[4]:=**
```ts
const errs = [];
for (const fn of [
  () => coupledTransmissionSensors({ type: 'fourBar', actuatorReduction: [1, 1], jointReduction: [1, 1], offsets: [0, 0], ignoreTransmissionAbsoluteEncoder: true }, [0, 0], [0, 0]),
  () => coupledTransmissionSensors({ type: 'differential', actuatorReduction: [1, 1], jointReduction: [1, 1], offsets: [0, 0] }, [0], [0, 0])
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

See [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) for the underlying `"ros"` map and [`importUrdf`](importUrdf.md) for parsing `<ignoreTransmissionAbsoluteEncoder/>` tags.

[`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) · [`importUrdf`](importUrdf.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L125`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/urdf-coupled.ts#L125)

<!-- END GENERATED -->
