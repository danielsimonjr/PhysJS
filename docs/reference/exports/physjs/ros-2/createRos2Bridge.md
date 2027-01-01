[PhysJS Reference](../../index.md) / [ROS 2](index.md) / createRos2Bridge

# createRos2Bridge

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/bridge.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/ros2/bridge.ts#L62)

**Usage**

```ts
createRos2Bridge(socket, options)
```

`createRos2Bridge(socket, options)` attaches a Foxglove WebSocket (`foxglove.websocket.v1` / `foxglove.sdk.v1`) CDR pub/sub and service client to an application-owned `Ros2Socket`, returning a bridge handle with `ready`, `connected`, `subscriptionCount`, `publish`, `hasService`, `callService`, and `dispose`.

## Import

```ts
import { createRos2Bridge } from '@danielsimonjr/physjs';
```

## Details

- Validates `options.publish` and `options.subscribe` topics with `validateRos2Topic` and `ros2Definition` (rejecting duplicate topics with `RangeError('duplicate ROS topic')`), requires `options.onError` (`TypeError`), requires `options.onMessage` when `subscribe` is non-empty (`TypeError`), validates `maxBufferedBytes` (default `16 MiB`, safe integer `>= 5`, `RangeError`), and rejects a closing/closed socket (`socket.readyState > 1`, `Error`).
- Sets `socket.binaryType = 'arraybuffer'` and attaches `message`, `close`, and `error` listeners. On the first `serverInfo` JSON frame over a valid Foxglove subprotocol (`ROS2_BRIDGE_PROTOCOLS`), advertises all `publish` channels with `encoding: 'cdr'` and `schemaEncoding: 'ros2msg'` and resolves `ready`.
- `publish({ topic, message })` writes binary opcode `1` + 4-byte little-endian channel ID + encapsulated CDR payload; returns `false` without queuing when `socket.bufferedAmount + length > maxBufferedBytes` (backpressure), and throws if disconnected or if `topic`/`message.type` was not declared in `options.publish`.
- `dispose()` unsubscribes active subscriptions, unadvertises published channels, detaches listeners, and rejects pending service calls without closing the caller's socket.

### TypeScript signatures

```ts
function createRos2Bridge(socket: Ros2Socket, options: Ros2BridgeOptions): { ready: Promise<void>; readonly connected: boolean; readonly subscriptionCount: number; hasService: (name: string) => boolean; callService(name: string, request: Uint8Array, timeoutMs?: number): Promise<Uint8Array>; publish({ topic, message }: Ros2Record): boolean; dispose(): void; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createRos2Bridge, ros2Clock } from '@danielsimonjr/physjs';
```

### Basic Examples

Attach `createRos2Bridge` to a mock `Ros2Socket`, complete the `serverInfo` handshake, publish a `/clock` message, and dispose cleanly.

**In[1]:=**
```ts
const sent = [];
const listeners = { message: [], close: [], error: [] };
const socket = {
  binaryType: '',
  protocol: 'foxglove.websocket.v1',
  readyState: 1,
  bufferedAmount: 0,
  send: (d) => sent.push(d),
  addEventListener: (k, fn) => listeners[k].push(fn),
  removeEventListener: (k, fn) => { listeners[k] = listeners[k].filter((f) => f !== fn); },
};
const bridge = createRos2Bridge(socket, {
  publish: [{ topic: '/clock', type: 'rosgraph_msgs/msg/Clock' }],
  onError: (err) => { throw err; },
});
assert.equal(socket.binaryType, 'arraybuffer');
assert.equal(bridge.connected, false);
listeners.message[0]({ data: JSON.stringify({ op: 'serverInfo', capabilities: ['clientPublish'], supportedEncodings: ['cdr'] }) });
await bridge.ready;
const ok = bridge.publish({ topic: '/clock', message: ros2Clock(1.5) });
assert.equal(bridge.connected, true);
assert.equal(ok, true);
assert.equal(JSON.parse(sent[0]).op, 'advertise');
assert.equal(sent[1][0], 1);
bridge.dispose();
assert.equal(bridge.connected, false);
assert.equal(sent.length, 3);
console.log(ok, sent.length, bridge.connected);
```
**Out[1]=**
```text
true 3 false
```

### Scope

Subscribe to a server-advertised topic and receive a binary opcode-1 CDR delivery via `onMessage`.

**In[2]:=**
```ts
import { readRos2Twist, ros2Twist } from '@danielsimonjr/physjs';
const sent = [];
const delivered = [];
const listeners = { message: [], close: [], error: [] };
const socket = {
  binaryType: '',
  protocol: 'foxglove.sdk.v1',
  readyState: 1,
  bufferedAmount: 0,
  send: (d) => sent.push(d),
  addEventListener: (k, fn) => listeners[k].push(fn),
  removeEventListener: (k, fn) => { listeners[k] = listeners[k].filter((f) => f !== fn); },
};
const bridge = createRos2Bridge(socket, {
  subscribe: [{ topic: '/cmd_vel', type: 'geometry_msgs/msg/Twist' }],
  onMessage: (m) => delivered.push(m),
  onError: (err) => { throw err; },
});
listeners.message[0]({ data: JSON.stringify({ op: 'serverInfo', capabilities: [], supportedEncodings: ['cdr'] }) });
await bridge.ready;
listeners.message[0]({ data: JSON.stringify({ op: 'advertise', channels: [{ id: 7, topic: '/cmd_vel', encoding: 'cdr', schemaName: 'geometry_msgs/msg/Twist' }] }) });
assert.equal(bridge.subscriptionCount, 1);
const twistPayload = ros2Twist(0, [2, 0, 0], [0, 0, 0.5]).data;
const frame = new Uint8Array(13 + twistPayload.byteLength);
const dv = new DataView(frame.buffer);
dv.setUint8(0, 1);
dv.setUint32(1, 1, true);
dv.setBigUint64(5, 1000n, true);
frame.set(twistPayload, 13);
listeners.message[0]({ data: frame.buffer });
assert.equal(delivered.length, 1);
assert.equal(delivered[0].logTime, 1000n);
assert.deepEqual(readRos2Twist(delivered[0].data).linear, [2, 0, 0]);
bridge.dispose();
console.log(delivered.length, delivered[0].logTime, readRos2Twist(delivered[0].data).linear);
```
**Out[2]=**
```text
1 1000n [2,0,0]
```

### Properties and Relations

When `socket.bufferedAmount` plus the outgoing frame exceeds `maxBufferedBytes`, `publish` returns `false` without invoking `socket.send`.

**In[3]:=**
```ts
const sent = [];
const listeners = { message: [], close: [], error: [] };
const socket = {
  binaryType: '',
  protocol: 'foxglove.websocket.v1',
  readyState: 1,
  bufferedAmount: 100,
  send: (d) => sent.push(d),
  addEventListener: (k, fn) => listeners[k].push(fn),
  removeEventListener: (k, fn) => { listeners[k] = listeners[k].filter((f) => f !== fn); },
};
const bridge = createRos2Bridge(socket, {
  publish: [{ topic: '/clock', type: 'rosgraph_msgs/msg/Clock' }],
  maxBufferedBytes: 110,
  onError: (err) => { throw err; },
});
listeners.message[0]({ data: JSON.stringify({ op: 'serverInfo', capabilities: ['clientPublish'], supportedEncodings: ['cdr'] }) });
await bridge.ready;
const before = sent.length;
const accepted = bridge.publish({ topic: '/clock', message: ros2Clock(0) });
assert.equal(accepted, false);
const unsent = sent.length === before;
assert.equal(unsent, true);
bridge.dispose();
console.log(accepted, unsent);
```
**Out[3]=**
```text
false true
```

### Possible Issues

Omitting `onMessage` when `subscribe` is non-empty, or passing a closed socket (`readyState > 1`), throws immediately.

**In[4]:=**
```ts
const sock = {
  binaryType: '',
  protocol: 'foxglove.websocket.v1',
  readyState: 1,
  bufferedAmount: 0,
  send: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
};
let missingOnMsg = false;
let closedSock = false;
try {
  createRos2Bridge(sock, {
    subscribe: [{ topic: '/clock', type: 'rosgraph_msgs/msg/Clock' }],
    onError: () => {},
  });
} catch (err) {
  missingOnMsg = err instanceof TypeError;
}
try {
  createRos2Bridge({ ...sock, readyState: 3 }, { onError: () => {} });
} catch (err) {
  closedSock = err.message === 'ROS socket closed';
}
assert.equal(missingOnMsg, true);
assert.equal(closedSock, true);
console.log(missingOnMsg, closedSock);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2Definition`](ros2Definition.md), [`validateRos2Topic`](validateRos2Topic.md), [`encodeRos2Mcap`](encodeRos2Mcap.md), and [`createRos2VelocityController`](createRos2VelocityController.md).

[`ros2Definition`](ros2Definition.md) · [`validateRos2Topic`](validateRos2Topic.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md) · [`createRos2VelocityController`](createRos2VelocityController.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/bridge.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/ros2/bridge.ts#L62)

<!-- END GENERATED -->
