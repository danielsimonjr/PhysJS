[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2ActuatorState

# ros2ActuatorState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/chrono.ts#L64)

**Usage**

```ts
ros2ActuatorState(time, state, force, command)
```

`ros2ActuatorState(time, state, force, command)` encodes a hydraulic actuator snapshot matching Chrono 10's `ChROSActuatorStateHandler` layout into a `std_msgs/msg/Float64MultiArray` `Ros2Message` labeled `'actuator_state'` with five `float64` values: `[force, state.spool, state.pressures[0], state.pressures[1], command]`.

## Import

```ts
import { ros2ActuatorState } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ type: 'std_msgs/msg/Float64MultiArray', stamp, data }` with `layout.dim = [{ label: 'actuator_state', size: 5, stride: 5 }]`, `layout.data_offset = 0`, and `data = [force, state.spool, state.pressures[0], state.pressures[1], command]`.
- Units follow Chrono's `ChROSActuatorStateHandler` convention: axial `force` in newtons (N), normalized `state.spool` position, piston and rod chamber pressures `state.pressures[0]` and `state.pressures[1]` in pascals (Pa), and normalized valve `command`.
- All five numeric entries must be finite numbers and `time` must be a finite non-negative value within `[0, 0x7fffffff]` seconds; otherwise a `RangeError` is thrown.
- Works seamlessly with `HydraulicState` and `force` values produced by `applyHydraulicActuator`, `stepHydraulicActuator`, or `applyScenarioHydraulic`.

### TypeScript signatures

```ts
function ros2ActuatorState(time: number, state: HydraulicState, force: number, command: number): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2ActuatorState } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode a hydraulic actuator state into `std_msgs/msg/Float64MultiArray` and verify all five `float64` values and the `'actuator_state'` label.

**In[1]:=**
```ts
const msg = ros2ActuatorState(1.2, { spool: 0.4, pressures: [1.2e7, 2.5e6] }, 4500, 0.5);
assert.equal(msg.type, 'std_msgs/msg/Float64MultiArray');
assert.equal(msg.stamp, 1200000000n);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const start = msg.data.byteLength - 40;
const values = [0, 1, 2, 3, 4].map((i) => v.getFloat64(start + i * 8, true));
const ascii = new TextDecoder('latin1').decode(msg.data);
assert.deepEqual(values, [4500, 0.4, 1.2e7, 2.5e6, 0.5]);
assert.ok(ascii.includes('actuator_state'));
console.log(msg.stamp, values);
```
**Out[1]=**
```text
1200000000n [4500,0.4,12000000,2500000,0.5]
```

### Scope

Encode a live `applyScenarioHydraulic` result and verify its updated pressures and force appear in the ROS 2 payload.

**In[2]:=**
```ts
import { applyScenarioHydraulic, createScenario } from '@danielsimonjr/physjs';
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [
    { id: 'base', body: { type: 'static' } },
    { id: 'piston', body: { type: 'dynamic', mass: 10 } },
  ],
  instances: [
    { id: 'a', asset: 'base', position: [0, 0] },
    { id: 'b', asset: 'piston', position: [1, 0] },
  ],
  hydraulics: [{
    id: 'boom',
    bodyA: 'a',
    bodyB: 'b',
    anchorA: [0, 0],
    anchorB: [0, 0],
    referenceLength: 1,
    options: { supply: 2e7, tank: 1e5 },
    state: { spool: 0, pressures: [1e6, 1e6] },
  }],
});
const res = applyScenarioHydraulic(scene, 'boom', 0.75, 0.01);
const msg = ros2ActuatorState(0.01, res.next, res.force, 0.75);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const start = msg.data.byteLength - 40;
assert.equal(v.getFloat64(start, true), res.force);
assert.equal(v.getFloat64(start + 16, true), res.next.pressures[0]);
assert.equal(v.getFloat64(start + 24, true), res.next.pressures[1]);
assert.equal(v.getFloat64(start + 32, true), 0.75);
console.log(v.getFloat64(start, true) === res.force, v.getFloat64(start + 32, true));
```
**Out[2]=**
```text
true 0.75
```

### Properties and Relations

The encoded array declares `layout.dim[0].size === 5`, `stride === 5`, `data_offset === 0`, and `data.length === 5`.

**In[3]:=**
```ts
const msg = ros2ActuatorState(0, { spool: 0, pressures: [1e5, 1e5] }, 0, 0);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const dataLenOff = msg.data.byteLength - 40 - 4;
assert.equal(v.getUint32(dataLenOff, true), 5);
assert.equal(v.getUint32(dataLenOff - 4, true), 0);
assert.equal(v.getUint32(dataLenOff - 8, true), 5);
assert.equal(v.getUint32(dataLenOff - 12, true), 5);
console.log(v.getUint32(dataLenOff - 12, true), v.getUint32(dataLenOff - 8, true), v.getUint32(dataLenOff, true));
```
**Out[3]=**
```text
5 5 5
```

### Possible Issues

A non-finite value, such as a `NaN` chamber pressure, throws a `RangeError`.

**In[4]:=**
```ts
let threw = false;
try {
  ros2ActuatorState(0, { spool: 0, pressures: [Number.NaN, 1e5] }, 0, 0);
} catch (err) {
  threw = err instanceof RangeError;
}
assert.equal(threw, true);
console.log(threw);
```
**Out[4]=**
```text
true
```

## See Also

See [`ros2CraneState`](ros2CraneState.md), [`ros2BodyState`](ros2BodyState.md), and [`applyScenarioHydraulic`](../scenarios/applyScenarioHydraulic.md).

[`ros2CraneState`](ros2CraneState.md) · [`ros2BodyState`](ros2BodyState.md) · [`applyScenarioHydraulic`](../scenarios/applyScenarioHydraulic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/chrono.ts#L64)

<!-- END GENERATED -->
