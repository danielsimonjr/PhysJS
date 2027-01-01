[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3IntermediateResponse

# Fmi3IntermediateResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/intermediate.ts:37`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/intermediate.ts#L37)

**Usage**

```ts
interface Fmi3IntermediateResponse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi3IntermediateResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3IntermediateResponse
```

## Public Members

<a id="member-inputs"></a>
- `readonly inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>` — *Unverified: no doc comment*
<a id="member-earlyreturntime"></a>
- `readonly earlyReturnTime?: number` — Request a return within this communication step. The FMU reports the actual time reached.

## See Also

[`Fmi3IntermediateBinding`](Fmi3IntermediateBinding.md) · [`Fmi3IntermediatePoint`](Fmi3IntermediatePoint.md) · [`fmi3IntermediateReferences`](fmi3IntermediateReferences.md) · [`Fmi3IntermediateSample`](Fmi3IntermediateSample.md) · [`Fmi3IntermediateUpdate`](Fmi3IntermediateUpdate.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/intermediate.ts#L37`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/intermediate.ts#L37)

<!-- END GENERATED -->
