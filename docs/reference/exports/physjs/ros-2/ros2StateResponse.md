[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2StateResponse

# ros2StateResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/lifecycle.ts:53`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/lifecycle.ts#L53)

**Usage**

```ts
ros2StateResponse(id, label)
```

Encode a lifecycle_msgs/srv/GetState response carrying `lifecycle_msgs/msg/State`.

## Import

```ts
import { ros2StateResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2StateResponse(id: number, label: string): Uint8Array
```

## See Also

[`readRos2ChangeState`](readRos2ChangeState.md) · [`readRos2ChangeStateRequest`](readRos2ChangeStateRequest.md) · [`readRos2State`](readRos2State.md) · [`ros2ChangeState`](ros2ChangeState.md) · [`ros2ChangeStateResponse`](ros2ChangeStateResponse.md) · [`ros2GetState`](ros2GetState.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/lifecycle.ts#L53`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/lifecycle.ts#L53)

<!-- END GENERATED -->
