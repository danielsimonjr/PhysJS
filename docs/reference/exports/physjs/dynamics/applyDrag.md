[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyDrag

# applyDrag

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:145`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/actions.ts#L145)

**Usage**

```ts
applyDrag(world, body, point, flow, density, area, coefficient)
```

Set nonnegative drag opposing relative motion at a point, force proportional to speed squared.

## Import

```ts
import { applyDrag } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function applyDrag(world: World, body: BodyHandle, point: NumericInput, flow: NumericInput, density: number, area: number, coefficient: number): void
```

## See Also

[`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyImpulse`](applyImpulse.md) · [`bodyHandles`](bodyHandles.md) · [`explode`](explode.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L145`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/actions.ts#L145)

<!-- END GENERATED -->
