[PhysJS Reference](../../index.md) / [World](index.md) / FieldGetter

# FieldGetter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:305`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/bodies.ts#L305)

**Usage**

```ts
interface FieldGetter
```

Reads one body field, into `out` when given (allocation-free) or a new array.

## Import

```ts
import type { FieldGetter } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FieldGetter
```

## Public Members

<a id="member-call"></a>
- `(world: World, handle: BodyHandle): number[]` — *Unverified: no doc comment*
- `<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T` — *Overload*

## See Also

[`addBody`](addBody.md) · [`bodyCount`](bodyCount.md) · [`FieldSetter`](FieldSetter.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`getBodyType`](getBodyType.md) · [`getBodyUserData`](getBodyUserData.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L305`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/bodies.ts#L305)

<!-- END GENERATED -->
