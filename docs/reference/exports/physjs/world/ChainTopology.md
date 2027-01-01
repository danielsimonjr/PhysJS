[PhysJS Reference](../../index.md) / [World](index.md) / ChainTopology

# ChainTopology

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/chains.ts#L41)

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
- `readonly ghostBefore?: NumericInput | null` — Omit to preserve an open endpoint's neighbour, or pass null to clear it.
<a id="member-ghostafter"></a>
- `readonly ghostAfter?: NumericInput | null` — *Unverified: no doc comment*

## See Also

[`addChain`](addChain.md) · [`AttachedChainOptions`](AttachedChainOptions.md) · [`ChainMaterial`](ChainMaterial.md) · [`getBodyChains`](getBodyChains.md) · [`getChain`](getChain.md) · [`getChainMaterial`](getChainMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/chains.ts#L41)

<!-- END GENERATED -->
