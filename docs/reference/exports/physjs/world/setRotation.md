[PhysJS Reference](../../index.md) / [World](index.md) / setRotation

# setRotation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:301`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/bodies.ts#L301)

**Usage**

```ts
setRotation(world, handle, value)
```

Sets the orientation: a quaternion `[w, x, y, z]` (normalized), or `[angle]` in 2-D.

## Import

```ts
import { setRotation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setRotation(world: World, handle: BodyHandle, value: NumericInput): void
```

## See Also

[`addBody`](addBody.md) · [`bodyCount`](bodyCount.md) · [`FieldGetter`](FieldGetter.md) · [`FieldSetter`](FieldSetter.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`getBodyType`](getBodyType.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L301`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/bodies.ts#L301)

<!-- END GENERATED -->
