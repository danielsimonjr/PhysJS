[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftOverlapSide

# SoftOverlapSide

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-recovery.ts:23`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/soft-recovery.ts#L23)

**Usage**

```ts
interface SoftOverlapSide
```

Soft body and component on one side of an overlap.

## Import

```ts
import type { SoftOverlapSide } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftOverlapSide
```

## Public Members

<a id="member-body"></a>
- `readonly body: number` — Index in the stepped array. Component numbers are local to this step's shell list.
<a id="member-component"></a>
- `readonly component: number` — *Unverified: no doc comment*
<a id="member-skin"></a>
- `readonly skin?: number` — *Unverified: no doc comment*
<a id="member-cluster"></a>
- `readonly cluster?: number` — *Unverified: no doc comment*
<a id="member-mesh"></a>
- `readonly mesh?: number` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — Supporting particle indices with corresponding signed impulses, including pin reactions.
<a id="member-impulses"></a>
- `readonly impulses: readonly (readonly number[])[]` — *Unverified: no doc comment*

## See Also

[`SoftOverlapContact`](SoftOverlapContact.md) · [`SoftRecoveryReport`](SoftRecoveryReport.md) · [`SoftRigidOverlapContact`](SoftRigidOverlapContact.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-recovery.ts#L23`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/soft-recovery.ts#L23)

<!-- END GENERATED -->
