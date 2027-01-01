[PhysJS Reference](../../index.md) / [URDF](index.md) / transmissionToJoint

# transmissionToJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-transmission.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-transmission.ts#L42)

**Usage**

```ts
transmissionToJoint(transmission, state)
```

`transmissionToJoint({ reduction, offset }, state)` maps a single-actuator `TransmissionState` (`{ position, speed, effort }`) from actuator space to joint space using ROS Control's signed `SimpleTransmission` formulas while preserving mechanical power.

## Import

```ts
import { transmissionToJoint } from '@danielsimonjr/physjs';
```

## Details

- Applies `position = state.position / n + offset`, `speed = state.speed / n`, and `effort = state.effort * n`, where `n = transmission.reduction` (signed gear ratio) and `offset = transmission.offset` (in joint units).
- Mechanical power is invariant across the gearbox: `joint.speed * joint.effort` equals `state.speed * state.effort` up to floating-point rounding. Negative reductions invert direction and torque sign consistently.
- Throws `RangeError` if `reduction` is `0`, if any input (`reduction`, `offset`, `position`, `speed`, `effort`) is non-finite, or if any computed output overflows to non-finite.

### TypeScript signatures

```ts
function transmissionToJoint({ reduction: n, offset }: Ratio, state: TransmissionState): TransmissionState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { transmissionToActuator, transmissionToJoint } from '@danielsimonjr/physjs';
```

### Basic Examples

Convert actuator coordinates across a 10:1 reduction with a `0.25` rad joint offset.

**In[1]:=**
```ts
const tx = { reduction: 10, offset: 0.25 };
const joint = transmissionToJoint(tx, { position: 5, speed: 20, effort: 3 });
assert.deepEqual(joint, { position: 0.75, speed: 2, effort: 30 });
console.log(JSON.stringify(joint));
```
**Out[1]=**
```text
{"position":0.75,"speed":2,"effort":30}
```

### Scope

Signed negative reductions invert shaft direction and torque while still adding the joint-space offset.

**In[2]:=**
```ts
const tx = { reduction: -4, offset: 1 };
const joint = transmissionToJoint(tx, { position: 8, speed: 12, effort: 2.5 });
assert.deepEqual(joint, { position: -1, speed: -3, effort: -10 });
console.log(JSON.stringify(joint));
```
**Out[2]=**
```text
{"position":-1,"speed":-3,"effort":-10}
```

### Properties and Relations

Preserves shaft power (`speed * effort`) and round-trips through `transmissionToActuator` (exactly for these values).

**In[3]:=**
```ts
const tx = { reduction: 5, offset: -0.5 };
const act = { position: 12.5, speed: 15, effort: 4 };
const joint = transmissionToJoint(tx, act);
const back = transmissionToActuator(tx, joint);
assert.equal(joint.speed * joint.effort, act.speed * act.effort);
assert.deepEqual(back, act);
console.log(joint.speed * joint.effort, JSON.stringify(back));
```
**Out[3]=**
```text
60 {"position":12.5,"speed":15,"effort":4}
```

### Possible Issues

Zero reduction, non-finite inputs, or an overflowing output throw `RangeError`.

**In[4]:=**
```ts
const errs = [];
for (const fn of [
  () => transmissionToJoint({ reduction: 0, offset: 0 }, { position: 0, speed: 0, effort: 0 }),
  () => transmissionToJoint({ reduction: 2, offset: 0 }, { position: NaN, speed: 0, effort: 0 }),
  () => transmissionToJoint({ reduction: 1e308, offset: 0 }, { position: 0, speed: 0, effort: 10 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`transmissionToActuator`](transmissionToActuator.md) for the inverse mapping, [`commandUrdfActuator`](commandUrdfActuator.md) to command a URDF actuator, and [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) for paired transmissions.

[`transmissionToActuator`](transmissionToActuator.md) · [`commandUrdfActuator`](commandUrdfActuator.md) · [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) · [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-transmission.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-transmission.ts#L42)

<!-- END GENERATED -->
