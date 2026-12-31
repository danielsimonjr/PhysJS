[PhysJS Reference](../../index.md) / [Continuum](index.md) / PeridynamicsOptions

# PeridynamicsOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/peridynamics.ts:17`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/peridynamics.ts#L17)

**Usage**

```ts
interface PeridynamicsOptions
```

Parameters and initial geometry for the bond network.

## Import

```ts
import type { PeridynamicsOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PeridynamicsOptions
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly PeridynamicNode[]` — *Unverified: no doc comment*
<a id="member-horizon"></a>
- `readonly horizon: number` — Radius of the reference neighborhood in m.
<a id="member-density"></a>
- `readonly density: number` — *Unverified: no doc comment*
<a id="member-bulkmodulus"></a>
- `readonly bulkModulus: number` — Bulk modulus K in Pa.
<a id="member-criticalstretch"></a>
- `readonly criticalStretch?: number` — Tensile stretch for brittle failure. Omit both failure parameters for elastic bonds.
<a id="member-fractureenergy"></a>
- `readonly fractureEnergy?: number` — Alternative input for the 3D critical stretch, in J/m².
<a id="member-cracks"></a>
- `readonly cracks?: readonly (readonly number[])[]` — Initially severed node pairs.
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping in 1/s.

## See Also

[`createPeridynamics`](createPeridynamics.md) · [`PeridynamicBond`](PeridynamicBond.md) · [`PeridynamicNode`](PeridynamicNode.md) · [`peridynamicResponse`](peridynamicResponse.md) · [`Peridynamics`](Peridynamics.md) · [`peridynamicTimeStep`](peridynamicTimeStep.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/peridynamics.ts#L17`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/peridynamics.ts#L17)

<!-- END GENERATED -->
