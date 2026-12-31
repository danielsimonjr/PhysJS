[PhysJS Reference](../../index.md) / [Dynamics](index.md) / explode

# explode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:110`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/actions.ts#L110)

**Usage**

```ts
explode(world, center, radius, peakImpulse, occlusion)
```

Outward centre impulses with linear attenuation, optionally occluded by solid static bodies.

## Import

```ts
import { explode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function explode(world: World, center: NumericInput, radius: number, peakImpulse: number, occlusion?: boolean): BodyHandle[]
```

## See Also

[`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`applyDrag`](applyDrag.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyImpulse`](applyImpulse.md) · [`bodyHandles`](bodyHandles.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L110`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/actions.ts#L110)

<!-- END GENERATED -->
