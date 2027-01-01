[PhysJS Reference](../../index.md) / [World](index.md) / getColliderPlacement

# getColliderPlacement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:120`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mass-frame.ts#L120)

**Usage**

```ts
getColliderPlacement(world, handle)
```

Collider placement in the original body frame, suitable for a subsequent edit.

## Import

```ts
import { getColliderPlacement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getColliderPlacement(world: World, handle: ColliderHandle): { offset: number[]; rotation: number[]; }
```

## See Also

[`getBodyMassFrame`](getBodyMassFrame.md) · [`getBodyOriginPose`](getBodyOriginPose.md) · [`setBodyOriginPose`](setBodyOriginPose.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L120`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mass-frame.ts#L120)

<!-- END GENERATED -->
