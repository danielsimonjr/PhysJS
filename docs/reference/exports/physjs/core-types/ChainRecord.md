[PhysJS Reference](../../index.md) / [Core Types](index.md) / ChainRecord

# ChainRecord

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/collider.ts:18`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L18)

**Usage**

```ts
interface ChainRecord
```

Body-local chain topology. Segment i starts at vertex i.

## Import

```ts
import type { ChainRecord } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ChainRecord
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-closed"></a>
- `readonly closed: boolean` — *Unverified: no doc comment*
<a id="member-cornerpolicy"></a>
- `readonly cornerPolicy?: ChainCornerPolicy` — Discrete contact ownership at shared vertices. Omitted for unique ownership.
<a id="member-vertices"></a>
- `readonly vertices: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-ghostbefore"></a>
- `readonly ghostBefore?: readonly number[]` — *Unverified: no doc comment*
<a id="member-ghostafter"></a>
- `readonly ghostAfter?: readonly number[]` — *Unverified: no doc comment*
<a id="member-handles"></a>
- `readonly handles: readonly ColliderHandle[]` — *Unverified: no doc comment*

## See Also

[`ChainCornerPolicy`](ChainCornerPolicy.md) · [`ChainHandle`](ChainHandle.md) · [`ColliderDescriptor`](ColliderDescriptor.md) · [`ColliderHandle`](ColliderHandle.md) · [`ColliderMassProperties`](ColliderMassProperties.md) · [`ColliderRecord`](ColliderRecord.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collider.ts#L18`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L18)

<!-- END GENERATED -->
