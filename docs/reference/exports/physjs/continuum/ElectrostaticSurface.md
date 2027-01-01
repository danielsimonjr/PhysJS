[PhysJS Reference](../../index.md) / [Continuum](index.md) / ElectrostaticSurface

# ElectrostaticSurface

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/electrostatic.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/electrostatic.ts#L44)

**Usage**

```ts
interface ElectrostaticSurface
```

Prescribed free surface charge on one exterior face.

## Import

```ts
import type { ElectrostaticSurface } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ElectrostaticSurface
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-chargedensity"></a>
- `readonly chargeDensity: number` — C/m². Positive charge injects electric displacement into the dielectric.

## See Also

[`appliedElectrostaticCharge`](appliedElectrostaticCharge.md) · [`createElectrostatic`](createElectrostatic.md) · [`createSparseElectrostatic`](createSparseElectrostatic.md) · [`electrodeCapacitance`](electrodeCapacitance.md) · [`Electrostatic`](Electrostatic.md) · [`ElectrostaticElectrode`](ElectrostaticElectrode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/electrostatic.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/electrostatic.ts#L44)

<!-- END GENERATED -->
