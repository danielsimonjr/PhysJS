[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2ChangeState

# ros2ChangeState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/lifecycle.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/lifecycle.ts#L10)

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

[`readRos2ChangeState`](readRos2ChangeState.md) · [`readRos2State`](readRos2State.md) · [`ros2GetState`](ros2GetState.md) · [`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`createRos2Bridge`](createRos2Bridge.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/lifecycle.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/lifecycle.ts#L10)

<!-- END GENERATED -->
