[PhysJS Reference](../../index.md) / [FMI](index.md) / FmiXmlNode

# FmiXmlNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/description.ts:2`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/description.ts#L2)

**Usage**

```ts
interface FmiXmlNode
```

Read the element tree supplied by the application's XML parser.

## Import

```ts
import type { FmiXmlNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FmiXmlNode
```

## Public Members

<a id="member-nodename"></a>
- `readonly nodeName: string` — *Unverified: no doc comment*
<a id="member-nodetype"></a>
- `readonly nodeType: number` — *Unverified: no doc comment*
<a id="member-childnodes"></a>
- `readonly childNodes: ArrayLike<FmiXmlNode>` — *Unverified: no doc comment*
<a id="member-getattribute"></a>
- `getAttribute?(name: string): string | null` — *Unverified: no doc comment*

## See Also

[`Fmi3Description`](Fmi3Description.md) · [`Fmi3ExchangeDescription`](Fmi3ExchangeDescription.md) · [`Fmi3Type`](Fmi3Type.md) · [`Fmi3Variable`](Fmi3Variable.md) · [`parseFmi3Description`](parseFmi3Description.md) · [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/description.ts#L2`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/description.ts#L2)

<!-- END GENERATED -->
