[PhysJS Reference](../../index.md) / [World](index.md) / getAngularVelocity

# getAngularVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:297`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/bodies.ts#L297)

**Usage**

```ts
getAngularVelocity(world, handle)
```

World angular velocity, rad/s; `[omega]` about +z in a 2-D world.

## Import

```ts
import { getAngularVelocity } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getAngularVelocity(world: World, handle: BodyHandle): number[]
function getAngularVelocity<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T
```

## See Also

[`addBody`](addBody.md) · [`bodyCount`](bodyCount.md) · [`FieldGetter`](FieldGetter.md) · [`FieldSetter`](FieldSetter.md) · [`getBodyType`](getBodyType.md) · [`getLinearVelocity`](getLinearVelocity.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L297`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/bodies.ts#L297)

<!-- END GENERATED -->
