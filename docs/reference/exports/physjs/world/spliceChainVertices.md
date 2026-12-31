[PhysJS Reference](../../index.md) / [World](index.md) / spliceChainVertices

# spliceChainVertices

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:220`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/chains.ts#L220)

**Usage**

```ts
spliceChainVertices(world, handle, start, deleteCount, inserted)
```

Splice a contiguous vertex range. A surviving start vertex keeps its outgoing segment handle. Replacements reuse deleted slots and insertions inherit the preceding segment's settings (the first segment's at index zero).

## Import

```ts
import { spliceChainVertices } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function spliceChainVertices(world: World, handle: ChainHandle, start: number, deleteCount: number, inserted?: readonly NumericInput[]): void
```

## See Also

[`addChain`](addChain.md) · [`AttachedChainOptions`](AttachedChainOptions.md) · [`ChainMaterial`](ChainMaterial.md) · [`ChainTopology`](ChainTopology.md) · [`getBodyChains`](getBodyChains.md) · [`getChain`](getChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L220`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/chains.ts#L220)

<!-- END GENERATED -->
