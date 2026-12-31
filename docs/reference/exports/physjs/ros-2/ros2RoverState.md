[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2RoverState

# ros2RoverState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover.ts:76`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/rover.ts#L76)

**Usage**

```ts
ros2RoverState(world, body, model, acceleration)
```

The rover payload omits the header. It carries the same fields as the Chrono body.

## Import

```ts
import { ros2RoverState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2RoverState(world: World, body: BodyHandle, model: "Viper" | "Rassor", acceleration: Ros2BodyAcceleration): Ros2Message
```

## See Also

[`readRos2RassorDriver`](readRos2RassorDriver.md) · [`readRos2ViperControl`](readRos2ViperControl.md) · [`readRos2ViperDriver`](readRos2ViperDriver.md) · [`ros2RassorDriver`](ros2RassorDriver.md) · [`Ros2RassorDriver`](Ros2RassorDriver-interface-2.md) · [`Ros2RoverSpeed`](Ros2RoverSpeed.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover.ts#L76`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/rover.ts#L76)

<!-- END GENERATED -->
