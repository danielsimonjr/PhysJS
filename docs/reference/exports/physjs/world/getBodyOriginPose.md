[PhysJS Reference](../../index.md) / [World](index.md) / getBodyOriginPose

# getBodyOriginPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:72`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mass-frame.ts#L72)

**Usage**

```ts
getBodyOriginPose(world, body)
```

World pose of the original body frame. getPosition and getRotation use the solver frame.

## Import

```ts
import { getBodyOriginPose } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getBodyOriginPose(world: World, body: BodyHandle): { position: number[]; rotation: number[]; }
```

## See Also

[`getBodyMassFrame`](getBodyMassFrame.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`setBodyOriginPose`](setBodyOriginPose.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L72`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mass-frame.ts#L72)

<!-- END GENERATED -->
