[PhysJS Reference](../../index.md) / [Dynamics](index.md) / moveCharacter

# moveCharacter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:86`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/controller.ts#L86)

**Usage**

```ts
moveCharacter(world, shape, position, displacement, options)
```

Sweep and slide a convex character. Returns a proposal without mutating the world.

## Import

```ts
import { moveCharacter } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function moveCharacter(world: World, shape: ShapeDescriptor, position: NumericInput, displacement: NumericInput, options?: CharacterOptions): CharacterProposal
```

## See Also

[`applyRayWheel`](applyRayWheel.md) · [`CharacterAutostep`](CharacterAutostep.md) · [`CharacterHit`](CharacterHit.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterProposal`](CharacterProposal.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L86`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/controller.ts#L86)

<!-- END GENERATED -->
