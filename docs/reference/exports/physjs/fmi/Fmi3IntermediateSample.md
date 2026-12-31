[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3IntermediateSample

# Fmi3IntermediateSample

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/intermediate.ts:32`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/fmi/intermediate.ts#L32)

**Usage**

```ts
interface Fmi3IntermediateSample
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi3IntermediateSample } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3IntermediateSample
```

## Public Members

<a id="member-outputs"></a>
- `readonly outputs: Readonly<Record<string, Fmi3Value | Fmi3Array>>` — Copies of all registered outputs when getAllowed, empty otherwise.
<a id="member-time"></a>
- `readonly time: number` — *Unverified: no doc comment*
<a id="member-setrequested"></a>
- `readonly setRequested: boolean` — *Unverified: no doc comment*
<a id="member-getallowed"></a>
- `readonly getAllowed: boolean` — *Unverified: no doc comment*
<a id="member-stepfinished"></a>
- `readonly stepFinished: boolean` — *Unverified: no doc comment*
<a id="member-canreturnearly"></a>
- `readonly canReturnEarly: boolean` — *Unverified: no doc comment*

## See Also

[`Fmi3IntermediateBinding`](Fmi3IntermediateBinding.md) · [`Fmi3IntermediatePoint`](Fmi3IntermediatePoint.md) · [`fmi3IntermediateReferences`](fmi3IntermediateReferences.md) · [`Fmi3IntermediateResponse`](Fmi3IntermediateResponse.md) · [`Fmi3IntermediateUpdate`](Fmi3IntermediateUpdate.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/intermediate.ts#L32`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/fmi/intermediate.ts#L32)

<!-- END GENERATED -->
