[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyDrag

# applyDrag

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:178`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/actions.ts#L178)

**Usage**

```ts
applyDrag(world, body, point, flow, density, area, coefficient)
```

Set nonnegative drag opposing relative motion at a point, force proportional to speed squared.

## Import

```ts
import { applyDrag } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyDrag(world: World, body: BodyHandle, point: NumericInput, flow: NumericInput, density: number, area: number, coefficient: number): void
```

## See Also

[`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyImpulse`](applyImpulse.md) · [`bodyHandles`](bodyHandles.md) · [`explode`](explode.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L178`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/actions.ts#L178)

<!-- END GENERATED -->
