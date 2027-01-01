[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyBuoyancy

# applyBuoyancy

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:202`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/actions.ts#L202)

**Usage**

```ts
applyBuoyancy(world, body, point, density, volume)
```

Hydrostatic force on a submerged volume at its centre of buoyancy.

## Import

```ts
import { applyBuoyancy } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyBuoyancy(world: World, body: BodyHandle, point: NumericInput, density: number, volume: number): void
```

## See Also

[`applyAngularImpulse`](applyAngularImpulse.md) · [`applyDrag`](applyDrag.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyImpulse`](applyImpulse.md) · [`bodyHandles`](bodyHandles.md) · [`explode`](explode.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L202`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/actions.ts#L202)

<!-- END GENERATED -->
