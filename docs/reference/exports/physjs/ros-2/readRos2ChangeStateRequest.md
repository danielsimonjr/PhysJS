[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2ChangeStateRequest

# readRos2ChangeStateRequest

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/lifecycle.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/lifecycle.ts#L62)

**Usage**

```ts
readRos2ChangeStateRequest(data)
```

Decode a lifecycle_msgs/srv/ChangeState request carrying `lifecycle_msgs/msg/Transition`.

## Import

```ts
import { readRos2ChangeStateRequest } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function readRos2ChangeStateRequest(data: Uint8Array): { id: number; label: string; }
```

## See Also

[`readRos2ChangeState`](readRos2ChangeState.md) · [`readRos2State`](readRos2State.md) · [`ros2ChangeState`](ros2ChangeState.md) · [`ros2ChangeStateResponse`](ros2ChangeStateResponse.md) · [`ros2GetState`](ros2GetState.md) · [`ros2StateResponse`](ros2StateResponse.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/lifecycle.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/lifecycle.ts#L62)

<!-- END GENERATED -->
