[PhysJS Reference](../../index.md) / [URDF](index.md) / coupledTransmissionToActuators

# coupledTransmissionToActuators

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:104`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-coupled.ts#L104)

**Usage**

```ts
coupledTransmissionToActuators(tx, states, convention?)
```

`coupledTransmissionToActuators(tx, states, convention?)` maps a pair of joint `TransmissionState` records `[joint1, joint2]` back to actuator space `[actuator1, actuator2]` for a `differential` or `fourBar` coupled transmission.

## Import

```ts
import { coupledTransmissionToActuators } from '@danielsimonjr/physjs';
```

## Details

- Kinematic mapping (`p = q1 - x`, `q = q2 - y` for positions, or speeds without offset): for `"differential"`, `[(p*u + q*v)*a, (p*u - q*v)*b]`; for `"fourBar"`, `[p*u*a, (p + q*v)*b]`.
- Effort mapping (`s = tau1 / u`, `t = tau2 / v`): for `"differential"`, `[(s + t)/(2a), (s - t)/(2b)]`. For `"fourBar"`, default `convention = "physical"` uses `[(tau1 - t)/(u*a), t/b]`, whereas `convention = "ros"` uses `[s/a, (tau1 + t)/b]`.
- Inverse (up to floating-point rounding) of `coupledTransmissionToJoints` for the same `tx` and `convention`, preserving total power under `"physical"`.
- Throws `TypeError` when `states`, reductions or offsets are not 2-element sequences and `RangeError` for invalid transmission type/convention, zero reductions, or non-finite values.

### TypeScript signatures

```ts
function coupledTransmissionToActuators(tx: CoupledTransmission, states: Pair<TransmissionState>, convention?: TransmissionEffortConvention): Pair<TransmissionState>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { coupledTransmissionToActuators, coupledTransmissionToJoints } from '@danielsimonjr/physjs';
```

### Basic Examples

Map differential joint states back to actuator coordinates, speeds, and torques.

**In[1]:=**
```ts
const diff = { type: 'differential', actuatorReduction: [2, 2], jointReduction: [1, 1], offsets: [0.1, -0.1] };
const acts = coupledTransmissionToActuators(diff, [
  { position: 1.6, speed: 2, effort: 16 },
  { position: 0.4, speed: 1, effort: 4 }
]);
assert.ok(Math.abs(acts[0].position - 4) < 1e-12 && Math.abs(acts[1].position - 2) < 1e-12);
assert.deepEqual([acts[0].speed, acts[1].speed], [6, 2]);
assert.deepEqual([acts[0].effort, acts[1].effort], [5, 3]);
console.log(acts.map((a) => [Number(a.position.toFixed(2)), a.speed, a.effort]).join(' | '));
```
**Out[1]=**
```text
4,6,5 | 2,2,3
```

### Scope

Invert both `"physical"` and `"ros"` four-bar effort conventions.

**In[2]:=**
```ts
const fourBar = { type: 'fourBar', actuatorReduction: [2, 3], jointReduction: [1, 2], offsets: [0, 0] };
const physAct = coupledTransmissionToActuators(fourBar, [
  { position: 1, speed: 2, effort: 22 },
  { position: 1, speed: 0, effort: 24 }
], 'physical');
const rosAct = coupledTransmissionToActuators(fourBar, [
  { position: 1, speed: 2, effort: 10 },
  { position: 1, speed: 0, effort: 4 }
], 'ros');
assert.deepEqual([physAct[0].effort, physAct[1].effort], [5, 4]);
assert.deepEqual([rosAct[0].effort, rosAct[1].effort], [5, 4]);
console.log(JSON.stringify([physAct[0].effort, physAct[1].effort]), JSON.stringify([rosAct[0].effort, rosAct[1].effort]));
```
**Out[2]=**
```text
[5,4] [5,4]
```

### Properties and Relations

Round-trips with `coupledTransmissionToJoints` for both conventions.

**In[3]:=**
```ts
const fourBar = { type: 'fourBar', actuatorReduction: [2, -3], jointReduction: [1.5, 2], offsets: [0.5, -0.25] };
const joints = [
  { position: 1.2, speed: -0.4, effort: 9 },
  { position: -0.8, speed: 0.6, effort: -6 }
];
let back;
for (const convention of ['physical', 'ros']) {
  back = coupledTransmissionToJoints(fourBar, coupledTransmissionToActuators(fourBar, joints, convention), convention);
  assert.ok(Math.abs(back[0].position - joints[0].position) < 1e-12);
  assert.ok(Math.abs(back[1].effort - joints[1].effort) < 1e-12);
}
console.log(Number(back[0].position.toFixed(2)), Number(back[1].effort.toFixed(2)));
```
**Out[3]=**
```text
1.2 -6
```

### Possible Issues

Unknown `convention` or non-finite state entries throw `RangeError`.

**In[4]:=**
```ts
const tx = { type: 'differential', actuatorReduction: [1, 1], jointReduction: [1, 1], offsets: [0, 0] };
const ok = { position: 0, speed: 0, effort: 0 };
const errs = [];
for (const fn of [
  () => coupledTransmissionToActuators(tx, [ok, ok], 'legacy'),
  () => coupledTransmissionToActuators(tx, [{ position: Infinity, speed: 0, effort: 0 }, ok])
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError"]
```

## See Also

See [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) for the forward map and [`getUrdfTransmissionState`](getUrdfTransmissionState.md) for live coupled robot state.

[`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) · [`getUrdfTransmissionState`](getUrdfTransmissionState.md) · [`commandUrdfTransmission`](commandUrdfTransmission.md) · [`transmissionToActuator`](transmissionToActuator.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L104`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-coupled.ts#L104)

<!-- END GENERATED -->
