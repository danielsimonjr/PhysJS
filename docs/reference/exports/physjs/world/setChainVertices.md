[PhysJS Reference](../../index.md) / [World](index.md) / setChainVertices

# setChainVertices

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:230`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/chains.ts#L230)

**Usage**

```ts
setChainVertices(world, handle, vertices, topology)
```

Replace any number of vertices. Handles and collider settings follow segment indices. Extra segments inherit the final segment's settings.

## Import

```ts
import { setChainVertices } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setChainVertices(world: World, handle: ChainHandle, vertices: readonly NumericInput[], topology?: ChainTopology): void
```

## See Also

[`addChain`](addChain.md) · [`AttachedChainOptions`](AttachedChainOptions.md) · [`ChainMaterial`](ChainMaterial.md) · [`ChainTopology`](ChainTopology.md) · [`getBodyChains`](getBodyChains.md) · [`getChain`](getChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L230`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/chains.ts#L230)

<!-- END GENERATED -->
