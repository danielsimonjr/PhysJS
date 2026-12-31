[PhysJS Reference](../../index.md) / [World](index.md) / getPosition

# getPosition

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:291`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/bodies.ts#L291)

**Usage**

```ts
getPosition(world, handle)
```

World position of the body, metres; `[x, y]` in a 2-D world.

## Import

```ts
import { getPosition } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getPosition(world: World, handle: BodyHandle): number[]
function getPosition<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T
```

## See Also

[`addBody`](addBody.md) · [`bodyCount`](bodyCount.md) · [`FieldGetter`](FieldGetter.md) · [`FieldSetter`](FieldSetter.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`getBodyType`](getBodyType.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L291`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/bodies.ts#L291)

<!-- END GENERATED -->
