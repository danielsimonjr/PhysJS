[PhysJS Reference](../../index.md) / [URDF](index.md) / transmissionToActuator

# transmissionToActuator

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-transmission.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-transmission.ts#L55)

**Usage**

```ts
transmissionToActuator(transmission, state)
```

`transmissionToActuator({ reduction, offset }, state)` maps a single-joint `TransmissionState` (`{ position, speed, effort }`) from joint space to actuator space using the inverse ROS Control `SimpleTransmission` formulas.

## Import

```ts
import { transmissionToActuator } from '@danielsimonjr/physjs';
```

## Details

- Applies `position = (state.position - offset) * n`, `speed = state.speed * n`, and `effort = state.effort / n`, where `n = transmission.reduction` and `offset = transmission.offset` (in joint units).
- Inverse of `transmissionToJoint` up to floating-point rounding, and preserves mechanical power (`actuator.speed * actuator.effort` equals `state.speed * state.effort`).
- Throws `RangeError` if `reduction` is `0`, if any input is non-finite, or if any computed output is non-finite.

### TypeScript signatures

```ts
function transmissionToActuator({ reduction: n, offset }: Ratio, state: TransmissionState): TransmissionState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { transmissionToActuator, transmissionToJoint } from '@danielsimonjr/physjs';
```

### Basic Examples

Convert joint coordinates to actuator units across a 10:1 reduction with a `0.25` rad offset.

**In[1]:=**
```ts
const tx = { reduction: 10, offset: 0.25 };
const act = transmissionToActuator(tx, { position: 0.75, speed: 2, effort: 30 });
assert.deepEqual(act, { position: 5, speed: 20, effort: 3 });
console.log(JSON.stringify(act));
```
**Out[1]=**
```text
{"position":5,"speed":20,"effort":3}
```

### Scope

Negative reductions flip actuator position, speed, and effort signs relative to the joint.

**In[2]:=**
```ts
const tx = { reduction: -5, offset: 0.2 };
const act = transmissionToActuator(tx, { position: 1.2, speed: 3, effort: 20 });
assert.deepEqual(act, { position: -5, speed: -15, effort: -4 });
console.log(JSON.stringify(act));
```
**Out[2]=**
```text
{"position":-5,"speed":-15,"effort":-4}
```

### Properties and Relations

Round-trips with `transmissionToJoint` (exactly for these values) and conserves shaft power.

**In[3]:=**
```ts
const tx = { reduction: 8, offset: 0.5 };
const joint = { position: 1.5, speed: 2.5, effort: 16 };
const act = transmissionToActuator(tx, joint);
const back = transmissionToJoint(tx, act);
assert.equal(act.speed * act.effort, joint.speed * joint.effort);
assert.deepEqual(back, joint);
console.log(act.speed * act.effort, JSON.stringify(back));
```
**Out[3]=**
```text
40 {"position":1.5,"speed":2.5,"effort":16}
```

### Possible Issues

Zero reduction or non-finite values throw `RangeError`.

**In[4]:=**
```ts
const errs = [];
for (const fn of [
  () => transmissionToActuator({ reduction: 0, offset: 0 }, { position: 1, speed: 0, effort: 0 }),
  () => transmissionToActuator({ reduction: 4, offset: Infinity }, { position: 1, speed: 0, effort: 0 })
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

See [`transmissionToJoint`](transmissionToJoint.md) for the forward map, [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) to read live actuator coordinates, and [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) for paired transmissions.

[`transmissionToJoint`](transmissionToJoint.md) · [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) · [`commandUrdfActuator`](commandUrdfActuator.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-transmission.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-transmission.ts#L55)

<!-- END GENERATED -->
