[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2ChangeState

# ros2ChangeState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/lifecycle.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/ros2/lifecycle.ts#L10)

**Usage**

```ts
ros2ChangeState(id, label?)
```

`ros2ChangeState(id, label?)` encodes a `lifecycle_msgs/srv/ChangeState` request (`lifecycle_msgs/msg/Transition` with `uint8 id` and optional UTF-8 `label`, defaulting to `''`) as an encapsulated little-endian XCDR1 `Uint8Array`.

## Import

```ts
import { ros2ChangeState } from '@danielsimonjr/physjs';
```

## Details

- `id` must be an integer in `0..255` (for example `1` = `TRANSITION_CONFIGURE`, `3` = `TRANSITION_ACTIVATE`, `4` = `TRANSITION_DEACTIVATE`); any non-integer or out-of-range value throws `RangeError('invalid transition id')`.
- `label` defaults to `''` and is encoded as a 4-byte-aligned CDR string (`u32(utf8Len + 1)` followed by UTF-8 bytes and trailing `0` NUL terminator). Non-string values or strings containing `\0` throw `TypeError('invalid ROS string')`.
- Writes the 4-byte little-endian XCDR1 header `[0, 1, 0, 0]`, `id` at byte `4`, 3 alignment padding bytes (`5..7`), the `u32` string length at bytes `8..11`, and the NUL-terminated label bytes starting at byte `12`.
- Send with `bridge.callService(name, ros2ChangeState(id, label))` and decode the boolean result with `readRos2ChangeState`.

### TypeScript signatures

```ts
function ros2ChangeState(id: number, label?: string): Uint8Array<ArrayBuffer>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2ChangeStateRequest, ros2ChangeState } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode a `ChangeState` transition request with `id = 1` and label `'configure'` and verify its decoded fields.

**In[1]:=**
```ts
const req = ros2ChangeState(1, 'configure');
const decoded = readRos2ChangeStateRequest(req);
assert.equal(req[4], 1);
assert.deepEqual(decoded, { id: 1, label: 'configure' });
console.log(req.byteLength, decoded.id, decoded.label);
```
**Out[1]=**
```text
22 1 configure
```

### Scope

Omitting `label` defaults to `''` (encoded as `length = 1` with a single NUL terminator byte, 13 bytes total).

**In[2]:=**
```ts
const req = ros2ChangeState(3);
const v = new DataView(req.buffer, req.byteOffset, req.byteLength);
assert.equal(req.byteLength, 13);
assert.equal(req[4], 3);
assert.equal(v.getUint32(8, true), 1);
assert.equal(req[12], 0);
assert.deepEqual(readRos2ChangeStateRequest(req), { id: 3, label: '' });
console.log(req.byteLength, req[4], v.getUint32(8, true));
```
**Out[2]=**
```text
13 3 1
```

### Properties and Relations

`ros2ChangeState(id, label)` shares the exact wire layout (`uint8 id` + `string label`) with `ros2StateResponse(id, label)`.

**In[3]:=**
```ts
import { ros2StateResponse } from '@danielsimonjr/physjs';
const a = ros2ChangeState(4, 'deactivate');
const b = ros2StateResponse(4, 'deactivate');
assert.equal(a.byteLength, b.byteLength);
assert.equal(a.every((x, i) => x === b[i]), true);
console.log(a.byteLength, a.every((x, i) => x === b[i]));
```
**Out[3]=**
```text
23 true
```

### Possible Issues

Transition IDs outside `0..255` or non-integers throw a `RangeError`, and labels containing a NUL character throw a `TypeError`.

**In[4]:=**
```ts
let badId = false;
let badLabel = false;
try {
  ros2ChangeState(256);
} catch (err) {
  badId = err instanceof RangeError;
}
try {
  ros2ChangeState(1, 'bad\0label');
} catch (err) {
  badLabel = err instanceof TypeError;
}
assert.equal(badId, true);
assert.equal(badLabel, true);
console.log(badId, badLabel);
```
**Out[4]=**
```text
true true
```

## See Also

See [`readRos2ChangeState`](readRos2ChangeState.md), [`ros2GetState`](ros2GetState.md), [`readRos2State`](readRos2State.md), and [`createRos2Bridge`](createRos2Bridge.md).

[`readRos2ChangeState`](readRos2ChangeState.md) · [`ros2GetState`](ros2GetState.md) · [`readRos2State`](readRos2State.md) · [`createRos2Bridge`](createRos2Bridge.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/lifecycle.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/ros2/lifecycle.ts#L10)

<!-- END GENERATED -->
