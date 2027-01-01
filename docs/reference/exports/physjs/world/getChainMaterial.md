[PhysJS Reference](../../index.md) / [World](index.md) / getChainMaterial

# getChainMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:314`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/chains.ts#L314)

**Usage**

```ts
getChainMaterial(world, handle, index)
```

Return the current numeric coefficients for one segment.

## Import

```ts
import { getChainMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getChainMaterial(world: World, handle: ChainHandle, index: number): { friction: number; restitution: number; rollingResistance: number; rollingFriction: number; spinningFriction: number; youngModulus?: number; poissonRatio?: number; adhesion?: number; userMaterialId?: number; }
```

## See Also

[`addChain`](addChain.md) · [`AttachedChainOptions`](AttachedChainOptions.md) · [`ChainMaterial`](ChainMaterial.md) · [`ChainTopology`](ChainTopology.md) · [`getBodyChains`](getBodyChains.md) · [`getChain`](getChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L314`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/chains.ts#L314)

<!-- END GENERATED -->
