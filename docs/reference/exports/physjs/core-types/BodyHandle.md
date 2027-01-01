[PhysJS Reference](../../index.md) / [Core Types](index.md) / BodyHandle

# BodyHandle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`core/src/types/body.ts:11`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/core/src/types/body.ts#L11)

**Usage**

```ts
type BodyHandle
```

Opaque, generation-tagged body handle. A removed body's handle stays invalid.

## Import

```ts
import type { BodyHandle } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type BodyHandle = number & { readonly __physjsBrand: 'BodyHandle' };
```

## See Also

[`BodyDescriptor`](BodyDescriptor.md) · [`Aabb`](Aabb.md) · [`BodyEvent`](BodyEvent.md) · [`BodySolverOptions`](BodySolverOptions.md) · [`BoxShape`](BoxShape.md) · [`Capsule2dShape`](Capsule2dShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/body.ts#L11`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/core/src/types/body.ts#L11)

<!-- END GENERATED -->
