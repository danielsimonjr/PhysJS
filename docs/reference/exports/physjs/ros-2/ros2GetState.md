[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2GetState

# ros2GetState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/lifecycle.ts:5`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/lifecycle.ts#L5)

**Usage**

```ts
ros2GetState()
```

`ros2GetState()` returns the 5-byte encapsulated XCDR1 `lifecycle_msgs/srv/GetState` request payload (`Uint8Array.of(0, 1, 0, 0, 0)`), including the single dummy octet ROS 2 Jazzy inserts for an empty request structure.

## Import

```ts
import { ros2GetState } from '@danielsimonjr/physjs';
```

## Details

- Returns a fresh 5-byte `Uint8Array` `[0, 1, 0, 0, 0]`: the 4-byte little-endian XCDR1 encapsulation header `[0, 1, 0, 0]` followed by one `0` padding octet required by ROS 2 for empty service request structs.
- Designed to be passed as the `request` argument to `bridge.callService(name, ros2GetState())` for a `lifecycle_msgs/srv/GetState` service, with the response decoded by `readRos2State`.
- Takes no parameters and allocates a new `Uint8Array` on each call so mutating a returned buffer does not affect subsequent calls.

### TypeScript signatures

```ts
function ros2GetState(): Uint8Array<ArrayBuffer>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2GetState } from '@danielsimonjr/physjs';
```

### Basic Examples

Construct a `lifecycle_msgs/srv/GetState` request payload and verify its 5-byte XCDR1 representation.

**In[1]:=**
```ts
const req = ros2GetState();
assert.ok(req instanceof Uint8Array);
assert.equal(req.byteLength, 5);
assert.deepEqual(Array.from(req), [0, 1, 0, 0, 0]);
console.log(req.byteLength, Array.from(req));
```
**Out[1]=**
```text
5 [0,1,0,0,0]
```

### Scope

Each call allocates an independent `Uint8Array`, so mutating one buffer does not affect future calls.

**In[2]:=**
```ts
const a = ros2GetState();
a[4] = 99;
const b = ros2GetState();
assert.notEqual(a, b);
assert.equal(b[4], 0);
console.log(a[4], b[4]);
```
**Out[2]=**
```text
99 0
```

### Properties and Relations

Pair `ros2GetState()` with `readRos2State` in a lifecycle state query round-trip.

**In[3]:=**
```ts
import { readRos2State, ros2StateResponse } from '@danielsimonjr/physjs';
const req = ros2GetState();
const resp = ros2StateResponse(3, 'active');
const state = readRos2State(resp);
assert.equal(req.byteLength, 5);
assert.deepEqual(state, { id: 3, label: 'active' });
console.log(req.byteLength, state.id, state.label);
```
**Out[3]=**
```text
5 3 active
```

### Possible Issues

Do not pass a `ros2GetState()` request buffer into `readRos2State`, which expects a `State` response (at least 13 bytes) and throws a `TypeError`.

**In[4]:=**
```ts
import { readRos2State } from '@danielsimonjr/physjs';
let threw = false;
try {
  readRos2State(ros2GetState());
} catch (err) {
  threw = err instanceof TypeError;
}
assert.equal(threw, true);
console.log(threw);
```
**Out[4]=**
```text
true
```

## See Also

See [`readRos2State`](readRos2State.md), [`ros2ChangeState`](ros2ChangeState.md), [`readRos2ChangeState`](readRos2ChangeState.md), and [`createRos2Bridge`](createRos2Bridge.md).

[`readRos2State`](readRos2State.md) · [`ros2ChangeState`](ros2ChangeState.md) · [`readRos2ChangeState`](readRos2ChangeState.md) · [`createRos2Bridge`](createRos2Bridge.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/lifecycle.ts#L5`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/lifecycle.ts#L5)

<!-- END GENERATED -->
