[PhysJS Reference](../../index.md) / [World](index.md) / getColliderPlacement

# getColliderPlacement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:118`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mass-frame.ts#L118)

**Usage**

```ts
getColliderPlacement(world, handle)
```

Collider placement in the original body frame, suitable for a subsequent edit.

## Import

```ts
import { getColliderPlacement } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getColliderPlacement(world: World, handle: ColliderHandle): { offset: number[]; rotation: number[]; }
```

## See Also

[`getBodyMassFrame`](getBodyMassFrame.md) · [`getBodyOriginPose`](getBodyOriginPose.md) · [`setBodyOriginPose`](setBodyOriginPose.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L118`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mass-frame.ts#L118)

<!-- END GENERATED -->
