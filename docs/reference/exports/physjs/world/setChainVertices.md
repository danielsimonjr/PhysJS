[PhysJS Reference](../../index.md) / [World](index.md) / setChainVertices

# setChainVertices

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:188`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/world/chains.ts#L188)

**Usage**

```ts
setChainVertices(world, handle, vertices, topology)
```

Replace any number of vertices. Handles and collider settings follow segment indices. Extra segments inherit the final segment's settings.

## Import

```ts
import { setChainVertices } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setChainVertices(world: World, handle: ChainHandle, vertices: readonly NumericInput[], topology?: ChainTopology): void
```

## See Also

[`addChain`](addChain.md) · [`AttachedChainOptions`](AttachedChainOptions.md) · [`ChainMaterial`](ChainMaterial.md) · [`ChainTopology`](ChainTopology.md) · [`getBodyChains`](getBodyChains.md) · [`getChain`](getChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L188`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/world/chains.ts#L188)

<!-- END GENERATED -->
