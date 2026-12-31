[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyRayWheel

# applyRayWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:563`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/controller.ts#L563)

**Usage**

```ts
applyRayWheel(world, chassis, wheel)
```

Apply a spring-damper suspension and friction-limited tyre forces before each chassis step.

## Import

```ts
import { applyRayWheel } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyRayWheel(world: World, chassis: BodyHandle, wheel: RayWheel): WheelContact | undefined
```

## See Also

[`CharacterAutostep`](CharacterAutostep.md) · [`CharacterHit`](CharacterHit.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterProposal`](CharacterProposal.md) · [`CharacterPush`](CharacterPush.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L563`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/controller.ts#L563)

<!-- END GENERATED -->
