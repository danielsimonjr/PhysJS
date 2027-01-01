[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3Variable

# Fmi3Variable

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/description.ts:28`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/description.ts#L28)

**Usage**

```ts
interface Fmi3Variable
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi3Variable } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3Variable
```

## Public Members

<a id="member-name"></a>
- `readonly name: string` — *Unverified: no doc comment*
<a id="member-reference"></a>
- `readonly reference: number` — *Unverified: no doc comment*
<a id="member-type"></a>
- `readonly type: "Binary" | "Boolean" | "Clock" | "Enumeration" | "Float32" | "Float64" | "Int16" | "Int32" | "Int64" | "Int8" | "String" | "UInt16" | "UInt32" | "UInt64" | "UInt8"` — *Unverified: no doc comment*
<a id="member-causality"></a>
- `readonly causality: string` — *Unverified: no doc comment*
<a id="member-variability"></a>
- `readonly variability: string` — *Unverified: no doc comment*
<a id="member-initial"></a>
- `readonly initial: string | null` — *Unverified: no doc comment*
<a id="member-intermediateupdate"></a>
- `readonly intermediateUpdate?: boolean` — *Unverified: no doc comment*
<a id="member-unit"></a>
- `readonly unit: string | null` — *Unverified: no doc comment*
<a id="member-dimensions"></a>
- `readonly dimensions?: readonly number[]` — Array extents in declaration order, after resolving structural parameters.
<a id="member-dimensionreferences"></a>
- `readonly dimensionReferences?: readonly (number | null)[]` — A null entry denotes a fixed dimension.
<a id="member-extent"></a>
- `readonly extent?: { readonly start: bigint; readonly min: bigint; readonly max: bigint; }` — Initial value and inclusive range of a scalar UInt64 structural parameter.
<a id="member-array"></a>
- `readonly array: boolean` — *Unverified: no doc comment*

## See Also

[`Fmi3Description`](Fmi3Description.md) · [`Fmi3ExchangeDescription`](Fmi3ExchangeDescription.md) · [`Fmi3Type`](Fmi3Type.md) · [`FmiXmlNode`](FmiXmlNode.md) · [`parseFmi3Description`](parseFmi3Description.md) · [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/description.ts#L28`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/description.ts#L28)

<!-- END GENERATED -->
