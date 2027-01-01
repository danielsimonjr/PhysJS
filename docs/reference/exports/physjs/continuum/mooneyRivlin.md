[PhysJS Reference](../../index.md) / [Continuum](index.md) / mooneyRivlin

# mooneyRivlin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/mooney-rivlin.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/mooney-rivlin.ts#L29)

**Usage**

```ts
mooneyRivlin(c10, c01, bulkModulus?)
```

Convert C10, C01 and bulk modulus in Pa to element fields for material: 'mooney-rivlin'. The default bulk modulus follows Chrono 10.

## Import

```ts
import { mooneyRivlin } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function mooneyRivlin(c10: number, c01: number, bulkModulus?: number): { young: number; poisson: number; secondInvariantFraction: number; }
```

## See Also

[`MooneyRivlinMaterial`](MooneyRivlinMaterial.md) · [`MooneyRivlinResponse`](MooneyRivlinResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/mooney-rivlin.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/mooney-rivlin.ts#L29)

<!-- END GENERATED -->
