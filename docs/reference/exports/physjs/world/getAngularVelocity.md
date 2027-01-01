[PhysJS Reference](../../index.md) / [World](index.md) / getAngularVelocity

# getAngularVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:353`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/bodies.ts#L353)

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

[`addBody`](addBody.md) · [`bodyCount`](bodyCount.md) · [`FieldGetter`](FieldGetter.md) · [`FieldSetter`](FieldSetter.md) · [`getBodyType`](getBodyType.md) · [`getBodyUserData`](getBodyUserData.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L353`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/bodies.ts#L353)

<!-- END GENERATED -->
