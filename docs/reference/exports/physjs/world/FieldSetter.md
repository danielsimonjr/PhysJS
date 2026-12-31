[PhysJS Reference](../../index.md) / [World](index.md) / FieldSetter

# FieldSetter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:259`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/bodies.ts#L259)

**Usage**

```ts
type FieldSetter
```

Sets one body field after checking it against its `BODY_FIELDS` row, and wakes the body.

## Import

```ts
import type { FieldSetter } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type FieldSetter = (world: World, handle: BodyHandle, value: NumericInput) => void;
```

## See Also

[`addBody`](addBody.md) · [`bodyCount`](bodyCount.md) · [`FieldGetter`](FieldGetter.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`getBodyType`](getBodyType.md) · [`getLinearVelocity`](getLinearVelocity.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L259`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/bodies.ts#L259)

<!-- END GENERATED -->
