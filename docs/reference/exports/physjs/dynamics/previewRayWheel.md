[PhysJS Reference](../../index.md) / [Dynamics](index.md) / previewRayWheel

# previewRayWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:502`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/controller.ts#L502)

**Usage**

```ts
previewRayWheel(world, chassis, wheel)
```

Sample a wheel's suspension and traction without applying loads or waking either body.

## Import

```ts
import { previewRayWheel } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function previewRayWheel(world: World, chassis: BodyHandle, wheel: RayWheel): WheelContact | undefined
```

## See Also

[`applyRayWheel`](applyRayWheel.md) · [`CharacterAutostep`](CharacterAutostep.md) · [`CharacterHit`](CharacterHit.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterProposal`](CharacterProposal.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L502`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/controller.ts#L502)

<!-- END GENERATED -->
