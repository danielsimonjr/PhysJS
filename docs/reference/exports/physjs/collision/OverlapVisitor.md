[PhysJS Reference](../../index.md) / [Collision](index.md) / OverlapVisitor

# OverlapVisitor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:384`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/queries.ts#L384)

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

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L384`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/queries.ts#L384)

<!-- END GENERATED -->
