[PhysJS Reference](../../index.md) / [Dynamics](index.md) / explode

# explode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:143`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/actions.ts#L143)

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
- Source [`functions/src/dynamics/actions.ts#L143`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/actions.ts#L143)

<!-- END GENERATED -->
