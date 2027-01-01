[PhysJS Reference](../../index.md) / [World](index.md) / ChainMaterial

# ChainMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/chains.ts#L22)

**Usage**

```ts
type ChainMaterial
```

Material properties shared by chain segments.

## Import

```ts
import type { ChainMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ChainMaterial = Partial<Record<MaterialFieldName, number>> & {
  /** Optional non-negative integer application material identifier (0 clears). */
  readonly userMaterialId?: number;
};
```

## See Also

[`addChain`](addChain.md) · [`AttachedChainOptions`](AttachedChainOptions.md) · [`ChainTopology`](ChainTopology.md) · [`getBodyChains`](getBodyChains.md) · [`getChain`](getChain.md) · [`getChainMaterial`](getChainMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/chains.ts#L22)

<!-- END GENERATED -->
