[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2ChangeState

# readRos2ChangeState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/lifecycle.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/lifecycle.ts#L45)

**Usage**

```ts
readRos2ChangeState(data)
```

`readRos2ChangeState(data)` decodes an encapsulated XCDR1 `lifecycle_msgs/srv/ChangeState` response (`bool success`) into a JavaScript `boolean`, supporting optional 4-byte DDS alignment padding.

## Import

```ts
import { readRos2ChangeState } from '@danielsimonjr/physjs';
```

## Details

- Validates the 4-byte XCDR1 header via `cdr(data)` and requires `data[2] === 0` and `data[3] <= 3`. The length must be `5` bytes, or `8` bytes with `data[3] === 3` for 4-byte DDS alignment padding; otherwise it throws `TypeError('invalid lifecycle response length')` otherwise.
- Requires `data[4]` to be strictly `0` (`false`) or `1` (`true`); any other byte value throws `TypeError('invalid change state response')`.
- A `false` return value represents a valid service rejection of the requested lifecycle transition (not a transport or protocol error).

### TypeScript signatures

```ts
function readRos2ChangeState(data: Uint8Array): boolean
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2ChangeState, ros2ChangeStateResponse } from '@danielsimonjr/physjs';
```

### Basic Examples

Decode both successful (`true`) and declined (`false`) `ChangeState` responses.

**In[1]:=**
```ts
const ok = readRos2ChangeState(ros2ChangeStateResponse(true));
const declined = readRos2ChangeState(ros2ChangeStateResponse(false));
assert.equal(ok, true);
assert.equal(declined, false);
console.log(ok, declined);
```
**Out[1]=**
```text
true false
```

### Scope

Accepts an 8-byte 4-byte-aligned DDS response when `data[3] === 3` indicates 3 trailing padding bytes.

**In[2]:=**
```ts
const padded = Uint8Array.of(0, 1, 0, 3, 1, 0, 0, 0);
const result = readRos2ChangeState(padded);
assert.equal(padded.byteLength, 8);
assert.equal(result, true);
console.log(padded.byteLength, result);
```
**Out[2]=**
```text
8 true
```

### Properties and Relations

`readRos2ChangeState(ros2ChangeStateResponse(flag))` is the exact inverse for both boolean values.

**In[3]:=**
```ts
for (const flag of [true, false]) {
  assert.equal(readRos2ChangeState(ros2ChangeStateResponse(flag)), flag);
}
console.log(readRos2ChangeState(ros2ChangeStateResponse(true)), readRos2ChangeState(ros2ChangeStateResponse(false)));
```
**Out[3]=**
```text
true false
```

### Possible Issues

A non-boolean byte (`data[4] = 2`) or invalid length throws a `TypeError`.

**In[4]:=**
```ts
let badBool = false;
let badLen = false;
try {
  readRos2ChangeState(Uint8Array.of(0, 1, 0, 0, 2));
} catch (err) {
  badBool = err instanceof TypeError;
}
try {
  readRos2ChangeState(Uint8Array.of(0, 1, 0, 0, 1, 0));
} catch (err) {
  badLen = err instanceof TypeError;
}
assert.equal(badBool, true);
assert.equal(badLen, true);
console.log(badBool, badLen);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2ChangeState`](ros2ChangeState.md), [`ros2GetState`](ros2GetState.md), and [`readRos2State`](readRos2State.md).

[`ros2ChangeState`](ros2ChangeState.md) · [`ros2GetState`](ros2GetState.md) · [`readRos2State`](readRos2State.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/lifecycle.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/lifecycle.ts#L45)

<!-- END GENERATED -->
