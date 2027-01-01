[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2ViperControl

# Ros2ViperControl

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/rover.ts:15`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover.ts#L15)

**Usage**

```ts
interface Ros2ViperControl
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Ros2ViperControl } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2ViperControl
```

## Public Members

<a id="member-stalltorque"></a>
- `readonly stallTorque: { readonly wheelId: number; readonly torque: number; }` — *Unverified: no doc comment*
<a id="member-noloadspeed"></a>
- `readonly noLoadSpeed: { readonly wheelId: number; readonly speed: number; }` — *Unverified: no doc comment*
<a id="member-steering"></a>
- `readonly steering: readonly { readonly wheelId: number; readonly angle: number; }[]` — 0 left front, 1 right front, 2 left back, 3 right back, 4 all.
<a id="member-lifting"></a>
- `readonly lifting: number` — *Unverified: no doc comment*

## See Also

[`readRos2RassorDriver`](readRos2RassorDriver.md) · [`readRos2ViperControl`](readRos2ViperControl.md) · [`readRos2ViperDriver`](readRos2ViperDriver.md) · [`ros2RassorDriver`](ros2RassorDriver.md) · [`Ros2RassorDriver`](Ros2RassorDriver-interface-2.md) · [`Ros2RoverSpeed`](Ros2RoverSpeed.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover.ts#L15`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover.ts#L15)

<!-- END GENERATED -->
