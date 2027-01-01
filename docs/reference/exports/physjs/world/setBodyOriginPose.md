[PhysJS Reference](../../index.md) / [World](index.md) / setBodyOriginPose

# setBodyOriginPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:105`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mass-frame.ts#L105)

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
- Source [`functions/src/world/mass-frame.ts#L105`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mass-frame.ts#L105)

<!-- END GENERATED -->
