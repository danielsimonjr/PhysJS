[PhysJS Reference](../../index.md) / [Dynamics](index.md) / moveCharacter

# moveCharacter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:235`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/controller.ts#L235)

**Usage**

```ts
moveCharacter(world, shape, position, displacement, options?)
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
- Source [`functions/src/dynamics/controller.ts#L235`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/controller.ts#L235)

<!-- END GENERATED -->
