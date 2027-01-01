[PhysJS Reference](../../index.md) / [World](index.md) / setChainMaterial

# setChainMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:344`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/chains.ts#L344)

**Usage**

```ts
setChainMaterial(world, handle, material, index)
```

Patch one segment, or the entire chain when the index is omitted.

## Import

```ts
import { setChainMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setChainMaterial(world: World, handle: ChainHandle, material: ChainMaterial, index?: number): void
```

## See Also

[`addChain`](addChain.md) · [`AttachedChainOptions`](AttachedChainOptions.md) · [`ChainMaterial`](ChainMaterial.md) · [`ChainTopology`](ChainTopology.md) · [`getBodyChains`](getBodyChains.md) · [`getChain`](getChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L344`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/chains.ts#L344)

<!-- END GENERATED -->
