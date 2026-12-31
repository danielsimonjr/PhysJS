[PhysJS Reference](../../index.md) / [World](index.md) / getBodyMassFrame

# getBodyMassFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:57`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mass-frame.ts#L57)

**Usage**

```ts
getBodyMassFrame(world, body)
```

Pose of the solver's principal axes and mass centre in the original body frame.

## Import

```ts
import { getBodyMassFrame } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getBodyMassFrame(world: World, body: BodyHandle): { position: number[]; rotation: number[]; }
```

## See Also

[`getBodyOriginPose`](getBodyOriginPose.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`setBodyOriginPose`](setBodyOriginPose.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L57`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mass-frame.ts#L57)

<!-- END GENERATED -->
