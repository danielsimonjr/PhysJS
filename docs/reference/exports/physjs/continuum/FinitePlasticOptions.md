[PhysJS Reference](../../index.md) / [Continuum](index.md) / FinitePlasticOptions

# FinitePlasticOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/finite-plastic.ts:53`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/finite-plastic.ts#L53)

**Usage**

```ts
interface FinitePlasticOptions
```

Inputs for a solid model with finite plastic deformation.

## Import

```ts
import type { FinitePlasticOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FinitePlasticOptions
```

## Public Members

<a id="member-forcevolume"></a>
- `readonly forceVolume?: FinitePlasticForceVolume` — Selects the internal force integral only. Defaults to 'reference'.
<a id="member-elements"></a>
- `readonly elements: readonly ((TetraElement | QuadraticTetraElement | HexaElement) & PlasticMaterial)[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping coefficient in 1/s.
<a id="member-massmodel"></a>
- `readonly massModel?: "consistent" | "lumped"` — Consistent inertia is required with curvature and selected automatically in that case. Other meshes default to lumped inertia.
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — Body acceleration in m/s². Defaults to zero for load cases.
<a id="member-nodes"></a>
- `readonly nodes: readonly PlasticNode[]` — *Unverified: no doc comment*

## See Also

[`createFinitePlastic`](createFinitePlastic.md) · [`createSparseFinitePlastic`](createSparseFinitePlastic.md) · [`FinitePlastic`](FinitePlastic.md) · [`FinitePlasticElementResponse`](FinitePlasticElementResponse.md) · [`FinitePlasticForceVolume`](FinitePlasticForceVolume.md) · [`FinitePlasticHistory`](FinitePlasticHistory.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/finite-plastic.ts#L53`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/finite-plastic.ts#L53)

<!-- END GENERATED -->
