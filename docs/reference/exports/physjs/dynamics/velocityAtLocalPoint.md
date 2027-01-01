[PhysJS Reference](../../index.md) / [Dynamics](index.md) / velocityAtLocalPoint

# velocityAtLocalPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:63`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/actions.ts#L63)

**Usage**

```ts
velocityAtLocalPoint(world, body, local)
```

Linear velocity in world space of a material point given in body-local coordinates, v + ω × (R · local).

## Import

```ts
import { velocityAtLocalPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function velocityAtLocalPoint(world: World, body: BodyHandle, local: NumericInput): number[]
```

## See Also

[`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`applyDrag`](applyDrag.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyImpulse`](applyImpulse.md) · [`bodyHandles`](bodyHandles.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L63`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/actions.ts#L63)

<!-- END GENERATED -->
