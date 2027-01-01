[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlasticOptions

# PlasticOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/plastic.ts#L62)

**Usage**

```ts
interface PlasticOptions
```

Material and mesh inputs for a plasticity calculation.

## Import

```ts
import type { PlasticOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlasticOptions
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly PlasticNode[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly ((TetraElement | QuadraticTetraElement | HexaElement | TrussElement) & PlasticMaterial)[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping coefficient in 1/s.
<a id="member-massmodel"></a>
- `readonly massModel?: "consistent" | "lumped"` — Consistent inertia is required with curvature and selected automatically in that case. Other meshes default to lumped inertia.
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — Body acceleration in m/s². Defaults to zero for load cases.

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/plastic.ts#L62)

<!-- END GENERATED -->
