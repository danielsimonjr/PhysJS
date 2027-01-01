[PhysJS Reference](../../index.md) / [World](index.md) / FieldSetter

# FieldSetter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:313`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/bodies.ts#L313)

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

[`addBody`](addBody.md) · [`bodyCount`](bodyCount.md) · [`FieldGetter`](FieldGetter.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`getBodyType`](getBodyType.md) · [`getBodyUserData`](getBodyUserData.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L313`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/bodies.ts#L313)

<!-- END GENERATED -->
