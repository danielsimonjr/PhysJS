[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseSolidModes

# sparseSolidModes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:716`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/solid.ts#L716)

**Usage**

```ts
sparseSolidModes(s, count, options?)
```

Lowest undamped modes. The Chrono 10 convention freezes frame rotation for this symmetric solve.

## Import

```ts
import { sparseSolidModes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sparseSolidModes(s: SparseSolid, count: number, options?: SparseModeOptions): { modes: StructuralMode[]; report: SparseModeReport; }
```

## See Also

[`chronoHexaEASForces`](chronoHexaEASForces.md) · [`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`Solid`](Solid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidElementResponse`](SolidElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L716`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/solid.ts#L716)

<!-- END GENERATED -->
