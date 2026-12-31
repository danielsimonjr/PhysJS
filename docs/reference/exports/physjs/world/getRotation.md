[PhysJS Reference](../../index.md) / [World](index.md) / getRotation

# getRotation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:293`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/bodies.ts#L293)

**Usage**

```ts
getRotation(world, handle)
```

Orientation: a unit quaternion `[w, x, y, z]`; `[angle]` about +z in a 2-D world.

## Import

```ts
import { getRotation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getRotation(world: World, handle: BodyHandle): number[]
function getRotation<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T
```

## See Also

[`addBody`](addBody.md) · [`bodyCount`](bodyCount.md) · [`FieldGetter`](FieldGetter.md) · [`FieldSetter`](FieldSetter.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`getBodyType`](getBodyType.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L293`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/bodies.ts#L293)

<!-- END GENERATED -->
