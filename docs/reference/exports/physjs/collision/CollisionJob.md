[PhysJS Reference](../../index.md) / [Collision](index.md) / CollisionJob

# CollisionJob

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/jobs.ts:13`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/jobs.ts#L13)

**Usage**

```ts
interface CollisionJob
```

Input batch for a collision worker.

## Import

```ts
import type { CollisionJob } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CollisionJob
```

## Public Members

<a id="member-id"></a>
- `readonly id: number` — *Unverified: no doc comment*
<a id="member-pairs"></a>
- `readonly pairs: readonly ContactPair[]` — *Unverified: no doc comment*
<a id="member-planar"></a>
- `readonly planar: boolean` — *Unverified: no doc comment*
<a id="member-margin"></a>
- `readonly margin: number` — *Unverified: no doc comment*
<a id="member-simplices"></a>
- `readonly simplices?: readonly (SimplexSlot | undefined)[]` — Optional per-pair input hints. Omitted in ordinary collision jobs.

## See Also

[`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`BodyOverlapOptions`](BodyOverlapOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/jobs.ts#L13`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/jobs.ts#L13)

<!-- END GENERATED -->
