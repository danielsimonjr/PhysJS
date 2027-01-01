[PhysJS Reference](../../index.md) / [Dynamics](index.md) / worldVector

# worldVector

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/dynamics/actions.ts#L39)

**Usage**

```ts
worldVector(world, body, local)
```

Transform a direction vector from body coordinates to world coordinates (rotation only).

## Import

```ts
import { worldVector } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function worldVector(world: World, body: BodyHandle, local: NumericInput): number[]
```

## See Also

[`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`applyDrag`](applyDrag.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyImpulse`](applyImpulse.md) · [`bodyHandles`](bodyHandles.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/dynamics/actions.ts#L39)

<!-- END GENERATED -->
