[PhysJS Reference](../../index.md) / [World](index.md) / getParentChain

# getParentChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:94`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/chains.ts#L94)

**Usage**

```ts
getParentChain(world, segment)
```

Find the chain that owns a segment collider.

## Import

```ts
import { getParentChain } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getParentChain(world: World, segment: ColliderHandle): ChainHandle | undefined
```

## See Also

[`addChain`](addChain.md) · [`AttachedChainOptions`](AttachedChainOptions.md) · [`ChainMaterial`](ChainMaterial.md) · [`ChainTopology`](ChainTopology.md) · [`getBodyChains`](getBodyChains.md) · [`getChain`](getChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L94`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/chains.ts#L94)

<!-- END GENERATED -->
