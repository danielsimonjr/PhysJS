[PhysJS Reference](../../index.md) / [World](index.md) / ChainTopology

# ChainTopology

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/chains.ts#L36)

**Usage**

```ts
interface ChainTopology
```

Connectivity of the segments in a chain.

## Import

```ts
import type { ChainTopology } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ChainTopology
```

## Public Members

<a id="member-closed"></a>
- `readonly closed?: boolean` — Closing a chain removes previously configured endpoint ghosts.
<a id="member-cornerpolicy"></a>
- `readonly cornerPolicy?: ChainCornerPolicy` — Use independent Box2D-style segment contacts or unique radial ownership.
<a id="member-ghostbefore"></a>
- `readonly ghostBefore?: NumericInput` — Omit to preserve an open endpoint's neighbour, or pass null to clear it.
<a id="member-ghostafter"></a>
- `readonly ghostAfter?: NumericInput` — *Unverified: no doc comment*

## See Also

[`addChain`](addChain.md) · [`AttachedChainOptions`](AttachedChainOptions.md) · [`ChainMaterial`](ChainMaterial.md) · [`getBodyChains`](getBodyChains.md) · [`getChain`](getChain.md) · [`getChainMaterial`](getChainMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/chains.ts#L36)

<!-- END GENERATED -->
