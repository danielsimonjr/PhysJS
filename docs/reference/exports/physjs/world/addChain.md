[PhysJS Reference](../../index.md) / [World](index.md) / addChain

# addChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:174`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/chains.ts#L174)

**Usage**

```ts
addChain(world, body, vertices, options)
```

Attach a massless chain. Vertices are body-local and the right side is solid.

## Import

```ts
import { addChain } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addChain(world: World, body: BodyHandle, vertices: readonly NumericInput[], options?: AttachedChainOptions): ChainHandle
```

## See Also

[`AttachedChainOptions`](AttachedChainOptions.md) · [`ChainMaterial`](ChainMaterial.md) · [`ChainTopology`](ChainTopology.md) · [`getBodyChains`](getBodyChains.md) · [`getChain`](getChain.md) · [`getChainMaterial`](getChainMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L174`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/chains.ts#L174)

<!-- END GENERATED -->
