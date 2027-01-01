[PhysJS Reference](../../index.md) / [URDF](index.md) / coupledTransmissionToJoints

# coupledTransmissionToJoints

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/urdf-coupled.ts#L80)

**Usage**

```ts
coupledTransmissionToJoints(tx, states, convention?)
```

`coupledTransmissionToJoints(tx, states, convention?)` maps a pair of actuator `TransmissionState` records `[actuator1, actuator2]` to joint space `[joint1, joint2]` for a `differential` or `fourBar` coupled transmission.

## Import

```ts
import { coupledTransmissionToJoints } from '@danielsimonjr/physjs';
```

## Details

- Parameters `tx` specifies `type` (`"differential"` or `"fourBar"`), `actuatorReduction: [a, b]`, `jointReduction: [u, v]`, `offsets: [x, y]`, and optional `ignoreTransmissionAbsoluteEncoder` (allowed only for `"differential"`).
- Kinematic mapping: for `"differential"`, `q1 = (p1/a + p2/b) / (2u) + x`, `q2 = (p1/a - p2/b) / (2v) + y`; for `"fourBar"`, `q1 = p1 / (u*a) + x`, `q2 = (p2/b - p1/(u*a)) / v + y`. Speeds follow the same linear transform without offsets.
- Effort mapping (`s = t1*a`, `t = t2*b`): for `"differential"`, `[u*(s + t), v*(s - t)]` under both conventions. For `"fourBar"`, default `convention = "physical"` uses `[u*s + t, v*t]` (conserving total power `w_j . tau_j = w_a . tau_a`), whereas `convention = "ros"` uses ROS Control 0.20.0's `[u*s, v*(t - u*s)]`.
- Validation: `states`, reductions or offsets that are not 2-element sequences throw `TypeError`; unknown `type` or `convention`, zero reduction, non-finite values, or `ignoreTransmissionAbsoluteEncoder: true` on `"fourBar"` throws `RangeError`.

### TypeScript signatures

```ts
function coupledTransmissionToJoints(tx: CoupledTransmission, states: Pair<TransmissionState>, convention?: TransmissionEffortConvention): Pair<TransmissionState>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { coupledTransmissionToActuators, coupledTransmissionToJoints } from '@danielsimonjr/physjs';
```

### Basic Examples

Map differential actuator states into joint space and verify common-mode vs differential motion.

**In[1]:=**
```ts
const diff = { type: 'differential', actuatorReduction: [2, 2], jointReduction: [1, 1], offsets: [0.1, -0.1] };
const joints = coupledTransmissionToJoints(diff, [
  { position: 4, speed: 6, effort: 5 },
  { position: 2, speed: 2, effort: 3 }
]);
assert.ok(Math.abs(joints[0].position - 1.6) < 1e-12);
assert.ok(Math.abs(joints[1].position - 0.4) < 1e-12);
assert.deepEqual([joints[0].speed, joints[1].speed], [2, 1]);
assert.deepEqual([joints[0].effort, joints[1].effort], [16, 4]);
console.log(joints.map((j) => [Number(j.position.toFixed(2)), j.speed, j.effort]).join(' | '));
```
**Out[1]=**
```text
1.6,2,16 | 0.4,1,4
```

### Scope

Compare `"physical"` (power-preserving) vs `"ros"` effort conventions on a four-bar linkage.

**In[2]:=**
```ts
const fourBar = { type: 'fourBar', actuatorReduction: [2, 3], jointReduction: [1, 2], offsets: [0, 0] };
const act = [
  { position: 2, speed: 4, effort: 5 },
  { position: 9, speed: 6, effort: 4 }
];
const phys = coupledTransmissionToJoints(fourBar, act, 'physical');
const ros = coupledTransmissionToJoints(fourBar, act, 'ros');
assert.deepEqual([phys[0].effort, phys[1].effort], [22, 24]);
assert.deepEqual([ros[0].effort, ros[1].effort], [10, 4]);
console.log(JSON.stringify([phys[0].effort, phys[1].effort]), JSON.stringify([ros[0].effort, ros[1].effort]));
```
**Out[2]=**
```text
[22,24] [10,4]
```

### Properties and Relations

Under the default `"physical"` convention, total power is conserved and `coupledTransmissionToActuators` inverts the map (up to floating-point rounding).

**In[3]:=**
```ts
const fourBar = { type: 'fourBar', actuatorReduction: [2, 3], jointReduction: [1, 2], offsets: [0.2, -0.3] };
const act = [
  { position: 4, speed: 6, effort: 5 },
  { position: 9, speed: 3, effort: 4 }
];
const joints = coupledTransmissionToJoints(fourBar, act);
const pAct = act[0].speed * act[0].effort + act[1].speed * act[1].effort;
const pJoint = joints[0].speed * joints[0].effort + joints[1].speed * joints[1].effort;
const back = coupledTransmissionToActuators(fourBar, joints);
assert.equal(pAct, 42);
assert.ok(Math.abs(pJoint - pAct) < 1e-12);
assert.ok(Math.abs(back[0].position - act[0].position) < 1e-12 && Math.abs(back[1].effort - act[1].effort) < 1e-12);
console.log(pAct, pJoint);
```
**Out[3]=**
```text
42 42
```

### Possible Issues

Zero reductions, wrong state tuple length, or `ignoreTransmissionAbsoluteEncoder: true` on `fourBar` throw immediately.

**In[4]:=**
```ts
const s = { position: 0, speed: 0, effort: 0 };
const errs = [];
for (const fn of [
  () => coupledTransmissionToJoints({ type: 'differential', actuatorReduction: [0, 1], jointReduction: [1, 1], offsets: [0, 0] }, [s, s]),
  () => coupledTransmissionToJoints({ type: 'differential', actuatorReduction: [1, 1], jointReduction: [1, 1], offsets: [0, 0] }, [s]),
  () => coupledTransmissionToJoints({ type: 'fourBar', actuatorReduction: [1, 1], jointReduction: [1, 1], offsets: [0, 0], ignoreTransmissionAbsoluteEncoder: true }, [s, s])
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError","RangeError"]
```

## See Also

See [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) for the inverse transform, [`coupledTransmissionSensors`](coupledTransmissionSensors.md) for ROS encoders/torque sensors, and [`commandUrdfTransmission`](commandUrdfTransmission.md) for live actuation.

[`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) · [`coupledTransmissionSensors`](coupledTransmissionSensors.md) · [`commandUrdfTransmission`](commandUrdfTransmission.md) · [`getUrdfTransmissionState`](getUrdfTransmissionState.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/urdf-coupled.ts#L80)

<!-- END GENERATED -->
