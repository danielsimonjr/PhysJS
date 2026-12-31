[PhysJS Reference](../../index.md) / [Dynamics](index.md) / previewRayWheel

# previewRayWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:502`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/controller.ts#L502)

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
- Source [`functions/src/dynamics/controller.ts#L502`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/controller.ts#L502)

<!-- END GENERATED -->
