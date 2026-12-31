[PhysJS Reference](../../index.md) / [World](index.md) / setBodyOriginPose

# setBodyOriginPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:104`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mass-frame.ts#L104)

**Usage**

```ts
setBodyOriginPose(world, body, position, rotation)
```

Move the original body frame as a unit, keeping both world velocities.

## Import

```ts
import { setBodyOriginPose } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setBodyOriginPose(world: World, body: BodyHandle, position: NumericInput, rotation: NumericInput): void
```

## See Also

[`getBodyMassFrame`](getBodyMassFrame.md) · [`getBodyOriginPose`](getBodyOriginPose.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L104`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mass-frame.ts#L104)

<!-- END GENERATED -->
