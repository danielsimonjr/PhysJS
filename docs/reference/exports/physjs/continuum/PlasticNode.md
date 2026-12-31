[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlasticNode

# PlasticNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/plastic.ts#L55)

**Usage**

```ts
interface PlasticNode
```

Mesh node for a plasticity model.

## Import

```ts
import type { PlasticNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlasticNode
```

## Public Members

<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — Initial target displacements in metres. Nonzero entries require a fixed axis.
<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Zero displacement on each selected Cartesian axis.
<a id="member-mass"></a>
- `readonly mass?: number` — Additional lumped mass in kg.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — Persistent applied force in N.

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/plastic.ts#L55)

<!-- END GENERATED -->
