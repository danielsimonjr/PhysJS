[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2SetBoolResponse

# readRos2SetBoolResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/std-srvs.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/std-srvs.ts#L84)

**Usage**

```ts
readRos2SetBoolResponse(data)
```

Decode a `std_srvs/srv/SetBool` response (little- or big-endian XCDR1).

## Import

```ts
import { readRos2SetBoolResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function readRos2SetBoolResponse(data: Uint8Array): { success: boolean; message: string; }
```

## See Also

[`readRos2Empty`](readRos2Empty.md) · [`readRos2SetBoolRequest`](readRos2SetBoolRequest.md) · [`readRos2TriggerResponse`](readRos2TriggerResponse.md) · [`ros2Empty`](ros2Empty.md) · [`ros2SetBoolRequest`](ros2SetBoolRequest.md) · [`ros2SetBoolResponse`](ros2SetBoolResponse.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/std-srvs.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/std-srvs.ts#L84)

<!-- END GENERATED -->
