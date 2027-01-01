[PhysJS Reference](../../index.md) / [World](index.md) / getLinearVelocity

# getLinearVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:351`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/bodies.ts#L351)

**Usage**

```ts
getLinearVelocity(world, handle)
```

World linear velocity, m/s; `[vx, vy]` in a 2-D world.

## Import

```ts
import { getLinearVelocity } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getLinearVelocity(world: World, handle: BodyHandle): number[]
function getLinearVelocity<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T
```

## See Also

[`addBody`](addBody.md) · [`bodyCount`](bodyCount.md) · [`FieldGetter`](FieldGetter.md) · [`FieldSetter`](FieldSetter.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`getBodyType`](getBodyType.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L351`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/bodies.ts#L351)

<!-- END GENERATED -->
