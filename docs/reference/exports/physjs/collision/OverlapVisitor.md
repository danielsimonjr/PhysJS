[PhysJS Reference](../../index.md) / [Collision](index.md) / OverlapVisitor

# OverlapVisitor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:228`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/queries.ts#L228)

**Usage**

```ts
type OverlapVisitor
```

Continue with true or stop at the current hit with false.

## Import

```ts
import type { OverlapVisitor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type OverlapVisitor = (collider: ColliderHandle, body: BodyHandle) => boolean;
```

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L228`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/queries.ts#L228)

<!-- END GENERATED -->
