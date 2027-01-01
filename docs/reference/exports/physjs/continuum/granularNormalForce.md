[PhysJS Reference](../../index.md) / [Continuum](index.md) / granularNormalForce

# granularNormalForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/granular.ts:472`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/granular.ts#L472)

**Usage**

```ts
granularNormalForce(contactModel, cohesionModel, eff, penetration, normalSpeed, effectiveRadius, effectiveMass)
```

Evaluate normal repulsive + adhesive forces (N) for a granular contact. `penetration > 0` indicates overlap; `-cohesionRange < penetration <= 0` yields purely attractive cohesion with zero repulsive load.

## Import

```ts
import { granularNormalForce } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function granularNormalForce(contactModel: GranularContactModel, cohesionModel: GranularCohesionModel, eff: EffectiveGranularContact, penetration: number, normalSpeed: number, effectiveRadius: number, effectiveMass: number): { readonly normalForce: number; readonly load: number; }
```

## See Also

[`createGranular`](createGranular.md) · [`EffectiveGranularContact`](EffectiveGranularContact.md) · [`grainMaterial`](grainMaterial.md) · [`Granular`](Granular.md) · [`GranularCohesionModel`](GranularCohesionModel.md) · [`GranularContactModel`](GranularContactModel.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/granular.ts#L472`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/granular.ts#L472)

<!-- END GENERATED -->
