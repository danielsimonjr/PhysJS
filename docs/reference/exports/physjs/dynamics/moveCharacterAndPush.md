[PhysJS Reference](../../index.md) / [Dynamics](index.md) / moveCharacterAndPush

# moveCharacterAndPush

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:368`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/controller.ts#L368)

**Usage**

```ts
moveCharacterAndPush(world, shape, position, displacement, options)
```

Propose a kinematic move and push dynamic neighbours with the untravelled normal motion. The character stays at its original pose. Obstacle velocities and wake events are committed only after all casts and all sequential impulse updates have succeeded.

## Import

```ts
import { moveCharacterAndPush } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function moveCharacterAndPush(world: World, shape: ShapeDescriptor, position: NumericInput, displacement: NumericInput, options: CharacterPushOptions): { pushes: CharacterPush[]; supported: boolean; hits: CharacterHit[]; position: number[]; translation: number[]; grounded: boolean; }
```

## See Also

[`applyRayWheel`](applyRayWheel.md) · [`CharacterAutostep`](CharacterAutostep.md) · [`CharacterHit`](CharacterHit.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterProposal`](CharacterProposal.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L368`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/controller.ts#L368)

<!-- END GENERATED -->
