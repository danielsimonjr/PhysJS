[PhysJS Reference](../../index.md) / [World](index.md) / setKinematicTarget

# setKinematicTarget

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/targets.ts#L27)

**Usage**

```ts
setKinematicTarget(world, body, position, rotation)
```

Move a position-driven kinematic body during the next step, transferring contact momentum.

## Import

```ts
import { setKinematicTarget } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setKinematicTarget(world: World, body: BodyHandle, position: NumericInput, rotation?: NumericInput): void
```

## See Also

[`getKinematicMotion`](getKinematicMotion.md) · [`getNextBodyOriginPose`](getNextBodyOriginPose.md) · [`KinematicOriginTarget`](KinematicOriginTarget.md) · [`setKinematicOriginTarget`](setKinematicOriginTarget.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/targets.ts#L27)

<!-- END GENERATED -->
