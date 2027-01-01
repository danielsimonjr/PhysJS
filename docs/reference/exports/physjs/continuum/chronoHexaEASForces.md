[PhysJS Reference](../../index.md) / [Continuum](index.md) / chronoHexaEASForces

# chronoHexaEASForces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:473`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/solid.ts#L473)

**Usage**

```ts
chronoHexaEASForces(s, index, dimensions, displacement?)
```

Compare the eight local resistance vectors with the raw Project Chrono 10 EAS convention at an imposed configuration. Pass the nominal axis lengths used by SetInertFlexVec. The raw resistance can violate balance on skewed cells. Newton solves and reactions always use the energy derivative.

## Import

```ts
import { chronoHexaEASForces } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function chronoHexaEASForces(s: Solid | SparseSolid, index: number, dimensions: readonly number[], displacement?: Float64Array): { internal: Float64Array<ArrayBuffer>; correction: Float64Array<ArrayBuffer>; native: Float64Array<ArrayBufferLike>; resultant: number[]; }
```

## See Also

[`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`Solid`](Solid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidElementResponse`](SolidElementResponse.md) · [`SolidMaterial`](SolidMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L473`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/solid.ts#L473)

<!-- END GENERATED -->
