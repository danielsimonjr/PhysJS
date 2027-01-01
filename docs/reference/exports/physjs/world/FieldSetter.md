[PhysJS Reference](../../index.md) / [World](index.md) / FieldSetter

# FieldSetter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:297`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/bodies.ts#L297)

**Usage**

```ts
type FieldSetter
```

Sets one body field after checking it against its `BODY_FIELDS` row, and wakes the body.

## Import

```ts
import type { FieldSetter } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type FieldSetter = (world: World, handle: BodyHandle, value: NumericInput) => void;
```

## See Also

[`addBody`](addBody.md) · [`bodyCount`](bodyCount.md) · [`FieldGetter`](FieldGetter.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`getBodyType`](getBodyType.md) · [`getLinearVelocity`](getLinearVelocity.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L297`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/bodies.ts#L297)

<!-- END GENERATED -->
