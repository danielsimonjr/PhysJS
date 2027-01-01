[PhysJS Reference](../../index.md) / [Continuum](index.md) / elementStress

# elementStress

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:640`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/structure.ts#L640)

**Usage**

```ts
elementStress(s)
```

Recover small strain and Cauchy stress (Pa) in element order at each parametric center.

## Import

```ts
import { elementStress } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function elementStress(s: Structure | SparseStructure): ElementStress[]
```

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`ElementStress`](ElementStress-type-2.md) · [`HexaCurvature`](HexaCurvature-interface-2.md) · [`HexaElement`](HexaElement.md) · [`hexaStressAt`](hexaStressAt.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L640`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/structure.ts#L640)

<!-- END GENERATED -->
