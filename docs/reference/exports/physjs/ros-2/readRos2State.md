[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2State

# readRos2State

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/lifecycle.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/lifecycle.ts#L29)

**Usage**

```ts
readRos2State(data)
```

`readRos2State(data)` decodes an encapsulated XCDR1 `lifecycle_msgs/srv/GetState` response (`lifecycle_msgs/msg/State`) into `{ id, label }`, supporting both little-endian and big-endian CDR headers and optional DDS 4-byte alignment padding.

## Import

```ts
import { readRos2State } from '@danielsimonjr/physjs';
```

## Details

- Validates the 4-byte XCDR1 header via `cdr(data)` and checks `data.length >= 13` (`TypeError('short lifecycle state')`).
- Reads `id = data[4]` and string length `n = getUint32(8, data[1] === 1)` (including NUL terminator). Always requires `data[2] === 0` and `data[3] <= 3`. Allows exact length `12 + n`, or padded length `12 + n + data[3]` when `data.length % 4 === 0`; throws `TypeError('invalid lifecycle response length')` otherwise.
- Requires `n > 0` (`n === 0` already fails the length check), trailing NUL byte `data[11 + n] === 0`, no interior NUL bytes in `data.subarray(12, 11 + n)`, and valid UTF-8 (`TextDecoder('utf-8', { fatal: true, ignoreBOM: true })`); throws `TypeError('invalid lifecycle label')` (or UTF-8 `TypeError`) otherwise.
- Respects `data.byteOffset` and `data.byteLength` on subarray views.

### TypeScript signatures

```ts
function readRos2State(data: Uint8Array): { id: number; label: string; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2State, ros2StateResponse } from '@danielsimonjr/physjs';
```

### Basic Examples

Decode a `lifecycle_msgs/srv/GetState` response created with `ros2StateResponse`.

**In[1]:=**
```ts
const bytes = ros2StateResponse(3, 'active');
const state = readRos2State(bytes);
assert.equal(state.id, 3);
assert.equal(state.label, 'active');
console.log(state);
```
**Out[1]=**
```text
{"id":3,"label":"active"}
```

### Scope

Decodes responses carrying declared DDS 4-byte alignment padding in encapsulation byte `data[3]`.

**In[2]:=**
```ts
const raw = ros2StateResponse(2, 'inactive');
const pad = (4 - (raw.length % 4)) % 4;
const padded = new Uint8Array(raw.length + pad);
padded.set(raw);
padded[3] = pad;
const state = readRos2State(padded);
assert.equal(padded.length % 4, 0);
assert.deepEqual(state, { id: 2, label: 'inactive' });
console.log(pad, state);
```
**Out[2]=**
```text
3 {"id":2,"label":"inactive"}
```

### Properties and Relations

Because `lifecycle_msgs/msg/State` and `lifecycle_msgs/msg/Transition` share identical fields (`uint8 id`, `string label`), `readRos2State` decodes `ros2ChangeState` payloads identically.

**In[3]:=**
```ts
import { ros2ChangeState } from '@danielsimonjr/physjs';
const state = readRos2State(ros2ChangeState(1, 'unconfigured'));
assert.equal(state.id, 1);
assert.equal(state.label, 'unconfigured');
console.log(state.id, state.label);
```
**Out[3]=**
```text
1 unconfigured
```

### Possible Issues

Short buffers and missing NUL terminators throw a `TypeError`.

**In[4]:=**
```ts
let shortErr = false;
let badNul = false;
try {
  readRos2State(new Uint8Array([0, 1, 0, 0, 1]));
} catch (err) {
  shortErr = err instanceof TypeError;
}
const corrupted = new Uint8Array(ros2StateResponse(1, 'ok'));
corrupted[corrupted.length - 1] = 65;
try {
  readRos2State(corrupted);
} catch (err) {
  badNul = err instanceof TypeError;
}
assert.equal(shortErr, true);
assert.equal(badNul, true);
console.log(shortErr, badNul);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2GetState`](ros2GetState.md), [`ros2ChangeState`](ros2ChangeState.md), and [`readRos2ChangeState`](readRos2ChangeState.md).

[`ros2GetState`](ros2GetState.md) · [`ros2ChangeState`](ros2ChangeState.md) · [`readRos2ChangeState`](readRos2ChangeState.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/lifecycle.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/lifecycle.ts#L29)

<!-- END GENERATED -->
