[PhysJS Reference](../../index.md) / [World](index.md) / getNextBodyOriginPose

# getNextBodyOriginPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/targets.ts#L55)

**Usage**

```ts
getNextBodyOriginPose(world, body)
```

Pending pose of the authored frame, or its current pose before a command.

## Import

```ts
import { getNextBodyOriginPose } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getNextBodyOriginPose(world: World, body: BodyHandle): { position: number[]; rotation: number[]; }
```

## See Also

[`getKinematicMotion`](getKinematicMotion.md) · [`KinematicOriginTarget`](KinematicOriginTarget.md) · [`setKinematicOriginTarget`](setKinematicOriginTarget.md) · [`setKinematicTarget`](setKinematicTarget.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/targets.ts#L55)

<!-- END GENERATED -->
