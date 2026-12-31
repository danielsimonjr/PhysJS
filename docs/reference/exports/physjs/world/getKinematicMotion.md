[PhysJS Reference](../../index.md) / [World](index.md) / getKinematicMotion

# getKinematicMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:87`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/targets.ts#L87)

**Usage**

```ts
getKinematicMotion(world, body, point)
```

Read the last accepted origin command's velocity. Ordinary solver velocities are reset at the endpoint so an uncommanded platform stays still.

## Import

```ts
import { getKinematicMotion } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getKinematicMotion(world: World, body: BodyHandle, point?: NumericInput): { pointVelocity: number[]; linearVelocity: number[]; angularVelocity: number[]; }
```

## See Also

[`getNextBodyOriginPose`](getNextBodyOriginPose.md) · [`KinematicOriginTarget`](KinematicOriginTarget.md) · [`setKinematicOriginTarget`](setKinematicOriginTarget.md) · [`setKinematicTarget`](setKinematicTarget.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L87`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/targets.ts#L87)

<!-- END GENERATED -->
