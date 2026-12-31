[PhysJS Reference](../../index.md) / [Dynamics](index.md) / solveCharacterCollisionImpulses

# solveCharacterCollisionImpulses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:432`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/controller.ts#L432)

**Usage**

```ts
solveCharacterCollisionImpulses(world, move, velocity, mass)
```

Apply frictionless, inelastic impulses to the dynamic bodies hit by a character proposal. Returns the character velocity after equal recoil. Supply the attempted velocity (m/s), before sliding, and finite mass (kg).

## Import

```ts
import { solveCharacterCollisionImpulses } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function solveCharacterCollisionImpulses(world: World, move: CharacterMove, velocity: NumericInput, mass: number): number[]
```

## See Also

[`applyRayWheel`](applyRayWheel.md) · [`CharacterAutostep`](CharacterAutostep.md) · [`CharacterHit`](CharacterHit.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterProposal`](CharacterProposal.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L432`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/controller.ts#L432)

<!-- END GENERATED -->
