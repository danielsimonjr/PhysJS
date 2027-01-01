[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2State

# readRos2State

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/lifecycle.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/lifecycle.ts#L29)

**Usage**

```ts
readRos2State(data)
```

Decode the lifecycle_msgs/State field of a GetState response.

## Import

```ts
import { readRos2State } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function readRos2State(data: Uint8Array): { id: number; label: string; }
```

## See Also

[`readRos2ChangeState`](readRos2ChangeState.md) · [`readRos2ChangeStateRequest`](readRos2ChangeStateRequest.md) · [`ros2ChangeState`](ros2ChangeState.md) · [`ros2ChangeStateResponse`](ros2ChangeStateResponse.md) · [`ros2GetState`](ros2GetState.md) · [`ros2StateResponse`](ros2StateResponse.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/lifecycle.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/lifecycle.ts#L29)

<!-- END GENERATED -->
