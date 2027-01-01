[PhysJS Reference](../../index.md) / [World](index.md) / getBodyMassFrame

# getBodyMassFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mass-frame.ts#L58)

**Usage**

```ts
getBodyMassFrame(world, body)
```

Pose of the solver's principal axes and mass centre in the original body frame.

## Import

```ts
import { getBodyMassFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getBodyMassFrame(world: World, body: BodyHandle): { position: number[]; rotation: number[]; }
```

## See Also

[`getBodyOriginPose`](getBodyOriginPose.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`setBodyOriginPose`](setBodyOriginPose.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mass-frame.ts#L58)

<!-- END GENERATED -->
