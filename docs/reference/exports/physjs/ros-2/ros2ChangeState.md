[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2ChangeState

# ros2ChangeState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/lifecycle.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/lifecycle.ts#L10)

**Usage**

```ts
ros2ChangeState(id, label)
```

lifecycle_msgs/srv/ChangeState request with an unsigned transition ID and optional label.

## Import

```ts
import { ros2ChangeState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2ChangeState(id: number, label?: string): Uint8Array<ArrayBuffer>
```

## See Also

[`readRos2ChangeState`](readRos2ChangeState.md) · [`readRos2ChangeStateRequest`](readRos2ChangeStateRequest.md) · [`readRos2State`](readRos2State.md) · [`ros2ChangeStateResponse`](ros2ChangeStateResponse.md) · [`ros2GetState`](ros2GetState.md) · [`ros2StateResponse`](ros2StateResponse.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/lifecycle.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/lifecycle.ts#L10)

<!-- END GENERATED -->
