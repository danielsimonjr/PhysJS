[PhysJS Reference](../../index.md) / [Dynamics](index.md) / previewRayWheel

# previewRayWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:514`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/controller.ts#L514)

**Usage**

```ts
previewRayWheel(world, chassis, wheel)
```

Sample a wheel's suspension and traction without applying loads or waking either body.

## Import

```ts
import { previewRayWheel } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function previewRayWheel(world: World, chassis: BodyHandle, wheel: RayWheel): WheelContact | undefined
```

## See Also

[`applyRayWheel`](applyRayWheel.md) · [`CharacterAutostep`](CharacterAutostep.md) · [`CharacterHit`](CharacterHit.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterProposal`](CharacterProposal.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L514`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/controller.ts#L514)

<!-- END GENERATED -->
