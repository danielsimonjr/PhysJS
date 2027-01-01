[PhysJS Reference](../../index.md) / [World](index.md) / setBodyOriginPose

# setBodyOriginPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:105`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/mass-frame.ts#L105)

**Usage**

```ts
setBodyOriginPose(world, body, position, rotation)
```

Move the original body frame as a unit, keeping both world velocities.

## Import

```ts
import { setBodyOriginPose } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setBodyOriginPose(world: World, body: BodyHandle, position: NumericInput, rotation: NumericInput): void
```

## See Also

[`getBodyMassFrame`](getBodyMassFrame.md) · [`getBodyOriginPose`](getBodyOriginPose.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L105`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/mass-frame.ts#L105)

<!-- END GENERATED -->
